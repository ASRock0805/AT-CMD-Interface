# Design Document — AT-CMD-Interface

## 1. Purpose and Scope

The tool provides interactive AT command access to a serial modem for
laboratory bring-up and device identification. It is a single-file
Python application (`at_cmd_interface.py`) with no persistence layer.

## 2. System Architecture

```mermaid
flowchart LR
  User[Operator] --> GUI[ATCommandInterface<br/>Tkinter]
  GUI --> Transport[SerialCommunicator]
  Transport -->|UART 115200 baud| Modem[Modem / Module]
  GUI --> Ports[serial.tools.list_ports<br/>COM enumeration]
```

## 3. Interaction Sequence

```mermaid
sequenceDiagram
  participant U as Operator
  participant G as GUI (main thread)
  participant T as Worker thread
  participant S as SerialCommunicator
  participant M as Modem (UART)
  U->>G: Select COM port, Connect
  G->>S: connect()
  S->>M: Open port (115200, timeout 1 s)
  U->>G: Request device info
  G->>T: start get_info_thread
  T->>S: send_command(AT...)
  S->>M: AT command + CRLF
  M-->>S: Response lines
  S-->>G: Render in output pane
  U->>G: Disconnect / close window
  G->>S: disconnect()
```

## 4. Data Structures

State is held in instance attributes only: selected port, baud rate,
timeout, and the `serial.Serial` handle. No files are written.

## 5. Boundary Conditions and Known Limitations

- Read timeout is fixed at construction (default 1 s); unsolicited
  result codes arriving after the timeout window are not captured.
- A single session is supported; concurrent ports are out of scope.
- Baud rate and framing must match the target device; electrical
  levels are `[Not specified in source; verify against physical hardware]`.

## Web Terminal Web Architecture

```mermaid
flowchart LR
  UI["Preact Terminal UI"] --> Transport["SerialTransport Interface"]
  Transport --> Hardware["WebSerialTransport (navigator.serial)"]
  Transport --> Mock["MockModemTransport (simulated)"]
  Hardware --> UART["UART Modem"]
```

```mermaid
stateDiagram-v2
  [*] --> Disconnected
  Disconnected --> Connecting: "requestPort and open"
  Connecting --> Connected: "streams acquired"
  Connected --> Disconnected: "reader.cancel, releaseLock, port.close"
```

The browser sandbox requires a user gesture for port selection and a
secure context; unsupported browsers degrade to the simulated modem
without uncaught exceptions. Simulated responses are labeled
`[SIMULATED MODEM]` and must not be treated as measurements.
