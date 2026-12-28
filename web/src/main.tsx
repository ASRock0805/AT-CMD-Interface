/** AT-CMD Interface v2 terminal application entry. */
import { render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { MockModemTransport } from "./transport/mock";
import { WebSerialTransport, webSerialSupported } from "./transport/webserial";
import { exportCsv, exportTxt, formatTime } from "./transport/log";
import type { LogEntry, LogKind } from "./transport/log";
import type { SerialTransport } from "./transport/types";
import "./styles.css";

const BAUDS = [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];
const PRESETS: Record<string, string[]> = {
  Basic: ["AT", "ATI"],
  "Device Info": ["AT+CGMI", "AT+CGMM", "AT+CGMR"],
  "Signal & Network": ["AT+CSQ", "AT+COPS?", "AT+CREG?", "AT+CFUN?"],
  "Error/Timeout Test": ["AT+CMEE=2", "AT+SIMTIMEOUT", "AT+UNKNOWN"],
};

/** Root terminal component. */
function App() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [connected, setConnected] = useState(false);
  const [mode, setMode] = useState<"none" | "hardware" | "demo">("none");
  const [baud, setBaud] = useState(115200);
  const [terminator, setTerminator] = useState("\r\n");
  const [timeoutMs, setTimeoutMs] = useState(1000);
  const [command, setCommand] = useState("");
  const [filter, setFilter] = useState<"All" | LogKind>("All");
  const [search, setSearch] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [dark, setDark] = useState(false);
  const transportRef = useRef<SerialTransport | null>(null);
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const logRef = useRef<HTMLDivElement>(null);
  const supported = webSerialSupported();

  const log = (kind: LogKind, text: string) =>
    setEntries((prev) => [...prev.slice(-999), { time: Date.now(), kind, text }]);

  useEffect(() => {
    if (autoScroll && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [entries, autoScroll]);

  /** Connect through the selected transport. */
  async function connect(kind: "hardware" | "demo") {
    const transport = kind === "demo" ? new MockModemTransport() : new WebSerialTransport();
    if (transport instanceof WebSerialTransport) transport.terminator = terminator;
    transport.onData((line) => log("RX", line));
    transport.onStateChange((state) => setConnected(state === "connected"));
    transportRef.current = transport;
    try {
      await transport.connect({ baudRate: baud, dataBits: 8, stopBits: 1, parity: "none", timeoutMs });
      setMode(kind);
      log("SYS", kind === "demo" ? "[SIMULATED MODEM] connected" : `Connected at ${baud} baud`);
    } catch (error) {
      log("ERR", error instanceof Error ? error.message : String(error));
    }
  }

  /** Disconnect and release streams. */
  async function disconnect() {
    await transportRef.current?.disconnect();
    transportRef.current = null;
    setMode("none");
    log("SYS", "Disconnected");
  }

  /** Send one command with timeout supervision. */
  async function send(raw: string) {
    const line = raw.trim();
    if (!line || !transportRef.current) return;
    historyRef.current.unshift(line);
    historyIndexRef.current = -1;
    setCommand("");
    log("TX", line);
    let received = false;
    const previous = transportRef.current;
    const timer = setTimeout(() => {
      if (!received) log("ERR", `Read timeout after ${timeoutMs} ms`);
    }, timeoutMs);
    const originalHandler = (text: string) => { received = true; log("RX", text); };
    previous.onData(originalHandler);
    try {
      await previous.write(line);
    } catch (error) {
      log("ERR", error instanceof Error ? error.message : String(error));
    } finally {
      setTimeout(() => clearTimeout(timer), timeoutMs + 50);
    }
  }

  /** Download the current log in the requested format. */
  function download(format: "txt" | "csv") {
    const blob = new Blob([format === "txt" ? exportTxt(entries) : exportCsv(entries)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `at-log.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const visible = entries.filter(
    (e) => (filter === "All" || e.kind === filter) && e.text.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div class={dark ? "dark" : ""}>
      <main class="mx-auto max-w-5xl px-4 py-6" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
        <header class="flex flex-wrap items-center gap-3">
          <h1 class="text-xl font-semibold">AT-CMD Interface v2</h1>
          <span>{mode === "demo" ? "[SIMULATED MODEM]" : connected ? "Hardware connected" : "Disconnected"}</span>
          <button class="min-h-11 px-3 border" onClick={() => setDark(!dark)}>{dark ? "Light" : "Dark"}</button>
        </header>
        {!supported && (
          <p class="my-3">Web Serial API is unavailable in this browser (Chromium-based desktop browsers required for hardware). Demo Mode remains fully interactive.</p>
        )}
        <section class="flex flex-wrap gap-2 my-4">
          <label>Baud <select class="min-h-11 border" value={baud} onChange={(e) => setBaud(Number((e.target as HTMLSelectElement).value))}>
            {BAUDS.map((b) => <option value={b}>{b}</option>)}
          </select></label>
          <label>TX ending <select class="min-h-11 border" value={terminator} onChange={(e) => setTerminator((e.target as HTMLSelectElement).value)}>
            <option value={"\r\n"}>CRLF</option><option value={"\r"}>CR</option><option value={"\n"}>LF</option>
          </select></label>
          <label>Timeout ms <input class="min-h-11 border w-24" type="number" value={timeoutMs}
            onInput={(e) => setTimeoutMs(Number((e.target as HTMLInputElement).value))} /></label>
          {!connected ? (
            <>
              <button class="min-h-11 px-4 border" disabled={!supported} onClick={() => void connect("hardware")}>Connect Hardware</button>
              <button class="min-h-11 px-4 border" onClick={() => void connect("demo")}>Connect (Demo Mode)</button>
            </>
          ) : (
            <button class="min-h-11 px-4 border" onClick={() => void disconnect()}>Disconnect</button>
          )}
        </section>
        <section class="flex flex-wrap gap-2 my-3">
          {(["All", "TX", "RX", "ERR"] as const).map((f) => (
            <button class="min-h-11 px-3 border" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
          ))}
          <input class="min-h-11 border px-2" placeholder="Search log" value={search}
            onInput={(e) => setSearch((e.target as HTMLInputElement).value)} />
          <label class="min-h-11 inline-flex items-center gap-2">
            <input type="checkbox" checked={autoScroll} onChange={(e) => setAutoScroll((e.target as HTMLInputElement).checked)} /> Auto-scroll
          </label>
          <button class="min-h-11 px-3 border" onClick={() => setEntries([])}>Clear</button>
          <button class="min-h-11 px-3 border" onClick={() => download("txt")}>Export .txt</button>
          <button class="min-h-11 px-3 border" onClick={() => download("csv")}>Export .csv</button>
        </section>
        <div ref={logRef} class="border h-80 overflow-y-auto p-3 whitespace-pre-wrap break-all" aria-live="polite">
          {visible.map((e) => (
            <div key={`${e.time}-${e.text}`}>[{formatTime(e.time)}] {e.kind} {e.text}</div>
          ))}
        </div>
        <form class="flex gap-2 my-3" onSubmit={(e) => { e.preventDefault(); if ((e as unknown as { isComposing?: boolean }).isComposing) return; void send(command); }}>
          <input class="min-h-11 border flex-1 px-2 min-w-0" value={command} placeholder="AT command"
            onInput={(e) => setCommand((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => {
              if (e.isComposing) return;
              if (e.key === "ArrowUp") {
                e.preventDefault();
                historyIndexRef.current = Math.min(historyIndexRef.current + 1, historyRef.current.length - 1);
                setCommand(historyRef.current[historyIndexRef.current] ?? "");
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                historyIndexRef.current = Math.max(historyIndexRef.current - 1, -1);
                setCommand(historyIndexRef.current < 0 ? "" : historyRef.current[historyIndexRef.current]);
              }
            }} />
          <button class="min-h-11 px-4 border" type="submit" disabled={!connected}>Send</button>
        </form>
        <section>
          {Object.entries(PRESETS).map(([group, commands]) => (
            <div key={group} class="my-2">
              <h2 class="text-sm">{group}</h2>
              <div class="flex flex-wrap gap-2">
                {commands.map((c) => (
                  <button key={c} class="min-h-11 px-3 border" disabled={!connected} onClick={() => void send(c)}>{c}</button>
                ))}
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

render(<App />, document.getElementById("app")!);
