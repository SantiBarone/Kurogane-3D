import csv
import logging
import uuid
from datetime import timedelta
from decimal import Decimal

import mercadopago
import stripe
from django.conf import settings
from django.contrib import messages
from django.contrib.auth import login as auth_login
from django.contrib.auth.decorators import login_required
from django.contrib.admin.views.decorators import staff_member_required
from django.db import transaction
from django.db.models import Avg, Q, Sum
from django.db.models.functions import TruncMonth
from django.http import HttpResponse, HttpResponseBadRequest, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from requests import RequestException

from .forms import (
    CostForm,
    CustomerRegistrationForm,
    ProductForm,
    QuoteForm,
    SaleForm,
    StoreOrderForm,
    quote_totals,
)
from .models import (
    Cost,
    CustomerProfile,
    PaymentAttempt,
    Product,
    Quote,
    Sale,
    StoreOrder,
    StoreOrderItem,
)
from .payment_services import (
    PaymentConfigurationError,
    PaymentProviderError,
    create_checkout_session,
    payment_provider_is_configured,
    process_mercadopago_payment,
    process_stripe_event,
    verify_mercadopago_signature,
)


ZERO = Decimal("0.00")
logger = logging.getLogger(__name__)


def landing(request):
    products = list(
        Product.objects.filter(published=True, featured=True)[:3]
    )
    if len(products) < 3:
        featured_ids = [product.pk for product in products]
        additional_products = Product.objects.filter(published=True).exclude(
            pk__in=featured_ids
        )[: 3 - len(products)]
        products.extend(additional_products)
    return render(request, "workshop/landing.html", {"featured_products": products})


def catalog(request):
    products = Product.objects.filter(published=True)
    search_query = request.GET.get("q", "").strip()
    category = request.GET.get("category", "")
    material = request.GET.get("material", "")
    sort_mode = request.GET.get("sort", "featured")

    if search_query:
        products = products.filter(
            Q(title__icontains=search_query)
            | Q(description__icontains=search_query)
            | Q(material__icontains=search_query)
            | Q(category__icontains=search_query)
        )
    valid_categories = {value for value, _ in Product.CATEGORY_CHOICES}
    if category in valid_categories:
        products = products.filter(category=category)
    if material:
        products = products.filter(material=material)
    if sort_mode == "price_asc":
        products = products.order_by("price")
    elif sort_mode == "price_desc":
        products = products.order_by("-price")
    elif sort_mode == "newest":
        products = products.order_by("-created_at")
    else:
        products = products.order_by("-featured", "-created_at")

    return render(
        request,
        "workshop/catalog.html",
        {
            "products": products,
            "search_query": search_query,
            "selected_category": category,
            "selected_material": material,
            "sort_mode": sort_mode,
            "categories": Product.CATEGORY_CHOICES,
            "materials": Product.objects.filter(published=True)
            .values_list("material", flat=True)
            .distinct(),
        },
    )


def add_to_cart(request, product_id):
    if request.method == "POST":
        product = get_object_or_404(Product, pk=product_id, published=True)
        cart_items = request.session.get("cart_items", {})
        product_key = str(product.pk)
        try:
            quantity = max(1, min(int(request.POST.get("quantity", 1)), 50))
        except (TypeError, ValueError):
            quantity = 1
        requested_color = request.POST.get("color", "")
        allowed_colors = product.colors or ["Estándar"]
        color = requested_color if requested_color in allowed_colors else allowed_colors[0]
        existing_item = cart_items.get(product_key, {})
        cart_items[product_key] = {
            "quantity": min(existing_item.get("quantity", 0) + quantity, 50),
            "color": color,
        }
        request.session["cart_items"] = cart_items
        messages.success(request, "Producto agregado al carrito.")
    return redirect("catalog")


