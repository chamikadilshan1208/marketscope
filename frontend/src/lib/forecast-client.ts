import type { ForecastReport } from "@/lib/forecast";
import type { Symbol } from "@/lib/market";

export type ForecastResult = { report: ForecastReport } | { error: string; insufficient?: boolean };

export async function loadForecastReport(symbol: Symbol, signal: AbortSignal): Promise<ForecastResult> {
  try {
    const response = await fetch(`/api/forecast/${symbol}`, { signal, cache: "no-store" });
    if (!response.ok) {
      const { detail } = await response.json();
      return {
        error: typeof detail === "string" ? detail : "Unable to load the forecast report.",
        insufficient: response.status === 404 || response.status === 422,
      };
    }

    return { report: await response.json() };
  } catch {
    return { error: "Unable to load the forecast report. Please try again." };
  }
}
