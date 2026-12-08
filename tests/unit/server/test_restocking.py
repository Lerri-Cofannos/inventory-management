from datetime import UTC, datetime

import pytest
from pure.errors import DomainError
from pure.restocking import (
    DEFAULT_LEAD_TIME_DAYS,
    build_recommendations,
    build_restock_items,
    build_restock_order,
    lead_time_for,
    lead_times_by_category,
    recommendation_response,
    restock_line,
)

LEAD_TIMES = {"Sensors": 7, "Motors": 21}


def forecast(sku, current, forecasted, unit_cost, trend="stable", category="Sensors"):
    return {
        "item_sku": sku,
        "item_name": f"Item {sku}",
        "category": category,
        "current_demand": current,
        "forecasted_demand": forecasted,
        "unit_cost": unit_cost,
        "trend": trend,
    }


class TestLeadTimes:
    def test_lead_times_by_category(self):
        cats = [
            {"name": "Sensors", "lead_time_days": 7, "other": 1},
            {"name": "Motors", "lead_time_days": 21},
        ]
        assert lead_times_by_category(cats) == LEAD_TIMES

    def test_lead_times_by_category_empty(self):
        assert lead_times_by_category([]) == {}

    def test_known(self):
        assert lead_time_for("Motors", LEAD_TIMES) == 21

    def test_unknown_falls_back_to_default(self):
        assert lead_time_for("Unknown", LEAD_TIMES) == DEFAULT_LEAD_TIME_DAYS == 14

    def test_lookup_is_case_sensitive(self):
        assert lead_time_for("sensors", LEAD_TIMES) == DEFAULT_LEAD_TIME_DAYS


def test_restock_line():
    assert restock_line(forecast("A", 0, 0, 1.005, category="Motors"), 3, LEAD_TIMES) == {
        "item_sku": "A",
        "item_name": "Item A",
        "category": "Motors",
        "quantity": 3,
        "unit_cost": 1.005,
        "total_cost": round(3 * 1.005, 2),
        "lead_time_days": 21,
    }


class TestBuildRecommendations:
    def test_skips_items_without_shortfall(self):
        forecasts = [forecast("flat", 10, 10, 1), forecast("down", 10, 5, 1)]
        assert build_recommendations(forecasts, 1000, LEAD_TIMES) == []

    def test_orders_by_trend_then_shortfall(self):
        forecasts = [
            forecast("dec", 0, 100, 1, "decreasing"),
            forecast("unk", 0, 100, 1, "weird"),
            forecast("stable-small", 0, 5, 1, "stable"),
            forecast("stable-big", 0, 50, 1, "stable"),
            forecast("inc", 0, 1, 1, "increasing"),
        ]
        result = build_recommendations(forecasts, 10_000, LEAD_TIMES)
        assert [i["item_sku"] for i in result] == [
            "inc",
            "stable-big",
            "stable-small",
            "dec",
            "unk",
        ]

    def test_quantity_capped_by_shortfall(self):
        [item] = build_recommendations([forecast("A", 10, 15, 2.0)], 1000, LEAD_TIMES)
        assert item["quantity"] == 5
        assert item["total_cost"] == 10.0

    def test_quantity_capped_by_budget_and_cheaper_items_still_fit(self):
        forecasts = [
            forecast("pricey", 0, 10, 30.0, "increasing"),
            forecast("cheap", 0, 10, 4.0, "stable"),
        ]
        result = build_recommendations(forecasts, 100, LEAD_TIMES)
        assert [(i["item_sku"], i["quantity"], i["total_cost"]) for i in result] == [
            ("pricey", 3, 90.0),
            ("cheap", 2, 8.0),
        ]

    def test_zero_budget(self):
        assert build_recommendations([forecast("A", 0, 10, 1.0)], 0, LEAD_TIMES) == []

    def test_budget_below_unit_cost(self):
        assert build_recommendations([forecast("A", 0, 10, 5.0)], 4.99, LEAD_TIMES) == []

    def test_exact_budget(self):
        [item] = build_recommendations([forecast("A", 0, 10, 5.0)], 50, LEAD_TIMES)
        assert item["quantity"] == 10

    def test_empty(self):
        assert build_recommendations([], 100, LEAD_TIMES) == []

    def test_does_not_reorder_input(self):
        forecasts = [forecast("b", 0, 1, 1, "decreasing"), forecast("a", 0, 1, 1, "increasing")]
        build_recommendations(forecasts, 100, LEAD_TIMES)
        assert [f["item_sku"] for f in forecasts] == ["b", "a"]


