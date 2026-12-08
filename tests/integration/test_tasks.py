"""
Tests for task endpoints.
"""

NEW_TASK = {"title": "Audit Tokyo stock", "priority": "high", "dueDate": "2025-11-15"}


class TestTasks:
    def test_list_tasks(self, client):
        response = client.get("/api/tasks")
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    def test_create_task(self, client):
        response = client.post("/api/tasks", json=NEW_TASK)
        assert response.status_code == 201
        task = response.json()
        assert task["id"].startswith("TASK-")
        assert task["title"] == NEW_TASK["title"]
        assert task["priority"] == "high"
        assert task["dueDate"] == "2025-11-15"
        assert task["status"] == "pending"
        assert client.get("/api/tasks").json()[0]["id"] == task["id"]

    def test_create_task_rejects_invalid_input(self, client):
        assert client.post("/api/tasks", json={**NEW_TASK, "title": "  "}).status_code == 400
        assert client.post("/api/tasks", json={**NEW_TASK, "priority": "urgent"}).status_code == 400
        assert (
            client.post("/api/tasks", json={**NEW_TASK, "dueDate": "15/11/2025"}).status_code == 400
        )
        assert client.post("/api/tasks", json={"title": "No date"}).status_code == 422

    def test_toggle_task(self, client):
        task_id = client.post("/api/tasks", json=NEW_TASK).json()["id"]
        assert client.patch(f"/api/tasks/{task_id}").json()["status"] == "completed"
        assert client.patch(f"/api/tasks/{task_id}").json()["status"] == "pending"

    def test_delete_task(self, client):
        task_id = client.post("/api/tasks", json=NEW_TASK).json()["id"]
        response = client.delete(f"/api/tasks/{task_id}")
        assert response.status_code == 200
        assert task_id not in [t["id"] for t in client.get("/api/tasks").json()]

    def test_unknown_task_returns_404(self, client):
        assert client.patch("/api/tasks/TASK-999999").status_code == 404
        assert client.delete("/api/tasks/TASK-999999").status_code == 404
