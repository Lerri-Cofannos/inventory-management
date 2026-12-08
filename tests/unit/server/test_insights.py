import pytest
from pure.insights import (
    build_category_insight,
    category_insights,
    category_recommendations,
    demand_trend,
    health_score,
    health_status,
)


def category(name="Sensors", lead_time_days=14, **extra):
    return {
        "id": name.lower(),
        "name": name,
        "lead_time_days": lead_time_days,
        "safety_stock_days": 10,
        "preferred_supplier": "Acme",
        **extra,
    }


@pytest.mark.parametrize(
    ("growth", "trend"),
    [(5.1, "increasing"), (5, "stable"), (0, "stable"), (-5, "stable"), (-5.1, "decreasing")],
)
def test_demand_trend(growth, trend):
    assert demand_trend(growth) == trend


@pytest.mark.parametrize(
    ("score", "status"),
    [
        (100, "healthy"),
        (75, "healthy"),
        (74, "watch"),
        (50, "watch"),
        (49, "critical"),
        (0, "critical"),
    ],
)
def test_health_status(score, status):
    assert health_status(score) == status


class TestHealthScore:
    def test_perfect(self):
        assert health_score(2.0, 0, 4, 0, 14) == 100

    def test_coverage_is_capped(self):
        assert health_score(10.0, 0, 4, 0, 14) == 100

    def test_no_items_gets_no_low_stock_points(self):
        assert health_score(0.0, 0, 0, 0, 14) == 20

    def test_all_items_low(self):
        assert health_score(1.0, 2, 2, 0, 14) == 45

    def test_negative_growth_has_no_pressure(self):
        assert health_score(2.0, 0, 1, -50, 30) == 100

    def test_pressure_scales_with_lead_time(self):
        assert health_score(2.0, 0, 1, 10, 28) == 96

    def test_pressure_is_capped(self):
        assert health_score(2.0, 0, 1, 1000, 14) == 80


class TestCategoryRecommendations:
    def test_balanced(self):
        assert category_recommendations(category(), 0, "stable", 0, 1.0) == [
            "Stock levels balanced, no action needed"
        ]

    def test_low_stock(self):
        assert category_recommendations(category(), 2, "stable", 0, 1.0) == [
            "Reorder 2 SKU(s) at or below reorder point from Acme"
        ]

    def test_increasing_with_long_lead_time_boundary(self):
        assert category_recommendations(
            category(lead_time_days=14), 0, "increasing", 12.5, 1.0
        ) == ["Demand up 12.5% with 14-day lead time: raise safety stock above 10 days"]

    def test_increasing_with_short_lead_time(self):
        assert category_recommendations(category(lead_time_days=13), 0, "increasing", 6.0, 1.0) == [
            "Demand up 6.0%: monitor weekly"
        ]

    def test_overstock_boundary(self):
        assert category_recommendations(category(), 0, "stable", 0, 3.0) == [
            "Stock levels balanced, no action needed"
        ]
        assert category_recommendations(category(), 0, "stable", 0, 3.01) == [
            "Overstocked: pause replenishment and free up working capital"
        ]

    def test_decreasing_combined(self):
        assert category_recommendations(category(), 1, "decreasing", -20.0, 4.0) == [
            "Reorder 1 SKU(s) at or below reorder point from Acme",
            "Overstocked: pause replenishment and free up working capital",
            "Demand down 20.0%: reduce next purchase order",
        ]


INVENTORY = [
    {
        "sku": "S-1",
        "category": "Sensors",
        "warehouse": "Tokyo",
        "quantity_on_hand": 5,
        "reorder_point": 10,
        "unit_cost": 2.0,
    },
    {
        "sku": "S-2",
        "category": "sensors",
        "warehouse": "London",
        "quantity_on_hand": 30,
        "reorder_point": 10,
        "unit_cost": 1.0,
    },
    {
        "sku": "M-1",
        "category": "Motors",
        "warehouse": "Tokyo",
        "quantity_on_hand": 100,
        "reorder_point": 10,
        "unit_cost": 3.0,
    },
]
ORDERS = [
    {"category": "Sensors", "warehouse": "Tokyo", "total_value": 10.0},
    {"category": "Sensors", "warehouse": "London", "total_value": 5.5},
    {"category": "Motors", "warehouse": "Tokyo", "total_value": 99.0},
]
FORECASTS = [
    {"category": "Sensors", "current_demand": 100, "forecasted_demand": 120},
    {"category": "Motors", "current_demand": 50, "forecasted_demand": 40},
    {"current_demand": 1, "forecasted_demand": 1000},
]


class TestBuildCategoryInsight:
    def test_all_warehouses(self):
        insight = build_category_insight(category("Sensors", 7), INVENTORY, ORDERS, FORECASTS, None)
        assert insight == {
            "category": category("Sensors", 7),
            "item_count": 2,
            "total_units": 35,
            "stock_value": 40.0,
            "low_stock_count": 1,
            "low_stock_skus": ["S-1"],
            "order_count": 2,
            "revenue": 15.5,
            "forecast_growth_pct": 20.0,
            "demand_trend": "increasing",
            "stock_coverage_ratio": 1.75,
            "health_score": 77,
            "health_status": "healthy",
            "recommendations": [
                "Reorder 1 SKU(s) at or below reorder point from Acme",
                "Demand up 20.0%: monitor weekly",
            ],
        }

    def test_warehouse_filter(self):
        insight = build_category_insight(
            category("Sensors"), INVENTORY, ORDERS, FORECASTS, "London"
        )
        assert (insight["item_count"], insight["order_count"], insight["revenue"]) == (1, 1, 5.5)
        assert insight["forecast_growth_pct"] == 20.0

    def test_no_items_no_forecasts(self):
        insight = build_category_insight(category("Empty"), INVENTORY, ORDERS, FORECASTS, None)
        assert insight["item_count"] == 0
        assert insight["stock_coverage_ratio"] == 0.0
        assert insight["forecast_growth_pct"] == 0.0
        assert insight["demand_trend"] == "stable"
        assert insight["health_score"] == 20
        assert insight["health_status"] == "critical"
        assert insight["recommendations"] == ["Stock levels balanced, no action needed"]

    def test_decreasing_and_overstocked(self):
        insight = build_category_insight(category("Motors"), INVENTORY, ORDERS, FORECASTS, "Tokyo")
        assert insight["forecast_growth_pct"] == -20.0
        assert insight["stock_coverage_ratio"] == 10.0
        assert insight["health_status"] == "healthy"


def test_category_insights_sorted_by_score():
    cats = [category("Motors"), category("Empty"), category("Sensors", 7)]
    result = category_insights(cats, INVENTORY, ORDERS, FORECASTS, None)
    assert [r["category"]["name"] for r in result] == ["Empty", "Sensors", "Motors"]
    assert [r["health_score"] for r in result] == sorted(r["health_score"] for r in result)


def test_category_insights_empty():
    assert category_insights([], INVENTORY, ORDERS, FORECASTS, None) == []
