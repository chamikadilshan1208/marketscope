from contextlib import closing

import pandas as pd

if __package__:
    from .database import DB_PATH, get_connection, initialize_database
    from .market_data import get_stock_data
else:
    from database import DB_PATH, get_connection, initialize_database
    from market_data import get_stock_data


UPSERT_STOCK_PRICE = """
    INSERT INTO stock_prices (symbol, date, open, high, low, close, volume)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (symbol, date) DO UPDATE SET
        open = excluded.open,
        high = excluded.high,
        low = excluded.low,
        close = excluded.close,
        volume = excluded.volume
"""


def transform_stock_data(symbol, history):
    """Convert daily price rows into SQLite parameters."""
    records = []
    for date, row in history.iterrows():
        if pd.isna(date):
            continue

        prices = [
            None if pd.isna(row[column]) else float(row[column])
            for column in ("Open", "High", "Low", "Close")
        ]
        volume = None if pd.isna(row["Volume"]) else int(row["Volume"])
        if all(price is None for price in prices) and volume is None:
            continue

        records.append((symbol, date.strftime("%Y-%m-%d"), *prices, volume))
    return records


def load_stock_prices(symbols, period="1y"):
    """Fetch daily history and return the number of rows sent to SQLite."""
    records = []
    for symbol in symbols:
        symbol = symbol.strip().upper()
        if not symbol:
            raise ValueError("Stock symbol must not be blank")

        history = get_stock_data(symbol, period=period)
        symbol_records = transform_stock_data(symbol, history)
        if not symbol_records:
            raise ValueError(f"No usable market data returned for {symbol}")
        records.extend(symbol_records)

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    initialize_database()
    with closing(get_connection()) as connection:
        with connection:
            connection.executemany(UPSERT_STOCK_PRICE, records)

    return len(records)


if __name__ == "__main__":
    processed = load_stock_prices(["AAPL", "MSFT", "TSLA"], period="1y")
    print(f"Processed {processed} stock price records.")
