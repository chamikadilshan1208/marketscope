"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays, CircleAlert, DollarSign, Minus, RefreshCw } from "lucide-react";
import { currency, integer, sessionDate, stocks, type History, type Symbol } from "@/lib/market";
import { MetricCard } from "./metric-card";
import { PriceChart } from "./price-chart";
import { StockSelection } from "./stock-selection";

type Result = { history: History } | { error: string };

export function MarketOverview() {
  const [symbol, setSymbol] = useState<Symbol>("AAPL");

  return (
    <>
      <header className="page-header">
        <h1>Market Overview</h1>
        <p>Explore historical stock prices and trading activity.</p>
      </header>
      <div className="market-stack">
        <StockSelection symbol={symbol} onSelect={setSymbol} />
        <StockOverview key={symbol} symbol={symbol} />
      </div>
    </>
  );
}

function StockOverview({ symbol }: { symbol: Symbol }) {
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/history/${symbol}`, { signal: request.signal, cache: "no-store" });
        const payload = await response.json();
        if (request.signal.aborted) return;
        if (!response.ok) {
          setResult({ error: typeof payload.detail === "string" ? payload.detail : "Unable to load stored market history." });
          return;
        }
        if (!Array.isArray(payload.data) || payload.data.length === 0) {
          setResult({ error: `No stored history is available for ${symbol}.` });
          return;
        }
        setResult({ history: payload });
      } catch {
        if (!request.signal.aborted) setResult({ error: "Unable to load stored market history. Please try again." });
      }
    }

    void load();
    return () => request.abort();
  }, [symbol, attempt]);

  if (!result) {
    return (
      <div aria-busy="true" className="loading-state">
        <p role="status">Loading {symbol} market history…</p>
        <div className="metric-grid" aria-hidden="true">
          {[1, 2, 3].map((item) => <div className="panel skeleton metric-skeleton" key={item} />)}
        </div>
        <div className="panel skeleton chart-skeleton" aria-hidden="true" />
      </div>
    );
  }

  if ("error" in result) {
    return (
      <section className="panel state-panel">
        <div role="alert"><CircleAlert size={23} aria-hidden="true" /><h2>{symbol} history unavailable</h2><p>{result.error}</p></div>
        <button type="button" className="button" onClick={() => { setResult(null); setAttempt(attempt + 1); }}>
          <RefreshCw size={16} aria-hidden="true" /> Retry
        </button>
      </section>
    );
  }

  const { data } = result.history;
  const latest = data[data.length - 1];
  const previous = data.at(-2);
  const latestClose = [...data].reverse().find((row) => row.close !== null);
  const change = latest.close !== null && previous?.close != null && previous.close !== 0
    ? ((latest.close - previous.close) / previous.close) * 100
    : null;
  const changeIcon = change === null || change === 0 ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight;
  const changeTone = change === null || change === 0 ? "" : change > 0 ? "positive" : "negative";
  const changeValue = change === null ? "Unavailable" : `${change > 0 ? "+" : ""}${change.toFixed(2)}%`;

  return (
    <>
      <section aria-label={`${symbol} market snapshot`} className="snapshot">
        <div className="snapshot-header">
          <h2>{stocks[symbol]} <span>{symbol}</span></h2>
          <p><CalendarDays size={15} aria-hidden="true" /> Latest session <time dateTime={latest.date}>{sessionDate.format(new Date(latest.date))}</time></p>
        </div>
        <dl className="metric-grid">
          <MetricCard label="Latest Close" value={latestClose?.close != null ? currency.format(latestClose.close) : "Unavailable"}
            detail={latestClose ? `${sessionDate.format(new Date(latestClose.date))} · USD` : "No closing price stored"} icon={DollarSign} />
          <MetricCard label="Daily Change" value={changeValue}
            detail={change !== null ? "From the previous stored session" : "Requires two consecutive stored closes"} icon={changeIcon} tone={changeTone} />
          <MetricCard label="Trading Volume" value={latest.volume !== null ? integer.format(latest.volume) : "Unavailable"}
            detail={latest.volume !== null ? "Shares traded in the latest session" : "No volume stored for the latest session"} icon={BarChart3} />
        </dl>
      </section>
      <PriceChart symbol={symbol} data={data} />
      <p className="source-note">Source: stored daily sessions from the Financial Analytics API.</p>
    </>
  );
}
