"use client";

import { useEffect, useState } from "react";
import { CalendarDays, CircleAlert, ListChecks, RefreshCw } from "lucide-react";
import { compareErrors, evaluatedModels, type Evaluation } from "@/lib/evaluation";
import { loadForecastReport, type ForecastResult } from "@/lib/forecast-client";
import { integer, sessionDate, stocks, type Symbol } from "@/lib/market";
import { EvaluationChart } from "./evaluation-chart";
import { EvaluationTable } from "./evaluation-table";
import { MetricCard } from "./metric-card";
import { StockSelection } from "./stock-selection";

function BacktestInterpretation({ evaluation }: { evaluation: Evaluation }) {
  const comparison = compareErrors(evaluation);
  const list = new Intl.ListFormat("en-US");
  const tied = comparison.filter(({ winner }) => winner === null).map(({ label }) => label);
  const summaries = evaluatedModels.flatMap(({ key, name }) => {
    const wins = comparison.filter(({ winner }) => winner === key).map(({ label }) => label);
    return wins.length > 0 ? [`${name} had lower backtest error on ${list.format(wins)}.`] : [];
  });
  if (tied.length > 0) summaries.push(`The models tied on ${list.format(tied)}.`);

  return (
    <section className="panel evaluation-note" aria-labelledby="interpretation-title">
      <h2 id="interpretation-title">Backtest interpretation</h2>
      <p>{summaries.join(" ")}</p>
    </section>
  );
}

export function ModelPerformance() {
  const [symbol, setSymbol] = useState<Symbol>("AAPL");

  return (
    <>
      <header className="page-header">
        <h1>Model Performance</h1>
        <p>Compare Random Forest and the naive baseline on held-out trading sessions.</p>
      </header>
      <div className="market-stack">
        <StockSelection symbol={symbol} onSelect={setSymbol} />
        <StockEvaluation key={symbol} symbol={symbol} />
        <section className="panel evaluation-note" aria-labelledby="evaluation-method">
          <h2 id="evaluation-method">How the models were evaluated</h2>
          <p>After building dated observations with complete features and known next-session closes, the engine trains Random Forest on the earliest 80% and evaluates both models on the latest 20%. It rounds the training count down to a whole observation.</p>
          <p>Each prediction targets the closing price one trading session ahead. The naive baseline uses the closing price observed at the forecast origin as its prediction for the next session.</p>
        </section>
      </div>
    </>
  );
}

function StockEvaluation({ symbol }: { symbol: Symbol }) {
  const [result, setResult] = useState<ForecastResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    void loadForecastReport(symbol, request.signal).then((nextResult) => {
      if (!request.signal.aborted) setResult(nextResult);
    });
    return () => request.abort();
  }, [symbol, attempt]);

  if (!result) {
    return (
      <div className="loading-state">
        <p role="status">Loading {symbol} evaluation results…</p>
        <div className="panel skeleton chart-skeleton" aria-hidden="true" />
      </div>
    );
  }

  if ("error" in result || result.report.test_predictions.length === 0) {
    const insufficient = "error" in result ? result.insufficient : true;
    return (
      <section className="panel state-panel">
        <div role="alert">
          <CircleAlert size={22} aria-hidden="true" />
          <h2>{insufficient ? "Insufficient data" : "Evaluation unavailable"}</h2>
          <p>{"error" in result ? result.error : `No test observations were returned for ${symbol}.`}</p>
        </div>
        <button type="button" className="button" onClick={() => { setResult(null); setAttempt((count) => count + 1); }}>
          <RefreshCw size={16} aria-hidden="true" /> Retry
        </button>
      </section>
    );
  }

  const { metrics, test_predictions: observations } = result.report;
  const firstDate = observations[0].target_date;
  const lastDate = observations[observations.length - 1].target_date;
  const start = sessionDate.format(new Date(firstDate));
  const period = firstDate === lastDate ? start : `${start} – ${sessionDate.format(new Date(lastDate))}`;

  return (
    <>
      <section className="snapshot" aria-label={`${symbol} backtest summary`}>
        <div className="snapshot-header"><h2>{stocks[symbol]} <span>{symbol}</span></h2></div>
        <dl className="metric-grid forecast-metric-grid">
          <MetricCard label="Test observations" value={integer.format(observations.length)}
            detail="Held-out observations evaluated by both models" icon={ListChecks} />
          <MetricCard label="Forecast horizon" value="1 trading session" detail={`Test targets · ${period}`} icon={CalendarDays} />
        </dl>
      </section>
      <EvaluationTable evaluation={metrics} />
      <div className="evaluation-chart-grid">
        <EvaluationChart evaluation={metrics} unit="USD" />
        <EvaluationChart evaluation={metrics} unit="%" />
      </div>
      <BacktestInterpretation evaluation={metrics} />
    </>
  );
}
