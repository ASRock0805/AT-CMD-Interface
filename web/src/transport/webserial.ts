/** Web Serial API transport for physical UART devices. */
import type { SerialConfig, SerialTransport, TransportState } from "./types";
import { LineFramer } from "./types";

/** Minimal structural typing for the Web Serial API surface used here. */
interface SerialPortLike {
  open(options: Record<string, unknown>): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

/** Whether this browser exposes the Web Serial API. */
export function webSerialSupported(): boolean {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

/** Hardware transport backed by `navigator.serial`. */
export class WebSerialTransport implements SerialTransport {
  #port: SerialPortLike | null = null;
  #reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  #state: TransportState = "disconnected";
  #dataHandler: (line: string) => void = () => undefined;
  #stateHandler: (state: TransportState) => void = () => undefined;
  #framer = new LineFramer();
  /** TX line terminator selected in the UI. */
  terminator = "\r\n";

  /** @inheritdoc */
  async connect(config: SerialConfig): Promise<void> {
    if (!webSerialSupported()) throw new Error("Web Serial API is not supported in this browser");
    this.#setState("connecting");
    const serial = (navigator as unknown as { serial: { requestPort(): Promise<SerialPortLike> } }).serial;
    this.#port = await serial.requestPort();
    await this.#port.open({
      baudRate: config.baudRate,
      dataBits: config.dataBits,
      stopBits: config.stopBits,
      parity: config.parity,
    });
    this.#setState("connected");
    void this.#readLoop();
  }

  /** @inheritdoc */
  async disconnect(): Promise<void> {
    try { await this.#reader?.cancel(); } catch { /* already released */ }
    try { this.#reader?.releaseLock(); } catch { /* already released */ }
    this.#reader = null;
    try { await this.#port?.close(); } catch { /* already closed */ }
    this.#port = null;
    this.#framer.reset();
    this.#setState("disconnected");
  }

  /** @inheritdoc */
  async write(line: string): Promise<void> {
    if (!this.#port?.writable) throw new Error("Transport is not connected");
    const writer = this.#port.writable.getWriter();
    try {
      await writer.write(new TextEncoder().encode(line + this.terminator));
    } finally {
      writer.releaseLock();
    }
  }

  /** @inheritdoc */
  onData(handler: (line: string) => void): void { this.#dataHandler = handler; }

  /** @inheritdoc */
  onStateChange(handler: (state: TransportState) => void): void { this.#stateHandler = handler; }

  /** @inheritdoc */
  isConnected(): boolean { return this.#state === "connected"; }

  async #readLoop(): Promise<void> {
    if (!this.#port?.readable) return;
    this.#reader = this.#port.readable.getReader();
    const decoder = new TextDecoder();
    try {
      for (;;) {
        const { value, done } = await this.#reader.read();
        if (done) break;
        if (value) {
          for (const line of this.#framer.push(decoder.decode(value, { stream: true }))) {
            this.#dataHandler(line);
          }
        }
      }
    } catch {
      // Cancellation during disconnect is expected.
    }
  }

  #setState(state: TransportState): void {
    this.#state = state;
    this.#stateHandler(state);
  }
}
