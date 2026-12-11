"use client";

import { stocks, type Symbol } from "@/lib/market";

export function StockSelection({ symbol, onSelect }: { symbol: Symbol; onSelect: (symbol: Symbol) => void }) {
  return (
    <div className="stock-selection" role="group" aria-label="Select stock">
      {(Object.keys(stocks) as Symbol[]).map((ticker) => (
        <button type="button" key={ticker} aria-pressed={symbol === ticker} onClick={() => onSelect(ticker)}>
          <span className="ticker">{ticker}</span><span className="company">{stocks[ticker]}</span>
        </button>
      ))}
    </div>
  );
}
