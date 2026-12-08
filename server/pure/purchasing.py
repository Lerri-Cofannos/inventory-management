from dataclasses import dataclass
from datetime import datetime

from pure.errors import DomainError
from pure.validation import is_iso_date


@dataclass(frozen=True)
class PurchaseOrderDraft:
    backlog_item_id: str
    supplier_name: str
    quantity: int
    unit_cost: float
    expected_delivery_date: str
    notes: str | None = None


def has_purchase_order(backlog_item_id: str, purchase_orders: list) -> bool:
    return any(po["backlog_item_id"] == backlog_item_id for po in purchase_orders)


def annotate_backlog(backlog_items: list, purchase_orders: list) -> list:
    # Add has_purchase_order flag to each backlog item
    result = []
    for item in backlog_items:
        item_dict = dict(item)
        # Check if this backlog item has a purchase order
        item_dict["has_purchase_order"] = has_purchase_order(item["id"], purchase_orders)
        result.append(item_dict)
    return result


def validate_purchase_order(
    draft: PurchaseOrderDraft, backlog_items: list, purchase_orders: list
) -> str:
    backlog_item_id = draft.backlog_item_id
    if not any(item["id"] == backlog_item_id for item in backlog_items):
        raise DomainError(404, f"Backlog item {backlog_item_id} not found")
    supplier_name = draft.supplier_name.strip()
    if not supplier_name:
        raise DomainError(400, "Supplier name is required")
    if draft.quantity <= 0:
        raise DomainError(400, "Quantity must be positive")
    if draft.unit_cost < 0:
        raise DomainError(400, "Unit cost must be non-negative")
    if not is_iso_date(draft.expected_delivery_date):
        raise DomainError(400, "expected_delivery_date must be YYYY-MM-DD")
    if has_purchase_order(backlog_item_id, purchase_orders):
        raise DomainError(400, f"Backlog item {backlog_item_id} already has a purchase order")
    return supplier_name


def build_purchase_order(
    seq: int, draft: PurchaseOrderDraft, supplier_name: str, now: datetime
) -> dict:
    return {
        "id": f"PO-{seq}",
        "backlog_item_id": draft.backlog_item_id,
        "supplier_name": supplier_name,
        "quantity": draft.quantity,
        "unit_cost": draft.unit_cost,
        "expected_delivery_date": draft.expected_delivery_date,
        "status": "Pending",
        "created_date": now.strftime("%Y-%m-%dT%H:%M:%S"),
        "notes": draft.notes,
    }