def cart(request):
    cart_items = request.session.get("cart_items", {})
    products = Product.objects.filter(
        published=True, pk__in=[int(product_id) for product_id in cart_items]
    )
    product_map = {str(product.pk): product for product in products}
    enriched_items = []
    subtotal = ZERO
    for product_id, cart_item in cart_items.items():
        product = product_map.get(product_id)
        if not product:
            continue
        quantity = max(1, min(int(cart_item.get("quantity", 1)), 50))
        item_total = product.price * quantity
        subtotal += item_total
        enriched_items.append(
            {
                "product": product,
                "quantity": quantity,
                "color": cart_item.get("color", "Estándar"),
                "total": item_total,
            }
        )

    checkout_key = request.session.get("checkout_key")
    if not checkout_key:
        checkout_key = str(uuid.uuid4())
        request.session["checkout_key"] = checkout_key
    customer_profile = getattr(request.user, "customer_profile", None)
    if request.user.is_authenticated:
        customer_name = " ".join(
            part for part in [request.user.first_name, request.user.last_name] if part
        )
        customer_contact = (
            customer_profile.phone if customer_profile else request.user.email
        )
    else:
        customer_name = ""
        customer_contact = ""
    order_form = StoreOrderForm(
        initial={
            "checkout_key": checkout_key,
            "customer_name": customer_name,
            "customer_contact": customer_contact,
        }
    )
    if request.method == "POST":
        if "update_quantity" in request.POST:
            product_id = request.POST["update_quantity"]
            try:
                quantity = int(request.POST.get("quantity", 1))
            except (TypeError, ValueError):
                quantity = 1
            if quantity <= 0:
                cart_items.pop(product_id, None)
            elif product_id in cart_items:
                cart_items[product_id]["quantity"] = min(quantity, 50)
            request.session["cart_items"] = cart_items
            return redirect("cart")
        if "remove_item" in request.POST:
            cart_items.pop(request.POST["remove_item"], None)
            request.session["cart_items"] = cart_items
            return redirect("cart")
        if "clear_cart" in request.POST:
            request.session["cart_items"] = {}
            return redirect("cart")
        if "place_order" in request.POST:
            if not request.user.is_authenticated:
                login_url = f"{reverse('customer_login')}?next={reverse('cart')}"
                return redirect(login_url)
            order_form = StoreOrderForm(request.POST)
            if order_form.is_valid() and enriched_items:
                provider = order_form.cleaned_data["payment_provider"]
                if not payment_provider_is_configured(provider):
                    order_form.add_error(
                        "payment_provider",
                        "Este método de pago todavía no está configurado.",
                    )
                else:
                    with transaction.atomic():
                        order, created = StoreOrder.objects.get_or_create(
                            checkout_key=order_form.cleaned_data["checkout_key"],
                            defaults={
                                "customer": request.user,
                                "customer_name": order_form.cleaned_data[
                                    "customer_name"
                                ],
                                "customer_contact": order_form.cleaned_data[
                                    "customer_contact"
                                ],
                                "delivery_method": order_form.cleaned_data[
                                    "delivery_method"
                                ],
                                "notes": order_form.cleaned_data["notes"],
                                "total": subtotal,
                                "total_cost": sum(
                                    (
                                        item["product"].production_cost
                                        * item["quantity"]
                                        for item in enriched_items
                                    ),
                                    ZERO,
                                ),
                                "payment_status": "pending",
                            },
                        )
                        if created:
                            StoreOrderItem.objects.bulk_create(
                                [
                                    StoreOrderItem(
                                        order=order,
                                        product=item["product"],
                                        title=item["product"].title,
                                        material=item["product"].material,
                                        color=item["color"],
                                        quantity=item["quantity"],
                                        unit_price=item["product"].price,
                                        unit_cost=item["product"].production_cost,
                                    )
                                    for item in enriched_items
                                ]
                            )

                    if order.customer_id != request.user.pk:
                        order_form.add_error(
                            None, "No se pudo iniciar el checkout. Recargá la página."
                        )
                    elif order.payment_status == "paid":
                        messages.success(request, "Este pedido ya figura como pagado.")
                        return redirect("customer_orders")
                    else:
                        pending_attempt = order.payment_attempts.filter(
                            status="pending"
                        ).exclude(checkout_url="").first()
                        if pending_attempt:
                            return redirect(pending_attempt.checkout_url)
                        payment_attempt = PaymentAttempt.objects.create(
                            order=order,
                            provider=provider,
                            amount=order.total,
                            currency=settings.PAYMENT_CURRENCY,
                        )
                        order.payment_status = "pending"
                        order.save(update_fields=["payment_status"])
                        try:
                            checkout_session = create_checkout_session(
                                request, order, payment_attempt
                            )
                        except (PaymentConfigurationError, PaymentProviderError) as error:
                            payment_attempt.status = "failed"
                            payment_attempt.save(update_fields=["status", "updated_at"])
                            order.payment_status = "failed"
                            order.save(update_fields=["payment_status"])
                            request.session["checkout_key"] = str(uuid.uuid4())
                            messages.error(request, str(error))
                            return redirect("cart")
                        payment_attempt.provider_checkout_id = (
                            checkout_session.provider_id
                        )
                        payment_attempt.checkout_url = checkout_session.checkout_url
                        payment_attempt.save(
                            update_fields=[
                                "provider_checkout_id",
                                "checkout_url",
                                "updated_at",
                            ]
                        )
                        request.session["cart_items"] = {}
                        request.session.pop("checkout_key", None)
                        return redirect(checkout_session.checkout_url)

    return render(
        request,
        "workshop/cart.html",
        {
            "items": enriched_items,
            "subtotal": subtotal,
            "order_form": order_form,
            "payment_available": any(
                payment_provider_is_configured(provider)
                for provider in ("stripe", "mercadopago")
            ),
        },
    )


