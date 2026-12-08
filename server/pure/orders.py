def sort_by_order_date(orders: list) -> list:
    return sorted(orders, key=lambda order: order.get("order_date") or "")
