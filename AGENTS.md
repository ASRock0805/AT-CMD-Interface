# Web & Project Development Constitution (Guidance)

## Stack (locked)
- Vite 6 + Preact + TypeScript strict + @tailwindcss/vite v4 + ESLint 9 Flat (web/). Python GUI original source is protected: zero modification.
- Zero external dependencies: fonts, figures, and assets bundled locally. No external CDN, no tracking scripts.
- Prefer Baseline 2024 native Web APIs (Safari/iOS compatible); consult modern-web-guidance first (DISABLE_TELEMETRY=1).

## Quality gates
- 24-hour time everywhere; zero AM/PM.
- Objective English scientific register: single-sentence descriptions ending with a period, no first person, no promotional adjectives, no v1/v2.
- Zero horizontal overflow at 1280x800 and 390x844; touch targets >= 44px.

## Project guardrails
- SerialTransport dual implementation contract: WebSerialTransport / MockModemTransport (simulated responses labeled).
- Input IME guard: e.isComposing prevents accidental send.
- Safe stream release order: reader.cancel() -> releaseLock() -> port.close(); Vitest green.

## Debug discipline
- Read-only root-cause localization -> change summary / diff scope (approval for core logic) -> minimal fix -> Vitest/Playwright verification -> CI green and HTTP 200 checks. No blind rewrites.

## Security
- Never read/print/commit .env, tokens, private keys, client names, undisclosed codenames, or NDA data.
- Protected originals stay zero-modification; report diff scope before touching core logic.

## Reporting
- Modified files, verification results (tests/CI link), online HTTP 200 only.
