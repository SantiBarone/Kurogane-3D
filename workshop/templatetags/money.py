from django import template


register = template.Library()


@register.filter
def currency(value):
    try:
        formatted_value = f"{float(value):,.0f}"
    except (TypeError, ValueError):
        formatted_value = "0"
    formatted_value = formatted_value.replace(",", ".")
    return f"$ {formatted_value}"
