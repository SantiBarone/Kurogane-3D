from django.conf import settings
from django.contrib.auth import views as auth_views
from django.urls import path

from workshop import views
from workshop.forms import CustomerAuthenticationForm


dashboard_url = f"{settings.DASHBOARD_PATH}/"

urlpatterns = [
    path("", views.landing, name="landing"),
    path("catalogo/", views.catalog, name="catalog"),
    path("carrito/", views.cart, name="cart"),
    path("cuenta/crear/", views.customer_register, name="customer_register"),
    path(
        "cuenta/ingresar/",
        auth_views.LoginView.as_view(
            template_name="workshop/customer_login.html",
            authentication_form=CustomerAuthenticationForm,
            redirect_authenticated_user=True,
            next_page="customer_orders",
        ),
        name="customer_login",
    ),
    path(
        "cuenta/salir/",
        auth_views.LogoutView.as_view(next_page="landing"),
        name="customer_logout",
    ),
    path("cuenta/pedidos/", views.customer_orders, name="customer_orders"),
    path("pagos/retorno/", views.payment_return, name="payment_return"),
    path("webhooks/stripe/", views.stripe_webhook, name="stripe_webhook"),
    path(
        "webhooks/mercadopago/",
        views.mercadopago_webhook,
        name="mercadopago_webhook",
    ),
    path(
        "carrito/agregar/<int:product_id>/",
        views.add_to_cart,
        name="add_to_cart",
    ),
    path(
        f"{dashboard_url}ingresar/",
        auth_views.LoginView.as_view(template_name="workshop/login.html"),
        name="dashboard_login",
    ),
    path(
        f"{dashboard_url}salir/",
        auth_views.LogoutView.as_view(),
        name="dashboard_logout",
    ),
    path(dashboard_url, views.dashboard, name="dashboard"),
    path(f"{dashboard_url}cotizador/", views.quoter, name="quoter"),
    path(f"{dashboard_url}cuentas/", views.ledger, name="ledger"),
    path(f"{dashboard_url}publicaciones/", views.publications, name="publications"),
    path(
        f"{dashboard_url}publicaciones/eliminar/<int:product_id>/",
        views.delete_publication,
        name="delete_publication",
    ),
    path(f"{dashboard_url}analitica/", views.analytics, name="analytics"),
]
