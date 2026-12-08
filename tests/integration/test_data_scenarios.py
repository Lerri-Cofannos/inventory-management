"""
Scenario tests that seed the in-memory data set with edge-case records, then assert behavior
through the API.

The autouse isolate_in_memory_state fixture in conftest.py restores every list after each test.
"""

import mock_data
import pytest

SCENARIO_WAREHOUSE = "Scenario Depot"


def make_order(
    order_id, order_date, status="Delivered", warehouse="London", category="Sensors", total=1000.0
):
    return {
        "id": order_id,
        "order_number": f"ORD-SCN-{order_id}",
        "customer": "Scenario Customer",
        "items": [
            {"sku": "SCN-1", "name": "Scenario part", "quantity": 10, "unit_price": total / 10}
        ],
        "status": status,
        "warehouse": warehouse,
        "category": category,
        "order_date": order_date,
        "expected_delivery": "2025-12-31T00:00:00",
        "total_value": total,
        "actual_delivery": None,
    }


def make_item(sku, category, quantity, reorder_point, warehouse=SCENARIO_WAREHOUSE, unit_cost=10.0):
    return {
        "id": f"scn-{sku}",
        "sku": sku,
        "name": f"Scenario {sku}",
        "category": category,
        "warehouse": warehouse,
        "quantity_on_hand": quantity,
        "reorder_point": reorder_point,
        "unit_cost": unit_cost,
        "location": "Scenario Rack",
        "last_updated": "2025-09-30T10:30:00",
    }


def make_forecast(sku, category, current, forecasted, trend, unit_cost=10.0):
    return {
        "id": f"scn-{sku}",
        "item_sku": sku,
        "item_name": f"Scenario {sku}",
        "current_demand": current,
        "forecasted_demand": forecasted,
        "trend": trend,
        "period": "Next 30 days",
        "unit_cost": unit_cost,
        "category": category,
    }


def insight_for(client, category, warehouse=None):
    params = {"warehouse": warehouse} if warehouse else {}
    insights = client.get("/api/categories/insights", params=params).json()
    return next(i for i in insights if i["category"]["name"] == category)


@pytest.mark.usefixtures("irregular_orders")
class TestReportsWithIrregularOrders:
    """Reports must skip orders outside 2025 or without a date instead of failing."""

    @pytest.fixture
    def irregular_orders(self):
        mock_data.orders.append(make_order("scn-2024", "2024-12-15T09:00:00", total=5000.0))
        mock_data.orders.append(make_order("scn-nodate", "", total=7000.0))

    def test_quarterly_report_ignores_orders_outside_2025(self, client):
        data = client.get("/api/reports/quarterly").json()
        assert {row["quarter"] for row in data} <= {"Q1-2025", "Q2-2025", "Q3-2025", "Q4-2025"}
        orders_2025 = [
            o for o in client.get("/api/orders").json() if o["order_date"].startswith("2025")
        ]
        assert sum(row["total_orders"] for row in data) == len(orders_2025)

    def test_monthly_trends_bucket_out_of_range_month_and_skip_missing_date(self, client):
        data = client.get("/api/reports/monthly-trends").json()
        months = [row["month"] for row in data]
        assert months == sorted(months)
        assert months[0] == "2024-12"
        assert data[0]["order_count"] == 1
        assert data[0]["revenue"] == 5000.0
        assert "" not in months
        all_orders = client.get("/api/orders").json()
        assert sum(row["order_count"] for row in data) == len(all_orders) - 1

    def test_orders_endpoint_still_returns_irregular_orders(self, client):
        ids = {o["id"] for o in client.get("/api/orders").json()}
        assert {"scn-2024", "scn-nodate"} <= ids
        assert client.get("/api/orders/scn-nodate").json()["order_date"] == ""


