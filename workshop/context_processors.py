def cart_count(request):
    cart_items = request.session.get("cart_items", {})
    item_count = sum(
        max(0, int(item.get("quantity", 0)))
        for item in cart_items.values()
        if isinstance(item, dict)
    )
    return {"cart_count": item_count}
