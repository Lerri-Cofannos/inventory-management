
from pure.filters import apply_filters

TREND_THRESHOLD_PCT = 5
HEALTHY_SCORE = 75
WATCH_SCORE = 50
LONG_LEAD_TIME_DAYS = 14
OVERSTOCK_COVERAGE_RATIO = 3


def demand_trend(growth: float) -> str:
    if growth > TREND_THRESHOLD_PCT:
        return "increasing"
    return "decreasing" if growth < -TREND_THRESHOLD_PCT else "stable"


def health_status(score: int) -> str:
    if score >= HEALTHY_SCORE:
        return "healthy"
    return "watch" if score >= WATCH_SCORE else "critical"


def health_score(
    coverage: float, low_stock_count: int, item_count: int, growth: float, lead_time_days: int
) -> int:
    coverage_score = min(coverage / 2, 1) * 50
    low_stock_score = (1 - low_stock_count / item_count) * 30 if item_count else 0
    pressure_score = 20 - min(max(growth, 0) * (lead_time_days / LONG_LEAD_TIME_DAYS) / 5, 20)
    return round(coverage_score + low_stock_score + pressure_score)


def category_recommendations(
    category: dict, low_stock_count: int, trend: str, growth: float, coverage: float
) -> list:
    recommendations = []
    if low_stock_count:
        recommendations.append(
            f"Reorder {low_stock_count} SKU(s) at or below reorder point "
            f"from {category['preferred_supplier']}"
        )
    if trend == "increasing" and category["lead_time_days"] >= LONG_LEAD_TIME_DAYS:
        recommendations.append(
            f"Demand up {growth}% with {category['lead_time_days']}-day lead time: "
            f"raise safety stock above {category['safety_stock_days']} days"
        )
    elif trend == "increasing":
        recommendations.append(f"Demand up {growth}%: monitor weekly")
    if coverage > OVERSTOCK_COVERAGE_RATIO:
        recommendations.append("Overstocked: pause replenishment and free up working capital")
    if trend == "decreasing":
        recommendations.append(f"Demand down {abs(growth)}%: reduce next purchase order")
    if not recommendations:
        recommendations.append("Stock levels balanced, no action needed")
    return recommendations


def build_category_insight(category: dict, inventory: list, orders: list, forecasts: list,
                           warehouse: str | None) -> dict:
    items = apply_filters(inventory, warehouse, category["name"])
    cat_orders = apply_filters(orders, warehouse, category["name"])
    cat_forecasts = [f for f in forecasts if f.get("category") == category["name"]]

    total_units = sum(i["quantity_on_hand"] for i in items)
    total_reorder = sum(i["reorder_point"] for i in items)
    low_stock = [i["sku"] for i in items if i["quantity_on_hand"] <= i["reorder_point"]]
    current = sum(f["current_demand"] for f in cat_forecasts)
    forecasted = sum(f["forecasted_demand"] for f in cat_forecasts)
    growth = round((forecasted - current) / current * 100, 1) if current else 0.0
    trend = demand_trend(growth)
    coverage = round(total_units / total_reorder, 2) if total_reorder else 0.0

    score = health_score(coverage, len(low_stock), len(items), growth, category["lead_time_days"])

    return {
        "category": category,
        "item_count": len(items),
        "total_units": total_units,
        "stock_value": round(sum(i["quantity_on_hand"] * i["unit_cost"] for i in items), 2),
        "low_stock_count": len(low_stock),
        "low_stock_skus": low_stock,
        "order_count": len(cat_orders),
        "revenue": round(sum(o["total_value"] for o in cat_orders), 2),
        "forecast_growth_pct": growth,
        "demand_trend": trend,
        "stock_coverage_ratio": coverage,
        "health_score": score,
        "health_status": health_status(score),
        "recommendations": category_recommendations(
            category, len(low_stock), trend, growth, coverage
        ),
    }


def category_insights(categories: list, inventory: list, orders: list, forecasts: list,
                      warehouse: str | None) -> list:
    insights = [
        build_category_insight(c, inventory, orders, forecasts, warehouse) for c in categories
    ]
    insights.sort(key=lambda i: i["health_score"])
    return insights
