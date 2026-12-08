

def quarter_for(order_date: str) -> str | None:
    if "2025-01" in order_date or "2025-02" in order_date or "2025-03" in order_date:
        return "Q1-2025"
    if "2025-04" in order_date or "2025-05" in order_date or "2025-06" in order_date:
        return "Q2-2025"
    if "2025-07" in order_date or "2025-08" in order_date or "2025-09" in order_date:
        return "Q3-2025"
    if "2025-10" in order_date or "2025-11" in order_date or "2025-12" in order_date:
        return "Q4-2025"
    return None


def quarterly_reports(orders: list) -> list:
    # Calculate quarterly statistics from orders
    quarters = {}

    for order in orders:
        # Determine quarter
        quarter = quarter_for(order.get("order_date", ""))
        if quarter is None:
            continue

        if quarter not in quarters:
            quarters[quarter] = {
                "quarter": quarter,
                "total_orders": 0,
                "total_revenue": 0,
                "delivered_orders": 0,
                "avg_order_value": 0
            }

        quarters[quarter]["total_orders"] += 1
        quarters[quarter]["total_revenue"] += order.get("total_value", 0)
        if order.get("status") == "Delivered":
            quarters[quarter]["delivered_orders"] += 1

    # Calculate averages and fulfillment rate
    result = []
    for data in quarters.values():
        data["total_revenue"] = round(data["total_revenue"], 2)
        data["avg_order_value"] = round(data["total_revenue"] / data["total_orders"], 2)
        data["fulfillment_rate"] = round((data["delivered_orders"] / data["total_orders"]) * 100, 1)
        result.append(data)

    # Sort by quarter
    result.sort(key=lambda x: x["quarter"])
    return result


def monthly_trends(orders: list) -> list:
    months = {}

    for order in orders:
        order_date = order.get("order_date", "")
        if not order_date:
            continue

        # Extract month (format: YYYY-MM-DD)
        month_key = order_date[:7]  # Gets YYYY-MM

        if month_key not in months:
            months[month_key] = {
                "month": month_key,
                "order_count": 0,
                "revenue": 0,
                "delivered_count": 0
            }

        months[month_key]["order_count"] += 1
        months[month_key]["revenue"] += order.get("total_value", 0)
        if order.get("status") == "Delivered":
            months[month_key]["delivered_count"] += 1

    # Convert to list and sort
    result = list(months.values())
    for entry in result:
        entry["revenue"] = round(entry["revenue"], 2)
    result.sort(key=lambda x: x["month"])
    return result
