"""Evaluate a one-session-ahead closing-price forecast from stored data."""

from pprint import pprint

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor

if __package__:
    from .database import get_stock_history
else:
    from database import get_stock_history


def forecast_errors(actual, predicted):
    errors = actual - predicted
    return {
        "mae": float(np.abs(errors).mean()),
        "rmse": float(np.sqrt((errors ** 2).mean())),
        "mape": float(100 * np.abs(errors / actual).mean()),
    }


def forecast_next_close(symbol: str):
    """Backtest on stored prices and forecast one session past the latest row."""
    symbol = symbol.strip().upper()
    history = get_stock_history(symbol)
    if not history:
        raise ValueError(f"No stored price history for {symbol}")

    prices = pd.DataFrame(history)
    prices["date"] = pd.to_datetime(prices["date"], format="%Y-%m-%d")
    prices = prices.sort_values("date").set_index("date")

    # Keep missing closes in place so a missing row cannot shorten a lag.
    close = pd.to_numeric(prices["close"], errors="coerce")
    close = close.where(np.isfinite(close) & (close > 0))

    # Each feature row is available after the close on its index date.
    features = pd.DataFrame({"close": close})
    for lag in (1, 2, 3, 5):
        features[f"lag_{lag}"] = close.shift(lag)
    features["daily_return"] = close / close.shift(1) - 1
    features["ma_5"] = close.rolling(5).mean()
    features["ma_20"] = close.rolling(20).mean()
    features = features.replace([np.inf, -np.inf], np.nan)

    # Shift labels before dropping incomplete rows to preserve the forecast horizon.
    samples = features.assign(
        target_close=close.shift(-1),
        target_date=close.index.to_series().shift(-1),
    ).dropna()
    if len(samples) < 5:
        raise ValueError(f"Need at least five complete labeled observations for {symbol}")

    latest_features = features.iloc[[-1]]
    if latest_features.isna().any(axis=None):
        raise ValueError(f"Need 20 consecutive stored closes through the latest session for {symbol}")

    split = len(samples) * 4 // 5
    train = samples.iloc[:split]
    test = samples.iloc[split:]

    # The final training label is known by the first test origin's close.
    # Later test rows use prices observed by their own forecast origins.
    model = RandomForestRegressor(random_state=42)
    model.fit(train[features.columns], train["target_close"])
    predicted = model.predict(test[features.columns])
    actual = test["target_close"].to_numpy()
    naive = test["close"].to_numpy()

    test_predictions = [
        {
            "target_date": date.date().isoformat(),
            "actual": float(observed),
            "model_prediction": float(estimate),
            "naive_prediction": float(baseline),
        }
        for date, observed, estimate, baseline in zip(
            test["target_date"], actual, predicted, naive
        )
    ]

    model.fit(samples[features.columns], samples["target_close"])
    return {
        "symbol": symbol,
        "forecast_origin": latest_features.index[0].date().isoformat(),
        "next_trading_day_close": float(model.predict(latest_features)[0]),
        "metrics": {
            "random_forest": forecast_errors(actual, predicted),
            "naive": forecast_errors(actual, naive),
        },
        "test_predictions": test_predictions,
    }


if __name__ == "__main__":
    try:
        pprint(forecast_next_close("AAPL"))
    except ValueError as error:
        raise SystemExit(str(error)) from error
