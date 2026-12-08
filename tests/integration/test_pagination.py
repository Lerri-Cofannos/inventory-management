"""
Tests for opt-in server-side pagination on list endpoints.
"""
import math

import pytest

LIST_ENDPOINTS = [
    "/api/inventory",
    "/api/orders",
    "/api/demand",
    "/api/backlog",
    "/api/spending/transactions",
    "/api/restocking/orders",
    "/api/tasks",
    "/api/categories",
    "/api/categories/insights",
    "/api/reports/quarterly",
    "/api/reports/monthly-trends",
]

ENVELOPE_KEYS = {"items", "total", "page", "page_size", "total_pages"}


def with_params(url, params):
    separator = "&" if "?" in url else "?"
    return f"{url}{separator}{params}"


class TestPaginationEndpoints:
    """Test suite for pagination across list endpoints."""

    @pytest.mark.parametrize("url", LIST_ENDPOINTS)
    def test_unpaginated_returns_plain_list(self, client, url):
        """Test that omitting page keeps the original list response."""
        response = client.get(url)
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    @pytest.mark.parametrize("url", LIST_ENDPOINTS)
    def test_paginated_envelope_shape(self, client, url):
        """Test that page returns the envelope with consistent metadata."""
        full = client.get(url).json()

        response = client.get(with_params(url, "page=1&page_size=3"))
        assert response.status_code == 200

        data = response.json()
        assert set(data.keys()) == ENVELOPE_KEYS
        assert isinstance(data["items"], list)
        assert data["total"] == len(full)
        assert data["page"] == 1
        assert data["page_size"] == 3
        assert data["total_pages"] == max(1, math.ceil(len(full) / 3))
        assert data["items"] == full[:3]

    def test_default_page_size(self, client):
        """Test that page_size defaults to 10."""
        data = client.get("/api/orders?page=1").json()
        assert data["page_size"] == 10
        assert len(data["items"]) == 10

    @pytest.mark.parametrize("page_size", [1, 5, 25, 100])
    def test_page_sizes(self, client, page_size):
        """Test that pages contain at most page_size items."""
        data = client.get(f"/api/orders?page=1&page_size={page_size}").json()
        assert len(data["items"]) == min(page_size, data["total"])
        assert data["total_pages"] == math.ceil(data["total"] / page_size)

    def test_pages_cover_full_list_in_order(self, client):
        """Test that concatenating all pages yields the full list."""
        full = client.get("/api/inventory").json()
        first = client.get("/api/inventory?page=1&page_size=7").json()

        collected = []
        for page in range(1, first["total_pages"] + 1):
            collected.extend(
                client.get(f"/api/inventory?page={page}&page_size=7").json()["items"]
            )

        assert [i["id"] for i in collected] == [i["id"] for i in full]

    def test_last_partial_page(self, client):
        """Test that the last page holds the remaining items."""
        full = client.get("/api/inventory").json()
        page_size = 7
        assert len(full) % page_size != 0

        last_page = math.ceil(len(full) / page_size)
        data = client.get(f"/api/inventory?page={last_page}&page_size={page_size}").json()

        assert data["page"] == last_page
        assert len(data["items"]) == len(full) % page_size
        assert data["items"] == full[(last_page - 1) * page_size:]

    def test_out_of_range_page(self, client):
        """Test that a page beyond the last returns empty items, not an error."""
        full = client.get("/api/orders").json()

        response = client.get("/api/orders?page=999&page_size=10")
        assert response.status_code == 200

        data = response.json()
        assert data["items"] == []
        assert data["total"] == len(full)
        assert data["page"] == 999
        assert data["total_pages"] == math.ceil(len(full) / 10)

    def test_empty_list_has_one_total_page(self, client):
        """Test that an empty result still reports total_pages of 1."""
        data = client.get("/api/orders?warehouse=Nowhere&page=1").json()
        assert data["items"] == []
        assert data["total"] == 0
        assert data["total_pages"] == 1

    def test_orders_status_filter_with_pagination(self, client):
        """Test that pagination is applied after filters."""
        filtered = client.get("/api/orders?status=Delivered").json()

        data = client.get("/api/orders?status=Delivered&page=2&page_size=20").json()
        assert data["total"] == len(filtered)
        assert data["total"] < len(client.get("/api/orders").json())
        assert data["items"] == filtered[20:40]
        for order in data["items"]:
            assert order["status"].lower() == "delivered"

    def test_orders_multiple_filters_with_pagination(self, client):
        """Test that warehouse, category and month filters combine with pagination."""
        params = "warehouse=Tokyo&category=Sensors&month=Q2-2025"
        filtered = client.get(f"/api/orders?{params}").json()

        data = client.get(f"/api/orders?{params}&page=1&page_size=5").json()
        assert data["total"] == len(filtered)
        assert data["items"] == filtered[:5]
        for order in data["items"]:
            assert order["warehouse"] == "Tokyo"
            assert order["category"].lower() == "sensors"

    def test_inventory_warehouse_filter_with_pagination(self, client):
        """Test that inventory warehouse filter combines with pagination."""
        filtered = client.get("/api/inventory?warehouse=London").json()

        data = client.get("/api/inventory?warehouse=London&page=1&page_size=4").json()
        assert data["total"] == len(filtered)
        assert data["items"] == filtered[:4]

    def test_tasks_pagination_after_creation(self, client):
        """Test that tasks pagination reflects created tasks newest first."""
        created_ids = []
        for i in range(3):
            payload = {"title": f"Pagination task {i}", "priority": "low", "dueDate": "2025-12-31"}
            response = client.post("/api/tasks", json=payload)
            assert response.status_code == 201
            created_ids.append(response.json()["id"])

        try:
            full = client.get("/api/tasks").json()
            data = client.get("/api/tasks?page=1&page_size=2").json()
            assert data["total"] == len(full)
            assert data["items"] == full[:2]
            assert data["items"][0]["id"] == created_ids[-1]
        finally:
            for task_id in created_ids:
                client.delete(f"/api/tasks/{task_id}")

    @pytest.mark.parametrize(
        "params",
        ["page=0", "page=-1", "page=1&page_size=0", "page=1&page_size=101", "page=abc"],
    )
    @pytest.mark.parametrize(
        "url",
        ["/api/orders", "/api/categories", "/api/restocking/recommendations?budget=1000"],
    )
    def test_invalid_pagination_params(self, client, url, params):
        """Test that invalid page or page_size values are rejected."""
        response = client.get(with_params(url, params))
        assert response.status_code == 422


