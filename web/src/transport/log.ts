/** Log entry model and export serialization. */

/** Direction or severity of one log entry. */
export type LogKind = "TX" | "RX" | "SYS" | "ERR";

/** One timestamped terminal log entry. */
export interface LogEntry {
  /** Epoch milliseconds. */
  time: number;
  /** Entry direction or severity. */
  kind: LogKind;
  /** Entry text. */
  text: string;
}

/**
 * Format an epoch timestamp with millisecond precision.
 * @param time - Epoch milliseconds.
 * @returns `HH:MM:SS.mmm` local time.
 */
export function formatTime(time: number): string {
  const d = new Date(time);
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
}

/**
 * Serialize log entries as plain text.
 * @param entries - Entries to export.
 * @returns One `[time] KIND text` line per entry.
 */
export function exportTxt(entries: LogEntry[]): string {
  return entries.map((e) => `[${formatTime(e.time)}] ${e.kind} ${e.text}`).join("\n") + "\n";
}

/**
 * Serialize log entries as CSV with RFC 4180 quoting.
 * @param entries - Entries to export.
 * @returns CSV document with header row.
 */
export function exportCsv(entries: LogEntry[]): string {
  const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const rows = entries.map((e) => [formatTime(e.time), e.kind, quote(e.text)].join(","));
  return ["time,kind,text", ...rows].join("\n") + "\n";
}
