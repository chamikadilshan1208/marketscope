export const stocks = {
  AAPL: "Apple Inc.",
  MSFT: "Microsoft Corporation",
  TSLA: "Tesla, Inc.",
} as const;

export type Symbol = keyof typeof stocks;

export function isSymbol(value: string): value is Symbol {
  return Object.hasOwn(stocks, value);
}

export type Session = {
  date: string;
  close: number | null;
  volume: number | null;
};

export type History = { symbol: Symbol; data: Session[] };

export const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
export const integer = new Intl.NumberFormat("en-US");
export const sessionDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});
export const axisDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});
