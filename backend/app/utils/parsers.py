"""Broker file parsers for CSV/Excel import."""

import pandas as pd
from pathlib import Path


def parse_csv(file_path: Path) -> pd.DataFrame:
    """Parse a CSV file and return a DataFrame."""
    return pd.read_csv(file_path)


def parse_excel(file_path: Path) -> pd.DataFrame:
    """Parse an Excel file and return a DataFrame."""
    return pd.read_excel(file_path)


def detect_file_type(filename: str) -> str:
    """Detect file type from extension."""
    ext = Path(filename).suffix.lower()
    if ext == ".csv":
        return "csv"
    elif ext in [".xlsx", ".xls"]:
        return "excel"
    else:
        raise ValueError(f"Unsupported file type: {ext}")
