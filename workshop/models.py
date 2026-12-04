import uuid

from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Product(models.Model):
    CATEGORY_CHOICES = [
        ("Decoración", "Decoración"),
        ("Gaming & Setup", "Gaming & Setup"),
        ("Accesorios", "Accesorios"),
        ("Repuestos", "Repuestos"),
        ("Figuras", "Figuras"),
        ("Personalizado", "Personalizado"),
    ]
    AVAILABILITY_CHOICES = [
        ("En stock", "En stock"),
        ("A pedido", "A pedido"),
        ("Edición limitada", "Edición limitada"),
    ]

    title = models.CharField(max_length=160)
    slug = models.SlugField(max_length=180, unique=True, blank=True)
    description = models.TextField()
    category = models.CharField(max_length=40, choices=CATEGORY_CHOICES)
    material = models.CharField(max_length=40)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    production_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    weight_grams = models.PositiveIntegerField(default=0)
    print_minutes = models.PositiveIntegerField(default=0)
    lead_time = models.CharField(max_length=80, blank=True)
    availability = models.CharField(
        max_length=30, choices=AVAILABILITY_CHOICES, default="A pedido"
    )
    colors = models.JSONField(default=list, blank=True)
    image_url = models.URLField(blank=True)
    badge = models.CharField(max_length=40, blank=True)
    published = models.BooleanField(default=False)
    featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-featured", "-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title) or uuid.uuid4().hex[:8]
            self.slug = base_slug
            suffix = 2
            while Product.objects.filter(slug=self.slug).exclude(pk=self.pk).exists():
                self.slug = f"{base_slug}-{suffix}"
                suffix += 1
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class Quote(models.Model):
    name = models.CharField(max_length=160)
    material = models.CharField(max_length=40)
    weight_grams = models.DecimalField(max_digits=10, decimal_places=2)
    filament_price_per_kg = models.DecimalField(max_digits=12, decimal_places=2)
    waste_percent = models.DecimalField(max_digits=5, decimal_places=2, default=5)
    print_minutes = models.PositiveIntegerField()
    machine_rate_per_hour = models.DecimalField(max_digits=12, decimal_places=2)
    extra_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    failure_percent = models.DecimalField(max_digits=5, decimal_places=2, default=5)
    margin_percent = models.DecimalField(max_digits=5, decimal_places=2, default=100)
    iva_percent = models.DecimalField(max_digits=5, decimal_places=2, default=21)
    commission_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    quantity = models.PositiveIntegerField(default=1)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2)
    suggested_price = models.DecimalField(max_digits=12, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name


class Sale(models.Model):
    name = models.CharField(max_length=160)
    date = models.DateField()
    price = models.DecimalField(max_digits=12, decimal_places=2)
    iva_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    iva_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    production_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-created_at"]

    def __str__(self):
        return self.name


class Cost(models.Model):
    CATEGORY_CHOICES = [
        ("Filamento", "Filamento"),
        ("Electricidad", "Electricidad"),
        ("Repuestos", "Repuestos"),
        ("Insumos", "Insumos"),
        ("Otros", "Otros"),
    ]

    name = models.CharField(max_length=160)
    date = models.DateField()
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-created_at"]

    def __str__(self):
        return self.name


class StoreOrder(models.Model):
    DELIVERY_CHOICES = [
        ("Retiro en taller", "Retiro en taller"),
        ("Envío a domicilio", "Envío a domicilio"),
    ]
    STATUS_CHOICES = [
        ("Pendiente", "Pendiente"),
        ("Registrado en cuentas", "Registrado en cuentas"),
    ]
    PAYMENT_STATUS_CHOICES = [
        ("not_required", "Sin pago en línea"),
        ("pending", "Pago pendiente"),
        ("paid", "Pagado"),
        ("failed", "Pago rechazado"),
        ("cancelled", "Pago cancelado"),
        ("refunded", "Reembolsado"),
    ]

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="store_orders",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    checkout_key = models.UUIDField(null=True, blank=True, unique=True)
    customer_name = models.CharField(max_length=120)
    customer_contact = models.CharField(max_length=120)
    delivery_method = models.CharField(max_length=30, choices=DELIVERY_CHOICES)
    notes = models.CharField(max_length=300, blank=True)
    total = models.DecimalField(max_digits=12, decimal_places=2)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(
        max_length=30, choices=STATUS_CHOICES, default="Pendiente"
    )
    payment_status = models.CharField(
        max_length=20, choices=PAYMENT_STATUS_CHOICES, default="not_required"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Pedido {self.pk} · {self.customer_name}"


class StoreOrderItem(models.Model):
    order = models.ForeignKey(
        StoreOrder, related_name="items", on_delete=models.CASCADE
    )
    product = models.ForeignKey(
        Product, related_name="order_items", null=True, on_delete=models.SET_NULL
    )
    title = models.CharField(max_length=160)
    material = models.CharField(max_length=40)
    color = models.CharField(max_length=60)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.quantity} × {self.title}"


class CustomerProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        related_name="customer_profile",
        on_delete=models.CASCADE,
    )
    phone = models.CharField(max_length=40)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.email or self.user.get_username()


class PaymentAttempt(models.Model):
    PROVIDER_CHOICES = [
        ("mercadopago", "Mercado Pago"),
        ("stripe", "Stripe"),
    ]
    STATUS_CHOICES = [
        ("pending", "Pendiente"),
        ("paid", "Pagado"),
        ("failed", "Rechazado"),
        ("cancelled", "Cancelado"),
    ]

    order = models.ForeignKey(
        StoreOrder, related_name="payment_attempts", on_delete=models.CASCADE
    )
    provider = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    public_reference = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    provider_checkout_id = models.CharField(max_length=200, blank=True)
    provider_payment_id = models.CharField(max_length=200, blank=True)
    checkout_url = models.URLField(blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default="ARS")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.provider} · pedido {self.order_id} · {self.status}"


class PaymentWebhookEvent(models.Model):
    PROVIDER_CHOICES = PaymentAttempt.PROVIDER_CHOICES

    provider = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    event_id = models.CharField(max_length=255)
    received_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "event_id"],
                name="unique_payment_webhook_event",
            )
        ]

    def __str__(self):
        return f"{self.provider} · {self.event_id}"
