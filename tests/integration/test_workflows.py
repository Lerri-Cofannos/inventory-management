"""
End-to-end API workflows for tasks, restocking orders and purchase orders.
"""
from datetime import datetime, timedelta

import pytest

TASK = {"title": "Cycle count Tokyo", "priority": "low", "dueDate": "2025-12-01"}


def create_po(client, backlog_item_id, **overrides):
    payload = {
        "backlog_item_id": backlog_item_id,
        "supplier_name": "Acme Components",
        "quantity": 100,
        "unit_cost": 9.5,
        "expected_delivery_date": "2026-02-01",
        **overrides,
    }
    return client.post("/api/purchase-orders", json=payload)


class TestTaskWorkflow:
    """Task lifecycle: create, list, toggle, delete."""

    def test_full_lifecycle(self, client):
        before = client.get("/api/tasks").json()

        created = client.post("/api/tasks", json=TASK)
        assert created.status_code == 201
        task = created.json()
        assert client.get("/api/tasks").json() == [task, *before]

        completed = client.patch(f"/api/tasks/{task['id']}")
        assert completed.status_code == 200
        assert completed.json() == {**task, "status": "completed"}
        assert client.get("/api/tasks").json()[0]["status"] == "completed"

        deleted = client.delete(f"/api/tasks/{task['id']}")
        assert deleted.status_code == 200
        assert deleted.json()["id"] == task["id"]
        assert client.get("/api/tasks").json() == before

        assert client.patch(f"/api/tasks/{task['id']}").status_code == 404
        assert client.delete(f"/api/tasks/{task['id']}").status_code == 404

    def test_tasks_listed_newest_first_with_unique_ids(self, client):
        ids = [
            client.post("/api/tasks", json={**TASK, "title": f"Task {i}"}).json()["id"]
            for i in range(3)
        ]
        assert len(set(ids)) == 3
        listed = [t["id"] for t in client.get("/api/tasks").json()]
        assert listed[:3] == list(reversed(ids))

    def test_deleting_one_task_keeps_others(self, client):
        first = client.post("/api/tasks", json={**TASK, "title": "Keep"}).json()
        second = client.post("/api/tasks", json={**TASK, "title": "Remove"}).json()
        client.delete(f"/api/tasks/{second['id']}")
        listed = client.get("/api/tasks").json()
        assert first in listed
        assert second["id"] not in [t["id"] for t in listed]

    def test_default_priority_is_medium(self, client):
        task = client.post("/api/tasks", json={"title": "Default", "dueDate": "2025-12-01"}).json()
        assert task["priority"] == "medium"

    def test_title_is_trimmed(self, client):
        task = client.post("/api/tasks", json={**TASK, "title": "  Padded title  "}).json()
        assert task["title"] == "Padded title"

    @pytest.mark.parametrize("priority", ["high", "medium", "low"])
    def test_each_priority_accepted(self, client, priority):
        assert (
            client.post("/api/tasks", json={**TASK, "priority": priority}).json()["priority"]
            == priority
        )

    @pytest.mark.parametrize("priority", ["HIGH", "urgent", ""])
    def test_invalid_priority_rejected(self, client, priority):
        response = client.post("/api/tasks", json={**TASK, "priority": priority})
        assert response.status_code == 400
        assert "priority" in response.json()["detail"].lower()

    @pytest.mark.parametrize("due_date", ["2025-13-01", "2025-02-30", "tomorrow", "2025/12/01", ""])
    def test_invalid_due_date_rejected(self, client, due_date):
        response = client.post("/api/tasks", json={**TASK, "dueDate": due_date})
        assert response.status_code == 400
        assert "dueDate" in response.json()["detail"]

    def test_rejected_task_is_not_stored(self, client):
        before = client.get("/api/tasks").json()
        client.post("/api/tasks", json={**TASK, "title": ""})
        assert client.get("/api/tasks").json() == before

    @pytest.mark.parametrize(
        "payload",
        [
            {},
            {"dueDate": "2025-12-01"},
            {"title": "No date"},
            {"title": 123, "dueDate": "2025-12-01"},
            {"title": "Bad priority type", "priority": 1, "dueDate": "2025-12-01"},
        ],
    )
    def test_malformed_payload_returns_422(self, client, payload):
        response = client.post("/api/tasks", json=payload)
        assert response.status_code == 422
        assert isinstance(response.json()["detail"], list)

    def test_non_json_body_returns_422(self, client):
        response = client.post(
            "/api/tasks", content="not json", headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 422


class TestRestockOrderWorkflow:
    """Restocking: recommend within budget, submit, list."""

    def test_recommend_then_submit_matches_totals(self, client):
        rec = client.get("/api/restocking/recommendations", params={"budget": 50000}).json()
        assert rec["items"]
        payload = {
            "budget": 50000,
            "items": [{"item_sku": i["item_sku"], "quantity": i["quantity"]} for i in rec["items"]],
        }

        order = client.post("/api/restocking/orders", json=payload).json()
        assert order["total_cost"] == rec["total_cost"]
        assert order["items"] == rec["items"]
        assert order["id"].startswith("RST-")
        assert order["order_number"].startswith(f"RST-{datetime.now().astimezone().year}-")

    def test_expected_delivery_uses_longest_lead_time(self, client):
        lead_times = {c["name"]: c["lead_time_days"] for c in client.get("/api/categories").json()}
        demand = client.get("/api/demand").json()
        skus = [d["item_sku"] for d in demand[:3]]
        payload = {"budget": 10_000_000, "items": [{"item_sku": s, "quantity": 1} for s in skus]}

        order = client.post("/api/restocking/orders", json=payload).json()
        expected_lead = max(lead_times.get(d["category"], 14) for d in demand[:3])
        assert order["lead_time_days"] == expected_lead
        expected = datetime.now().astimezone().date() + timedelta(days=expected_lead)
        assert order["expected_delivery"] in {
            expected.isoformat(),
            (expected + timedelta(days=1)).isoformat(),
        }

    def test_line_item_costs(self, client):
        demand = {d["item_sku"]: d for d in client.get("/api/demand").json()}
        sku = next(iter(demand))
        order = client.post(
            "/api/restocking/orders",
            json={"budget": 1e9, "items": [{"item_sku": sku, "quantity": 3}]},
        ).json()
        line = order["items"][0]
        assert line["unit_cost"] == demand[sku]["unit_cost"]
        assert line["total_cost"] == round(3 * demand[sku]["unit_cost"], 2)
        assert order["total_cost"] == line["total_cost"]

    def test_orders_listed_newest_first(self, client):
        sku = client.get("/api/demand").json()[0]["item_sku"]
        ids = [
            client.post(
                "/api/restocking/orders",
                json={"budget": 1e9, "items": [{"item_sku": sku, "quantity": q}]},
            ).json()["id"]
            for q in (1, 2)
        ]
        assert ids[0] != ids[1]
        assert [o["id"] for o in client.get("/api/restocking/orders").json()][:2] == list(
            reversed(ids)
        )

    def test_budget_exactly_equal_to_total_is_accepted(self, client):
        demand = client.get("/api/demand").json()[0]
        cost = round(2 * demand["unit_cost"], 2)
        payload = {"budget": cost, "items": [{"item_sku": demand["item_sku"], "quantity": 2}]}
        assert client.post("/api/restocking/orders", json=payload).status_code == 201

    @pytest.mark.parametrize("quantity", [0, -5])
    def test_non_positive_quantity_rejected(self, client, quantity):
        sku = client.get("/api/demand").json()[0]["item_sku"]
        response = client.post(
            "/api/restocking/orders",
            json={"budget": 1e9, "items": [{"item_sku": sku, "quantity": quantity}]},
        )
        assert response.status_code == 400
        assert "must be positive" in response.json()["detail"]

    def test_one_bad_line_rejects_whole_order(self, client):
        before = client.get("/api/restocking/orders").json()
        sku = client.get("/api/demand").json()[0]["item_sku"]
        payload = {
            "budget": 1e9,
            "items": [{"item_sku": sku, "quantity": 1}, {"item_sku": "NOPE", "quantity": 1}],
        }
        response = client.post("/api/restocking/orders", json=payload)
        assert response.status_code == 400
        assert "NOPE" in response.json()["detail"]
        assert client.get("/api/restocking/orders").json() == before

    @pytest.mark.parametrize(
        "payload",
        [
            {},
            {"budget": 100},
            {"items": []},
            {"budget": "lots", "items": []},
            {"budget": 100, "items": [{"item_sku": "WDG-001"}]},
            {"budget": 100, "items": [{"item_sku": "WDG-001", "quantity": "two"}]},
        ],
    )
    def test_malformed_order_returns_422(self, client, payload):
        assert client.post("/api/restocking/orders", json=payload).status_code == 422

    @pytest.mark.parametrize("query", ["", "?budget=abc"])
    def test_recommendations_require_numeric_budget(self, client, query):
        assert client.get(f"/api/restocking/recommendations{query}").status_code == 422

    def test_recommendations_skip_items_too_expensive_for_remaining_budget(self, client):
        demand = client.get("/api/demand").json()
        cheapest = min(
            d["unit_cost"] for d in demand if d["forecasted_demand"] > d["current_demand"]
        )
        rec = client.get("/api/restocking/recommendations", params={"budget": cheapest}).json()
        assert len(rec["items"]) == 1
        assert rec["items"][0]["unit_cost"] == cheapest
        assert rec["remaining_budget"] == round(cheapest - rec["total_cost"], 2)

    def test_recommendations_never_exceed_shortfall(self, client):
        demand = {d["item_sku"]: d for d in client.get("/api/demand").json()}
        rec = client.get("/api/restocking/recommendations", params={"budget": 1e9}).json()
        growing = {s for s, d in demand.items() if d["forecasted_demand"] > d["current_demand"]}
        assert {i["item_sku"] for i in rec["items"]} == growing
        for item in rec["items"]:
            d = demand[item["item_sku"]]
            assert item["quantity"] == d["forecasted_demand"] - d["current_demand"]


class TestPurchaseOrderWorkflow:
    """Purchase orders: create for a backlog item, then read it back."""

    def test_create_then_get_for_every_backlog_item(self, client):
        backlog = client.get("/api/backlog").json()
        assert backlog
        for item in backlog:
            if item["has_purchase_order"]:
                continue
            created = create_po(client, item["id"], notes=None)
            assert created.status_code == 201
            assert client.get(f"/api/purchase-orders/{item['id']}").json() == created.json()
        assert all(item["has_purchase_order"] for item in client.get("/api/backlog").json())

    def test_notes_are_optional(self, client):
        backlog_id = client.get("/api/backlog").json()[0]["id"]
        response = create_po(client, backlog_id)
        assert response.status_code == 201
        assert response.json()["notes"] is None

    def test_created_date_is_now(self, client):
        backlog_id = client.get("/api/backlog").json()[0]["id"]
        po = create_po(client, backlog_id).json()
        now = datetime.now().astimezone()
        created = datetime.strptime(po["created_date"], "%Y-%m-%dT%H:%M:%S").replace(
            tzinfo=now.tzinfo
        )
        assert abs((now - created).total_seconds()) < 60

    def test_zero_unit_cost_allowed(self, client):
        backlog_id = client.get("/api/backlog").json()[0]["id"]
        assert create_po(client, backlog_id, unit_cost=0).status_code == 201

    def test_validation_order_reports_missing_backlog_first(self, client):
        response = create_po(client, "NOPE", supplier_name="", quantity=0)
        assert response.status_code == 404
        assert "NOPE" in response.json()["detail"]

    def test_rejected_purchase_order_is_not_stored(self, client):
        backlog_id = client.get("/api/backlog").json()[0]["id"]
        assert create_po(client, backlog_id, quantity=-1).status_code == 400
        assert client.get(f"/api/purchase-orders/{backlog_id}").status_code == 404

    def test_duplicate_error_names_backlog_item(self, client):
        backlog_id = client.get("/api/backlog").json()[0]["id"]
        create_po(client, backlog_id)
        response = create_po(client, backlog_id, supplier_name="Other Supplier")
        assert response.status_code == 400
        assert "already has a purchase order" in response.json()["detail"]
        assert (
            client.get(f"/api/purchase-orders/{backlog_id}").json()["supplier_name"]
            == "Acme Components"
        )

    def test_get_unknown_backlog_item_returns_404(self, client):
        response = client.get("/api/purchase-orders/NOPE")
        assert response.status_code == 404
        assert "NOPE" in response.json()["detail"]

    @pytest.mark.parametrize(
        "missing",
        ["backlog_item_id", "supplier_name", "quantity", "unit_cost", "expected_delivery_date"],
    )
    def test_missing_required_field_returns_422(self, client, missing):
        payload = {
            "backlog_item_id": "1",
            "supplier_name": "Acme",
            "quantity": 1,
            "unit_cost": 1.0,
            "expected_delivery_date": "2026-01-01",
        }
        payload.pop(missing)
        response = client.post("/api/purchase-orders", json=payload)
        assert response.status_code == 422
        assert any(missing in err["loc"] for err in response.json()["detail"])

    def test_wrong_types_return_422(self, client):
        backlog_id = client.get("/api/backlog").json()[0]["id"]
        assert create_po(client, backlog_id, quantity="many").status_code == 422
        assert create_po(client, backlog_id, unit_cost="cheap").status_code == 422
