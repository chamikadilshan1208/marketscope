import type { Forecast } from "@/lib/forecast";
import { currency } from "@/lib/market";

export const errorMeasures = [
  { key: "mae", label: "MAE", description: "Mean absolute error", unit: "USD", format: (value: number) => currency.format(value) },
  { key: "rmse", label: "RMSE", description: "Root mean squared error", unit: "USD", format: (value: number) => currency.format(value) },
  { key: "mape", label: "MAPE", description: "Mean absolute percentage error", unit: "%", format: (value: number) => `${value.toFixed(2)}%` },
] as const;

export type Evaluation = Forecast["metrics"];
export const evaluatedModels = [
  { key: "random_forest", name: "Random Forest", color: "#8aafff" },
  { key: "naive", name: "Naive baseline", color: "#f5bc72" },
] as const;

export function compareErrors(evaluation: Evaluation) {
  return errorMeasures.map((measure) => {
    const forest = evaluation.random_forest[measure.key];
    const naive = evaluation.naive[measure.key];
    const winner = forest === naive ? null : forest < naive ? "random_forest" : "naive";
    return { ...measure, random_forest: forest, naive, winner };
  });
}
