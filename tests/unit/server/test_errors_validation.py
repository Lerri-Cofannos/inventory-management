import pytest
from pure.errors import DomainError
from pure.validation import is_iso_date


def test_domain_error_carries_status_and_detail():
    err = DomainError(404, "Nope")
    assert err.status_code == 404
    assert err.detail == "Nope"
    assert str(err) == "Nope"
    assert isinstance(err, Exception)


@pytest.mark.parametrize("value", ["2025-01-01", "2024-02-29", "2025-12-31"])
def test_valid_dates(value):
    assert is_iso_date(value) is True


@pytest.mark.parametrize(
    "value",
    ["", "bad", "2025-13-01", "2025-02-30", "2025/01/01", "01-01-2025", "2025-01-01T00:00:00"],
)
def test_invalid_dates(value):
    assert is_iso_date(value) is False
