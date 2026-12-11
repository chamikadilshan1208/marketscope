import sqlite3
from contextlib import closing
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "financial.db"


def get_connection():
    return sqlite3.connect(DB_PATH)


def initialize_database():
    with closing(get_connection()) as conn, conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS stock_prices (
                symbol TEXT NOT NULL,
                date TEXT NOT NULL,
                open REAL,
                high REAL,
                low REAL,
                close REAL,
                volume INTEGER,
                PRIMARY KEY (symbol, date)
            )
        """)

    print("Database initialized successfully")


def get_stock_history(symbol: str):
    """Return stored observations in trading-date order."""
    with closing(get_connection()) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT symbol, date, open, high, low, close, volume
            FROM stock_prices
            WHERE symbol = ?
            ORDER BY date ASC
            """,
            (symbol.strip().upper(),),
        ).fetchall()
    return [dict(row) for row in rows]


if __name__ == "__main__":
    initialize_database()