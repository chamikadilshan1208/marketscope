import type { Symbol } from "@/lib/market";

export type ForecastErrors = { mae: number; rmse: number; mape: number };

export type BacktestPoint = {
  target_date: string;
  actual: number;
  model_prediction: number;
  naive_prediction: number;
};

export type Forecast = {
  symbol: Symbol;
  forecast_origin: string;
  next_trading_day_close: number;
  metrics: { random_forest: ForecastErrors; naive: ForecastErrors };
  test_predictions: BacktestPoint[];
};

export type ForecastReport = Forecast & { originClose: number | null };
