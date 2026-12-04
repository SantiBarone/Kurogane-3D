import hashlib
import hmac
import logging
from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
import uuid

import mercadopago
import stripe
from django.conf import settings
from django.db import transaction
from django.urls import reverse
from django.utils import timezone
from requests import RequestException

from .models import PaymentAttempt, PaymentWebhookEvent, StoreOrder


logger = logging.getLogger(__name__)


class PaymentConfigurationError(Exception):
    pass


class PaymentProviderError(Exception):
    pass


@dataclass(frozen=True)
class CheckoutSession:
    provider_id: str
    checkout_url: str


def payment_provider_is_configured(provider):
    if provider == "stripe":
        return bool(settings.STRIPE_SECRET_KEY and settings.STRIPE_WEBHOOK_SECRET)
    if provider == "mercadopago":
        return bool(
            settings.MERCADOPAGO_ACCESS_TOKEN
            and settings.MERCADOPAGO_WEBHOOK_SECRET
        )
    return False


def create_checkout_session(request, order, payment_attempt):
    if not payment_provider_is_configured(payment_attempt.provider):
        raise PaymentConfigurationError(
            f"{payment_attempt.get_provider_display()} todavía no está configurado."
        )
    if payment_attempt.provider == "stripe":
        return _create_stripe_checkout(request, order, payment_attempt)
    if payment_attempt.provider == "mercadopago":
        return _create_mercadopago_checkout(request, order, payment_attempt)
    raise PaymentConfigurationError("El método de pago seleccionado no es válido.")


def _create_stripe_checkout(request, order, payment_attempt):
    success_url = (
        f"{request.build_absolute_uri(reverse('payment_return'))}"
        f"?provider=stripe&session_id={{CHECKOUT_SESSION_ID}}"
    )
    try:
        session = stripe.checkout.Session.create(
            mode="payment",
            line_items=[
                {
                    "price_data": {
                        "currency": payment_attempt.currency.lower(),
                        "product_data": {"name": item.title},
                        "unit_amount": _minor_units(item.unit_price),
                    },
                    "quantity": item.quantity,
                }
                for item in order.items.all()
            ],
            success_url=success_url,
            cancel_url=request.build_absolute_uri(reverse("cart")),
            client_reference_id=str(payment_attempt.public_reference),
            customer_email=order.customer.email,
            metadata={
                "payment_reference": str(payment_attempt.public_reference),
                "order_id": str(order.pk),
            },
            idempotency_key=str(payment_attempt.public_reference),
            api_key=settings.STRIPE_SECRET_KEY,
        )
    except stripe.StripeError as error:
        logger.exception("Stripe checkout creation failed for payment %s", payment_attempt.pk)
        raise PaymentProviderError(
            "Stripe no pudo iniciar el pago. Intentá nuevamente."
        ) from error
    if not session.id or not session.url:
        raise PaymentProviderError("Stripe devolvió una sesión de pago incompleta.")
    return CheckoutSession(provider_id=session.id, checkout_url=session.url)


def _create_mercadopago_checkout(request, order, payment_attempt):
    sdk = mercadopago.SDK(settings.MERCADOPAGO_ACCESS_TOKEN)
    success_url = request.build_absolute_uri(reverse("payment_return"))
    request_options = mercadopago.config.RequestOptions()
    request_options.custom_headers = {
        "x-idempotency-key": str(payment_attempt.public_reference)
    }
    preference_data = {
        "items": [
            {
                "id": str(item.product_id or item.pk),
                "title": item.title,
                "quantity": item.quantity,
                "unit_price": float(item.unit_price),
                "currency_id": payment_attempt.currency,
            }
            for item in order.items.all()
        ],
        "payer": {"email": order.customer.email},
        "external_reference": str(payment_attempt.public_reference),
        "back_urls": {
            "success": f"{success_url}?provider=mercadopago",
            "pending": f"{success_url}?provider=mercadopago",
            "failure": f"{success_url}?provider=mercadopago",
        },
        "auto_return": "approved",
        "notification_url": request.build_absolute_uri(
            reverse("mercadopago_webhook")
        ),
        "metadata": {
            "payment_reference": str(payment_attempt.public_reference),
            "order_id": order.pk,
        },
    }
    try:
        response = sdk.preference().create(preference_data, request_options)
    except RequestException as error:
        logger.exception(
            "Mercado Pago checkout creation failed for payment %s",
            payment_attempt.pk,
        )
        raise PaymentProviderError(
            "Mercado Pago no pudo iniciar el pago. Intentá nuevamente."
        ) from error
    if response.get("status") not in (200, 201):
        logger.error(
            "Mercado Pago returned status %s for payment %s",
            response.get("status"),
            payment_attempt.pk,
        )
        raise PaymentProviderError(
            "Mercado Pago no pudo iniciar el pago. Intentá nuevamente."
        )
    preference = response.get("response", {})
    checkout_url = preference.get("init_point")
    if not preference.get("id") or not checkout_url:
        raise PaymentProviderError(
            "Mercado Pago devolvió una preferencia de pago incompleta."
        )
    return CheckoutSession(
        provider_id=str(preference["id"]),
        checkout_url=checkout_url,
    )


