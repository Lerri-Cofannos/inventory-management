"""
Tests for purchase order endpoints.
"""
import pytest
from main import purchase_orders

BACKLOG_ID = "1"
NEW_PO = {
    "backlog_item_id": BACKLOG_ID,
    "supplier_name": "  Acme Components  ",
    "quantity": 500,
    "unit_cost": 12.5,
    "expected_delivery_date": "2026-01-15",
    "notes": "Rush order",
}


@pytest.fixture(autouse=True)
def clean_purchase_orders():
    """Reset in-memory purchase orders before and after each test."""
    purchase_orders.clear()
    yield
    purchase_orders.clear()


class TestCreatePurchaseOrder:
    def test_create_purchase_order(self, client):
        response = client.post("/api/purchase-orders", json=NEW_PO)
        assert response.status_code == 201
        po = response.json()
        assert po["id"].startswith("PO-")
        assert po["backlog_item_id"] == BACKLOG_ID
        assert po["supplier_name"] == "Acme Components"
        assert po["quantity"] == 500
        assert po["unit_cost"] == 12.5
        assert po["expected_delivery_date"] == "2026-01-15"
        assert po["status"] == "Pending"
        assert po["created_date"]
        assert po["notes"] == "Rush order"

    def test_ids_are_unique(self, client):
        first = client.post("/api/purchase-orders", json=NEW_PO).json()
        second = client.post("/api/purchase-orders", json={**NEW_PO, "backlog_item_id": "2"}).json()
        assert first["id"] != second["id"]

    def test_unknown_backlog_item_returns_404(self, client):
        response = client.post("/api/purchase-orders", json={**NEW_PO, "backlog_item_id": "NOPE"})
        assert response.status_code == 404

    def test_invalid_input_rejected(self, client):
        assert (
            client.post("/api/purchase-orders", json={**NEW_PO, "supplier_name": "   "}).status_code
            == 400
        )
        assert (
            client.post("/api/purchase-orders", json={**NEW_PO, "quantity": 0}).status_code == 400
        )
        assert (
            client.post("/api/purchase-orders", json={**NEW_PO, "unit_cost": -1}).status_code == 400
        )
        assert (
            client.post(
                "/api/purchase-orders", json={**NEW_PO, "expected_delivery_date": "15/01/2026"}
            ).status_code
            == 400
        )

    def test_duplicate_purchase_order_rejected(self, client):
        assert client.post("/api/purchase-orders", json=NEW_PO).status_code == 201
        assert client.post("/api/purchase-orders", json=NEW_PO).status_code == 400

    def test_created_purchase_order_marks_backlog_item(self, client):
        backlog = {item["id"]: item for item in client.get("/api/backlog").json()}
        assert backlog[BACKLOG_ID]["has_purchase_order"] is False
        client.post("/api/purchase-orders", json=NEW_PO)
        backlog = {item["id"]: item for item in client.get("/api/backlog").json()}
        assert backlog[BACKLOG_ID]["has_purchase_order"] is True


class TestGetPurchaseOrder:
    def test_get_after_create(self, client):
        created = client.post("/api/purchase-orders", json=NEW_PO).json()
        response = client.get(f"/api/purchase-orders/{BACKLOG_ID}")
        assert response.status_code == 200
        assert response.json() == created

    def test_get_without_purchase_order_returns_404(self, client):
        response = client.get(f"/api/purchase-orders/{BACKLOG_ID}")
        assert response.status_code == 404
        assert "detail" in response.json()
