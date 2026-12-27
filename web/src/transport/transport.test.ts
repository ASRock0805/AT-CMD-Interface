import { describe, expect, it } from "vitest";
import { LineFramer, withTimeout } from "./types";
import { mockResponse } from "./mock";
import { exportCsv, exportTxt } from "./log";

describe("LineFramer", () => {
  it("reassembles fragmented CRLF chunks", () => {
    const framer = new LineFramer();
    expect(framer.push("O")).toEqual([]);
    expect(framer.push("K\r")).toEqual(["OK"]);
    expect(framer.push("\n+CSQ: 21,99\r\n")).toEqual(["", "+CSQ: 21,99"]);
  });
  it("handles CR and LF terminators", () => {
    const framer = new LineFramer();
    expect(framer.push("A\rB\nC\r\n")).toEqual(["A", "B", "C"]);
  });
});

describe("withTimeout", () => {
  it("rejects after the guard interval", async () => {
    await expect(withTimeout(new Promise(() => undefined), 20)).rejects.toThrow("Read timeout");
  });
  it("resolves within the guard interval", async () => {
    await expect(withTimeout(Promise.resolve(42), 1000)).resolves.toBe(42);
  });
});

describe("mockResponse", () => {
  it("answers standard commands", () => {
    expect(mockResponse("AT")).toEqual(["OK"]);
    expect(mockResponse("at+csq")).toContain("+CSQ: 21,99");
  });
  it("returns ERROR for unknown commands and null for timeout simulation", () => {
    expect(mockResponse("AT+UNKNOWN")).toEqual(["ERROR"]);
    expect(mockResponse("AT+SIMTIMEOUT")).toBeNull();
  });
});

describe("log export", () => {
  const entries = [{ time: 0, kind: "TX" as const, text: 'AT+CGMR "x",y' }];
  it("exports txt lines", () => {
    expect(exportTxt(entries)).toContain('TX AT+CGMR "x",y');
  });
  it("escapes csv quotes and commas", () => {
    expect(exportCsv(entries)).toContain('"AT+CGMR ""x"",y"');
  });
});
