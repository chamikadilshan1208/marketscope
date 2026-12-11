import { isSymbol } from "@/lib/market";

export async function GET(_request: Request, { params }: RouteContext<"/api/history/[symbol]">) {
  const symbol = (await params).symbol.toUpperCase();
  const headers = { "Cache-Control": "no-store" };
  const error = (detail: string, status: number) => Response.json({ detail }, { status, headers });

  if (!isSymbol(symbol)) return error("Unsupported stock symbol.", 400);

  try {
    const upstream = await fetch(`http://127.0.0.1:8000/history/${symbol}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (upstream.status === 404) return error(`No stored history is available for ${symbol}.`, 404);
    if (!upstream.ok) return error("The market data API could not load stored history.", 502);

    return Response.json(await upstream.json(), { headers });
  } catch {
    return error("The market data API is unavailable. Try again when FastAPI is running.", 503);
  }
}
