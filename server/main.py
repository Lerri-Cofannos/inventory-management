from datetime import datetime
from typing import Any, Generic, TypeVar

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from mock_data import (
    backlog_items,
    categories,
    category_spending,
    demand_forecasts,
    inventory_items,
    monthly_spending,
    orders,
    purchase_orders,
    recent_transactions,
    spending_summary,
)
from pure.dashboard import dashboard_summary
from pure.errors import DomainError
from pure.filters import apply_filters, filter_by_month, filter_orders, find_by
from pure.insights import category_insights
from pure.inventory import sort_by_stock_status
from pure.orders import sort_by_order_date
from pure.pagination import Paginated, paginate
from pure.purchasing import (
    PurchaseOrderDraft,
    annotate_backlog,
    build_purchase_order,
    validate_purchase_order,
)
from pure.reports import monthly_trends, quarterly_reports
from pure.restocking import build_restock_order, lead_times_by_category, recommendation_response
from pure.tasks import build_task, toggled_status, validate_task
from pydantic import BaseModel

app = FastAPI(title="Factory Inventory Management System")

def http_error(error: DomainError) -> HTTPException:
    return HTTPException(status_code=error.status_code, detail=error.detail)

T = TypeVar("T")

class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    total_pages: int

RecordsResponse = list[dict[str, Any]] | Page[dict[str, Any]]

PageParam = Query(default=None, ge=1)
PageSizeParam = Query(default=10, ge=1, le=100)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data models
class InventoryItem(BaseModel):
    id: str
    sku: str
    name: str
    category: str
    warehouse: str
    quantity_on_hand: int
    reorder_point: int
    unit_cost: float
    location: str
    last_updated: str

class Order(BaseModel):
    id: str
    order_number: str
    customer: str
    items: list[dict]
    status: str
    order_date: str
    expected_delivery: str
    total_value: float
    actual_delivery: str | None = None
    warehouse: str | None = None
    category: str | None = None

class DemandForecast(BaseModel):
    id: str
    item_sku: str
    item_name: str
    current_demand: int
    forecasted_demand: int
    trend: str
    period: str
    unit_cost: float
    category: str

class BacklogItem(BaseModel):
    id: str
    order_id: str
    item_sku: str
    item_name: str
    quantity_needed: int
    quantity_available: int
    days_delayed: int
    priority: str
    has_purchase_order: bool | None = False

class PurchaseOrder(BaseModel):
    id: str
    backlog_item_id: str
    supplier_name: str
    quantity: int
    unit_cost: float
    expected_delivery_date: str
    status: str
    created_date: str
    notes: str | None = None

class CreatePurchaseOrderRequest(BaseModel):
    backlog_item_id: str
    supplier_name: str
    quantity: int
    unit_cost: float
    expected_delivery_date: str
    notes: str | None = None

# API endpoints
@app.get("/")
def root() -> dict[str, str]:
    return {"message": "Factory Inventory Management System API", "version": "1.0.0"}

@app.get("/api/inventory", response_model=list[InventoryItem] | Page[InventoryItem])
def get_inventory(
    warehouse: str | None = None,
    category: str | None = None,
    page: int | None = PageParam,
    page_size: int = PageSizeParam
) -> Paginated:
    """Get all inventory items with optional filtering"""
    items = sort_by_stock_status(apply_filters(inventory_items, warehouse, category))
    return paginate(items, page, page_size)

