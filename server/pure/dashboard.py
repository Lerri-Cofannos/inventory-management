PENDING_ORDER_STATUSES = ["Processing", "Backordered"]


def dashboard_summary(inventory: list, orders: list, backlog_count: int) -> dict:
    total_inventory_value = sum(item["quantity_on_hand"] * item["unit_cost"] for item in inventory)
    low_stock_items = len(
        [item for item in inventory if item["quantity_on_hand"] <= item["reorder_point"]]
    )
    pending_orders = len([order for order in orders if order["status"] in PENDING_ORDER_STATUSES])

    return {
        "total_inventory_value": round(total_inventory_value, 2),
        "low_stock_items": low_stock_items,
        "pending_orders": pending_orders,
        "total_backlog_items": backlog_count,
        "total_orders_value": sum(order["total_value"] for order in orders)
    }