def customer_register(request):
    if request.user.is_authenticated:
        return redirect("customer_orders")
    form = CustomerRegistrationForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        with transaction.atomic():
            user = form.save()
        auth_login(request, user)
        messages.success(request, "Tu cuenta se creó correctamente.")
        return redirect("customer_orders")
    return render(request, "workshop/customer_register.html", {"form": form})


@login_required(login_url="customer_login")
def customer_orders(request):
    orders = (
        StoreOrder.objects.filter(customer=request.user)
        .prefetch_related("items", "payment_attempts")
        .order_by("-created_at")
    )
    return render(request, "workshop/customer_orders.html", {"orders": orders})


@login_required(login_url="customer_login")
def payment_return(request):
    provider = request.GET.get("provider", "")
    payment_attempts = PaymentAttempt.objects.filter(
        order__customer=request.user,
        provider=provider,
    )
    if provider == "stripe":
        payment_attempt = get_object_or_404(
            payment_attempts,
            provider_checkout_id=request.GET.get("session_id", ""),
        )
    elif provider == "mercadopago":
        try:
            external_reference = uuid.UUID(
                request.GET.get("external_reference", "")
            )
        except (TypeError, ValueError):
            return HttpResponseBadRequest("Referencia de pago no válida.")
        payment_attempt = get_object_or_404(
            payment_attempts,
            public_reference=external_reference,
        )
    else:
        return HttpResponseBadRequest("Método de pago no válido.")
    return render(
        request,
        "workshop/payment_return.html",
        {"payment_attempt": payment_attempt},
    )


@csrf_exempt
@require_POST
def stripe_webhook(request):
    if not settings.STRIPE_WEBHOOK_SECRET:
        return HttpResponse(status=503)
    try:
        event = stripe.Webhook.construct_event(
            request.body,
            request.headers.get("Stripe-Signature", ""),
            settings.STRIPE_WEBHOOK_SECRET,
        )
    except (ValueError, stripe.SignatureVerificationError):
        logger.warning("Rejected Stripe webhook with invalid signature or payload.")
        return HttpResponseBadRequest("Firma de Stripe no válida.")
    try:
        process_stripe_event(event)
    except PaymentProviderError:
        logger.warning("Rejected Stripe webhook that did not match a payment.")
        return HttpResponseBadRequest("El evento no coincide con el pago.")
    return JsonResponse({"received": True})


@csrf_exempt
@require_POST
def mercadopago_webhook(request):
    if (
        not settings.MERCADOPAGO_ACCESS_TOKEN
        or not settings.MERCADOPAGO_WEBHOOK_SECRET
    ):
        return HttpResponse(status=503)
    if not verify_mercadopago_signature(request):
        logger.warning("Rejected Mercado Pago webhook with invalid signature.")
        return HttpResponseBadRequest("Firma de Mercado Pago no válida.")
    payment_id = request.GET.get("data.id", "")
    sdk = mercadopago.SDK(settings.MERCADOPAGO_ACCESS_TOKEN)
    try:
        response = sdk.payment().get(payment_id)
    except RequestException:
        logger.exception("Mercado Pago payment lookup failed for webhook.")
        return HttpResponse(status=503)
    if response.get("status") != 200:
        logger.error(
            "Mercado Pago payment lookup returned status %s.",
            response.get("status"),
        )
        return HttpResponse(status=503)
    payment_data = response.get("response", {})
    if str(payment_data.get("id", "")) != payment_id:
        logger.warning("Mercado Pago webhook payment id did not match the lookup.")
        return HttpResponseBadRequest("El pago notificado no coincide.")
    try:
        process_mercadopago_payment(payment_data)
    except PaymentProviderError:
        logger.warning("Rejected Mercado Pago webhook that did not match a payment.")
        return HttpResponseBadRequest("La notificación no coincide con el pago.")
    return JsonResponse({"received": True})


