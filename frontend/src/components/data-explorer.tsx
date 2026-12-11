"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowDownUp, ArrowUp, ChevronLeft, ChevronRight, CircleAlert, Database, Download, RefreshCw } from "lucide-react";
import { historyColumns, historyCsv, selectHistory, type HistoryRecord, type HistorySort, type StoredHistory } from "@/lib/history-records";
import { currency, integer, sessionDate, stocks, type Symbol } from "@/lib/market";
import { StockSelection } from "./stock-selection";

const pageSize = 20;
type LoadResult = { records: HistoryRecord[] } | { error: string };

export function DataExplorer() {
  const [symbol, setSymbol] = useState<Symbol>("AAPL");

  return (
    <>
      <header className="page-header">
        <h1>Data Explorer</h1>
        <p>Browse, filter, and export stored daily trading records.</p>
      </header>
      <div className="market-stack">
        <StockSelection symbol={symbol} onSelect={setSymbol} />
        <StockHistory key={symbol} symbol={symbol} />
      </div>
    </>
  );
}

function StockHistory({ symbol }: { symbol: Symbol }) {
  const [result, setResult] = useState<LoadResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/history/${symbol}`, { signal: request.signal, cache: "no-store" });
        if (response.status === 404) {
          if (!request.signal.aborted) setResult({ records: [] });
          return;
        }
        if (!response.ok) {
          const { detail } = await response.json();
          if (!request.signal.aborted) {
            setResult({ error: typeof detail === "string" ? detail : "Unable to load stored market history." });
          }
          return;
        }
        const history: StoredHistory = await response.json();
        if (!Array.isArray(history.data)) throw new Error("Invalid history response");
        if (!request.signal.aborted) setResult({ records: history.data });
      } catch {
        if (!request.signal.aborted) setResult({ error: "Unable to load stored market history. Please try again." });
      }
    }

    void load();
    return () => request.abort();
  }, [symbol, attempt]);

  if (!result) {
    return (
      <div className="loading-state">
        <p role="status">Loading {symbol} records…</p>
        <div className="panel skeleton chart-skeleton" aria-hidden="true" />
      </div>
    );
  }

  if ("error" in result) {
    return (
      <section className="panel state-panel">
        <div role="alert">
          <CircleAlert size={22} aria-hidden="true" />
          <h2>{symbol} history unavailable</h2>
          <p>{result.error}</p>
        </div>
        <button type="button" className="button" onClick={() => { setResult(null); setAttempt((count) => count + 1); }}>
          <RefreshCw size={16} aria-hidden="true" /> Retry
        </button>
      </section>
    );
  }

  if (result.records.length === 0) {
    return (
      <section className="panel state-panel" role="status">
        <Database size={22} aria-hidden="true" />
        <h2>No stored records for {symbol}</h2>
        <p>Select another stock to explore its historical records.</p>
      </section>
    );
  }

  return <HistoryTable symbol={symbol} records={result.records} />;
}

function HistoryTable({ symbol, records }: { symbol: Symbol; records: HistoryRecord[] }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<HistorySort>({ column: "date", direction: "descending" });

  // The history endpoint returns all sessions in ascending trading-date order.
  const firstDate = records[0].date;
  const lastDate = records[records.length - 1].date;
  const invalidRange = Boolean(start && end && start > end);
  const filtered = invalidRange ? [] : selectHistory(records, start, end, sort);
  const pageCount = Math.ceil(filtered.length / pageSize);
  const offset = (page - 1) * pageSize;
  const shown = filtered.slice(offset, offset + pageSize);

  function changeSort(column: HistorySort["column"]) {
    setSort((current) => ({
      column,
      direction: current.column === column && current.direction === "ascending" ? "descending" : "ascending",
    }));
    setPage(1);
  }

  function downloadCsv() {
    const csv = new Blob([historyCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(csv);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${symbol}-history-${start || firstDate}-to-${end || lastDate}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="panel explorer-panel" aria-labelledby="history-table-title">
      <div className="chart-header explorer-heading">
        <div className="chart-title">
          <span className="chart-icon"><Database size={19} aria-hidden="true" /></span>
          <div>
            <h2 id="history-table-title">{stocks[symbol]} trading history</h2>
            <p>Available <time dateTime={firstDate}>{sessionDate.format(new Date(firstDate))}</time> – <time dateTime={lastDate}>{sessionDate.format(new Date(lastDate))}</time></p>
          </div>
        </div>
        <button type="button" className="button explorer-export" onClick={downloadCsv} disabled={filtered.length === 0}>
          <Download size={16} aria-hidden="true" /> Export CSV
        </button>
      </div>

      <div className="explorer-filters">
        <div className="explorer-dates" role="group" aria-label="Filter by trading date">
          <label>Start date
            <input type="date" value={start} aria-invalid={invalidRange} aria-describedby={invalidRange ? "explorer-range-error" : undefined}
              onChange={(event) => { setStart(event.target.value); setPage(1); }} />
          </label>
          <label>End date
            <input type="date" value={end} aria-invalid={invalidRange} aria-describedby={invalidRange ? "explorer-range-error" : undefined}
              onChange={(event) => { setEnd(event.target.value); setPage(1); }} />
          </label>
        </div>
        <button type="button" className="button" disabled={!start && !end}
          onClick={() => { setStart(""); setEnd(""); setPage(1); }}>
          Clear dates
        </button>
      </div>

      {invalidRange && <p id="explorer-range-error" className="explorer-range-error" role="alert">Start date must be on or before end date.</p>}
      <p className="explorer-count" role="status">{integer.format(filtered.length)} of {integer.format(records.length)} records</p>

      {shown.length > 0 ? (
        <>
          <div className="explorer-scroll" tabIndex={0} role="region" aria-labelledby="history-table-title">
            <table className="explorer-table">
              <caption className="sr-only">Daily trading records. Prices are in USD and volume is in shares.</caption>
              <thead>
                <tr>
                  {historyColumns.map(({ key, label }) => {
                    const active = sort.column === key;
                    const SortIcon = active ? (sort.direction === "ascending" ? ArrowUp : ArrowDown) : ArrowDownUp;
                    return (
                      <th key={key} scope="col" aria-sort={active ? sort.direction : undefined}>
                        <button type="button" onClick={() => changeSort(key)}
                          aria-label={`Sort by ${label} ${active && sort.direction === "ascending" ? "descending" : "ascending"}`}>
                          {label}<SortIcon size={13} aria-hidden="true" />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr key={row.date}>
                    <th scope="row"><time dateTime={row.date}>{sessionDate.format(new Date(row.date))}</time></th>
                    <td className="explorer-symbol">{row.symbol}</td>
                    {([row.open, row.high, row.low, row.close] as const).map((value, index) => (
                      <td key={index}>{value === null ? <MissingValue /> : currency.format(value)}</td>
                    ))}
                    <td>{row.volume === null ? <MissingValue /> : integer.format(row.volume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <footer className="chart-footer explorer-pagination">
            <span role="status">Showing {integer.format(offset + 1)}–{integer.format(offset + shown.length)} of {integer.format(filtered.length)}</span>
            <nav aria-label="Historical records pagination">
              <button type="button" className="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft size={17} aria-hidden="true" />
              </button>
              <span>Page {integer.format(page)} of {integer.format(pageCount)}</span>
              <button type="button" className="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </nav>
          </footer>
        </>
      ) : !invalidRange && (
        <div className="state-panel">
          <h2>No records in this date range</h2>
          <p>Choose a wider range or clear the dates.</p>
        </div>
      )}
    </section>
  );
}

function MissingValue() {
  return <><span aria-hidden="true">—</span><span className="sr-only">Unavailable</span></>;
}