class TestRestockRecommendationsPagination:
    """Test suite for pagination of restock recommendation items."""

    BUDGET = 100000

    def test_unpaginated_shape_unchanged(self, client):
        """Test that omitting page keeps the original response keys."""
        data = client.get(f"/api/restocking/recommendations?budget={self.BUDGET}").json()
        assert set(data.keys()) == {"budget", "total_cost", "remaining_budget", "items"}

    def test_paginated_items_and_totals(self, client):
        """Test that only items are paginated and totals cover all items."""
        full = client.get(f"/api/restocking/recommendations?budget={self.BUDGET}").json()
        assert len(full["items"]) > 2

        data = client.get(
            f"/api/restocking/recommendations?budget={self.BUDGET}&page=1&page_size=2"
        ).json()

        assert set(data.keys()) == {
            "budget", "total_cost", "remaining_budget", "items",
            "total", "page", "page_size", "total_pages",
        }
        assert data["items"] == full["items"][:2]
        assert data["total"] == len(full["items"])
        assert data["page"] == 1
        assert data["page_size"] == 2
        assert data["total_pages"] == math.ceil(len(full["items"]) / 2)
        assert data["budget"] == full["budget"]
        assert data["total_cost"] == full["total_cost"]
        assert data["remaining_budget"] == full["remaining_budget"]

    def test_out_of_range_page(self, client):
        """Test that a page beyond the last returns empty items with full totals."""
        full = client.get(f"/api/restocking/recommendations?budget={self.BUDGET}").json()

        data = client.get(
            f"/api/restocking/recommendations?budget={self.BUDGET}&page=50&page_size=10"
        ).json()
        assert data["items"] == []
        assert data["total"] == len(full["items"])
        assert data["total_cost"] == full["total_cost"]
