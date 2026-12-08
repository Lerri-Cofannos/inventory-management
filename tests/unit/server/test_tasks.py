import pytest
from pure.errors import DomainError
from pure.tasks import TASK_PRIORITIES, build_task, toggled_status, validate_task


class TestValidateTask:
    @pytest.mark.parametrize("priority", sorted(TASK_PRIORITIES))
    def test_valid_returns_stripped_title(self, priority):
        assert validate_task("  Call supplier  ", priority, "2025-06-01") == "Call supplier"

    @pytest.mark.parametrize("title", ["", "   ", "\t\n"])
    def test_blank_title(self, title):
        with pytest.raises(DomainError) as exc:
            validate_task(title, "high", "bad-date")
        assert (exc.value.status_code, exc.value.detail) == (400, "Title is required")

    @pytest.mark.parametrize("priority", ["urgent", "HIGH", ""])
    def test_bad_priority(self, priority):
        with pytest.raises(DomainError) as exc:
            validate_task("t", priority, "bad-date")
        assert exc.value.detail == "Priority must be high, medium or low"

    def test_bad_due_date(self):
        with pytest.raises(DomainError) as exc:
            validate_task("t", "low", "2025-02-30")
        assert (exc.value.status_code, exc.value.detail) == (400, "dueDate must be YYYY-MM-DD")


def test_build_task():
    assert build_task(7, "Title", "low", "2025-01-01") == {
        "id": "TASK-7",
        "title": "Title",
        "priority": "low",
        "dueDate": "2025-01-01",
        "status": "pending",
    }


@pytest.mark.parametrize(
    ("status", "expected"),
    [("pending", "completed"), ("completed", "pending"), ("other", "pending")],
)
def test_toggled_status(status, expected):
    assert toggled_status(status) == expected
