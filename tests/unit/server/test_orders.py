from pure.orders import sort_by_order_date


def order(order_id, order_date):
    return {"id": order_id, "order_date": order_date}


class TestSortByOrderDate:
    def test_ascending(self):
        orders = [
            order("1", "2025-03-01T10:00:00"),
            order("2", "2025-01-15T09:00:00"),
            order("3", "2025-02-01T00:00:00"),
        ]
        assert [o["id"] for o in sort_by_order_date(orders)] == ["2", "3", "1"]

    def test_stable_for_equal_dates(self):
        orders = [
            order("1", "2025-02-01T00:00:00"),
            order("2", "2025-01-01T00:00:00"),
            order("3", "2025-02-01T00:00:00"),
        ]
        assert [o["id"] for o in sort_by_order_date(orders)] == ["2", "1", "3"]

    def test_missing_date_sorts_first(self):
        orders = [order("1", "2025-01-01T00:00:00"), {"id": "2"}, order("3", None)]
        assert [o["id"] for o in sort_by_order_date(orders)] == ["2", "3", "1"]

    def test_does_not_mutate_input(self):
        orders = [order("1", "2025-02-01"), order("2", "2025-01-01")]
        result = sort_by_order_date(orders)
        assert [o["id"] for o in orders] == ["1", "2"]
        assert result is not orders
