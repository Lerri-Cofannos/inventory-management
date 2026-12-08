from datetime import UTC, datetime

import pytest
from pure.errors import DomainError
from pure.purchasing import (
    PurchaseOrderDraft,
    annotate_backlog,
    build_purchase_order,
    has_purchase_order,
    validate_purchase_order,
)

BACKLOG = [{"id": "B1", "qty": 1}, {"id": "B2", "qty": 2}]
POS = [{"backlog_item_id": "B2"}]


class TestHasPurchaseOrder:
    def test_true(self):
        assert has_purchase_order("B2", POS) is True

    def test_false(self):
        assert has_purchase_order("B1", POS) is False

    def test_empty(self):
        assert has_purchase_order("B1", []) is False


class TestAnnotateBacklog:
    def test_flags_and_copies(self):
        result = annotate_backlog(BACKLOG, POS)
        assert result == [
            {"id": "B1", "qty": 1, "has_purchase_order": False},
            {"id": "B2", "qty": 2, "has_purchase_order": True},
        ]
        assert "has_purchase_order" not in BACKLOG[0]
        assert result[0] is not BACKLOG[0]

    def test_empty(self):
        assert annotate_backlog([], POS) == []


def validate(**overrides):
    fields = {
        "backlog_item_id": "B1",
        "supplier_name": " Acme ",
        "quantity": 5,
        "unit_cost": 2.5,
        "expected_delivery_date": "2025-09-01",
    }
    context = {"backlog_items": BACKLOG, "purchase_orders": POS}
    for key, value in overrides.items():
        (context if key in context else fields)[key] = value
    return validate_purchase_order(PurchaseOrderDraft(**fields), **context)


class TestValidatePurchaseOrder:
    def test_valid_returns_stripped_supplier(self):
        assert validate() == "Acme"

    def test_zero_unit_cost_allowed(self):
        assert validate(unit_cost=0) == "Acme"

    @pytest.mark.parametrize(
        ("overrides", "status", "detail"),
        [
            ({"backlog_item_id": "X", "supplier_name": ""}, 404, "Backlog item X not found"),
            ({"backlog_items": []}, 404, "Backlog item B1 not found"),
            ({"supplier_name": "   ", "quantity": 0}, 400, "Supplier name is required"),
            ({"quantity": 0, "unit_cost": -1}, 400, "Quantity must be positive"),
            ({"quantity": -3}, 400, "Quantity must be positive"),
            (
                {"unit_cost": -0.01, "expected_delivery_date": "x"},
                400,
                "Unit cost must be non-negative",
            ),
            (
                {"expected_delivery_date": "2025-13-01", "backlog_item_id": "B2"},
                400,
                "expected_delivery_date must be YYYY-MM-DD",
            ),
            ({"backlog_item_id": "B2"}, 400, "Backlog item B2 already has a purchase order"),
        ],
    )
    def test_errors_in_precedence_order(self, overrides, status, detail):
        with pytest.raises(DomainError) as exc:
            validate(**overrides)
        assert (exc.value.status_code, exc.value.detail) == (status, detail)


def test_build_purchase_order():
    now = datetime(2025, 3, 4, 5, 6, 7, tzinfo=UTC)
    assert build_purchase_order(
        12, PurchaseOrderDraft("B1", " Acme ", 5, 2.5, "2025-09-01"), "Acme", now
    ) == {
        "id": "PO-12",
        "backlog_item_id": "B1",
        "supplier_name": "Acme",
        "quantity": 5,
        "unit_cost": 2.5,
        "expected_delivery_date": "2025-09-01",
        "status": "Pending",
        "created_date": "2025-03-04T05:06:07",
        "notes": None,
    }


def test_build_purchase_order_keeps_notes():
    assert (
        build_purchase_order(
            1,
            PurchaseOrderDraft("B1", "A", 1, 1.0, "2025-01-01", "rush"),
            "A",
            datetime(2025, 1, 1, tzinfo=UTC),
        )["notes"]
        == "rush"
    )
