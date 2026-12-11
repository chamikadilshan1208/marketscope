import type { History, Session, Symbol } from "@/lib/market";

export type HistoryRecord = Session & {
  symbol: Symbol;
  open: number | null;
  high: number | null;
  low: number | null;
};

export type StoredHistory = History & { data: HistoryRecord[] };

export const historyColumns = [
  { key: "date", label: "Date" },
  { key: "symbol", label: "Symbol" },
  { key: "open", label: "Open" },
  { key: "high", label: "High" },
  { key: "low", label: "Low" },
  { key: "close", label: "Close" },
  { key: "volume", label: "Volume" },
] as const;

export type HistorySort = {
  column: (typeof historyColumns)[number]["key"];
  direction: "ascending" | "descending";
};

export function selectHistory(records: HistoryRecord[], start: string, end: string, sort: HistorySort) {
  const direction = sort.direction === "ascending" ? 1 : -1;

  return records
    .filter(({ date }) => (!start || date >= start) && (!end || date <= end))
    .sort((first, second) => {
      const left = first[sort.column];
      const right = second[sort.column];

      if (left === right) return first.date.localeCompare(second.date);
      if (left === null) return 1;
      if (right === null) return -1;
      return (left < right ? -1 : 1) * direction;
    });
}

export function historyCsv(records: HistoryRecord[]) {
  const header = historyColumns.map(({ label }) => label).join(",");
  const rows = records.map((record) => historyColumns.map(({ key }) => record[key] ?? "").join(","));
  return [header, ...rows].join("\r\n") + "\r\n";
}
