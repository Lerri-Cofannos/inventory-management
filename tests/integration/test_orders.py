"""
Tests for orders API endpoints.
"""
import pytest

WAREHOUSES = ["San Francisco", "London", "Tokyo"]
STATUSES = ["Delivered", "Shipped", "Processing", "Backordered"]
QUARTERS = {
    "Q1-2025": ["2025-01", "2025-02", "2025-03"],
    "Q2-2025": ["2025-04", "2025-05", "2025-06"],
    "Q3-2025": ["2025-07", "2025-08", "2025-09"],
    "Q4-2025": ["2025-10", "2025-11", "2025-12"],
}


class TestOrdersEndpoints:
    """Test suite for order list and detail endpoints."""

    def test_get_all_orders(self, client):
        """Test getting all orders."""
        response = client.get("/api/orders")
        assert response.status_code == 200

        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        for field in ["id", "order_number", "customer", "items", "status", "order_date",
                      "expected_delivery", "total_value", "warehouse", "category"]:
            assert field in data[0]

    def test_get_order_by_id(self, client):
        """Test getting a specific order by ID."""
        first = client.get("/api/orders").json()[0]

        response = client.get(f"/api/orders/{first['id']}")
        assert response.status_code == 200
        assert response.json() == first

    def test_get_nonexistent_order(self, client):
        """Test getting an order that doesn't exist."""
        response = client.get("/api/orders/nonexistent-order-999")
        assert response.status_code == 404
        assert "not found" in response.json()["detail"].lower()

    @pytest.mark.parametrize("warehouse", WAREHOUSES)
    def test_get_orders_by_warehouse(self, client, warehouse):
        """Test filtering orders by each warehouse."""
        data = client.get("/api/orders", params={"warehouse": warehouse}).json()
        assert len(data) > 0
        assert all(order["warehouse"] == warehouse for order in data)

    def test_warehouses_partition_all_orders(self, client):
        """Test that per-warehouse results add up to the unfiltered list."""
        total = len(client.get("/api/orders").json())
        per_warehouse = sum(
            len(client.get("/api/orders", params={"warehouse": w}).json()) for w in WAREHOUSES
        )
        assert per_warehouse == total

    @pytest.mark.parametrize("status", STATUSES)
    def test_get_orders_by_status(self, client, status):
        """Test filtering orders by each status."""
        data = client.get("/api/orders", params={"status": status}).json()
        assert len(data) > 0
        assert all(order["status"] == status for order in data)

    @pytest.mark.parametrize("status", ["delivered", "DELIVERED", "Delivered"])
    def test_status_filter_is_case_insensitive(self, client, status):
        """Test that status filtering ignores case."""
        expected = client.get("/api/orders", params={"status": "Delivered"}).json()
        assert client.get("/api/orders", params={"status": status}).json() == expected

    def test_category_filter_is_case_insensitive(self, client):
        """Test that category filtering ignores case."""
        expected = client.get("/api/orders", params={"category": "Sensors"}).json()
        assert len(expected) > 0
        assert client.get("/api/orders", params={"category": "sEnSoRs"}).json() == expected

    def test_warehouse_filter_is_case_sensitive(self, client):
        """Test that warehouse filtering is an exact match."""
        assert client.get("/api/orders", params={"warehouse": "tokyo"}).json() == []

    def test_all_value_disables_every_filter(self, client):
        """Test that 'all' on every filter returns the unfiltered list."""
        unfiltered = client.get("/api/orders").json()
        params = {"warehouse": "all", "category": "all", "status": "all", "month": "all"}
        assert client.get("/api/orders", params=params).json() == unfiltered

    def test_empty_filter_values_are_ignored(self, client):
        """Test that empty filter values behave like no filter."""
        unfiltered = client.get("/api/orders").json()
        params = {"warehouse": "", "category": "", "status": "", "month": ""}
        assert client.get("/api/orders", params=params).json() == unfiltered

    def test_unknown_filter_values_return_empty_list(self, client):
        """Test that unknown filter values match nothing."""
        for params in [
            {"warehouse": "Paris"},
            {"category": "Unknown"},
            {"status": "Lost"},
            {"month": "2024-01"},
        ]:
            response = client.get("/api/orders", params=params)
            assert response.status_code == 200
            assert response.json() == []

    def test_get_orders_by_month(self, client):
        """Test filtering orders by a single month."""
        data = client.get("/api/orders", params={"month": "2025-03"}).json()
        assert len(data) > 0
        assert all(order["order_date"].startswith("2025-03") for order in data)

    @pytest.mark.parametrize(("quarter", "months"), QUARTERS.items())
    def test_get_orders_by_quarter(self, client, quarter, months):
        """Test filtering orders by quarter."""
        data = client.get("/api/orders", params={"month": quarter}).json()
        expected = sum(len(client.get("/api/orders", params={"month": m}).json()) for m in months)
        assert len(data) == expected
        assert all(order["order_date"][:7] in months for order in data)

    def test_unknown_quarter_returns_all_orders(self, client):
        """Test that an unsupported quarter label leaves orders unfiltered."""
        unfiltered = client.get("/api/orders").json()
        assert client.get("/api/orders", params={"month": "Q5-2025"}).json() == unfiltered
        assert client.get("/api/orders", params={"month": "Q1-2024"}).json() == unfiltered

    def test_all_four_filters_combined(self, client):
        """Test that warehouse, category, status and quarter filters combine."""
        params = {
            "warehouse": "London",
            "category": "sensors",
            "status": "delivered",
            "month": "Q2-2025",
        }
        data = client.get("/api/orders", params=params).json()
        for order in data:
            assert order["warehouse"] == "London"
            assert order["category"].lower() == "sensors"
            assert order["status"] == "Delivered"
            assert order["order_date"][:7] in QUARTERS["Q2-2025"]

        unfiltered = client.get("/api/orders").json()
        expected = [
            o
            for o in unfiltered
            if o["warehouse"] == "London"
            and o["category"].lower() == "sensors"
            and o["status"] == "Delivered"
            and o["order_date"][:7] in QUARTERS["Q2-2025"]
        ]
        assert data == expected

    def test_order_total_value_matches_items(self, client):
        """Test that order totals equal the sum of their line items."""
        for order in client.get("/api/orders").json():
            calculated = sum(item["quantity"] * item["unit_price"] for item in order["items"])
            assert abs(order["total_value"] - calculated) < 0.01

    def test_delivered_orders_have_actual_delivery(self, client):
        """Test that every delivered order records an actual delivery date."""
        delivered = [o for o in client.get("/api/orders").json() if o["status"] == "Delivered"]
        assert delivered
        missing = [o["id"] for o in delivered if not o.get("actual_delivery")]
        assert missing == []
