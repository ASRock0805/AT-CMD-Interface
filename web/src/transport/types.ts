/** Transport layer contracts shared by hardware and simulated modems. */

/** Connection lifecycle states surfaced to the UI. */
export type TransportState = "disconnected" | "connecting" | "connected";

/** Serial line configuration for the hardware transport. */
export interface SerialConfig {
  /** Baud rate in bits per second. */
  baudRate: number;
  /** Data bits per frame (7 or 8). */
  dataBits: 7 | 8;
  /** Stop bits per frame (1 or 2). */
  stopBits: 1 | 2;
  /** Parity mode. */
  parity: "none" | "even" | "odd";
  /** Read timeout guard in milliseconds. */
  timeoutMs: number;
}

/** Unified serial transport interface. */
export interface SerialTransport {
  /** Establish the connection. */
  connect(config: SerialConfig): Promise<void>;
  /** Release all streams and close the connection. */
  disconnect(): Promise<void>;
  /** Write one command line (terminator appended by the transport). */
  write(line: string): Promise<void>;
  /** Subscribe to framed inbound lines. */
  onData(handler: (line: string) => void): void;
  /** Subscribe to lifecycle state changes. */
  onStateChange(handler: (state: TransportState) => void): void;
  /** Whether the transport is currently connected. */
  isConnected(): boolean;
}

/**
 * Incremental line framing parser.
 * Reassembles fragmented chunks across CRLF, CR, and LF terminators.
 */
export class LineFramer {
  #buffer = "";

  /**
   * Feed one raw chunk.
   * @returns Complete lines extracted from the accumulated buffer.
   */
  push(chunk: string): string[] {
    this.#buffer += chunk;
    const lines: string[] = [];
    let match: RegExpExecArray | null;
    const pattern = /^(.*?)(?:\r\n|\r|\n)/;
    while ((match = pattern.exec(this.#buffer)) !== null) {
      lines.push(match[1]);
      this.#buffer = this.#buffer.slice(match[0].length);
    }
    return lines;
  }

  /** Discard any partial buffered line. */
  reset(): void {
    this.#buffer = "";
  }
}

/**
 * Race a promise against a timeout guard.
 * @param promise - Operation to bound.
 * @param timeoutMs - Guard interval in milliseconds.
 * @returns The operation result, or rejects on timeout.
 */
export function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Read timeout after ${timeoutMs} ms`)), timeoutMs);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error as Error); },
    );
  });
}
