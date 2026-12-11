import json
import logging

from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse

if __package__:
    from .database import get_stock_history
    from .forecasting import forecast_next_close
    from .market_data import get_stock_data
else:
    from database import get_stock_history
    from forecasting import forecast_next_close
    from market_data import get_stock_data

app = FastAPI()
logger = logging.getLogger(__name__)


@app.get("/")
def home():
    return {"message": "Financial Analytics API"}


@app.get("/stocks/{symbol}")
def stock_history(symbol: str, period: str = "1y"):
    try:
        data = get_stock_data(symbol, period=period)
    except Exception as exc:
        logger.exception("Market data retrieval failed")
        raise HTTPException(
            status_code=502, detail="Unable to retrieve market data"
        ) from exc

    if data.empty:
        raise HTTPException(status_code=404, detail="No market data returned")

    records = data.rename_axis("date").reset_index()
    records_json = records.to_json(
        orient="records", date_format="iso", double_precision=15
    )
    return {
        "symbol": symbol,
        "period": period,
        "data": json.loads(records_json),
    }


@app.get("/history/{symbol}")
def stored_stock_history(symbol: str):
    records = get_stock_history(symbol)
    if not records:
        raise HTTPException(status_code=404, detail="No stored stock history")
    return {"symbol": records[0]["symbol"], "data": records}


@app.get("/forecast/{symbol}")
def stock_forecast(symbol: str):
    symbol = symbol.strip().upper()
    if not symbol:
        raise HTTPException(status_code=422, detail="Stock symbol must not be blank")

    try:
        return JSONResponse(content=forecast_next_close(symbol))
    except ValueError as exc:
        # The engine uses ValueError for both expected history errors.
        if str(exc) == f"No stored price history for {symbol}":
            raise HTTPException(status_code=404, detail="No stored stock history") from exc
        if str(exc) in (
            f"Need at least five complete labeled observations for {symbol}",
            f"Need 20 consecutive stored closes through the latest session for {symbol}",
        ):
            raise HTTPException(
                status_code=422, detail="Insufficient stock history for forecasting"
            ) from exc

        logger.exception("Stock forecast failed for %s", symbol)
        raise HTTPException(status_code=500, detail="Unable to generate forecast") from exc
    except Exception as exc:
        logger.exception("Stock forecast failed for %s", symbol)
        raise HTTPException(status_code=500, detail="Unable to generate forecast") from exc
