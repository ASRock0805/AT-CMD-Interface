# AT-CMD-Interface

## Overview

A desktop utility for sending AT commands to a modem over a UART serial
port. It enumerates available COM ports, establishes a serial session
(default 115200 baud, 1 s read timeout), queries device information, and
displays command responses in a scrollable output pane.

## System Requirements

- Python 3.10 or later
- Tkinter (bundled with standard CPython distributions)
- pyserial (`pip install pyserial`)
- A modem or module exposing an AT command interface over UART/USB serial.
  Electrical characteristics are `[Not specified in source; verify against physical hardware]`.

## Installation & Usage

```bash
pip install pyserial
python at_cmd_interface.py
```

Select a COM port, connect, then issue AT commands from the input field.
Device information queries run on a worker thread so the interface
remains responsive during serial reads.

## Architecture Summary

Two layers: `SerialCommunicator` (transport: connect, disconnect,
send/receive) and `ATCommandInterface` (Tkinter presentation and event
handling). See [docs/DESIGN.md](docs/DESIGN.md) for the interaction
sequence and design constraints.

## License

MIT License. Copyright (c) 2026 Yi-Xuan (Starke) Wang.
