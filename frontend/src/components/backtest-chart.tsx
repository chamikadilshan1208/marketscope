"use client";

import { Activity } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { BacktestPoint } from "@/lib/forecast";
import { axisDate, currency, sessionDate } from "@/lib/market";

const series = [
  { key: "naive_prediction", name: "Naive baseline", color: "#f5bc72", dash: "2 5" },
  { key: "model_prediction", name: "Random Forest", color: "#8aafff", dash: "7 4" },
  { key: "actual", name: "Actual close", color: "#55dbad", dash: undefined },
] as const;

export function BacktestChart({ data }: { data: BacktestPoint[] }) {
  return (
    <section className="panel chart-panel" aria-labelledby="backtest-title">
      <div className="chart-header">
        <div className="chart-title">
          <span className="chart-icon"><Activity size={19} aria-hidden="true" /></span>
          <div>
            <h2 id="backtest-title">Actual vs. predicted</h2>
            <p>Backtest closing prices · USD</p>
          </div>
        </div>
      </div>
      {data.length > 0 ? (
        <>
          <div className="chart-canvas">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart accessibilityLayer data={data} margin={{ top: 16, right: 20, bottom: 4, left: 0 }}>
                <CartesianGrid vertical={false} stroke="#263044" strokeDasharray="3 5" />
                <XAxis dataKey="target_date" tickFormatter={(date: string) => axisDate.format(new Date(date))}
                  tick={{ fill: "#99a7bf", fontSize: 11 }} axisLine={false} tickLine={false}
                  minTickGap={28} tickMargin={10} padding={{ left: 8, right: 8 }} />
                <YAxis width={64} domain={["auto", "auto"]} tickFormatter={(value: number) => `$${value}`}
                  tick={{ fill: "#99a7bf", fontSize: 11 }} axisLine={false} tickLine={false} tickMargin={10} />
                <Tooltip
                  contentStyle={{ background: "#141d30", border: "1px solid #37445e", borderRadius: 10 }}
                  labelStyle={{ color: "#b4c1d8" }}
                  cursor={{ stroke: "#536887", strokeDasharray: "4 4" }}
                  labelFormatter={(date) => sessionDate.format(new Date(String(date)))}
                  formatter={(value) => typeof value === "number" ? currency.format(value) : undefined}
                />
                {series.map(({ key, name, color, dash }) => (
                  <Line key={key} type="linear" dataKey={key} name={name} stroke={color} strokeWidth={2.5}
                    strokeDasharray={dash} dot={data.length === 1} isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <ul className="chart-footer backtest-legend" aria-label="Chart legend">
            {[...series].reverse().map(({ key, name, color, dash }) => (
              <li key={key}>
                <span aria-hidden="true" style={{ borderTopColor: color, borderTopStyle: dash ? (key === "naive_prediction" ? "dotted" : "dashed") : "solid" }} />
                {name}
              </li>
            ))}
          </ul>
        </>
      ) : <p className="chart-empty">No backtest observations are available.</p>}
    </section>
  );
}
