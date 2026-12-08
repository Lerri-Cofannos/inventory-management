"""
Tests for restocking recommendation and order endpoints.
"""


class TestRestockRecommendations:
    def test_recommendations_within_budget(self, client):
        response = client.get("/api/restocking/recommendations?budget=10000")
        assert response.status_code == 200
        data = response.json()
        assert data["total_cost"] <= 10000
        assert data["remaining_budget"] == round(10000 - data["total_cost"], 2)
        for item in data["items"]:
            assert item["quantity"] > 0
            assert item["lead_time_days"] > 0

    def test_zero_budget_returns_no_items(self, client):
        response = client.get("/api/restocking/recommendations?budget=0")
        assert response.status_code == 200
        assert response.json()["items"] == []

    def test_negative_budget_rejected(self, client):
        response = client.get("/api/restocking/recommendations?budget=-1")
        assert response.status_code == 400

    def test_increasing_trend_prioritized(self, client):
        data = client.get("/api/restocking/recommendations?budget=500000").json()
        demand = {d["item_sku"]: d for d in client.get("/api/demand").json()}
        trends = [demand[i["item_sku"]]["trend"] for i in data["items"]]
        assert trends == sorted(trends, key=lambda t: t != "increasing")


class TestRestockOrders:
    def test_submit_and_list_order(self, client):
        rec = client.get("/api/restocking/recommendations?budget=20000").json()
        payload = {
            "budget": 20000,
            "items": [{"item_sku": i["item_sku"], "quantity": i["quantity"]} for i in rec["items"]],
        }
        response = client.post("/api/restocking/orders", json=payload)
        assert response.status_code == 201
        order = response.json()
        assert order["status"] == "Submitted"
        assert order["lead_time_days"] == max(i["lead_time_days"] for i in order["items"])
        listed = client.get("/api/restocking/orders").json()
        assert listed[0]["id"] == order["id"]

    def test_empty_order_rejected(self, client):
        response = client.post("/api/restocking/orders", json={"budget": 100, "items": []})
        assert response.status_code == 400

    def test_unknown_sku_rejected(self, client):
        payload = {"budget": 1000, "items": [{"item_sku": "NOPE", "quantity": 1}]}
        assert client.post("/api/restocking/orders", json=payload).status_code == 400

    def test_over_budget_rejected(self, client):
        payload = {"budget": 1, "items": [{"item_sku": "MTR-304", "quantity": 10}]}
        assert client.post("/api/restocking/orders", json=payload).status_code == 400
