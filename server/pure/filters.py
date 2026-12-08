
QUARTER_MAP = {
    "Q1-2025": ["2025-01", "2025-02", "2025-03"],
    "Q2-2025": ["2025-04", "2025-05", "2025-06"],
    "Q3-2025": ["2025-07", "2025-08", "2025-09"],
    "Q4-2025": ["2025-10", "2025-11", "2025-12"]
}


def filter_by_month(items: list, month: str | None, date_field: str = "order_date") -> list:
    """Filter items by month/quarter based on order_date field"""
    if not month or month == "all":
        return items

    if month.startswith("Q"):
        # Handle quarters
        if month in QUARTER_MAP:
            months = QUARTER_MAP[month]
            return [item for item in items if any(m in item.get(date_field, "") for m in months)]
    else:
        # Direct month match
        return [item for item in items if month in item.get(date_field, "")]

    return items


def apply_filters(items: list, warehouse: str | None = None, category: str | None = None,
                  status: str | None = None) -> list:
    """Apply common filters to a list of items"""
    filtered = items

    if warehouse and warehouse != "all":
        filtered = [item for item in filtered if item.get("warehouse") == warehouse]

    if category and category != "all":
        filtered = [
            item for item in filtered if item.get("category", "").lower() == category.lower()
        ]

    if status and status != "all":
        filtered = [item for item in filtered if item.get("status", "").lower() == status.lower()]

    return filtered


def filter_orders(orders: list, warehouse: str | None = None, category: str | None = None,
                  status: str | None = None, month: str | None = None) -> list:
    return filter_by_month(apply_filters(orders, warehouse, category, status), month)


def find_by(items: list, key: str, value: object) -> dict | None:
    return next((item for item in items if item[key] == value), None)
