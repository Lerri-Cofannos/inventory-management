from datetime import datetime, timedelta

from pure.errors import DomainError

DEFAULT_LEAD_TIME_DAYS = 14
TREND_PRIORITY = {"increasing": 0, "stable": 1, "decreasing": 2}
UNKNOWN_TREND_PRIORITY = 3


def lead_times_by_category(categories: list) -> dict[str, int]:
    return {c["name"]: c["lead_time_days"] for c in categories}


def lead_time_for(category: str, lead_times: dict[str, int]) -> int:
    return lead_times.get(category, DEFAULT_LEAD_TIME_DAYS)


def restock_line(forecast: dict, quantity: int, lead_times: dict[str, int]) -> dict:
    return {
        "item_sku": forecast["item_sku"],
        "item_name": forecast["item_name"],
        "category": forecast["category"],
        "quantity": quantity,
        "unit_cost": forecast["unit_cost"],
        "total_cost": round(quantity * forecast["unit_cost"], 2),
        "lead_time_days": lead_time_for(forecast["category"], lead_times),
    }


def build_recommendations(
    forecasts: list, budget: float, lead_times: dict[str, int]
) -> list[dict]:
    candidates = [f for f in forecasts if f["forecasted_demand"] > f["current_demand"]]
    candidates.sort(
        key=lambda f: (
            TREND_PRIORITY.get(f["trend"], UNKNOWN_TREND_PRIORITY),
            -(f["forecasted_demand"] - f["current_demand"]),
        )
    )
    remaining = budget
    items = []
    for f in candidates:
        shortfall = f["forecasted_demand"] - f["current_demand"]
        quantity = min(shortfall, int(remaining // f["unit_cost"]))
        if quantity <= 0:
            continue
        line = restock_line(f, quantity, lead_times)
        remaining -= line["total_cost"]
        items.append(line)
    return items


def recommendation_response(forecasts: list, budget: float, lead_times: dict[str, int]) -> dict:
    if budget < 0:
        raise DomainError(400, "Budget must be non-negative")
    items = build_recommendations(forecasts, budget, lead_times)
    total = round(sum(i["total_cost"] for i in items), 2)
    return {
        "budget": budget,
        "total_cost": total,
        "remaining_budget": round(budget - total, 2),
        "items": items,
    }


def build_restock_items(
    requested: list[dict], forecasts: list, lead_times: dict[str, int]
) -> list[dict]:
    if not requested:
        raise DomainError(400, "Order must contain at least one item")
    by_sku = {f["item_sku"]: f for f in forecasts}
    items = []
    for req in requested:
        f = by_sku.get(req["item_sku"])
        if not f:
            raise DomainError(400, f"Unknown SKU {req['item_sku']}")
        if req["quantity"] <= 0:
            raise DomainError(400, f"Quantity for {req['item_sku']} must be positive")
        items.append(restock_line(f, req["quantity"], lead_times))
    return items


def build_restock_order(
    requested: list[dict],
    budget: float,
    forecasts: list,
    lead_times: dict[str, int],
    seq: int,
    now: datetime,
) -> dict:
    items = build_restock_items(requested, forecasts, lead_times)
    total = round(sum(i["total_cost"] for i in items), 2)
    if total > budget:
        raise DomainError(400, "Order total exceeds budget")
    lead_time = max(i["lead_time_days"] for i in items)
    return {
        "id": f"RST-{seq}",
        "order_number": f"RST-{now.year}-{seq:04d}",
        "submitted_date": now.strftime("%Y-%m-%dT%H:%M:%S"),
        "expected_delivery": (now + timedelta(days=lead_time)).strftime("%Y-%m-%d"),
        "lead_time_days": lead_time,
        "status": "Submitted",
        "total_cost": total,
        "items": items,
    }
