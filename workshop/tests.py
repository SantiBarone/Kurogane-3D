import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import RequestFactory, TestCase, override_settings
from django.urls import reverse

from .models import (
    CustomerProfile,
    PaymentAttempt,
    PaymentWebhookEvent,
    Product,
    Quote,
    Sale,
    StoreOrder,
    StoreOrderItem,
)
from .payment_services import (
    CheckoutSession,
    create_checkout_session,
    process_stripe_event,
)


class PublicSiteTests(TestCase):
    def setUp(self):
        call_command("seed_products", verbosity=0)

    def test_landing_shows_three_featured_products_without_prices(self):
        response = self.client.get(reverse("landing"))
        content = response.content.decode()

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Ideas que toman forma.")
        self.assertContains(response, "Desarrollado por", html=False)
        self.assertContains(response, "BaronDev", html=False)
        self.assertEqual(content.count('data-carousel-slide'), 3)
        for price in ("24.500", "16.800", "38.900"):
            self.assertNotIn(price, content)

    def test_landing_does_not_link_to_private_dashboard(self):
        response = self.client.get(reverse("landing"))

        self.assertNotContains(response, settings.DASHBOARD_PATH)

    def test_private_dashboard_redirects_to_hidden_login(self):
        response = self.client.get(reverse("dashboard"))

        self.assertEqual(response.status_code, 302)
        self.assertTrue(
            response["Location"].startswith(
                f"/{settings.DASHBOARD_PATH}/ingresar/"
            )
        )


class PrivateDashboardTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="workshop",
            password="test-pass-12345",
            is_staff=True,
        )
        self.client.force_login(self.user)

    def test_staff_user_can_open_dashboard_sections(self):
        for route_name in ("dashboard", "quoter", "ledger", "publications", "analytics"):
            with self.subTest(route_name=route_name):
                response = self.client.get(reverse(route_name))
                self.assertEqual(response.status_code, 200)

    def test_dashboard_and_analytics_include_customer_payment_metrics(self):
        CustomerProfile.objects.create(user=self.user, phone="555-0100")
        StoreOrder.objects.create(
            customer=self.user,
            customer_name="Cliente de prueba",
            customer_contact=self.user.email or "staff@example.com",
            delivery_method="Retiro en taller",
            total=Decimal("1000.00"),
            total_cost=Decimal("350.00"),
            payment_status="paid",
        )

        dashboard_response = self.client.get(reverse("dashboard"))
        analytics_response = self.client.get(reverse("analytics"))

        self.assertContains(dashboard_response, "Clientes registrados")
        self.assertContains(dashboard_response, "Pedidos pagados")
        self.assertContains(analytics_response, "Ventas de tienda pagadas")
        self.assertContains(analytics_response, "$ 1.000")

    def test_authenticated_non_staff_user_cannot_open_dashboard(self):
        non_staff_user = get_user_model().objects.create_user(
            username="visitor",
            password="test-pass-12345",
        )
        self.client.force_login(non_staff_user)

        response = self.client.get(reverse("dashboard"))

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response["Location"].startswith(settings.LOGIN_URL))

    def test_quote_calculation_is_saved(self):
        response = self.client.post(
            reverse("quoter"),
            {
                "name": "Pieza de prueba",
                "material": "PLA",
                "weight_grams": "100",
                "filament_price_per_kg": "1000",
                "waste_percent": "0",
                "print_hours": "1",
                "print_minutes_only": "0",
                "machine_rate_per_hour": "60",
                "extra_cost": "0",
                "failure_percent": "0",
                "margin_percent": "100",
                "iva_percent": "21",
                "commission_percent": "0",
                "quantity": "1",
            },
        )

        quote = Quote.objects.get(name="Pieza de prueba")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(quote.total_cost, Decimal("160.00"))
        self.assertEqual(quote.suggested_price, Decimal("387.20"))

    def test_product_colors_are_normalized_to_a_list(self):
        response = self.client.post(
            reverse("publications"),
            {
                "title": "Soporte de prueba",
                "description": "Un producto de prueba.",
                "category": "Accesorios",
                "material": "PLA",
                "price": "2500",
                "production_cost": "800",
                "weight_grams": "50",
                "print_minutes": "90",
                "lead_time": "24 hs",
                "availability": "En stock",
                "colors": "Azul, Violeta",
                "image_url": "",
                "badge": "",
                "published": "on",
                "featured": "on",
            },
        )

        product = Product.objects.get(title="Soporte de prueba")
        self.assertEqual(response.status_code, 302)
        self.assertEqual(product.colors, ["Azul", "Violeta"])

    def test_store_order_is_registered_once_as_a_sale(self):
        order = StoreOrder.objects.create(
            customer_name="Cliente",
            customer_contact="cliente@example.com",
            delivery_method="Retiro en taller",
            total=Decimal("1000.00"),
            total_cost=Decimal("350.00"),
        )
        StoreOrderItem.objects.create(
            order=order,
            title="Pieza de prueba",
            material="PLA",
            color="Azul",
            quantity=1,
            unit_price=Decimal("1000.00"),
            unit_cost=Decimal("350.00"),
        )

        response = self.client.post(
            reverse("publications"), {"mark_order_registered": order.pk}
        )

        order.refresh_from_db()
        self.assertEqual(response.status_code, 302)
        self.assertEqual(order.status, "Registrado en cuentas")
        self.assertEqual(Sale.objects.filter(price=Decimal("1000.00")).count(), 1)

        self.client.post(
            reverse("publications"), {"mark_order_registered": order.pk}
        )
        self.assertEqual(Sale.objects.filter(price=Decimal("1000.00")).count(), 1)

    def test_unpaid_order_cannot_be_registered_as_a_sale(self):
        order = StoreOrder.objects.create(
            customer_name="Cliente pendiente",
            customer_contact="cliente@example.com",
            delivery_method="Retiro en taller",
            total=Decimal("1000.00"),
            total_cost=Decimal("350.00"),
            payment_status="pending",
        )

        self.client.post(
            reverse("publications"), {"mark_order_registered": order.pk}
        )

        order.refresh_from_db()
        self.assertEqual(order.status, "Pendiente")
        self.assertFalse(Sale.objects.exists())


