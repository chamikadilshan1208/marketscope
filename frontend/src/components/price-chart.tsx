"use client";

import { Activity } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axisDate, currency, sessionDate, type Session, type Symbol } from "@/lib/market";

const ranges = { "1M": 1, "3M": 3, "6M": 6, All: null } as const;
type Range = keyof typeof ranges;

export function PriceChart({ symbol, data }: { symbol: Symbol; data: Session[] }) {
  const [range, setRange] = useState<Range>("3M");
  const last = data.at(-1);
  const months = ranges[range];
  let points = data;

  if (last && months !== null) {
    const cutoff = new Date(last.date);
    const day = cutoff.getUTCDate();
    cutoff.setUTCDate(1);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
    const endOfMonth = new Date(Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0));
    cutoff.setUTCDate(Math.min(day, endOfMonth.getUTCDate()));
    points = data.filter((row) => new Date(row.date) >= cutoff);
  }

  const validCloses = points.filter((row) => row.close !== null).length;

  return (
    <section className="panel chart-panel" aria-labelledby="chart-title">
      <div className="chart-header">
        <div className="chart-title">
          <span className="chart-icon"><Activity size={19} aria-hidden="true" /></span>
          <div><h2 id="chart-title">Historical Price</h2><p>{symbol} daily closing price <span aria-hidden="true">·</span> USD</p></div>
        </div>
        <div className="range-control" role="group" aria-label="Chart date range">
          {(Object.keys(ranges) as Range[]).map((key) => (
            <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)}>{key}</button>
          ))}
        </div>
      </div>
      {validCloses > 0 ? (
        <>
          <div className="chart-canvas">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart accessibilityLayer data={points} margin={{ top: 16, right: 20, bottom: 4, left: 0 }}>
                <CartesianGrid vertical={false} stroke="#263044" strokeDasharray="3 5" />
                <XAxis dataKey="date" tickFormatter={(date: string) => axisDate.format(new Date(date))}
                  tick={{ fill: "#99a7bf", fontSize: 11 }} axisLine={false} tickLine={false}
                  minTickGap={28} tickMargin={10} padding={{ left: 8, right: 8 }} />
                <YAxis width={64} domain={["auto", "auto"]}
                  tickFormatter={(value: number) => `$${value}`} tick={{ fill: "#99a7bf", fontSize: 11 }}
                  axisLine={false} tickLine={false} tickMargin={10} />
                <Tooltip
                  contentStyle={{ background: "#141d30", border: "1px solid #37445e", borderRadius: 10 }}
                  labelStyle={{ color: "#b4c1d8" }}
                  cursor={{ stroke: "#536887", strokeDasharray: "4 4" }}
                  labelFormatter={(date) => sessionDate.format(new Date(String(date)))}
                  formatter={(value) => typeof value === "number" ? [currency.format(value), "Close"] : undefined}
                />
                <Line type="linear" dataKey="close" name="Close" stroke="#6392ff" strokeWidth={2.5}
                  dot={validCloses === 1 ? { r: 4, fill: "#6392ff" } : false}
                  activeDot={{ r: 5, fill: "#88adff", stroke: "#141d30", strokeWidth: 2 }}
                  isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <footer className="chart-footer">
            <span><i aria-hidden="true" /> Closing price</span>
            <span>{sessionDate.format(new Date(points[0].date))} – {sessionDate.format(new Date(points[points.length - 1].date))}</span>
          </footer>
        </>
      ) : <p className="chart-empty">No closing prices are available in this range.</p>}
    </section>
  );
}
