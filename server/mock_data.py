"""
Mock data for the Factory Inventory Management System
This module loads sample data from JSON files for inventory items, orders, demand forecasts,
and backlog items.
All data is from September 2025 and includes warehouse, category, and date fields for filtering.
"""

import json
from pathlib import Path
from typing import Any

# Get the directory where this file is located
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"

def load_json_file(filename: str) -> dict[str, Any] | list[dict[str, Any]]:
    """Load data from a JSON file in the data directory"""
    filepath = DATA_DIR / filename
    with filepath.open() as f:
        return json.load(f)

# Load all datasets from JSON files
inventory_items = load_json_file("inventory.json")
orders = load_json_file("orders.json")
demand_forecasts = load_json_file("demand_forecasts.json")
backlog_items = load_json_file("backlog_items.json")

# Load spending data
spending_data = load_json_file("spending.json")
spending_summary = spending_data["spending_summary"]
monthly_spending = spending_data["monthly_spending"]
category_spending = spending_data["category_spending"]

# Load transactions
recent_transactions = load_json_file("transactions.json")

# Load product categories
categories = load_json_file("categories.json")

# Load purchase orders
purchase_orders = load_json_file("purchase_orders.json")

# All data is now loaded from JSON files in the data/ directory
# This allows for easier maintenance and updates of the sample data
