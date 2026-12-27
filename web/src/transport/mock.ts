/** Simulated cellular modem transport for hardware-free interaction. */
import type { SerialConfig, SerialTransport, TransportState } from "./types";
import { LineFramer } from "./types";

/** Canned AT responses keyed by normalized command. */
const RESPONSES: Record<string, string[]> = {
  AT: ["OK"],
  ATI: ["SIMULATED MODEM", "Model: RF-SIM-01", "Revision: 2.0.0", "OK"],
  "AT+CGMI": ["Simulated RF Systems", "OK"],
  "AT+CGMM": ["RF-SIM-01", "OK"],
  "AT+CGMR": ["2.0.0", "OK"],
  "AT+CSQ": ["+CSQ: 21,99", "OK"],
  "AT+COPS?": ['+COPS: 0,0,"SIMULATED"', "OK"],
  "AT+CREG?": ["+CREG: 0,1", "OK"],
  "AT+CFUN?": ["+CFUN: 1", "OK"],
  "AT+CMEE=2": ["OK"],
};

/**
 * Resolve one AT command against the simulated modem table.
 * @param command - Raw command line.
 * @returns Response lines, or null to simulate a timeout.
 */
export function mockResponse(command: string): string[] | null {
  const normalized = command.trim().toUpperCase();
  if (normalized === "AT+SIMTIMEOUT") return null;
  return RESPONSES[normalized] ?? ["ERROR"];
}

/** Interactive demo transport; every response is simulated. */
export class MockModemTransport implements SerialTransport {
  #state: TransportState = "disconnected";
  #dataHandler: (line: string) => void = () => undefined;
  #stateHandler: (state: TransportState) => void = () => undefined;
  #framer = new LineFramer();

  /** @inheritdoc */
  async connect(_config: SerialConfig): Promise<void> {
    this.#setState("connecting");
    await new Promise((resolve) => setTimeout(resolve, 60));
    this.#setState("connected");
    this.#dataHandler("[SIMULATED MODEM] ready");
  }

  /** @inheritdoc */
  async disconnect(): Promise<void> {
    this.#framer.reset();
    this.#setState("disconnected");
  }

  /** @inheritdoc */
  async write(line: string): Promise<void> {
    if (!this.isConnected()) throw new Error("Transport is not connected");
    const response = mockResponse(line);
    if (response === null) return; // Deliberate silence for timeout testing.
    const delay = 40 + Math.random() * 80;
    await new Promise((resolve) => setTimeout(resolve, delay));
    for (const framed of this.#framer.push(response.join("\r\n") + "\r\n")) {
      this.#dataHandler(framed);
    }
  }

  /** @inheritdoc */
  onData(handler: (line: string) => void): void { this.#dataHandler = handler; }

  /** @inheritdoc */
  onStateChange(handler: (state: TransportState) => void): void { this.#stateHandler = handler; }

  /** @inheritdoc */
  isConnected(): boolean { return this.#state === "connected"; }

  #setState(state: TransportState): void {
    this.#state = state;
    this.#stateHandler(state);
  }
}