class TestReportCalculations:
    """Quarterly and monthly figures computed from a known, isolated order set."""

    @pytest.fixture
    def scenario_orders(self):
        mock_data.orders.append(
            make_order("scn-a", "2025-02-10T09:00:00", "Delivered", SCENARIO_WAREHOUSE, total=100.0)
        )
        mock_data.orders.append(
            make_order("scn-b", "2025-02-20T09:00:00", "Shipped", SCENARIO_WAREHOUSE, total=200.0)
        )
        mock_data.orders.append(
            make_order(
                "scn-c", "2025-05-05T09:00:00", "Delivered", SCENARIO_WAREHOUSE, total=333.333
            )
        )

    @pytest.mark.usefixtures("scenario_orders")
    def test_quarterly_figures(self, client):
        data = client.get("/api/reports/quarterly", params={"warehouse": SCENARIO_WAREHOUSE}).json()
        assert data == [
            {
                "quarter": "Q1-2025",
                "total_orders": 2,
                "total_revenue": 300.0,
                "delivered_orders": 1,
                "avg_order_value": 150.0,
                "fulfillment_rate": 50.0,
            },
            {
                "quarter": "Q2-2025",
                "total_orders": 1,
                "total_revenue": 333.33,
                "delivered_orders": 1,
                "avg_order_value": 333.33,
                "fulfillment_rate": 100.0,
            },
        ]

    @pytest.mark.usefixtures("scenario_orders")
    def test_monthly_figures(self, client):
        data = client.get(
            "/api/reports/monthly-trends", params={"warehouse": SCENARIO_WAREHOUSE}
        ).json()
        assert data == [
            {"month": "2025-02", "order_count": 2, "revenue": 300.0, "delivered_count": 1},
            {"month": "2025-05", "order_count": 1, "revenue": 333.33, "delivered_count": 1},
        ]

    @pytest.mark.usefixtures("scenario_orders")
    def test_quarter_filter_on_reports(self, client):
        params = {"warehouse": SCENARIO_WAREHOUSE, "month": "Q2-2025"}
        assert [
            r["quarter"] for r in client.get("/api/reports/quarterly", params=params).json()
        ] == ["Q2-2025"]
        assert [
            r["month"] for r in client.get("/api/reports/monthly-trends", params=params).json()
        ] == ["2025-05"]

    @pytest.mark.usefixtures("scenario_orders")
    def test_dashboard_reflects_scenario_orders(self, client):
        summary = client.get(
            "/api/dashboard/summary", params={"warehouse": SCENARIO_WAREHOUSE}
        ).json()
        assert summary["total_orders_value"] == pytest.approx(633.333)
        assert summary["pending_orders"] == 0
        assert summary["total_inventory_value"] == 0
        assert summary["low_stock_items"] == 0

    def test_dashboard_counts_processing_and_backordered_as_pending(self, client):
        mock_data.orders.append(
            make_order("scn-p", "2025-03-01T09:00:00", "Processing", SCENARIO_WAREHOUSE)
        )
        mock_data.orders.append(
            make_order("scn-bo", "2025-03-02T09:00:00", "Backordered", SCENARIO_WAREHOUSE)
        )
        mock_data.orders.append(
            make_order("scn-s", "2025-03-03T09:00:00", "Shipped", SCENARIO_WAREHOUSE)
        )
        summary = client.get(
            "/api/dashboard/summary", params={"warehouse": SCENARIO_WAREHOUSE}
        ).json()
        assert summary["pending_orders"] == 2