class StoreOrderTests(TestCase):
    def setUp(self):
        call_command("seed_products", verbosity=0)
        self.product = Product.objects.get(slug="soporte-katana-auriculares")
        self.user = get_user_model().objects.create_user(
            username="cliente@example.com",
            email="cliente@example.com",
            password="Test-user!2026",
        )

    def test_checkout_requires_customer_login(self):
        add_response = self.client.post(
            reverse("add_to_cart", args=[self.product.pk]),
            {"quantity": "2", "color": self.product.colors[0]},
        )
        self.assertEqual(add_response.status_code, 302)
        self.assertIn(str(self.product.pk), self.client.session.get("cart_items", {}))

        response = self.client.post(
            reverse("cart"),
            {
                "place_order": "1",
                "checkout_key": "aa3d6c6d-9891-4e15-8a15-c086640b9930",
                "customer_name": "Taller de prueba",
                "customer_contact": "cliente@example.com",
                "delivery_method": "Retiro en taller",
                "payment_provider": "stripe",
                "notes": "",
            },
        )

        self.assertEqual(
            response["Location"],
            f"{reverse('customer_login')}?next={reverse('cart')}",
        )
        self.assertFalse(StoreOrder.objects.exists())
        self.assertIn(str(self.product.pk), self.client.session.get("cart_items", {}))

    @override_settings(
        STRIPE_SECRET_KEY="sk_test_example",
        STRIPE_WEBHOOK_SECRET="whsec_example",
    )
    @patch(
        "workshop.views.create_checkout_session",
        return_value=CheckoutSession(
            provider_id="cs_test_123",
            checkout_url="https://checkout.stripe.test/session",
        ),
    )
    def test_authenticated_checkout_creates_pending_order_and_payment(
        self, create_checkout
    ):
        self.client.force_login(self.user)
        self.client.post(
            reverse("add_to_cart", args=[self.product.pk]),
            {"quantity": "2", "color": self.product.colors[0]},
        )
        self.client.get(reverse("cart"))
        checkout_key = self.client.session["checkout_key"]

        response = self.client.post(
            reverse("cart"),
            {
                "place_order": "1",
                "checkout_key": checkout_key,
                "customer_name": "Taller de prueba",
                "customer_contact": "cliente@example.com",
                "delivery_method": "Retiro en taller",
                "payment_provider": "stripe",
                "notes": "",
            },
        )

        order = StoreOrder.objects.get(customer_name="Taller de prueba")
        payment = PaymentAttempt.objects.get(order=order)
        self.assertRedirects(
            response,
            "https://checkout.stripe.test/session",
            fetch_redirect_response=False,
        )
        self.assertEqual(order.total, Decimal("49000.00"))
        self.assertEqual(order.total_cost, Decimal("15600.00"))
        self.assertEqual(order.items.count(), 1)
        self.assertEqual(order.customer, self.user)
        self.assertEqual(order.payment_status, "pending")
        self.assertEqual(payment.status, "pending")
        self.assertEqual(payment.provider_checkout_id, "cs_test_123")
        self.assertTrue(create_checkout.called)
        self.assertEqual(self.client.session.get("cart_items"), {})

    def test_checkout_without_payment_credentials_is_not_accepted(self):
        self.client.force_login(self.user)
        self.client.post(
            reverse("add_to_cart", args=[self.product.pk]),
            {"quantity": "1", "color": self.product.colors[0]},
        )
        self.client.get(reverse("cart"))

        with override_settings(
            STRIPE_SECRET_KEY="",
            STRIPE_WEBHOOK_SECRET="",
            MERCADOPAGO_ACCESS_TOKEN="",
            MERCADOPAGO_WEBHOOK_SECRET="",
        ):
            response = self.client.post(
                reverse("cart"),
                {
                    "place_order": "1",
                    "checkout_key": self.client.session["checkout_key"],
                    "customer_name": "Cliente",
                    "customer_contact": "cliente@example.com",
                    "delivery_method": "Retiro en taller",
                    "payment_provider": "stripe",
                    "notes": "",
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(StoreOrder.objects.exists())
        self.assertContains(response, "todavía no está configurado")

    def test_customer_can_only_see_own_orders(self):
        other_user = get_user_model().objects.create_user(
            username="otro@example.com",
            email="otro@example.com",
            password="Test-user!2026",
        )
        own_order = StoreOrder.objects.create(
            customer=self.user,
            customer_name="Mi pedido",
            customer_contact=self.user.email,
            delivery_method="Retiro en taller",
            total=Decimal("1000.00"),
            total_cost=Decimal("350.00"),
        )
        StoreOrder.objects.create(
            customer=other_user,
            customer_name="Pedido ajeno",
            customer_contact=other_user.email,
            delivery_method="Retiro en taller",
            total=Decimal("2000.00"),
            total_cost=Decimal("700.00"),
        )
        self.client.force_login(self.user)

        response = self.client.get(reverse("customer_orders"))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, f"Pedido #{own_order.pk}")
        self.assertNotContains(response, "Pedido ajeno")

    def test_registration_creates_customer_profile_and_logs_in(self):
        response = self.client.post(
            reverse("customer_register"),
            {
                "email": "nuevo@example.com",
                "first_name": "Ana",
                "last_name": "Cliente",
                "phone": "+5491112345678",
                "password": "Strong-password!2026",
                "password_confirmation": "Strong-password!2026",
            },
        )

        user = get_user_model().objects.get(email="nuevo@example.com")
        self.assertRedirects(
            response,
            reverse("customer_orders"),
            fetch_redirect_response=False,
        )
        self.assertTrue(user.customer_profile)
        self.assertTrue(
            self.client.session.get("_auth_user_id"),
        )
        self.assertEqual(CustomerProfile.objects.count(), 1)

    def test_customer_can_log_in_with_email_address(self):
        response = self.client.post(
            reverse("customer_login"),
            {
                "username": "CLIENTE@EXAMPLE.COM",
                "password": "Test-user!2026",
            },
        )

        self.assertRedirects(
            response,
            reverse("customer_orders"),
            fetch_redirect_response=False,
        )
        self.assertEqual(
            self.client.session.get("_auth_user_id"),
            str(self.user.pk),
        )


class PaymentWebhookTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="comprador@example.com",
            email="comprador@example.com",
            password="Test-user!2026",
        )
        self.order = StoreOrder.objects.create(
            customer=self.user,
            customer_name="Comprador",
            customer_contact=self.user.email,
            delivery_method="Retiro en taller",
            total=Decimal("24500.00"),
            total_cost=Decimal("7000.00"),
            payment_status="pending",
        )
        StoreOrderItem.objects.create(
            order=self.order,
            title="Soporte de prueba",
            material="PLA",
            color="Azul",
            quantity=1,
            unit_price=Decimal("24500.00"),
            unit_cost=Decimal("7000.00"),
        )
        self.payment = PaymentAttempt.objects.create(
            order=self.order,
            provider="stripe",
            provider_checkout_id="cs_test_order",
            amount=self.order.total,
            currency="ARS",
        )

    @override_settings(
        STRIPE_SECRET_KEY="sk_test_example",
        STRIPE_WEBHOOK_SECRET="whsec_example",
    )
    @patch("workshop.payment_services.stripe.checkout.Session.create")
    def test_stripe_checkout_uses_server_price_and_idempotency_key(
        self, create_session
    ):
        from types import SimpleNamespace

        create_session.return_value = SimpleNamespace(
            id="cs_test_new",
            url="https://checkout.stripe.test/session",
        )
        request = RequestFactory().get("/")

        checkout = create_checkout_session(request, self.order, self.payment)

        self.assertEqual(checkout.provider_id, "cs_test_new")
        self.assertEqual(checkout.checkout_url, "https://checkout.stripe.test/session")
        create_session.assert_called_once()
        call_kwargs = create_session.call_args.kwargs
        self.assertEqual(call_kwargs["line_items"][0]["price_data"]["unit_amount"], 2450000)
        self.assertEqual(
            call_kwargs["idempotency_key"],
            str(self.payment.public_reference),
        )
        self.assertEqual(call_kwargs["api_key"], "sk_test_example")

    @override_settings(
        MERCADOPAGO_ACCESS_TOKEN="TEST-example",
        MERCADOPAGO_WEBHOOK_SECRET="mp_webhook_secret",
    )
    @patch("workshop.payment_services.mercadopago.SDK")
    def test_mercadopago_checkout_uses_server_price_and_idempotency_key(
        self, sdk_factory
    ):
        self.payment.provider = "mercadopago"
        self.payment.save(update_fields=["provider"])
        sdk = sdk_factory.return_value
        sdk.preference.return_value.create.return_value = {
            "status": 201,
            "response": {
                "id": "preference-123",
                "init_point": "https://mercadopago.test/checkout",
            },
        }
        request = RequestFactory().get("/")

        checkout = create_checkout_session(request, self.order, self.payment)

        self.assertEqual(checkout.provider_id, "preference-123")
        self.assertEqual(
            checkout.checkout_url,
            "https://mercadopago.test/checkout",
        )
        preference_data, request_options = sdk.preference.return_value.create.call_args.args
        self.assertEqual(preference_data["items"][0]["unit_price"], 24500.0)
        self.assertEqual(
            preference_data["external_reference"],
            str(self.payment.public_reference),
        )
        self.assertEqual(
            request_options.custom_headers["x-idempotency-key"],
            str(self.payment.public_reference),
        )

    def stripe_event(self, event_id="evt_test_1", amount_total=2450000):
        return {
            "id": event_id,
            "type": "checkout.session.completed",
            "data": {
                "object": {
                    "id": self.payment.provider_checkout_id,
                    "payment_status": "paid",
                    "currency": "ars",
                    "amount_total": amount_total,
                    "metadata": {
                        "payment_reference": str(self.payment.public_reference),
                    },
                }
            },
        }

    @override_settings(STRIPE_WEBHOOK_SECRET="whsec_example")
    @patch("workshop.views.stripe.Webhook.construct_event")
    def test_signed_stripe_webhook_marks_payment_paid_idempotently(
        self, construct_event
    ):
        construct_event.return_value = self.stripe_event()
        payload = json.dumps({"type": "checkout.session.completed"})

        first_response = self.client.post(
            reverse("stripe_webhook"),
            data=payload,
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="signature",
        )
        second_response = self.client.post(
            reverse("stripe_webhook"),
            data=payload,
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="signature",
        )

        self.payment.refresh_from_db()
        self.order.refresh_from_db()
        self.assertEqual(first_response.status_code, 200)
        self.assertEqual(second_response.status_code, 200)
        self.assertEqual(self.payment.status, "paid")
        self.assertEqual(self.order.payment_status, "paid")
        self.assertEqual(PaymentWebhookEvent.objects.count(), 1)

    @override_settings(STRIPE_WEBHOOK_SECRET="whsec_example")
    @patch(
        "workshop.views.stripe.Webhook.construct_event",
        side_effect=ValueError("Invalid signature"),
    )
    def test_invalid_stripe_signature_does_not_change_payment(self, _construct_event):
        response = self.client.post(
            reverse("stripe_webhook"),
            data="{}",
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="invalid",
        )

        self.payment.refresh_from_db()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.payment.status, "pending")
        self.assertEqual(PaymentWebhookEvent.objects.count(), 0)

    @override_settings(STRIPE_WEBHOOK_SECRET="whsec_example")
    @patch("workshop.views.stripe.Webhook.construct_event")
    def test_stripe_webhook_rejects_mismatched_amount(self, construct_event):
        construct_event.return_value = self.stripe_event(amount_total=100)

        response = self.client.post(
            reverse("stripe_webhook"),
            data="{}",
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="signature",
        )

        self.payment.refresh_from_db()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.payment.status, "pending")
        self.assertEqual(PaymentWebhookEvent.objects.count(), 0)

    def test_payment_return_does_not_confirm_payment(self):
        self.client.force_login(self.user)

        response = self.client.get(
            reverse("payment_return"),
            {"provider": "stripe", "session_id": self.payment.provider_checkout_id},
        )

        self.payment.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "no confirma el pago")
        self.assertEqual(self.payment.status, "pending")

    def test_failed_attempt_cannot_overwrite_another_paid_attempt(self):
        process_stripe_event(self.stripe_event("evt_paid_first"))
        second_payment = PaymentAttempt.objects.create(
            order=self.order,
            provider="stripe",
            provider_checkout_id="cs_test_second",
            amount=self.order.total,
            currency="ARS",
        )
        failed_event = {
            "id": "evt_failed_second",
            "type": "checkout.session.async_payment_failed",
            "data": {
                "object": {
                    "id": second_payment.provider_checkout_id,
                    "currency": "ars",
                    "amount_total": 2450000,
                    "metadata": {
                        "payment_reference": str(second_payment.public_reference),
                    },
                }
            },
        }

        process_stripe_event(failed_event)

        self.order.refresh_from_db()
        second_payment.refresh_from_db()
        self.assertEqual(self.order.payment_status, "paid")
        self.assertEqual(second_payment.status, "failed")

    @override_settings(
        MERCADOPAGO_ACCESS_TOKEN="TEST-example",
        MERCADOPAGO_WEBHOOK_SECRET="mp_webhook_secret",
    )
    @patch("workshop.views.mercadopago.SDK")
    def test_mercadopago_webhook_verifies_signature_and_payment(
        self, sdk_factory
    ):
        self.payment.provider = "mercadopago"
        self.payment.save(update_fields=["provider"])
        payment_data = {
            "id": "mp-payment-1",
            "external_reference": str(self.payment.public_reference),
            "status": "approved",
            "transaction_amount": "24500.00",
            "currency_id": "ARS",
            "date_last_updated": "2025-01-02T03:04:05.000-04:00",
        }
        sdk_factory.return_value.payment.return_value.get.return_value = {
            "status": 200,
            "response": payment_data,
        }
        request_id = "request-123"
        timestamp = "1700000000"
        data_id = payment_data["id"].lower()
        manifest = f"id:{data_id};request-id:{request_id};ts:{timestamp};"
        signature = hmac.new(
            b"mp_webhook_secret",
            manifest.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

        response = self.client.post(
            f"{reverse('mercadopago_webhook')}?data.id={data_id}",
            data="{}",
            content_type="application/json",
            HTTP_X_REQUEST_ID=request_id,
            HTTP_X_SIGNATURE=f"ts={timestamp},v1={signature}",
        )

        self.payment.refresh_from_db()
        self.order.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.payment.status, "paid")
        self.assertEqual(self.payment.provider_payment_id, "mp-payment-1")
        self.assertEqual(self.order.payment_status, "paid")
        self.assertEqual(PaymentWebhookEvent.objects.count(), 1)