@app.get("/api/inventory/{item_id}", response_model=InventoryItem)
def get_inventory_item(item_id: str) -> dict:
    """Get a specific inventory item"""
    item = find_by(inventory_items, "id", item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@app.get("/api/orders", response_model=list[Order] | Page[Order])
def get_orders(
    warehouse: str | None = None,
    category: str | None = None,
    status: str | None = None,
    month: str | None = None,
    page: int | None = PageParam,
    page_size: int = PageSizeParam
) -> Paginated:
    """Get all orders with optional filtering"""
    filtered = sort_by_order_date(filter_orders(orders, warehouse, category, status, month))
    return paginate(filtered, page, page_size)

@app.get("/api/orders/{order_id}", response_model=Order)
def get_order(order_id: str) -> dict:
    """Get a specific order"""
    order = find_by(orders, "id", order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@app.get("/api/demand", response_model=list[DemandForecast] | Page[DemandForecast])
def get_demand_forecasts(page: int | None = PageParam, page_size: int = PageSizeParam) -> Paginated:
    """Get demand forecasts"""
    return paginate(demand_forecasts, page, page_size)

@app.get("/api/backlog", response_model=list[BacklogItem] | Page[BacklogItem])
def get_backlog(page: int | None = PageParam, page_size: int = PageSizeParam) -> Paginated:
    """Get backlog items with purchase order status"""
    return paginate(annotate_backlog(backlog_items, purchase_orders), page, page_size)

@app.get("/api/dashboard/summary")
def get_dashboard_summary(
    warehouse: str | None = None,
    category: str | None = None,
    status: str | None = None,
    month: str | None = None
) -> dict[str, Any]:
    """Get summary statistics for dashboard with optional filtering"""
    # Filter inventory
    filtered_inventory = apply_filters(inventory_items, warehouse, category)

    # Filter orders
    filtered_orders = filter_orders(orders, warehouse, category, status, month)

    return dashboard_summary(filtered_inventory, filtered_orders, len(backlog_items))

@app.get("/api/spending/summary")
def get_spending_summary() -> dict[str, Any]:
    """Get spending summary statistics"""
    return spending_summary

@app.get("/api/spending/monthly")
def get_monthly_spending() -> list[dict[str, Any]]:
    """Get monthly spending breakdown"""
    return monthly_spending

@app.get("/api/spending/categories")
def get_category_spending() -> list[dict[str, Any]]:
    """Get spending by category"""
    return category_spending

@app.get("/api/spending/transactions", response_model=RecordsResponse)
def get_recent_transactions(
    month: str | None = None, page: int | None = PageParam, page_size: int = PageSizeParam
) -> Paginated:
    """Get recent transactions"""
    return paginate(filter_by_month(recent_transactions, month, "date"), page, page_size)

@app.get("/api/reports/quarterly", response_model=RecordsResponse)
def get_quarterly_reports(
    warehouse: str | None = None,
    category: str | None = None,
    status: str | None = None,
    month: str | None = None,
    page: int | None = PageParam,
    page_size: int = PageSizeParam
) -> Paginated:
    """Get quarterly performance reports with optional filtering"""
    filtered_orders = filter_orders(orders, warehouse, category, status, month)
    return paginate(quarterly_reports(filtered_orders), page, page_size)

@app.get("/api/reports/monthly-trends", response_model=RecordsResponse)
def get_monthly_trends(
    warehouse: str | None = None,
    category: str | None = None,
    status: str | None = None,
    month: str | None = None,
    page: int | None = PageParam,
    page_size: int = PageSizeParam
) -> Paginated:
    """Get month-over-month trends with optional filtering"""
    filtered_orders = filter_orders(orders, warehouse, category, status, month)
    return paginate(monthly_trends(filtered_orders), page, page_size)

CATEGORY_LEAD_TIME_DAYS = lead_times_by_category(categories)

restocking_orders: list = []

class RestockRecommendation(BaseModel):
    item_sku: str
    item_name: str
    category: str
    quantity: int
    unit_cost: float
    total_cost: float
    lead_time_days: int

class RestockRecommendationResponse(BaseModel):
    budget: float
    total_cost: float
    remaining_budget: float
    items: list[RestockRecommendation]

class PagedRestockRecommendationResponse(RestockRecommendationResponse):
    total: int
    page: int
    page_size: int
    total_pages: int

class RestockOrderItem(BaseModel):
    item_sku: str
    quantity: int

class RestockOrderRequest(BaseModel):
    budget: float
    items: list[RestockOrderItem]

class RestockOrder(BaseModel):
    id: str
    order_number: str
    submitted_date: str
    expected_delivery: str
    lead_time_days: int
    status: str
    total_cost: float
    items: list[RestockRecommendation]

@app.get(
    "/api/restocking/recommendations",
    response_model=PagedRestockRecommendationResponse | RestockRecommendationResponse,
)
def get_restock_recommendations(
    budget: float, page: int | None = PageParam, page_size: int = PageSizeParam
) -> dict[str, Any]:
    """Recommend restock items from the demand forecast within a budget"""
    try:
        response = recommendation_response(demand_forecasts, budget, CATEGORY_LEAD_TIME_DAYS)
    except DomainError as e:
        raise http_error(e) from e
    if page is not None:
        response.update(paginate(response["items"], page, page_size))
    return response

@app.get("/api/restocking/orders", response_model=list[RestockOrder] | Page[RestockOrder])
def get_restock_orders(page: int | None = PageParam, page_size: int = PageSizeParam) -> Paginated:
    """Get submitted restocking orders, newest first"""
    return paginate(list(reversed(restocking_orders)), page, page_size)

@app.post("/api/restocking/orders", response_model=RestockOrder, status_code=201)
def create_restock_order(request: RestockOrderRequest) -> dict:
    """Submit a restocking order"""
    requested = [{"item_sku": i.item_sku, "quantity": i.quantity} for i in request.items]
    try:
        order = build_restock_order(
            requested, request.budget, demand_forecasts, CATEGORY_LEAD_TIME_DAYS,
            len(restocking_orders) + 1, datetime.now().astimezone(),
        )
    except DomainError as e:
        raise http_error(e) from e
    restocking_orders.append(order)
    return order

tasks: list = []
sequences = {"task_seq": 0, "po_seq": len(purchase_orders)}

class TaskCreateRequest(BaseModel):
    title: str
    priority: str = "medium"
    dueDate: str  # noqa: N815

class Task(BaseModel):
    id: str
    title: str
    priority: str
    dueDate: str  # noqa: N815
    status: str

def find_task(task_id: str) -> dict:
    task = find_by(tasks, "id", task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@app.get("/api/tasks", response_model=list[Task] | Page[Task])
def get_tasks(page: int | None = PageParam, page_size: int = PageSizeParam) -> Paginated:
    """Get tasks, newest first"""
    return paginate(list(reversed(tasks)), page, page_size)

@app.post("/api/tasks", response_model=Task, status_code=201)
def create_task(request: TaskCreateRequest) -> dict:
    """Create a pending task"""
    try:
        title = validate_task(request.title, request.priority, request.dueDate)
    except DomainError as e:
        raise http_error(e) from e
    sequences["task_seq"] += 1
    task = build_task(sequences["task_seq"], title, request.priority, request.dueDate)
    tasks.append(task)
    return task

@app.patch("/api/tasks/{task_id}", response_model=Task)
def toggle_task(task_id: str) -> dict:
    """Toggle a task between pending and completed"""
    task = find_task(task_id)
    task["status"] = toggled_status(task["status"])
    return task

@app.delete("/api/tasks/{task_id}", response_model=Task)
def delete_task(task_id: str) -> dict:
    """Delete a task"""
    task = find_task(task_id)
    tasks.remove(task)
    return task

@app.post("/api/purchase-orders", response_model=PurchaseOrder, status_code=201)
def create_purchase_order(request: CreatePurchaseOrderRequest) -> dict:
    """Create a pending purchase order for a backlog item"""
    draft = PurchaseOrderDraft(**request.model_dump())
    try:
        supplier_name = validate_purchase_order(draft, backlog_items, purchase_orders)
    except DomainError as e:
        raise http_error(e) from e
    sequences["po_seq"] += 1
    purchase_order = build_purchase_order(
        sequences["po_seq"], draft, supplier_name, datetime.now().astimezone(),
    )
    purchase_orders.append(purchase_order)
    return purchase_order

@app.get("/api/purchase-orders/{backlog_item_id}", response_model=PurchaseOrder)
def get_purchase_order(backlog_item_id: str) -> dict:
    """Get the purchase order for a backlog item"""
    purchase_order = find_by(purchase_orders, "backlog_item_id", backlog_item_id)
    if not purchase_order:
        raise HTTPException(
            status_code=404,
            detail=f"No purchase order found for backlog item {backlog_item_id}",
        )
    return purchase_order

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",  # noqa: S104
        port=8001,
        reload=True,
        reload_includes=["*.py", "*.json"],
    )

class Category(BaseModel):
    id: str
    name: str
    description: str
    color: str
    lead_time_days: int
    safety_stock_days: int
    target_margin_pct: float
    storage_requirements: list[str]
    handling_class: str
    abc_class: str
    preferred_supplier: str

class CategoryInsight(BaseModel):
    category: Category
    item_count: int
    total_units: int
    stock_value: float
    low_stock_count: int
    low_stock_skus: list[str]
    order_count: int
    revenue: float
    forecast_growth_pct: float
    demand_trend: str
    stock_coverage_ratio: float
    health_score: int
    health_status: str
    recommendations: list[str]

@app.get("/api/categories", response_model=list[Category] | Page[Category])
def get_categories(page: int | None = PageParam, page_size: int = PageSizeParam) -> Paginated:
    return paginate(categories, page, page_size)

@app.get(
    "/api/categories/insights",
    response_model=list[CategoryInsight] | Page[CategoryInsight],
)
def get_category_insights(
    warehouse: str | None = None,
    page: int | None = PageParam,
    page_size: int = PageSizeParam,
) -> Paginated:
    insights = category_insights(categories, inventory_items, orders, demand_forecasts, warehouse)
    return paginate(insights, page, page_size)

@app.get("/api/categories/{category_id}", response_model=Category)
def get_category(category_id: str) -> dict:
    category = find_by(categories, "id", category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category
