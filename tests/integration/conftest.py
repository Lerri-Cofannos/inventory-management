"""
Pytest configuration and fixtures for backend API tests.
"""
import copy

import main
import mock_data
import pytest
from fastapi.testclient import TestClient
from main import app

SHARED_DATA_LISTS = (
    "inventory_items",
    "orders",
    "demand_forecasts",
    "backlog_items",
    "purchase_orders",
    "recent_transactions",
    "monthly_spending",
    "category_spending",
)
APP_STATE_LISTS = ("tasks", "restocking_orders")
APP_STATE_COUNTERS = ("task_seq", "po_seq")


@pytest.fixture(autouse=True)
def isolate_in_memory_state():
    """Snapshot every mutable in-memory collection and restore it after each test.

    Lists are restored in place so modules that imported them by reference see the restore.
    """
    lists = [getattr(mock_data, name) for name in SHARED_DATA_LISTS]
    lists += [getattr(main, name) for name in APP_STATE_LISTS if hasattr(main, name)]
    snapshots = [(lst, copy.deepcopy(lst)) for lst in lists]
    counters = {name: main.sequences[name] for name in APP_STATE_COUNTERS}
    yield
    for lst, snapshot in snapshots:
        lst[:] = snapshot
    main.sequences.update(counters)


@pytest.fixture
def client():
    """Create a test client for the FastAPI application."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def sample_inventory_item():
    """Sample inventory item for testing."""
    return {
        "id": "1",
        "sku": "PCB-001",
        "name": "Single Layer PCB Assembly",
        "category": "Circuit Boards",
        "warehouse": "San Francisco",
        "quantity_on_hand": 450,
        "reorder_point": 200,
        "unit_cost": 24.99,
        "location": "Warehouse A-12",
        "last_updated": "2025-09-30T10:30:00"
    }


@pytest.fixture
def sample_order():
    """Sample order for testing."""
    return {
        "id": "1",
        "order_number": "ORD-2025-0001",
        "customer": "MegaCorp Industries",
        "items": [
            {
                "sku": "SPR-602",
                "name": "Compression Spring",
                "quantity": 981,
                "unit_price": 89.5
            }
        ],
        "status": "Delivered",
        "warehouse": "Tokyo",
        "category": "Sensors",
        "order_date": "2025-01-08T10:19:00",
        "expected_delivery": "2025-01-21T10:19:00",
        "total_value": 87799.5,
        "actual_delivery": "2025-01-20T10:19:00"
    }