def _minor_units(amount):
    return int(
        (amount * Decimal("100")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    )


def verify_mercadopago_signature(request):
    secret = settings.MERCADOPAGO_WEBHOOK_SECRET
    signature = request.headers.get("x-signature", "")
    request_id = request.headers.get("x-request-id", "")
    data_id = request.GET.get("data.id", "").lower()
    signature_parts = dict(
        part.split("=", 1)
        for part in signature.split(",")
        if "=" in part
    )
    timestamp = signature_parts.get("ts")
    received_digest = signature_parts.get("v1")
    if not (secret and request_id and data_id and timestamp and received_digest):
        return False
    manifest = f"id:{data_id};request-id:{request_id};ts:{timestamp};"
    expected_digest = hmac.new(
        secret.encode("utf-8"),
        manifest.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected_digest, received_digest)


def process_stripe_event(event):
    event_type = event["type"]
    session = event["data"]["object"]
    event_id = event["id"]
    status_by_event = {
        "checkout.session.async_payment_succeeded": "paid",
        "checkout.session.async_payment_failed": "failed",
        "checkout.session.expired": "cancelled",
    }
    payment_status = status_by_event.get(event_type)
    if event_type == "checkout.session.completed":
        if session.get("payment_status") != "paid":
            return
        payment_status = "paid"
    if not payment_status:
        return

    reference = (session.get("metadata") or {}).get("payment_reference")
    try:
        reference = uuid.UUID(str(reference))
    except (TypeError, ValueError, AttributeError) as error:
        raise PaymentProviderError(
            "El evento de Stripe no contiene una referencia de pago válida."
        ) from error
    with transaction.atomic():
        webhook_event, created = PaymentWebhookEvent.objects.get_or_create(
            provider="stripe",
            event_id=event_id,
        )
        if not created:
            return
        payment = PaymentAttempt.objects.select_for_update().filter(
            provider="stripe",
            provider_checkout_id=session.get("id", ""),
            public_reference=reference,
        ).first()
        if (
            not payment
            or payment.amount != payment.order.total
            or not _stripe_amount_matches(payment, session)
        ):
            raise PaymentProviderError("El evento de Stripe no coincide con el pago.")
        _apply_payment_status(payment, payment_status)


def _stripe_amount_matches(payment, session):
    currency = session.get("currency")
    return (
        isinstance(currency, str)
        and currency.upper() == payment.currency
        and session.get("amount_total") == _minor_units(payment.amount)
    )


def _apply_payment_status(payment, new_status):
    if payment.status == "paid" and new_status != "paid":
        return
    order = StoreOrder.objects.select_for_update().get(pk=payment.order_id)
    payment.status = new_status
    if new_status == "paid":
        payment.paid_at = timezone.now()
    payment.save(update_fields=["status", "paid_at", "updated_at"])
    if order.payment_status == "paid" and new_status != "paid":
        return
    order.payment_status = new_status
    order.save(update_fields=["payment_status"])


def process_mercadopago_payment(payment_data):
    external_reference = payment_data.get("external_reference")
    status = payment_data.get("status")
    status_by_provider = {
        "approved": "paid",
        "rejected": "failed",
        "cancelled": "cancelled",
    }
    payment_status = status_by_provider.get(status)
    if not payment_status:
        return
    try:
        external_reference = uuid.UUID(str(external_reference))
    except (TypeError, ValueError, AttributeError) as error:
        raise PaymentProviderError(
            "La notificación de Mercado Pago no contiene una referencia válida."
        ) from error

    event_id = ":".join(
        [
            str(payment_data.get("id", "")),
            str(status),
            str(payment_data.get("date_last_updated", "")),
        ]
    )
    with transaction.atomic():
        webhook_event, created = PaymentWebhookEvent.objects.get_or_create(
            provider="mercadopago",
            event_id=event_id,
        )
        if not created:
            return
        payment = PaymentAttempt.objects.select_for_update().filter(
            provider="mercadopago",
            public_reference=external_reference,
        ).first()
        if (
            not payment
            or payment.amount != payment.order.total
            or not _mercadopago_amount_matches(payment, payment_data)
        ):
            raise PaymentProviderError(
                "La notificación de Mercado Pago no coincide con el pago."
            )
        payment.provider_payment_id = str(payment_data.get("id", ""))
        payment.save(update_fields=["provider_payment_id"])
        _apply_payment_status(payment, payment_status)


def _mercadopago_amount_matches(payment, payment_data):
    try:
        amount = Decimal(str(payment_data["transaction_amount"]))
    except (KeyError, ArithmeticError, ValueError):
        return False
    currency = payment_data.get("currency_id")
    return (
        isinstance(currency, str)
        and currency.upper() == payment.currency
        and amount == payment.amount
    )
