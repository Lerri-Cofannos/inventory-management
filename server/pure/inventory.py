STATUS_ORDER = {"lowStock": 0, "adequate": 1, "inStock": 2}
ADEQUATE_FACTOR = 1.5


def stock_status(item: dict) -> str:
    quantity = item["quantity_on_hand"]
    reorder_point = item["reorder_point"]
    if quantity <= reorder_point:
        return "lowStock"
    if quantity <= reorder_point * ADEQUATE_FACTOR:
        return "adequate"
    return "inStock"


def sort_by_stock_status(items: list) -> list:
    return sorted(items, key=lambda item: STATUS_ORDER[stock_status(item)])