@staff_member_required(login_url=settings.LOGIN_URL)
def dashboard(request):
    revenue = Sale.objects.aggregate(total=Sum("price"))["total"] or ZERO
    sales_cost = Sale.objects.aggregate(total=Sum("production_cost"))["total"] or ZERO
    expenses = Cost.objects.aggregate(total=Sum("amount"))["total"] or ZERO
    return render(
        request,
        "workshop/dashboard.html",
        {
            "revenue": revenue,
            "sales_cost": sales_cost,
            "expenses": expenses,
            "net_profit": revenue - sales_cost - expenses,
            "sales_count": Sale.objects.count(),
            "product_count": Product.objects.count(),
            "quote_count": Quote.objects.count(),
            "customer_count": CustomerProfile.objects.count(),
            "paid_order_count": StoreOrder.objects.filter(
                payment_status="paid"
            ).count(),
        },
    )


@staff_member_required(login_url=settings.LOGIN_URL)
def quoter(request):
    if request.method == "POST" and "delete_quote" in request.POST:
        get_object_or_404(Quote, pk=request.POST["delete_quote"]).delete()
        messages.success(request, "Cotización eliminada.")
        return redirect("quoter")
    if request.method == "POST" and "register_quote" in request.POST:
        quote = get_object_or_404(Quote, pk=request.POST["register_quote"])
        Sale.objects.create(
            name=quote.name,
            date=timezone.localdate(),
            price=quote.suggested_price,
            production_cost=quote.total_cost,
            notes="Venta creada desde una cotización guardada.",
        )
        messages.success(request, "La cotización quedó registrada como venta.")
        return redirect("ledger")

    form = QuoteForm(request.POST or None)
    quote_result = None
    if request.method == "POST" and form.is_valid():
        quote_result = quote_totals(form)
        values = form.cleaned_data
        Quote.objects.create(
            name=values["name"],
            material=values["material"],
            weight_grams=values["weight_grams"],
            filament_price_per_kg=values["filament_price_per_kg"],
            waste_percent=values["waste_percent"],
            print_minutes=quote_result["print_minutes"],
            machine_rate_per_hour=values["machine_rate_per_hour"],
            extra_cost=values["extra_cost"],
            failure_percent=values["failure_percent"],
            margin_percent=values["margin_percent"],
            iva_percent=values["iva_percent"],
            commission_percent=values["commission_percent"],
            quantity=values["quantity"],
            total_cost=quote_result["total_cost"],
            suggested_price=quote_result["suggested_price"],
        )
        messages.success(request, "Cotización calculada y guardada.")
    quotes = Quote.objects.all()[:20]
    return render(
        request,
        "workshop/quoter.html",
        {"form": form, "quote_result": quote_result, "quotes": quotes},
    )


