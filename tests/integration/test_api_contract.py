"""
Cross-cutting API contract tests: spending data consistency, dashboard filter edges, routing errors.
"""
import pytest

FILTERED_REPORT_ENDPOINTS = ["/api/reports/quarterly", "/api/reports/monthly-trends"]


class TestSpendingEndpoints:
    """Spending endpoints return consistent finance data."""

    def test_summary_fields_are_numeric(self, client):
        summary = client.get("/api/spending/summary").json()
        assert isinstance(summary, dict)
        assert summary
        for value in summary.values():
            assert isinstance(value, (int, float, str))

    def test_monthly_spending_months_are_unique(self, client):
        monthly = client.get("/api/spending/monthly").json()
        months = [m["month"] for m in monthly]
        assert len(months) == len(set(months))

    def test_category_spending_names_are_unique(self, client):
        categories = client.get("/api/spending/categories").json()
        assert categories
        names = [c["category"] for c in categories]
        assert len(names) == len(set(names))

    def test_transactions_pagination_covers_all(self, client):
        full = client.get("/api/spending/transactions").json()
        collected = []
        page = 1
        while True:
            data = client.get(
                "/api/spending/transactions", params={"page": page, "page_size": 7}
            ).json()
            collected.extend(data["items"])
            if page >= data["total_pages"]:
                break
            page += 1
        assert collected == full

    @pytest.mark.parametrize("path", ["summary", "monthly", "categories", "transactions"])
    def test_spending_endpoints_ignore_unknown_query_params(self, client, path):
        url = f"/api/spending/{path}"
        assert client.get(url, params={"warehouse": "Tokyo"}).json() == client.get(url).json()


class TestDashboardFilterEdges:
    """Dashboard summary edge cases across all four filters."""

    def test_unknown_warehouse_returns_zeroes(self, client):
        summary = client.get("/api/dashboard/summary", params={"warehouse": "Nowhere"}).json()
        assert summary["total_inventory_value"] == 0
        assert summary["low_stock_items"] == 0
        assert summary["pending_orders"] == 0
        assert summary["total_orders_value"] == 0
        assert summary["total_backlog_items"] == len(client.get("/api/backlog").json())

    def test_backlog_count_ignores_filters(self, client):
        unfiltered = client.get("/api/dashboard/summary").json()["total_backlog_items"]
        params = {
            "warehouse": "Tokyo",
            "category": "Sensors",
            "status": "Delivered",
            "month": "Q1-2025",
        }
        assert (
            client.get("/api/dashboard/summary", params=params).json()["total_backlog_items"]
            == unfiltered
        )

    def test_status_and_month_do_not_filter_inventory(self, client):
        unfiltered = client.get("/api/dashboard/summary").json()
        filtered = client.get(
            "/api/dashboard/summary", params={"status": "Shipped", "month": "2025-02"}
        ).json()
        assert filtered["total_inventory_value"] == unfiltered["total_inventory_value"]
        assert filtered["low_stock_items"] == unfiltered["low_stock_items"]

    @pytest.mark.parametrize("quarter", ["Q1-2025", "Q2-2025", "Q3-2025", "Q4-2025"])
    def test_quarter_orders_value_matches_orders_endpoint(self, client, quarter):
        orders = client.get("/api/orders", params={"month": quarter}).json()
        summary = client.get("/api/dashboard/summary", params={"month": quarter}).json()
        assert summary["total_orders_value"] == pytest.approx(sum(o["total_value"] for o in orders))

    def test_unknown_quarter_matches_unfiltered(self, client):
        assert (
            client.get("/api/dashboard/summary", params={"month": "Q9-2025"}).json()
            == client.get("/api/dashboard/summary").json()
        )

    def test_combined_filters_match_orders_endpoint(self, client):
        params = {
            "warehouse": "Tokyo",
            "category": "Power Supplies",
            "status": "Backordered",
            "month": "Q3-2025",
        }
        orders = client.get("/api/orders", params=params).json()
        summary = client.get("/api/dashboard/summary", params=params).json()
        assert summary["pending_orders"] == len(orders)
        assert summary["total_orders_value"] == pytest.approx(sum(o["total_value"] for o in orders))


