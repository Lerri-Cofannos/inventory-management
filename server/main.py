from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel
from mock_data import inventory_items, orders, demand_forecasts, backlog_items, spending_summary, monthly_spending, category_spending, recent_transactions, purchase_orders, categories

app = FastAPI(title="Factory Inventory Management System")

# Quarter mapping for date filtering
QUARTER_MAP = {
    'Q1-2025': ['2025-01', '2025-02', '2025-03'],
    'Q2-2025': ['2025-04', '2025-05', '2025-06'],
    'Q3-2025': ['2025-07', '2025-08', '2025-09'],
    'Q4-2025': ['2025-10', '2025-11', '2025-12']
}

def filter_by_month(items: list, month: Optional[str]) -> list:
    """Filter items by month/quarter based on order_date field"""
    if not month or month == 'all':
        return items

    if month.startswith('Q'):
        # Handle quarters
        if month in QUARTER_MAP:
            months = QUARTER_MAP[month]
            return [item for item in items if any(m in item.get('order_date', '') for m in months)]
    else:
        # Direct month match
        return [item for item in items if month in item.get('order_date', '')]

    return items

def apply_filters(items: list, warehouse: Optional[str] = None, category: Optional[str] = None,
                 status: Optional[str] = None) -> list:
    """Apply common filters to a list of items"""
    filtered = items

    if warehouse and warehouse != 'all':
        filtered = [item for item in filtered if item.get('warehouse') == warehouse]

    if category and category != 'all':
        filtered = [item for item in filtered if item.get('category', '').lower() == category.lower()]

    if status and status != 'all':
        filtered = [item for item in filtered if item.get('status', '').lower() == status.lower()]

    return filtered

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
    items: List[dict]
    status: str
    order_date: str
    expected_delivery: str
    total_value: float
    actual_delivery: Optional[str] = None
    warehouse: Optional[str] = None
    category: Optional[str] = None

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
    has_purchase_order: Optional[bool] = False

class PurchaseOrder(BaseModel):
    id: str
    backlog_item_id: str
    supplier_name: str
    quantity: int
    unit_cost: float
    expected_delivery_date: str
    status: str
    created_date: str
    notes: Optional[str] = None

class CreatePurchaseOrderRequest(BaseModel):
    backlog_item_id: str
    supplier_name: str
    quantity: int
    unit_cost: float
    expected_delivery_date: str
    notes: Optional[str] = None

# API endpoints
@app.get("/")
def root():
    return {"message": "Factory Inventory Management System API", "version": "1.0.0"}

@app.get("/api/inventory", response_model=List[InventoryItem])
def get_inventory(
    warehouse: Optional[str] = None,
    category: Optional[str] = None
):
    """Get all inventory items with optional filtering"""
    return apply_filters(inventory_items, warehouse, category)

