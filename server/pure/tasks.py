from pure.errors import DomainError
from pure.validation import is_iso_date

TASK_PRIORITIES = {"high", "medium", "low"}


def validate_task(title: str, priority: str, due_date: str) -> str:
    title = title.strip()
    if not title:
        raise DomainError(400, "Title is required")
    if priority not in TASK_PRIORITIES:
        raise DomainError(400, "Priority must be high, medium or low")
    if not is_iso_date(due_date):
        raise DomainError(400, "dueDate must be YYYY-MM-DD")
    return title


def build_task(seq: int, title: str, priority: str, due_date: str) -> dict:
    return {
        "id": f"TASK-{seq}",
        "title": title,
        "priority": priority,
        "dueDate": due_date,
        "status": "pending",
    }


def toggled_status(status: str) -> str:
    return "completed" if status == "pending" else "pending"
