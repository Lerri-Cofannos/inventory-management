import pytest
from pure.pagination import page_meta, paginate

ITEMS = list(range(25))


class TestPageMeta:
    @pytest.mark.parametrize(
        ("total", "page_size", "expected"),
        [(0, 10, 1), (1, 10, 1), (10, 10, 1), (11, 10, 2), (25, 10, 3), (100, 100, 1)],
    )
    def test_total_pages(self, total, page_size, expected):
        assert page_meta(total, 1, page_size)["total_pages"] == expected

    def test_shape(self):
        assert page_meta(25, 2, 10) == {"total": 25, "page": 2, "page_size": 10, "total_pages": 3}


class TestPaginate:
    def test_no_page_returns_list_unchanged(self):
        assert paginate(ITEMS, None, 10) is ITEMS

    def test_first_page(self):
        assert paginate(ITEMS, 1, 10) == {
            "items": list(range(10)),
            "total": 25,
            "page": 1,
            "page_size": 10,
            "total_pages": 3,
        }

    def test_last_partial_page(self):
        assert paginate(ITEMS, 3, 10)["items"] == [20, 21, 22, 23, 24]

    def test_page_past_end_is_empty(self):
        result = paginate(ITEMS, 4, 10)
        assert result["items"] == []
        assert result["total"] == 25
        assert result["page"] == 4

    def test_empty_list(self):
        assert paginate([], 1, 10) == {
            "items": [],
            "total": 0,
            "page": 1,
            "page_size": 10,
            "total_pages": 1,
        }

    def test_page_size_one(self):
        assert paginate(ITEMS, 25, 1)["items"] == [24]
