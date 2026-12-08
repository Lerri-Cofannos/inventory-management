import pytest
from pure.reports import monthly_trends, quarter_for, quarterly_reports


class TestQuarterFor:
    @pytest.mark.parametrize(
        ("date", "quarter"),
        [
            ("2025-01-01", "Q1-2025"),
            ("2025-02-15", "Q1-2025"),
            ("2025-03-31", "Q1-2025"),
            ("2025-04-01", "Q2-2025"),
            ("2025-05-10", "Q2-2025"),
            ("2025-06-30", "Q2-2025"),
            ("2025-07-01", "Q3-2025"),
            ("2025-08-10", "Q3-2025"),
            ("2025-09-30", "Q3-2025"),
            ("2025-10-01", "Q4-2025"),
            ("2025-11-10", "Q4-2025"),
            ("2025-12-31", "Q4-2025"),
        ],
    )
    def test_known_months(self, date, quarter):
        assert quarter_for(date) == quarter

    @pytest.mark.parametrize("date", ["", "2024-06-01", "2026-01-01", "garbage"])
    def test_unknown(self, date):
        assert quarter_for(date) is None


class TestQuarterlyReports:
    def test_empty(self):
        assert quarterly_reports([]) == []

    def test_aggregates_and_sorts(self):
        orders = [
            {"order_date": "2025-05-01", "total_value": 100, "status": "Delivered"},
            {"order_date": "2025-01-10", "total_value": 10.004, "status": "Processing"},
            {"order_date": "2025-02-10", "total_value": 20, "status": "Delivered"},
            {"order_date": "2025-03-10", "status": "Delivered"},
            {"order_date": "2024-12-31", "total_value": 999, "status": "Delivered"},
            {"total_value": 999},
        ]
        assert quarterly_reports(orders) == [
            {
                "quarter": "Q1-2025",
                "total_orders": 3,
                "total_revenue": 30.0,
                "delivered_orders": 2,
                "avg_order_value": 10.0,
                "fulfillment_rate": 66.7,
            },
            {
                "quarter": "Q2-2025",
                "total_orders": 1,
                "total_revenue": 100,
                "delivered_orders": 1,
                "avg_order_value": 100.0,
                "fulfillment_rate": 100.0,
            },
        ]

    def test_zero_delivered(self):
        [q] = quarterly_reports(
            [{"order_date": "2025-07-01", "total_value": 5, "status": "Shipped"}]
        )
        assert q["fulfillment_rate"] == 0.0
        assert q["delivered_orders"] == 0

    def test_does_not_mutate_input(self):
        orders = [{"order_date": "2025-07-01", "total_value": 5, "status": "Delivered"}]
        quarterly_reports(orders)
        assert orders == [{"order_date": "2025-07-01", "total_value": 5, "status": "Delivered"}]


class TestMonthlyTrends:
    def test_empty(self):
        assert monthly_trends([]) == []

    def test_aggregates_and_sorts(self):
        orders = [
            {"order_date": "2025-03-05", "total_value": 1.005, "status": "Delivered"},
            {"order_date": "2025-01-05", "total_value": 2, "status": "Processing"},
            {"order_date": "2025-03-20", "total_value": 2, "status": "Shipped"},
            {"order_date": "2025-01-25", "status": "Delivered"},
            {"order_date": "", "total_value": 50},
            {"total_value": 50},
        ]
        assert monthly_trends(orders) == [
            {"month": "2025-01", "order_count": 2, "revenue": 2, "delivered_count": 1},
            {"month": "2025-03", "order_count": 2, "revenue": 3.0, "delivered_count": 1},
        ]

    def test_short_date_uses_whole_string(self):
        assert monthly_trends([{"order_date": "2025"}])[0]["month"] == "2025"