@staff_member_required(login_url=settings.LOGIN_URL)
def ledger(request):
    editing_sale = None
    editing_cost = None
    if request.method == "GET":
        if request.GET.get("edit_sale"):
            editing_sale = get_object_or_404(Sale, pk=request.GET["edit_sale"])
        if request.GET.get("edit_cost"):
            editing_cost = get_object_or_404(Cost, pk=request.GET["edit_cost"])
    sale_form = SaleForm(instance=editing_sale, prefix="sale")
    cost_form = CostForm(instance=editing_cost, prefix="cost")

    if request.method == "POST":
        if "sale_submit" in request.POST:
            sale_id = request.POST.get("sale_id")
            editing_sale = get_object_or_404(Sale, pk=sale_id) if sale_id else None
            sale_form = SaleForm(
                request.POST, instance=editing_sale, prefix="sale"
            )
            if sale_form.is_valid():
                sale_form.save()
                messages.success(request, "Venta actualizada." if editing_sale else "Venta registrada.")
                return redirect("ledger")
        elif "cost_submit" in request.POST:
            cost_id = request.POST.get("cost_id")
            editing_cost = get_object_or_404(Cost, pk=cost_id) if cost_id else None
            cost_form = CostForm(
                request.POST, instance=editing_cost, prefix="cost"
            )
            if cost_form.is_valid():
                cost_form.save()
                messages.success(request, "Costo actualizado." if editing_cost else "Costo registrado.")
                return redirect("ledger")
        elif "delete_sale" in request.POST:
            get_object_or_404(Sale, pk=request.POST["delete_sale"]).delete()
            messages.success(request, "Venta eliminada.")
            return redirect("ledger")
        elif "delete_cost" in request.POST:
            get_object_or_404(Cost, pk=request.POST["delete_cost"]).delete()
            messages.success(request, "Costo eliminado.")
            return redirect("ledger")

    search_query = request.GET.get("q", "").strip()
    filter_type = request.GET.get("type", "all")
    period = request.GET.get("period", "all")
    sales = Sale.objects.all()
    costs = Cost.objects.all()
    if filter_type == "sales":
        costs = costs.none()
    elif filter_type == "costs":
        sales = sales.none()
    if search_query:
        sales = sales.filter(
            Q(name__icontains=search_query) | Q(notes__icontains=search_query)
        )
        costs = costs.filter(
            Q(name__icontains=search_query)
            | Q(notes__icontains=search_query)
            | Q(category__icontains=search_query)
        )
    today = timezone.localdate()
    if period == "month":
        sales = sales.filter(date__year=today.year, date__month=today.month)
        costs = costs.filter(date__year=today.year, date__month=today.month)
    elif period == "30d":
        start_date = today - timedelta(days=30)
        sales = sales.filter(date__gte=start_date)
        costs = costs.filter(date__gte=start_date)

    if request.GET.get("export") == "csv":
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="kurogane-cuentas.csv"'
        response.write("\ufeff")
        writer = csv.writer(response)
        writer.writerow(["Tipo", "Fecha", "Nombre", "Categoría", "Monto", "Notas"])
        for sale in sales:
            writer.writerow(
                ["Venta", sale.date, sale.name, "", sale.price, sale.notes]
            )
        for cost in costs:
            writer.writerow(
                ["Costo", cost.date, cost.name, cost.category, cost.amount, cost.notes]
            )
        return response

    return render(
        request,
        "workshop/ledger.html",
        {
            "sale_form": sale_form,
            "cost_form": cost_form,
            "sales": sales[:50],
            "costs": costs[:50],
            "editing_sale": editing_sale,
            "editing_cost": editing_cost,
            "search_query": search_query,
            "filter_type": filter_type,
            "period": period,
        },
    )


@staff_member_required(login_url=settings.LOGIN_URL)
def publications(request):
    editing_product = None
    if request.method == "POST":
        if "mark_order_registered" in request.POST:
            with transaction.atomic():
                order = get_object_or_404(
                    StoreOrder.objects.select_for_update(),
                    pk=request.POST["mark_order_registered"],
                )
                if order.status != "Registrado en cuentas":
                    if order.payment_status not in ("paid", "not_required"):
                        messages.error(
                            request,
                            "Sólo se pueden registrar como venta los pedidos pagados.",
                        )
                        return redirect("publications")
                    Sale.objects.create(
                        name=f"Pedido #{order.pk} · {order.customer_name}",
                        date=timezone.localdate(),
                        price=order.total,
                        production_cost=order.total_cost,
                        notes=f"Pedido de tienda. Contacto: {order.customer_contact}",
                    )
                    order.status = "Registrado en cuentas"
                    order.save(update_fields=["status"])
                    messages.success(request, "El pedido quedó registrado como venta.")
            return redirect("publications")
        if "delete_order" in request.POST:
            get_object_or_404(StoreOrder, pk=request.POST["delete_order"]).delete()
            messages.success(request, "Pedido eliminado.")
            return redirect("publications")

        product_id = request.POST.get("product_id")
        editing_product = (
            get_object_or_404(Product, pk=product_id) if product_id else None
        )
        product_form = ProductForm(request.POST, instance=editing_product)
        if product_form.is_valid():
            product_form.save()
            messages.success(request, "Publicación guardada.")
            return redirect("publications")
        return render(
            request,
            "workshop/publications.html",
            {
                "form": product_form,
                "products": Product.objects.all(),
                "orders": StoreOrder.objects.prefetch_related("items"),
                "editing_product": editing_product,
            },
        )

    edit_id = request.GET.get("edit")
    if edit_id:
        editing_product = get_object_or_404(Product, pk=edit_id)
    product_form = ProductForm(instance=editing_product)
    if editing_product:
        product_form.fields["colors"].initial = ", ".join(editing_product.colors)
    return render(
        request,
        "workshop/publications.html",
        {
            "form": product_form,
            "products": Product.objects.all(),
            "orders": StoreOrder.objects.prefetch_related("items"),
            "editing_product": editing_product,
        },
    )


