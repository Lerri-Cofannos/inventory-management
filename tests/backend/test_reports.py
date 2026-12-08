"""
Tests for quarterly and monthly report endpoints.
"""
from mock_data import orders


class TestQuarterlyReport:
    def test_unfiltered_report(self, client):
        response = client.get("/api/reports/quarterly")
        assert response.status_code == 200
        data = response.json()
        assert len(data) > 0
        for row in data:
            assert isinstance(row["fulfillment_rate"], (int, float))
            assert row["total_revenue"] == round(row["total_revenue"], 2)

    def test_warehouse_filter_narrows_orders(self, client):
        data = client.get("/api/reports/quarterly?warehouse=Tokyo").json()
        expected = sum(1 for o in orders if o["warehouse"] == "Tokyo" and "2025" in o["order_date"])
        assert sum(row["total_orders"] for row in data) == expected

    def test_month_filter_keeps_only_that_quarter(self, client):
        data = client.get("/api/reports/quarterly?month=2025-01").json()
        assert [row["quarter"] for row in data] == ["Q1-2025"]

    def test_status_filter_gives_full_fulfillment(self, client):
        data = client.get("/api/reports/quarterly?status=delivered").json()
        assert len(data) > 0
        for row in data:
            assert row["fulfillment_rate"] == 100


class TestMonthlyTrends:
    def test_unfiltered_report(self, client):
        response = client.get("/api/reports/monthly-trends")
        assert response.status_code == 200
        data = response.json()
        assert len(data) > 0
        for row in data:
            assert row["revenue"] == round(row["revenue"], 2)

    def test_month_filter_returns_only_that_month(self, client):
        data = client.get("/api/reports/monthly-trends?month=2025-01").json()
        assert [row["month"] for row in data] == ["2025-01"]
        assert data[0]["order_count"] == sum(1 for o in orders if "2025-01" in o["order_date"])

    def test_category_filter_narrows_orders(self, client):
        full = client.get("/api/reports/monthly-trends").json()
        filtered = client.get("/api/reports/monthly-trends?category=Sensors").json()
        assert sum(r["order_count"] for r in filtered) < sum(r["order_count"] for r in full)

    def test_status_filter_gives_only_delivered(self, client):
        data = client.get("/api/reports/monthly-trends?status=delivered").json()
        assert len(data) > 0
        for row in data:
            assert row["order_count"] == row["delivered_count"]
