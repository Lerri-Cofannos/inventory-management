class TestCategories:
    def test_list_categories(self, client):
        response = client.get("/api/categories")
        assert response.status_code == 200
        data = response.json()
        assert {c["name"] for c in data} == {
            "Actuators",
            "Circuit Boards",
            "Controllers",
            "Power Supplies",
            "Sensors",
        }
        for c in data:
            assert c["color"].startswith("#")
            assert c["abc_class"] in {"A", "B", "C"}
            assert c["lead_time_days"] > 0

    def test_every_inventory_item_has_known_category(self, client):
        names = {c["name"] for c in client.get("/api/categories").json()}
        for item in client.get("/api/inventory").json():
            assert item["category"] in names

    def test_get_category_by_id(self, client):
        response = client.get("/api/categories/sensors")
        assert response.status_code == 200
        assert response.json()["name"] == "Sensors"

    def test_get_unknown_category_returns_404(self, client):
        assert client.get("/api/categories/unknown").status_code == 404

    def test_insights_cover_all_categories_sorted_by_health(self, client):
        data = client.get("/api/categories/insights").json()
        assert len(data) == 5
        scores = [i["health_score"] for i in data]
        assert scores == sorted(scores)
        for i in data:
            assert 0 <= i["health_score"] <= 100
            assert i["health_status"] in {"healthy", "watch", "critical"}
            assert i["low_stock_count"] == len(i["low_stock_skus"])
            assert i["recommendations"]

    def test_insights_match_inventory_totals(self, client):
        inventory = client.get("/api/inventory").json()
        insights = client.get("/api/categories/insights").json()
        assert sum(i["item_count"] for i in insights) == len(inventory)
        assert sum(i["total_units"] for i in insights) == sum(
            x["quantity_on_hand"] for x in inventory
        )

    def test_insights_warehouse_filter(self, client):
        all_items = sum(i["item_count"] for i in client.get("/api/categories/insights").json())
        tokyo = client.get("/api/categories/insights", params={"warehouse": "Tokyo"}).json()
        assert sum(i["item_count"] for i in tokyo) < all_items

    def test_restocking_lead_time_comes_from_category(self, client):
        lead_times = {c["name"]: c["lead_time_days"] for c in client.get("/api/categories").json()}
        rec = client.get("/api/restocking/recommendations", params={"budget": 100000}).json()
        for item in rec["items"]:
            assert item["lead_time_days"] == lead_times.get(item["category"], 14)
