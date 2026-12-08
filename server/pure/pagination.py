import math
from typing import Any

Paginated = list | dict[str, Any]


def page_meta(total: int, page: int, page_size: int) -> dict:
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, math.ceil(total / page_size)),
    }


def paginate(items: list, page: int | None, page_size: int) -> Paginated:
    if page is None:
        return items
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], **page_meta(len(items), page, page_size)}
