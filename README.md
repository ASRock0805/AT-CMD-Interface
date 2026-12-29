# AT-CMD-Interface

![Python TypeScript](https://img.shields.io/badge/Python-TypeScript-0F4C81?style=flat-square&labelColor=24292F) ![Web Serial UART](https://img.shields.io/badge/Web%20Serial-UART-0F766E?style=flat-square&labelColor=24292F) [![Live Demo](https://img.shields.io/badge/Live-Demo-9A3412?style=flat-square&labelColor=24292F)](https://asrock0805.github.io/AT-CMD-Interface/) ![License MIT](https://img.shields.io/badge/License-MIT-15803D?style=flat-square&labelColor=24292F)

Live Demo (Web Terminal): https://asrock0805.github.io/AT-CMD-Interface/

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

## Python GUI vs. Web Terminal

| Aspect | Python GUI | Web Terminal |
|---|---|---|
| Runtime | Python, pyserial, tkinter | Browser, Web Serial API |
| Install | Local Python environment | Zero install, static page |
| Hardware-free testing | Not available | Built-in simulated modem |
| Browser support | Desktop OS | Chromium for hardware; any browser for demo |

Build the web terminal with `cd web && npm install --legacy-peer-deps && npm run build`.

## Web Serial API Compatibility

| Platform | Browser | Behavior |
|---|---|---|
| Desktop | Chrome / Edge / Opera | Native Web Serial connection (`WebSerialTransport`) |
| Desktop | Firefox / Safari | Offline simulation (`MockModemTransport`, labeled `[SIMULATED MODEM]`) |
| Mobile | iOS / Android browsers | Offline simulation (`MockModemTransport`) |

Web Serial requires a secure context (HTTPS or `localhost`) and a
user gesture to select the serial port. Unsupported environments
degrade gracefully to the simulated modem; no hardware is accessed.
