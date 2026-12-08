import pytest
from pure.inventory import sort_by_stock_status, stock_status


def item(sku, quantity, reorder_point=100):
    return {"sku": sku, "quantity_on_hand": quantity, "reorder_point": reorder_point}


class TestStockStatus:
    @pytest.mark.parametrize(
        ("quantity", "expected"),
        [
            (0, "lowStock"),
            (99, "lowStock"),
            (100, "lowStock"),
            (101, "adequate"),
            (150, "adequate"),
            (151, "inStock"),
            (1000, "inStock"),
        ],
    )
    def test_thresholds(self, quantity, expected):
        assert stock_status(item("X", quantity)) == expected

    def test_fractional_adequate_threshold(self):
        assert stock_status(item("X", 15, 9)) == "inStock"
        assert stock_status(item("X", 13, 9)) == "adequate"


class TestSortByStockStatus:
    def test_groups_low_then_adequate_then_in_stock(self):
        items = [item("A", 500), item("B", 120), item("C", 50), item("D", 300), item("E", 100)]
        assert [i["sku"] for i in sort_by_stock_status(items)] == ["C", "E", "B", "A", "D"]

    def test_stable_within_group(self):
        items = [item("A", 10), item("B", 500), item("C", 90), item("D", 400), item("E", 0)]
        assert [i["sku"] for i in sort_by_stock_status(items)] == ["A", "C", "E", "B", "D"]

    def test_does_not_mutate_input(self):
        items = [item("A", 500), item("B", 10)]
        result = sort_by_stock_status(items)
        assert [i["sku"] for i in items] == ["A", "B"]
        assert result is not items

    def test_empty(self):
        assert sort_by_stock_status([]) == []