class TestRecommendationResponse:
    def test_negative_budget(self):
        with pytest.raises(DomainError) as exc:
            recommendation_response([], -0.01, LEAD_TIMES)
        assert (exc.value.status_code, exc.value.detail) == (400, "Budget must be non-negative")

    def test_zero_budget(self):
        assert recommendation_response([forecast("A", 0, 1, 1.0)], 0, LEAD_TIMES) == {
            "budget": 0,
            "total_cost": 0,
            "remaining_budget": 0,
            "items": [],
        }

    def test_totals(self):
        response = recommendation_response(
            [forecast("A", 0, 3, 1.1), forecast("B", 0, 2, 2.2)], 10, LEAD_TIMES
        )
        assert response["total_cost"] == 7.7
        assert response["remaining_budget"] == 2.3
        assert list(response) == ["budget", "total_cost", "remaining_budget", "items"]


FORECASTS = [
    forecast("S1", 0, 0, 2.5, category="Sensors"),
    forecast("M1", 0, 0, 10.0, category="Motors"),
    forecast("X1", 0, 0, 1.0, category="Other"),
]


class TestBuildRestockItems:
    def test_empty_request(self):
        with pytest.raises(DomainError) as exc:
            build_restock_items([], FORECASTS, LEAD_TIMES)
        assert (exc.value.status_code, exc.value.detail) == (
            400,
            "Order must contain at least one item",
        )

    def test_unknown_sku(self):
        with pytest.raises(DomainError) as exc:
            build_restock_items(
                [{"item_sku": "S1", "quantity": 1}, {"item_sku": "NOPE", "quantity": 0}],
                FORECASTS,
                LEAD_TIMES,
            )
        assert exc.value.detail == "Unknown SKU NOPE"

    @pytest.mark.parametrize("quantity", [0, -1])
    def test_non_positive_quantity(self, quantity):
        with pytest.raises(DomainError) as exc:
            build_restock_items([{"item_sku": "S1", "quantity": quantity}], FORECASTS, LEAD_TIMES)
        assert exc.value.detail == "Quantity for S1 must be positive"

    def test_builds_lines(self):
        items = build_restock_items(
            [{"item_sku": "S1", "quantity": 2}, {"item_sku": "S1", "quantity": 1}],
            FORECASTS,
            LEAD_TIMES,
        )
        assert [(i["quantity"], i["total_cost"]) for i in items] == [(2, 5.0), (1, 2.5)]


class TestBuildRestockOrder:
    NOW = datetime(2025, 12, 25, 8, 0, 1, tzinfo=UTC)

    def test_exceeds_budget(self):
        with pytest.raises(DomainError) as exc:
            build_restock_order(
                [{"item_sku": "M1", "quantity": 2}], 19.99, FORECASTS, LEAD_TIMES, 1, self.NOW
            )
        assert (exc.value.status_code, exc.value.detail) == (400, "Order total exceeds budget")

    def test_exact_budget_allowed(self):
        order = build_restock_order(
            [{"item_sku": "M1", "quantity": 2}], 20, FORECASTS, LEAD_TIMES, 1, self.NOW
        )
        assert order["total_cost"] == 20.0

    def test_validation_errors_propagate(self):
        with pytest.raises(DomainError):
            build_restock_order([], 100, FORECASTS, LEAD_TIMES, 1, self.NOW)

    def test_builds_order_with_max_lead_time(self):
        requested = [
            {"item_sku": "S1", "quantity": 2},
            {"item_sku": "M1", "quantity": 1},
            {"item_sku": "X1", "quantity": 3},
        ]
        order = build_restock_order(requested, 1000, FORECASTS, LEAD_TIMES, 42, self.NOW)
        assert {k: v for k, v in order.items() if k != "items"} == {
            "id": "RST-42",
            "order_number": "RST-2025-0042",
            "submitted_date": "2025-12-25T08:00:01",
            "expected_delivery": "2026-01-15",
            "lead_time_days": 21,
            "status": "Submitted",
            "total_cost": 18.0,
        }
        assert [i["item_sku"] for i in order["items"]] == ["S1", "M1", "X1"]

    def test_sequence_padding_overflow(self):
        order = build_restock_order(
            [{"item_sku": "X1", "quantity": 1}], 10, FORECASTS, LEAD_TIMES, 12345, self.NOW
        )
        assert order["order_number"] == "RST-2025-12345"
        assert order["expected_delivery"] == "2026-01-08"