@staff_member_required(login_url=settings.LOGIN_URL)
def delete_publication(request, product_id):
    if request.method == "POST":
        get_object_or_404(Product, pk=product_id).delete()
        messages.success(request, "Publicación eliminada.")
    return redirect("publications")


@staff_member_required(login_url=settings.LOGIN_URL)
def analytics(request):
    revenue = Sale.objects.aggregate(total=Sum("price"))["total"] or ZERO
    operating_costs = Cost.objects.aggregate(total=Sum("amount"))["total"] or ZERO
    production_costs = (
        Sale.objects.aggregate(total=Sum("production_cost"))["total"] or ZERO
    )
    sale_average = Sale.objects.aggregate(average=Avg("price"))["average"] or ZERO
    total_costs = operating_costs + production_costs
    chart_start = timezone.localdate() - timedelta(days=180)
    monthly_data = {}
    monthly_sales = (
        Sale.objects.filter(date__gte=chart_start)
        .annotate(month=TruncMonth("date"))
        .values("month")
        .annotate(
            revenue=Sum("price"),
            production_costs=Sum("production_cost"),
        )
        .order_by("month")
    )
    monthly_expenses = (
        Cost.objects.filter(date__gte=chart_start)
        .annotate(month=TruncMonth("date"))
        .values("month")
        .annotate(total=Sum("amount"))
        .order_by("month")
    )
    for row in monthly_sales:
        month_key = row["month"].strftime("%Y-%m")
        monthly_data[month_key] = {
            "label": row["month"].strftime("%b %Y"),
            "revenue": row["revenue"] or ZERO,
            "costs": row["production_costs"] or ZERO,
        }
    for row in monthly_expenses:
        month_key = row["month"].strftime("%Y-%m")
        month_data = monthly_data.setdefault(
            month_key,
            {
                "label": row["month"].strftime("%b %Y"),
                "revenue": ZERO,
                "costs": ZERO,
            },
        )
        month_data["costs"] += row["total"] or ZERO
    monthly_comparison = [
        monthly_data[key] for key in sorted(monthly_data)
    ]
    max_chart_value = max(
        (max(row["revenue"], row["costs"]) for row in monthly_comparison),
        default=ZERO,
    )
    for row in monthly_comparison:
        row["revenue_ratio"] = (
            int(row["revenue"] / max_chart_value * 100)
            if max_chart_value
            else 0
        )
        row["cost_ratio"] = (
            int(row["costs"] / max_chart_value * 100)
            if max_chart_value
            else 0
        )
    return render(
        request,
        "workshop/analytics.html",
        {
            "revenue": revenue,
            "operating_costs": operating_costs,
            "production_costs": production_costs,
            "total_costs": total_costs,
            "net_profit": revenue - total_costs,
            "average_sale": sale_average,
            "customer_count": CustomerProfile.objects.count(),
            "paid_order_count": StoreOrder.objects.filter(
                payment_status="paid"
            ).count(),
            "pending_order_count": StoreOrder.objects.filter(
                payment_status="pending"
            ).count(),
            "paid_order_revenue": StoreOrder.objects.filter(
                payment_status="paid"
            ).aggregate(total=Sum("total"))["total"]
            or ZERO,
            "sales": Sale.objects.all()[:10],
            "costs": Cost.objects.all()[:10],
            "monthly_comparison": monthly_comparison,
            "top_sales": Sale.objects.values("name")
            .annotate(total=Sum("price"))
            .order_by("-total")[:5],
            "costs_by_category": Cost.objects.values("category").annotate(
                total=Sum("amount")
            ).order_by("-total"),
        },
    )