class TestReportFilterEdges:
    """Report endpoints accept the same filters as orders."""

    @pytest.mark.parametrize("url", FILTERED_REPORT_ENDPOINTS)
    def test_unknown_filter_values_return_empty(self, client, url):
        for params in [
            {"warehouse": "Nowhere"},
            {"category": "Unknown"},
            {"status": "Lost"},
            {"month": "2024-06"},
        ]:
            assert client.get(url, params=params).json() == []

    @pytest.mark.parametrize("url", FILTERED_REPORT_ENDPOINTS)
    def test_all_values_match_unfiltered(self, client, url):
        params = {"warehouse": "all", "category": "all", "status": "all", "month": "all"}
        assert client.get(url, params=params).json() == client.get(url).json()

    def test_quarterly_totals_match_orders(self, client):
        for quarter in client.get("/api/reports/quarterly").json():
            orders = client.get("/api/orders", params={"month": quarter["quarter"]}).json()
            assert quarter["total_orders"] == len(orders)
            assert quarter["total_revenue"] == round(sum(o["total_value"] for o in orders), 2)
            assert quarter["delivered_orders"] == sum(
                1 for o in orders if o["status"] == "Delivered"
            )

    def test_monthly_trends_match_orders(self, client):
        for month in client.get("/api/reports/monthly-trends").json():
            orders = client.get("/api/orders", params={"month": month["month"]}).json()
            assert month["order_count"] == len(orders)
            assert month["revenue"] == round(sum(o["total_value"] for o in orders), 2)

    def test_monthly_trends_paginated(self, client):
        full = client.get("/api/reports/monthly-trends").json()
        page = client.get("/api/reports/monthly-trends", params={"page": 2, "page_size": 3}).json()
        assert page["items"] == full[3:6]
        assert page["total"] == len(full)


class TestCategoryEndpointsEdges:
    """Category master data and insights edge cases."""

    def test_every_category_retrievable_by_id(self, client):
        for category in client.get("/api/categories").json():
            assert client.get(f"/api/categories/{category['id']}").json() == category

    def test_insights_route_not_shadowed_by_id_route(self, client):
        response = client.get("/api/categories/insights")
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    @pytest.mark.parametrize("warehouse", ["San Francisco", "London", "Tokyo"])
    def test_insights_per_warehouse_match_inventory(self, client, warehouse):
        inventory = client.get("/api/inventory", params={"warehouse": warehouse}).json()
        orders = client.get("/api/orders", params={"warehouse": warehouse}).json()
        insights = client.get("/api/categories/insights", params={"warehouse": warehouse}).json()
        assert sum(i["item_count"] for i in insights) == len(inventory)
        assert sum(i["order_count"] for i in insights) == sum(
            1 for o in orders if o["category"] in {i["category"]["name"] for i in insights}
        )
        for insight in insights:
            low = sorted(
                x["sku"]
                for x in inventory
                if x["category"] == insight["category"]["name"]
                and x["quantity_on_hand"] <= x["reorder_point"]
            )
            assert sorted(insight["low_stock_skus"]) == low

    def test_insights_all_warehouse_matches_unfiltered(self, client):
        assert (
            client.get("/api/categories/insights", params={"warehouse": "all"}).json()
            == client.get("/api/categories/insights").json()
        )

    def test_health_status_thresholds(self, client):
        for insight in client.get("/api/categories/insights").json():
            score = insight["health_score"]
            expected = "healthy" if score >= 75 else "watch" if score >= 50 else "critical"
            assert insight["health_status"] == expected


class TestRoutingErrors:
    """Unknown routes and unsupported methods."""

    def test_unknown_route_returns_404(self, client):
        assert client.get("/api/does-not-exist").status_code == 404

    @pytest.mark.parametrize(
        ("method", "url"),
        [
            ("post", "/api/inventory"),
            ("delete", "/api/orders/1"),
            ("put", "/api/tasks/TASK-1"),
            ("get", "/api/purchase-orders"),
            ("patch", "/api/restocking/orders"),
        ],
    )
    def test_unsupported_method_returns_405(self, client, method, url):
        assert getattr(client, method)(url).status_code == 405

    def test_cors_preflight_allowed(self, client):
        response = client.options(
            "/api/inventory",
            headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"},
        )
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] in {"*", "http://localhost:3000"}
