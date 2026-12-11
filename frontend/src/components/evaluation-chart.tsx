"use client";

import { useId } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compareErrors, evaluatedModels, type Evaluation } from "@/lib/evaluation";

export function EvaluationChart({ evaluation, unit }: { evaluation: Evaluation; unit: "USD" | "%" }) {
  const title = useId();
  const measures = compareErrors(evaluation).filter((measure) => measure.unit === unit);
  // Recharts forwards bar data fields to the SVG shape.
  const rows = measures.map(({ label, random_forest, naive }) => ({ label, random_forest, naive }));
  const money = unit === "USD";

  return (
    <section className="panel chart-panel" aria-labelledby={title}>
      <div className="chart-header">
        <div>
          <h2 id={title}>{money ? "Dollar errors" : "Percentage error"}</h2>
          <p>{money ? "MAE and RMSE · USD" : "MAPE · %"}</p>
        </div>
      </div>
      <div className="evaluation-chart">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart accessibilityLayer data={rows} margin={{ top: 12, right: 14, bottom: 4, left: 0 }} barGap={6}>
            <CartesianGrid vertical={false} stroke="#263044" strokeDasharray="3 5" />
            <XAxis dataKey="label" tick={{ fill: "#99a7bf", fontSize: 12 }} axisLine={false} tickLine={false} tickMargin={8} />
            <YAxis domain={[0, "auto"]} width={59} tick={{ fill: "#99a7bf", fontSize: 11 }} axisLine={false} tickLine={false}
              tickFormatter={(value: number) => money ? `$${value}` : `${value}%`} />
            <Tooltip
              contentStyle={{ background: "#141d30", border: "1px solid #37445e", borderRadius: 10 }}
              labelStyle={{ color: "#b4c1d8" }} cursor={{ fill: "#1b2b49" }}
              formatter={(value) => typeof value === "number" ? measures[0].format(value) : undefined}
            />
            {evaluatedModels.map(({ key, name, color }) => (
              <Bar key={key} dataKey={key} name={name} fill={color} radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="chart-footer evaluation-legend" aria-label="Chart legend">
        {evaluatedModels.map(({ key, name, color }) => (
          <li key={key}><span aria-hidden="true" style={{ background: color }} />{name}</li>
        ))}
      </ul>
    </section>
  );
}