class TestCategoryInsightRecommendations:
    """Each recommendation rule triggered by a dedicated data scenario."""

    def test_overstocked_category_recommends_pausing_replenishment(self, client):
        mock_data.inventory_items.append(
            make_item("SCN-OVER", "Circuit Boards", quantity=1000, reorder_point=100)
        )

        insight = insight_for(client, "Circuit Boards", SCENARIO_WAREHOUSE)
        assert insight["item_count"] == 1
        assert insight["stock_coverage_ratio"] == 10.0
        assert insight["low_stock_count"] == 0
        assert any("Overstocked" in r for r in insight["recommendations"])
        assert insight["health_status"] == "healthy"

    def test_rising_demand_with_long_lead_time_raises_safety_stock(self, client):
        controllers = next(
            c for c in client.get("/api/categories").json() if c["name"] == "Controllers"
        )
        assert controllers["lead_time_days"] >= 14
        mock_data.demand_forecasts.append(
            make_forecast("SCN-UP", "Controllers", 100, 1000, "increasing")
        )

        insight = insight_for(client, "Controllers")
        assert insight["demand_trend"] == "increasing"
        assert insight["forecast_growth_pct"] > 5
        assert any(
            f"{controllers['lead_time_days']}-day lead time" in r
            and f"{controllers['safety_stock_days']} days" in r
            for r in insight["recommendations"]
        )

    def test_rising_demand_with_short_lead_time_only_monitors(self, client):
        insight = insight_for(client, "Sensors")
        assert insight["demand_trend"] == "increasing"
        assert any("monitor weekly" in r for r in insight["recommendations"])
        assert not any("safety stock" in r for r in insight["recommendations"])

    def test_falling_demand_reduces_next_purchase_order(self, client):
        mock_data.demand_forecasts.append(
            make_forecast("SCN-DOWN", "Circuit Boards", 1000, 100, "decreasing")
        )

        insight = insight_for(client, "Circuit Boards")
        assert insight["demand_trend"] == "decreasing"
        assert insight["forecast_growth_pct"] == -90.0
        assert "Demand down 90.0%: reduce next purchase order" in insight["recommendations"]

    def test_low_stock_category_recommends_reorder_from_preferred_supplier(self, client):
        mock_data.inventory_items.append(
            make_item("SCN-LOW1", "Power Supplies", quantity=5, reorder_point=50)
        )
        mock_data.inventory_items.append(
            make_item("SCN-LOW2", "Power Supplies", quantity=50, reorder_point=50)
        )
        supplier = next(
            c for c in client.get("/api/categories").json() if c["name"] == "Power Supplies"
        )["preferred_supplier"]

        insight = insight_for(client, "Power Supplies", SCENARIO_WAREHOUSE)
        assert insight["low_stock_skus"] == ["SCN-LOW1", "SCN-LOW2"]
        assert (
            f"Reorder 2 SKU(s) at or below reorder point from {supplier}"
            in insight["recommendations"]
        )
        assert insight["health_status"] == "critical"

    def test_balanced_category_needs_no_action(self, client):
        mock_data.inventory_items.append(
            make_item("SCN-OK", "Circuit Boards", quantity=200, reorder_point=100)
        )

        insight = insight_for(client, "Circuit Boards", SCENARIO_WAREHOUSE)
        assert insight["recommendations"] == ["Stock levels balanced, no action needed"]
        assert insight["stock_value"] == 2000.0

    def test_unknown_warehouse_has_empty_critical_categories(self, client):
        insights = client.get("/api/categories/insights", params={"warehouse": "Nowhere"}).json()
        assert len(insights) == 5
        for insight in insights:
            assert insight["item_count"] == 0
            assert insight["order_count"] == 0
            assert insight["stock_coverage_ratio"] == 0.0
            assert insight["health_status"] == "critical"

    def test_new_forecast_appears_in_restock_recommendations(self, client):
        lead_time = next(
            c for c in client.get("/api/categories").json() if c["name"] == "Controllers"
        )["lead_time_days"]
        mock_data.demand_forecasts.append(
            make_forecast("SCN-UP", "Controllers", 100, 1000, "increasing", unit_cost=1.0)
        )
        rec = client.get("/api/restocking/recommendations", params={"budget": 1000000}).json()
        item = next(i for i in rec["items"] if i["item_sku"] == "SCN-UP")
        assert item["quantity"] == 900
        assert item["lead_time_days"] == lead_time

    def test_forecast_with_unknown_category_uses_default_lead_time(self, client):
        mock_data.demand_forecasts.append(
            make_forecast("SCN-UNK", "Unmapped", 10, 20, "increasing")
        )
        rec = client.get("/api/restocking/recommendations", params={"budget": 1000000}).json()
        assert next(i for i in rec["items"] if i["item_sku"] == "SCN-UNK")["lead_time_days"] == 14
