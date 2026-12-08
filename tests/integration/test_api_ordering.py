"""
Tests for the server-side ordering of paginated lists and the transactions data spread.
"""
import itertools
import re

import mock_data
import pytest

STATUS_RANK = {"lowStock": 0, "adequate": 1, "inStock": 2}
PAGE_SIZE = 5


def status_rank(item):
    if item["quantity_on_hand"] <= item["reorder_point"]:
        return STATUS_RANK["lowStock"]
    if item["quantity_on_hand"] <= item["reorder_point"] * 1.5:
        return STATUS_RANK["adequate"]
    return STATUS_RANK["inStock"]


def all_pages(client, url, params=None):
    pages = []
    page = 1
    while True:
        query = {**(params or {}), "page": page, "page_size": PAGE_SIZE}
        data = client.get(url, params=query).json()
        pages.append(data["items"])
        if page >= data["total_pages"]:
            return pages
        page += 1


class TestInventoryOrdering:
    """Inventory is sorted by stock status before pagination."""

    @pytest.mark.parametrize("params", [{}, {"warehouse": "London"}, {"category": "Sensors"}])
    def test_unpaginated_sorted_by_status(self, client, params):
        items = client.get("/api/inventory", params=params).json()
        ranks = [status_rank(i) for i in items]
        assert ranks == sorted(ranks)

    def test_low_stock_items_come_first(self, client):
        items = client.get("/api/inventory").json()
        assert status_rank(items[0]) == STATUS_RANK["lowStock"]
        assert any(status_rank(i) == STATUS_RANK["inStock"] for i in items)

    def test_no_page_has_better_status_than_previous_page_end(self, client):
        pages = all_pages(client, "/api/inventory")
        assert len(pages) > 2
        for previous, current in itertools.pairwise(pages):
            last_rank = status_rank(previous[-1])
            assert all(status_rank(i) >= last_rank for i in current)

    def test_pages_concatenate_to_unpaginated_list(self, client):
        full = client.get("/api/inventory").json()
        assert [i for page in all_pages(client, "/api/inventory") for i in page] == full

    def test_stable_within_status_group(self, client):
        items = client.get("/api/inventory").json()
        storage_index = {item["id"]: index for index, item in enumerate(mock_data.inventory_items)}
        for rank in STATUS_RANK.values():
            group = [storage_index[i["id"]] for i in items if status_rank(i) == rank]
            assert group == sorted(group)


class TestOrdersOrdering:
    """Orders are sorted by order_date ascending before pagination."""

    @pytest.mark.parametrize("params", [{}, {"status": "Delivered"}, {"month": "Q2-2025"}])
    def test_dates_non_decreasing_across_pages(self, client, params):
        dates = [o["order_date"] for page in all_pages(client, "/api/orders", params) for o in page]
        assert dates
        assert dates == sorted(dates)

    def test_unpaginated_sorted_and_complete(self, client):
        orders = client.get("/api/orders").json()
        assert len(orders) == len(mock_data.orders)
        dates = [o["order_date"] for o in orders]
        assert dates == sorted(dates)

    def test_page_boundaries(self, client):
        pages = all_pages(client, "/api/orders")
        for previous, current in itertools.pairwise(pages):
            assert all(o["order_date"] >= previous[-1]["order_date"] for o in current)


class TestTransactionsSpread:
    """Transactions span the whole year with ids matching their month."""

    def test_span_every_month_of_2025(self, client):
        transactions = client.get("/api/spending/transactions").json()
        months = {t["date"][:7] for t in transactions}
        assert months == {f"2025-{m:02d}" for m in range(1, 13)}

    def test_ids_unique_and_match_month(self, client):
        transactions = client.get("/api/spending/transactions").json()
        ids = [t["id"] for t in transactions]
        assert len(ids) == len(set(ids))
        for t in transactions:
            match = re.fullmatch(r"TXN-(\d{4})-(\d{2})\d{2}", t["id"])
            assert match, t["id"]
            assert f"{match.group(1)}-{match.group(2)}" == t["date"][:7]


class TestTransactionsMonthFilter:
    def test_month_filter_returns_only_that_month_across_pages(self, client):
        everything = client.get("/api/spending/transactions").json()
        expected = [t for t in everything if t["date"].startswith("2025-03")]
        assert expected
        pages = all_pages(client, "/api/spending/transactions", {"month": "2025-03"})
        assert list(itertools.chain.from_iterable(pages)) == expected

    def test_quarter_filter(self, client):
        data = client.get("/api/spending/transactions", params={"month": "Q2-2025"}).json()
        assert data
        assert {t["date"][:7] for t in data} <= {"2025-04", "2025-05", "2025-06"}

    @pytest.mark.parametrize("month", ["all", ""])
    def test_no_month_filter_returns_everything(self, client, month):
        everything = client.get("/api/spending/transactions").json()
        response = client.get("/api/spending/transactions", params={"month": month})
        assert response.json() == everything
