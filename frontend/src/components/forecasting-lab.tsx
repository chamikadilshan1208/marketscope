"use client";

import { useEffect, useState } from "react";
import { CalendarDays, CircleAlert, DollarSign, FlaskConical, Target } from "lucide-react";
import type { ForecastReport } from "@/lib/forecast";
import { loadForecastReport, type ForecastResult } from "@/lib/forecast-client";
import { currency, sessionDate, stocks, type Symbol } from "@/lib/market";
import { BacktestChart } from "./backtest-chart";
import { EvaluationTable } from "./evaluation-table";
import { MetricCard } from "./metric-card";
import { StockSelection } from "./stock-selection";

export function ForecastingLab() {
  const [symbol, setSymbol] = useState<Symbol>("AAPL");

  return (
    <>
      <header className="page-header">
        <h1>Forecasting Lab</h1>
        <p>Generate a next-session closing-price forecast and compare it with a naive baseline on stored market data.</p>
      </header>
      <div className="market-stack">
        <StockSelection symbol={symbol} onSelect={setSymbol} />
        <ForecastRun key={symbol} symbol={symbol} />
      </div>
    </>
  );
}

function ForecastRun({ symbol }: { symbol: Symbol }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<ForecastResult | null>(null);
  const loading = attempt > 0 && result === null;

  useEffect(() => {
    if (attempt === 0) return;

    const request = new AbortController();

    void loadForecastReport(symbol, request.signal).then((nextResult) => {
      if (!request.signal.aborted) setResult(nextResult);
    });
    return () => request.abort();
  }, [attempt, symbol]);

  return (
    <>
      <section className="panel forecast-controls" aria-label="Forecast settings">
        <div>
          <h2>{stocks[symbol]} <span>· {symbol}</span></h2>
          <p>Forecast horizon: one trading session after the latest stored close</p>
        </div>
        <button type="button" className="button forecast-button" disabled={loading}
          onClick={() => { setResult(null); setAttempt((count) => count + 1); }}>
          <FlaskConical size={17} aria-hidden="true" />
          {loading ? "Generating Forecast…" : "Generate Forecast"}
        </button>
      </section>
      {loading && (
        <div className="loading-state">
          <p role="status">Generating the forecast and backtest for {symbol}…</p>
          <div className="panel skeleton chart-skeleton" aria-hidden="true" />
        </div>
      )}
      {result && ("error" in result ? (
        <section className="panel state-panel" role="alert">
          <CircleAlert size={22} aria-hidden="true" />
          <h2>{result.insufficient ? "Insufficient data" : "Forecast unavailable"}</h2>
          <p>{result.error}</p>
        </section>
      ) : <ForecastResults report={result.report} />)}
    </>
  );
}

function ForecastResults({ report }: { report: ForecastReport }) {
  const origin = sessionDate.format(new Date(report.forecast_origin));

  return (
    <>
      <section className="snapshot" aria-label={`${report.symbol} forecast`}>
        <div className="snapshot-header">
          <h2>Forecast summary</h2>
          <p><CalendarDays size={15} aria-hidden="true" /> Forecast origin <time dateTime={report.forecast_origin}>{origin}</time></p>
        </div>
        <dl className="metric-grid forecast-metric-grid">
          <MetricCard label="Latest Stored Close"
            value={report.originClose === null ? "Unavailable" : currency.format(report.originClose)}
            detail={report.originClose === null ? "Stored close could not be retrieved for the forecast origin" : `Close on ${origin} · USD`}
            icon={DollarSign} />
          <MetricCard label="Next-Session Forecast" value={currency.format(report.next_trading_day_close)}
            detail="Random Forest estimate · one trading session ahead" icon={Target} />
        </dl>
      </section>
      <BacktestChart data={report.test_predictions} />
      <EvaluationTable evaluation={report.metrics} />
    </>
  );
}
