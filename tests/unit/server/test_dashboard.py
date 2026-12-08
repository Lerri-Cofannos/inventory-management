from pure.dashboard import dashboard_summary


def test_aggregates():
    inventory = [
        {"quantity_on_hand": 10, "unit_cost": 1.005, "reorder_point": 10},
        {"quantity_on_hand": 3, "unit_cost": 2.0, "reorder_point": 5},
        {"quantity_on_hand": 50, "unit_cost": 0.5, "reorder_point": 5},
    ]
    orders = [
        {"status": "Processing", "total_value": 100.0},
        {"status": "Backordered", "total_value": 50.5},
        {"status": "Delivered", "total_value": 20.0},
        {"status": "processing", "total_value": 1.0},
    ]
    assert dashboard_summary(inventory, orders, 7) == {
        "total_inventory_value": round(10 * 1.005 + 6 + 25, 2),
        "low_stock_items": 2,
        "pending_orders": 2,
        "total_backlog_items": 7,
        "total_orders_value": 171.5,
    }


def test_empty_inputs():
    assert dashboard_summary([], [], 0) == {
        "total_inventory_value": 0,
        "low_stock_items": 0,
        "pending_orders": 0,
        "total_backlog_items": 0,
        "total_orders_value": 0,
    }


def test_key_order_is_stable():
    assert list(dashboard_summary([], [], 0)) == [
        "total_inventory_value",
        "low_stock_items",
        "pending_orders",
        "total_backlog_items",
        "total_orders_value",
    ]
