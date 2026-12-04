import uuid
from decimal import Decimal

from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.forms import AuthenticationForm
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.utils import timezone

from .models import Cost, CustomerProfile, Product, Sale


class ProductForm(forms.ModelForm):
    colors = forms.CharField(
        required=False,
        label="Colores (separados por coma)",
        widget=forms.TextInput(attrs={"placeholder": "Negro, Azul, Violeta"}),
    )

    class Meta:
        model = Product
        fields = [
            "title",
            "description",
            "category",
            "material",
            "price",
            "production_cost",
            "weight_grams",
            "print_minutes",
            "lead_time",
            "availability",
            "colors",
            "image_url",
            "badge",
            "published",
            "featured",
        ]
        widgets = {
            "description": forms.Textarea(attrs={"rows": 3}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.pk:
            self.fields["colors"].initial = ", ".join(self.instance.colors)

    def clean_colors(self):
        colors = self.cleaned_data["colors"]
        return [color.strip() for color in colors.split(",") if color.strip()]


class SaleForm(forms.ModelForm):
    class Meta:
        model = Sale
        fields = [
            "name",
            "date",
            "price",
            "iva_rate",
            "iva_amount",
            "production_cost",
            "notes",
        ]
        widgets = {"date": forms.DateInput(attrs={"type": "date"})}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if not self.instance.pk:
            self.fields["date"].initial = timezone.localdate()


class CostForm(forms.ModelForm):
    class Meta:
        model = Cost
        fields = ["name", "date", "amount", "category", "notes"]
        widgets = {"date": forms.DateInput(attrs={"type": "date"})}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if not self.instance.pk:
            self.fields["date"].initial = timezone.localdate()


class QuoteForm(forms.Form):
    MATERIAL_CHOICES = [
        ("PLA", "PLA"),
        ("PETG", "PETG"),
        ("ABS", "ABS"),
        ("TPU", "TPU"),
        ("Personalizado", "Personalizado"),
    ]

    name = forms.CharField(max_length=160, label="Nombre de la cotización")
    material = forms.ChoiceField(choices=MATERIAL_CHOICES)
    weight_grams = forms.DecimalField(
        min_value=0, decimal_places=2, max_digits=10, label="Peso (g)"
    )
    filament_price_per_kg = forms.DecimalField(
        min_value=0, decimal_places=2, max_digits=12, label="Filamento ($/kg)"
    )
    waste_percent = forms.DecimalField(
        min_value=0, max_value=100, decimal_places=2, max_digits=5, initial=5,
        label="Desperdicio (%)"
    )
    print_hours = forms.IntegerField(min_value=0, initial=3, label="Horas")
    print_minutes_only = forms.IntegerField(
        min_value=0, max_value=59, initial=30, label="Minutos"
    )
    machine_rate_per_hour = forms.DecimalField(
        min_value=0, decimal_places=2, max_digits=12, initial=450,
        label="Tarifa máquina por hora"
    )
    extra_cost = forms.DecimalField(
        min_value=0, decimal_places=2, max_digits=12, initial=0,
        label="Insumos adicionales"
    )
    failure_percent = forms.DecimalField(
        min_value=0, max_value=100, decimal_places=2, max_digits=5, initial=5,
        label="Margen de riesgo (%)"
    )
    margin_percent = forms.DecimalField(
        min_value=0, max_value=1000, decimal_places=2, max_digits=5, initial=100,
        label="Ganancia deseada (%)"
    )
    iva_percent = forms.DecimalField(
        min_value=0, max_value=100, decimal_places=2, max_digits=5, initial=21,
        label="IVA (%)"
    )
    commission_percent = forms.DecimalField(
        min_value=0, max_value=95, decimal_places=2, max_digits=5, initial=0,
        label="Comisión (%)"
    )
    quantity = forms.IntegerField(min_value=1, initial=1, label="Cantidad")


class StoreOrderForm(forms.Form):
    DELIVERY_CHOICES = [
        ("Retiro en taller", "Retiro en taller"),
        ("Envío a domicilio", "Envío a domicilio"),
    ]
    PAYMENT_PROVIDERS = [
        ("mercadopago", "Mercado Pago"),
        ("stripe", "Stripe"),
    ]

    checkout_key = forms.UUIDField(widget=forms.HiddenInput)
    customer_name = forms.CharField(max_length=120, label="Nombre o empresa")
    customer_contact = forms.CharField(max_length=120, label="WhatsApp o email")
    delivery_method = forms.ChoiceField(
        choices=DELIVERY_CHOICES, label="Modalidad de entrega"
    )
    payment_provider = forms.ChoiceField(
        choices=PAYMENT_PROVIDERS, label="Método de pago"
    )
    notes = forms.CharField(
        max_length=300,
        required=False,
        label="Notas",
        widget=forms.Textarea(attrs={"rows": 2}),
    )


class CustomerRegistrationForm(forms.Form):
    email = forms.EmailField(max_length=150, label="Correo electrónico")
    first_name = forms.CharField(max_length=150, label="Nombre")
    last_name = forms.CharField(max_length=150, label="Apellido")
    phone = forms.CharField(max_length=40, label="Teléfono / WhatsApp")
    password = forms.CharField(
        min_length=8,
        label="Contraseña",
        widget=forms.PasswordInput,
    )
    password_confirmation = forms.CharField(
        label="Repetir contraseña",
        widget=forms.PasswordInput,
    )

    def clean_email(self):
        email = self.cleaned_data["email"].strip().lower()
        user_model = get_user_model()
        if user_model.objects.filter(username__iexact=email).exists():
            raise forms.ValidationError("No se pudo crear la cuenta con esos datos.")
        return email

    def clean(self):
        cleaned_data = super().clean()
        password = cleaned_data.get("password")
        password_confirmation = cleaned_data.get("password_confirmation")
        if password and password_confirmation and password != password_confirmation:
            self.add_error("password_confirmation", "Las contraseñas no coinciden.")
        if password:
            candidate_user = get_user_model()(
                username=cleaned_data.get("email", ""),
                email=cleaned_data.get("email", ""),
                first_name=cleaned_data.get("first_name", ""),
                last_name=cleaned_data.get("last_name", ""),
            )
            try:
                validate_password(password, candidate_user)
            except ValidationError as error:
                self.add_error("password", error)
        return cleaned_data

    def save(self):
        cleaned_data = self.cleaned_data
        user = get_user_model().objects.create_user(
            username=cleaned_data["email"],
            email=cleaned_data["email"],
            first_name=cleaned_data["first_name"].strip(),
            last_name=cleaned_data["last_name"].strip(),
            password=cleaned_data["password"],
        )
        CustomerProfile.objects.create(
            user=user,
            phone=cleaned_data["phone"].strip(),
        )
        return user


class CustomerAuthenticationForm(AuthenticationForm):
    username = forms.EmailField(label="Correo electrónico")

    def clean(self):
        username = self.cleaned_data.get("username")
        if username:
            self.cleaned_data["username"] = username.strip().lower()
        return super().clean()


def quote_totals(form):
    values = form.cleaned_data
    effective_weight = values["weight_grams"] * (
        1 + values["waste_percent"] / Decimal("100")
    )
    filament_cost = effective_weight / 1000 * values["filament_price_per_kg"]
    print_minutes = values["print_hours"] * 60 + values["print_minutes_only"]
    time_cost = (
        Decimal(print_minutes) / Decimal("60") * values["machine_rate_per_hour"]
    )
    base_cost = filament_cost + time_cost + values["extra_cost"]
    risk_cost = base_cost * values["failure_percent"] / Decimal("100")
    total_cost = base_cost + risk_cost
    profit = total_cost * values["margin_percent"] / Decimal("100")
    net_price = total_cost + profit
    commission_rate = values["commission_percent"] / Decimal("100")
    subtotal = (
        net_price / (Decimal("1") - commission_rate)
        if commission_rate
        else net_price
    )
    iva_amount = subtotal * values["iva_percent"] / Decimal("100")
    suggested_price = subtotal + iva_amount

    return {
        "print_minutes": print_minutes,
        "total_cost": total_cost,
        "suggested_price": suggested_price,
        "batch_total_cost": total_cost * values["quantity"],
        "batch_final_price": suggested_price * values["quantity"],
        "batch_profit": profit * values["quantity"],
    }
