import type { Forecast, ForecastReport } from "@/lib/forecast";
import { isSymbol, type History } from "@/lib/market";

const api = "http://127.0.0.1:8000";
const headers = { "Cache-Control": "no-store" };

async function getOriginClose(symbol: History["symbol"], origin: string, signal: AbortSignal) {
  try {
    const upstream = await fetch(`${api}/history/${symbol}`, {
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    });
    if (!upstream.ok) return null;

    const history: History = await upstream.json();
    return history.data.find((row) => row.date === origin)?.close ?? null;
  } catch {
    return null;
  }
}

export async function GET(request: Request, { params }: RouteContext<"/api/forecast/[symbol]">) {
  const symbol = (await params).symbol.toUpperCase();
  const error = (detail: string, status: number) => Response.json({ detail }, { status, headers });

  if (!isSymbol(symbol)) return error("Unsupported stock symbol.", 400);

  try {
    const upstream = await fetch(`${api}/forecast/${symbol}`, {
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30000)]),
    });
    if (upstream.status === 404) return error(`No stored history is available for ${symbol}.`, 404);
    if (upstream.status === 422) return error(`${symbol} has insufficient stored history to generate a forecast.`, 422);
    if (!upstream.ok) return error("The forecasting API could not generate a forecast.", 502);

    const forecast: Forecast = await upstream.json();
    const report: ForecastReport = {
      ...forecast,
      originClose: await getOriginClose(symbol, forecast.forecast_origin, request.signal),
    };
    return Response.json(report, { headers });
  } catch {
    return error("The forecasting API did not respond. Check that FastAPI is running and try again.", 503);
  }
}
