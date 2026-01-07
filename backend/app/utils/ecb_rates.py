"""ECB Exchange Rate Fetcher.

Fetches historical EUR/USD exchange rates from the European Central Bank API.
Used as a fallback when FX rates are not available from broker statements.
"""

import logging
from datetime import date, timedelta
from decimal import Decimal
from functools import lru_cache
from typing import Dict

import httpx

logger = logging.getLogger(__name__)

# ECB Statistical Data Warehouse API
# Returns daily EUR/USD exchange rates
ECB_API_URL = "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A"


class ECBRateFetcher:
    """Fetches and caches EUR/USD rates from ECB."""

    def __init__(self):
        self._cache: Dict[date, Decimal] = {}
        self._fetched_ranges: list[tuple[date, date]] = []

    def get_rate(self, target_date: date) -> Decimal | None:
        """
        Get EUR/USD rate for a specific date.

        Returns the rate as EUR/USD (1 EUR = X USD).
        If exact date not available (weekend/holiday), returns nearest previous rate.

        Args:
            target_date: The date to get the rate for

        Returns:
            The EUR/USD rate, or None if unavailable
        """
        # Check cache first
        if target_date in self._cache:
            return self._cache[target_date]

        # Check if we need to fetch this date range
        if not self._is_date_in_fetched_range(target_date):
            self._fetch_rates_around_date(target_date)

        # Try exact date
        if target_date in self._cache:
            return self._cache[target_date]

        # Try previous days (weekends/holidays don't have rates)
        for days_back in range(1, 8):
            check_date = target_date - timedelta(days=days_back)
            if check_date in self._cache:
                # Cache the result for the original date too
                self._cache[target_date] = self._cache[check_date]
                return self._cache[check_date]

        return None

    def _is_date_in_fetched_range(self, target_date: date) -> bool:
        """Check if we've already fetched data covering this date."""
        for start, end in self._fetched_ranges:
            if start <= target_date <= end:
                return True
        return False

    def _fetch_rates_around_date(self, target_date: date) -> None:
        """Fetch rates for a period around the target date."""
        # Fetch 3 months of data to minimize API calls
        start_date = target_date - timedelta(days=45)
        end_date = target_date + timedelta(days=45)

        # Don't fetch future dates
        today = date.today()
        if end_date > today:
            end_date = today

        self._fetch_rates(start_date, end_date)

    def _fetch_rates(self, start_date: date, end_date: date) -> None:
        """
        Fetch rates from ECB API for a date range.

        Args:
            start_date: Start of the period
            end_date: End of the period
        """
        params = {
            "startPeriod": start_date.isoformat(),
            "endPeriod": end_date.isoformat(),
            "format": "jsondata",
        }

        try:
            with httpx.Client(timeout=10.0) as client:
                response = client.get(ECB_API_URL, params=params)
                response.raise_for_status()
                data = response.json()

            # Parse the ECB JSON response
            self._parse_ecb_response(data)

            # Mark this range as fetched
            self._fetched_ranges.append((start_date, end_date))

        except httpx.HTTPError as e:
            logger.error(f"Failed to fetch ECB rates: {e}")
        except (KeyError, ValueError) as e:
            logger.error(f"Failed to parse ECB response: {e}")

    def _parse_ecb_response(self, data: dict) -> None:
        """
        Parse ECB JSON response and populate cache.

        ECB jsondata format has:
        - dataSets[0].series["0:0:0:0:0"].observations: {"0": [value], "1": [value], ...}
        - structure.dimensions.observation[0].values: [{"id": "2024-01-02"}, ...]
        """
        try:
            # Get the time periods (dates)
            time_periods = data["structure"]["dimensions"]["observation"][0]["values"]

            # Get the observations (rates)
            series = data["dataSets"][0]["series"]
            # There's only one series for EUR/USD
            series_key = list(series.keys())[0]
            observations = series[series_key]["observations"]

            # Map dates to rates
            for idx_str, values in observations.items():
                idx = int(idx_str)
                if idx < len(time_periods):
                    date_str = time_periods[idx]["id"]
                    rate_value = values[0]

                    rate_date = date.fromisoformat(date_str)
                    rate = Decimal(str(rate_value))

                    self._cache[rate_date] = rate

        except (KeyError, IndexError, ValueError) as e:
            logger.error(f"Error parsing ECB data structure: {e}")
            raise


# Global instance for reuse across imports
_ecb_fetcher: ECBRateFetcher | None = None


def get_ecb_rate(target_date: date) -> Decimal | None:
    """
    Get EUR/USD rate for a specific date from ECB.

    This is the main entry point for getting ECB rates.
    Uses a global cached fetcher instance.

    Args:
        target_date: The date to get the rate for

    Returns:
        The EUR/USD rate (1 EUR = X USD), or None if unavailable
    """
    global _ecb_fetcher
    if _ecb_fetcher is None:
        _ecb_fetcher = ECBRateFetcher()

    return _ecb_fetcher.get_rate(target_date)


def clear_ecb_cache() -> None:
    """Clear the ECB rate cache. Useful for testing."""
    global _ecb_fetcher
    _ecb_fetcher = None
