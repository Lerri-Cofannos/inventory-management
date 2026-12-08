import pytest
from pure.filters import QUARTER_MAP, apply_filters, filter_by_month, filter_orders, find_by

ORDERS = [
    {
        "id": "a",
        "order_date": "2025-01-15",
        "warehouse": "Tokyo",
        "category": "Sensors",
        "status": "Delivered",
    },
    {
        "id": "b",
        "order_date": "2025-02-03",
        "warehouse": "London",
        "category": "sensors",
        "status": "Processing",
    },
    {
        "id": "c",
        "order_date": "2025-05-20",
        "warehouse": "Tokyo",
        "category": "Motors",
        "status": "delivered",
    },
    {
        "id": "d",
        "order_date": "2025-12-31",
        "warehouse": "London",
        "category": "Motors",
        "status": "Shipped",
    },
    {"id": "e", "warehouse": "Tokyo"},
]


def ids(items):
    return [i["id"] for i in items]


class TestFilterByMonth:
    @pytest.mark.parametrize("month", [None, "", "all"])
    def test_no_filter_returns_same_list(self, month):
        assert filter_by_month(ORDERS, month) is ORDERS

    def test_direct_month(self):
        assert ids(filter_by_month(ORDERS, "2025-01")) == ["a"]

    def test_direct_month_without_match(self):
        assert filter_by_month(ORDERS, "2024-01") == []

    def test_quarter(self):
        assert ids(filter_by_month(ORDERS, "Q1-2025")) == ["a", "b"]

    def test_last_quarter_boundary(self):
        assert ids(filter_by_month(ORDERS, "Q4-2025")) == ["d"]

    def test_unknown_quarter_returns_items_unfiltered(self):
        assert filter_by_month(ORDERS, "Q5-2025") is ORDERS

    def test_custom_date_field(self):
        txns = [{"id": "t1", "date": "2025-01-05"}, {"id": "t2", "date": "2025-04-05"}]
        assert ids(filter_by_month(txns, "2025-04", "date")) == ["t2"]
        assert ids(filter_by_month(txns, "Q1-2025", "date")) == ["t1"]

    def test_missing_order_date_never_matches(self):
        assert "e" not in ids(filter_by_month(ORDERS, "2025"))

    def test_empty_list(self):
        assert filter_by_month([], "Q2-2025") == []

    def test_quarter_map_covers_twelve_months(self):
        months = [m for ms in QUARTER_MAP.values() for m in ms]
        assert months == [f"2025-{i:02d}" for i in range(1, 13)]


class TestApplyFilters:
    def test_no_filters(self):
        assert apply_filters(ORDERS) is ORDERS

    @pytest.mark.parametrize("value", [None, "", "all"])
    def test_all_or_empty_values_skip(self, value):
        assert apply_filters(ORDERS, value, value, value) is ORDERS

    def test_warehouse_is_case_sensitive(self):
        assert ids(apply_filters(ORDERS, warehouse="Tokyo")) == ["a", "c", "e"]
        assert apply_filters(ORDERS, warehouse="tokyo") == []

    def test_category_is_case_insensitive(self):
        assert ids(apply_filters(ORDERS, category="SENSORS")) == ["a", "b"]

    def test_status_is_case_insensitive(self):
        assert ids(apply_filters(ORDERS, status="DELIVERED")) == ["a", "c"]

    def test_combined(self):
        assert ids(apply_filters(ORDERS, "Tokyo", "motors", "delivered")) == ["c"]

    def test_missing_fields_do_not_match(self):
        assert "e" not in ids(apply_filters(ORDERS, category="", status="shipped"))

    def test_does_not_mutate_input(self):
        before = list(ORDERS)
        apply_filters(ORDERS, "Tokyo")
        assert before == ORDERS


class TestFilterOrders:
    def test_combines_attribute_and_month_filters(self):
        assert ids(filter_orders(ORDERS, warehouse="Tokyo", month="Q2-2025")) == ["c"]

    def test_defaults_return_everything(self):
        assert filter_orders(ORDERS) is ORDERS


class TestFindBy:
    def test_found(self):
        assert find_by(ORDERS, "id", "c") is ORDERS[2]

    def test_returns_first_match(self):
        assert find_by(ORDERS, "warehouse", "London")["id"] == "b"

    def test_not_found(self):
        assert find_by(ORDERS, "id", "zzz") is None

    def test_empty(self):
        assert find_by([], "id", "a") is None