@app.get("/api/inventory/{item_id}", response_model=InventoryItem)
def get_inventory_item(item_id: str):
    """Get a specific inventory item"""
    item = next((item for item in inventory_items if item["id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@app.get("/api/orders", response_model=List[Order])
def get_orders(
    warehouse: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    month: Optional[str] = None
):
    """Get all orders with optional filtering"""
    filtered_orders = apply_filters(orders, warehouse, category, status)
    filtered_orders = filter_by_month(filtered_orders, month)
    return filtered_orders

@app.get("/api/orders/{order_id}", response_model=Order)
def get_order(order_id: str):
    """Get a specific order"""
    order = next((order for order in orders if order["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@app.get("/api/demand", response_model=List[DemandForecast])
def get_demand_forecasts():
    """Get demand forecasts"""
    return demand_forecasts

@app.get("/api/backlog", response_model=List[BacklogItem])
def get_backlog():
    """Get backlog items with purchase order status"""
    # Add has_purchase_order flag to each backlog item
    result = []
    for item in backlog_items:
        item_dict = dict(item)
        # Check if this backlog item has a purchase order
        has_po = any(po["backlog_item_id"] == item["id"] for po in purchase_orders)
        item_dict["has_purchase_order"] = has_po
        result.append(item_dict)
    return result

@app.get("/api/dashboard/summary")
def get_dashboard_summary(
    warehouse: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    month: Optional[str] = None
):
    """Get summary statistics for dashboard with optional filtering"""
    # Filter inventory
    filtered_inventory = apply_filters(inventory_items, warehouse, category)

    # Filter orders
    filtered_orders = apply_filters(orders, warehouse, category, status)
    filtered_orders = filter_by_month(filtered_orders, month)

    total_inventory_value = sum(item["quantity_on_hand"] * item["unit_cost"] for item in filtered_inventory)
    low_stock_items = len([item for item in filtered_inventory if item["quantity_on_hand"] <= item["reorder_point"]])
    pending_orders = len([order for order in filtered_orders if order["status"] in ["Processing", "Backordered"]])
    total_backlog_items = len(backlog_items)

    return {
        "total_inventory_value": round(total_inventory_value, 2),
        "low_stock_items": low_stock_items,
        "pending_orders": pending_orders,
        "total_backlog_items": total_backlog_items,
        "total_orders_value": sum(order["total_value"] for order in filtered_orders)
    }

@app.get("/api/spending/summary")
def get_spending_summary():
    """Get spending summary statistics"""
    return spending_summary

@app.get("/api/spending/monthly")
def get_monthly_spending():
    """Get monthly spending breakdown"""
    return monthly_spending

@app.get("/api/spending/categories")
def get_category_spending():
    """Get spending by category"""
    return category_spending

@app.get("/api/spending/transactions")
def get_recent_transactions():
    """Get recent transactions"""
    return recent_transactions

@app.get("/api/reports/quarterly")
def get_quarterly_reports(
    warehouse: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    month: Optional[str] = None
):
    """Get quarterly performance reports with optional filtering"""
    # Calculate quarterly statistics from orders
    quarters = {}
    filtered_orders = apply_filters(orders, warehouse, category, status)
    filtered_orders = filter_by_month(filtered_orders, month)

    for order in filtered_orders:
        order_date = order.get('order_date', '')
        # Determine quarter
        if '2025-01' in order_date or '2025-02' in order_date or '2025-03' in order_date:
            quarter = 'Q1-2025'
        elif '2025-04' in order_date or '2025-05' in order_date or '2025-06' in order_date:
            quarter = 'Q2-2025'
        elif '2025-07' in order_date or '2025-08' in order_date or '2025-09' in order_date:
            quarter = 'Q3-2025'
        elif '2025-10' in order_date or '2025-11' in order_date or '2025-12' in order_date:
            quarter = 'Q4-2025'
        else:
            continue

        if quarter not in quarters:
            quarters[quarter] = {
                'quarter': quarter,
                'total_orders': 0,
                'total_revenue': 0,
                'delivered_orders': 0,
                'avg_order_value': 0
            }

        quarters[quarter]['total_orders'] += 1
        quarters[quarter]['total_revenue'] += order.get('total_value', 0)
        if order.get('status') == 'Delivered':
            quarters[quarter]['delivered_orders'] += 1

    # Calculate averages and fulfillment rate
    result = []
    for q, data in quarters.items():
        data['total_revenue'] = round(data['total_revenue'], 2)
        if data['total_orders'] > 0:
            data['avg_order_value'] = round(data['total_revenue'] / data['total_orders'], 2)
            data['fulfillment_rate'] = round((data['delivered_orders'] / data['total_orders']) * 100, 1)
        result.append(data)

    # Sort by quarter
    result.sort(key=lambda x: x['quarter'])
    return result

@app.get("/api/reports/monthly-trends")
def get_monthly_trends(
    warehouse: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    month: Optional[str] = None
):
    """Get month-over-month trends with optional filtering"""
    months = {}
    filtered_orders = apply_filters(orders, warehouse, category, status)
    filtered_orders = filter_by_month(filtered_orders, month)

    for order in filtered_orders:
        order_date = order.get('order_date', '')
        if not order_date:
            continue

        # Extract month (format: YYYY-MM-DD)
        month_key = order_date[:7]  # Gets YYYY-MM

        if month_key not in months:
            months[month_key] = {
                'month': month_key,
                'order_count': 0,
                'revenue': 0,
                'delivered_count': 0
            }

        months[month_key]['order_count'] += 1
        months[month_key]['revenue'] += order.get('total_value', 0)
        if order.get('status') == 'Delivered':
            months[month_key]['delivered_count'] += 1

    # Convert to list and sort
    result = list(months.values())
    for entry in result:
        entry['revenue'] = round(entry['revenue'], 2)
    result.sort(key=lambda x: x['month'])
    return result

CATEGORY_LEAD_TIME_DAYS = {c['name']: c['lead_time_days'] for c in categories}
DEFAULT_LEAD_TIME_DAYS = 14
TREND_PRIORITY = {'increasing': 0, 'stable': 1, 'decreasing': 2}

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
    items: List[RestockRecommendation]

class RestockOrderItem(BaseModel):
    item_sku: str
    quantity: int

class RestockOrderRequest(BaseModel):
    budget: float
    items: List[RestockOrderItem]

class RestockOrder(BaseModel):
    id: str
    order_number: str
    submitted_date: str
    expected_delivery: str
    lead_time_days: int
    status: str
    total_cost: float
    items: List[RestockRecommendation]

def lead_time_for(category: str) -> int:
    return CATEGORY_LEAD_TIME_DAYS.get(category, DEFAULT_LEAD_TIME_DAYS)

def build_recommendations(budget: float) -> List[dict]:
    candidates = [f for f in demand_forecasts if f['forecasted_demand'] > f['current_demand']]
    candidates.sort(key=lambda f: (TREND_PRIORITY.get(f['trend'], 3), -(f['forecasted_demand'] - f['current_demand'])))
    remaining = budget
    items = []
    for f in candidates:
        shortfall = f['forecasted_demand'] - f['current_demand']
        quantity = min(shortfall, int(remaining // f['unit_cost']))
        if quantity <= 0:
            continue
        total = round(quantity * f['unit_cost'], 2)
        remaining -= total
        items.append({
            'item_sku': f['item_sku'],
            'item_name': f['item_name'],
            'category': f['category'],
            'quantity': quantity,
            'unit_cost': f['unit_cost'],
            'total_cost': total,
            'lead_time_days': lead_time_for(f['category']),
        })
    return items

@app.get("/api/restocking/recommendations", response_model=RestockRecommendationResponse)
def get_restock_recommendations(budget: float):
    """Recommend restock items from the demand forecast within a budget"""
    if budget < 0:
        raise HTTPException(status_code=400, detail="Budget must be non-negative")
    items = build_recommendations(budget)
    total = round(sum(i['total_cost'] for i in items), 2)
    return {'budget': budget, 'total_cost': total, 'remaining_budget': round(budget - total, 2), 'items': items}

@app.get("/api/restocking/orders", response_model=List[RestockOrder])
def get_restock_orders():
    """Get submitted restocking orders, newest first"""
    return list(reversed(restocking_orders))

@app.post("/api/restocking/orders", response_model=RestockOrder, status_code=201)
def create_restock_order(request: RestockOrderRequest):
    """Submit a restocking order"""
    if not request.items:
        raise HTTPException(status_code=400, detail="Order must contain at least one item")
    forecasts = {f['item_sku']: f for f in demand_forecasts}
    items = []
    for req in request.items:
        f = forecasts.get(req.item_sku)
        if not f:
            raise HTTPException(status_code=400, detail=f"Unknown SKU {req.item_sku}")
        if req.quantity <= 0:
            raise HTTPException(status_code=400, detail=f"Quantity for {req.item_sku} must be positive")
        items.append({
            'item_sku': f['item_sku'],
            'item_name': f['item_name'],
            'category': f['category'],
            'quantity': req.quantity,
            'unit_cost': f['unit_cost'],
            'total_cost': round(req.quantity * f['unit_cost'], 2),
            'lead_time_days': lead_time_for(f['category']),
        })
    total = round(sum(i['total_cost'] for i in items), 2)
    if total > request.budget:
        raise HTTPException(status_code=400, detail="Order total exceeds budget")
    lead_time = max(i['lead_time_days'] for i in items)
    now = datetime.now()
    seq = len(restocking_orders) + 1
    order = {
        'id': f"RST-{seq}",
        'order_number': f"RST-{now.year}-{seq:04d}",
        'submitted_date': now.strftime('%Y-%m-%dT%H:%M:%S'),
        'expected_delivery': (now + timedelta(days=lead_time)).strftime('%Y-%m-%d'),
        'lead_time_days': lead_time,
        'status': 'Submitted',
        'total_cost': total,
        'items': items,
    }
    restocking_orders.append(order)
    return order

TASK_PRIORITIES = {'high', 'medium', 'low'}

tasks: list = []
task_seq = 0

class TaskCreateRequest(BaseModel):
    title: str
    priority: str = 'medium'
    dueDate: str

class Task(BaseModel):
    id: str
    title: str
    priority: str
    dueDate: str
    status: str

def find_task(task_id: str) -> dict:
    task = next((t for t in tasks if t['id'] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@app.get("/api/tasks", response_model=List[Task])
def get_tasks():
    """Get tasks, newest first"""
    return list(reversed(tasks))

@app.post("/api/tasks", response_model=Task, status_code=201)
def create_task(request: TaskCreateRequest):
    """Create a pending task"""
    global task_seq
    title = request.title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="Title is required")
    if request.priority not in TASK_PRIORITIES:
        raise HTTPException(status_code=400, detail="Priority must be high, medium or low")
    try:
        datetime.strptime(request.dueDate, '%Y-%m-%d')
    except ValueError:
        raise HTTPException(status_code=400, detail="dueDate must be YYYY-MM-DD")
    task_seq += 1
    task = {
        'id': f"TASK-{task_seq}",
        'title': title,
        'priority': request.priority,
        'dueDate': request.dueDate,
        'status': 'pending',
    }
    tasks.append(task)
    return task

@app.patch("/api/tasks/{task_id}", response_model=Task)
def toggle_task(task_id: str):
    """Toggle a task between pending and completed"""
    task = find_task(task_id)
    task['status'] = 'completed' if task['status'] == 'pending' else 'pending'
    return task

@app.delete("/api/tasks/{task_id}", response_model=Task)
def delete_task(task_id: str):
    """Delete a task"""
    task = find_task(task_id)
    tasks.remove(task)
    return task

po_seq = len(purchase_orders)

@app.post("/api/purchase-orders", response_model=PurchaseOrder, status_code=201)
def create_purchase_order(request: CreatePurchaseOrderRequest):
    """Create a pending purchase order for a backlog item"""
    global po_seq
    if not any(item["id"] == request.backlog_item_id for item in backlog_items):
        raise HTTPException(status_code=404, detail=f"Backlog item {request.backlog_item_id} not found")
    supplier_name = request.supplier_name.strip()
    if not supplier_name:
        raise HTTPException(status_code=400, detail="Supplier name is required")
    if request.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be positive")
    if request.unit_cost < 0:
        raise HTTPException(status_code=400, detail="Unit cost must be non-negative")
    try:
        datetime.strptime(request.expected_delivery_date, '%Y-%m-%d')
    except ValueError:
        raise HTTPException(status_code=400, detail="expected_delivery_date must be YYYY-MM-DD")
    if any(po["backlog_item_id"] == request.backlog_item_id for po in purchase_orders):
        raise HTTPException(status_code=400, detail=f"Backlog item {request.backlog_item_id} already has a purchase order")
    po_seq += 1
    purchase_order = {
        'id': f"PO-{po_seq}",
        'backlog_item_id': request.backlog_item_id,
        'supplier_name': supplier_name,
        'quantity': request.quantity,
        'unit_cost': request.unit_cost,
        'expected_delivery_date': request.expected_delivery_date,
        'status': 'Pending',
        'created_date': datetime.now().strftime('%Y-%m-%dT%H:%M:%S'),
        'notes': request.notes,
    }
    purchase_orders.append(purchase_order)
    return purchase_order

@app.get("/api/purchase-orders/{backlog_item_id}", response_model=PurchaseOrder)
def get_purchase_order(backlog_item_id: str):
    """Get the purchase order for a backlog item"""
    purchase_order = next((po for po in purchase_orders if po["backlog_item_id"] == backlog_item_id), None)
    if not purchase_order:
        raise HTTPException(status_code=404, detail=f"No purchase order found for backlog item {backlog_item_id}")
    return purchase_order

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True, reload_includes=["*.py", "*.json"])

class Category(BaseModel):
    id: str
    name: str
    description: str
    color: str
    lead_time_days: int
    safety_stock_days: int
    target_margin_pct: float
    storage_requirements: List[str]
    handling_class: str
    abc_class: str
    preferred_supplier: str

class CategoryInsight(BaseModel):
    category: Category
    item_count: int
    total_units: int
    stock_value: float
    low_stock_count: int
    low_stock_skus: List[str]
    order_count: int
    revenue: float
    forecast_growth_pct: float
    demand_trend: str
    stock_coverage_ratio: float
    health_score: int
    health_status: str
    recommendations: List[str]

def build_category_insight(category: dict, warehouse: Optional[str]) -> dict:
    items = apply_filters(inventory_items, warehouse, category['name'])
    cat_orders = apply_filters(orders, warehouse, category['name'])
    forecasts = [f for f in demand_forecasts if f.get('category') == category['name']]

    total_units = sum(i['quantity_on_hand'] for i in items)
    total_reorder = sum(i['reorder_point'] for i in items)
    low_stock = [i['sku'] for i in items if i['quantity_on_hand'] <= i['reorder_point']]
    current = sum(f['current_demand'] for f in forecasts)
    forecasted = sum(f['forecasted_demand'] for f in forecasts)
    growth = round((forecasted - current) / current * 100, 1) if current else 0.0
    trend = 'increasing' if growth > 5 else 'decreasing' if growth < -5 else 'stable'
    coverage = round(total_units / total_reorder, 2) if total_reorder else 0.0

    coverage_score = min(coverage / 2, 1) * 50
    low_stock_score = (1 - len(low_stock) / len(items)) * 30 if items else 0
    pressure_score = 20 - min(max(growth, 0) * (category['lead_time_days'] / 14) / 5, 20)
    score = int(round(coverage_score + low_stock_score + pressure_score))
    status = 'healthy' if score >= 75 else 'watch' if score >= 50 else 'critical'

    recommendations = []
    if low_stock:
        recommendations.append(f"Reorder {len(low_stock)} SKU(s) at or below reorder point from {category['preferred_supplier']}")
    if trend == 'increasing' and category['lead_time_days'] >= 14:
        recommendations.append(f"Demand up {growth}% with {category['lead_time_days']}-day lead time: raise safety stock above {category['safety_stock_days']} days")
    elif trend == 'increasing':
        recommendations.append(f"Demand up {growth}%: monitor weekly")
    if coverage > 3:
        recommendations.append("Overstocked: pause replenishment and free up working capital")
    if trend == 'decreasing':
        recommendations.append(f"Demand down {abs(growth)}%: reduce next purchase order")
    if not recommendations:
        recommendations.append("Stock levels balanced, no action needed")

    return {
        'category': category,
        'item_count': len(items),
        'total_units': total_units,
        'stock_value': round(sum(i['quantity_on_hand'] * i['unit_cost'] for i in items), 2),
        'low_stock_count': len(low_stock),
        'low_stock_skus': low_stock,
        'order_count': len(cat_orders),
        'revenue': round(sum(o['total_value'] for o in cat_orders), 2),
        'forecast_growth_pct': growth,
        'demand_trend': trend,
        'stock_coverage_ratio': coverage,
        'health_score': score,
        'health_status': status,
        'recommendations': recommendations,
    }

@app.get("/api/categories", response_model=List[Category])
def get_categories():
    return categories

@app.get("/api/categories/insights", response_model=List[CategoryInsight])
def get_category_insights(warehouse: Optional[str] = None):
    insights = [build_category_insight(c, warehouse) for c in categories]
    insights.sort(key=lambda i: i['health_score'])
    return insights

@app.get("/api/categories/{category_id}", response_model=Category)
def get_category(category_id: str):
    category = next((c for c in categories if c['id'] == category_id), None)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category
