# DUE//TWIN — Arduino HIL Web Serial & StandardFirmata Workbench

> **[🚀 Try the Live Interactive Demo → https://mr0bit.github.io/hil-firmata-arduino/](https://mr0bit.github.io/hil-firmata-arduino/)**
>
> Opens directly in **Demo Mode** with simulated live analog waves (`A0–A3`), PWM/DAC/GPIO controls, and instant switching between **Arduino Due**, **Arduino Mega 2560**, and **Arduino Uno R3**—no hardware or installation required. *(In Chrome/Edge over HTTPS, you can also connect a local board already running StandardFirmata!)*

A real-time Hardware-in-the-Loop (HIL) single-page web application and local flashing server built with **React, TypeScript, Tailwind CSS, Lucide Icons, Web Serial (`navigator.serial`), and StandardFirmata v2.5+**.

Designed in a **Flat Vector Skeuomorphism (2D Orthographic Digital Twin)** style inspired by Tinkercad Circuits and Wokwi, **DUE//TWIN** lets you inspect, control, plot, and flash **Arduino Due**, **Arduino Mega 2560**, and **Arduino Uno R3** boards directly from Chrome, Edge, or Opera.

---

## Supported Boards

| Board | MCU | Logic Voltage | ADC | DAC | PWM Pins | `arduino-cli` FQBN |
| --- | --- | --- | --- | --- | --- | --- |
| **Arduino Due** | `ATSAM3X8E` (ARM Cortex-M3 · 84 MHz) | **3.3V** (`3.3V LOGIC ONLY`) | 12-bit (`0–4095`, `A0–A11`) | 12-bit (`DAC0`, `DAC1`, `0.55V–2.75V`) | `D2–D13` | `arduino:sam:arduino_due_x_dbg` |
| **Arduino Mega 2560** | `ATmega2560` (AVR · 16 MHz) | **5.0V** (`5V LOGIC`) | 10-bit (`0–1023`, `A0–A15`) | — | `D2–D13`, `D44–D46` | `arduino:avr:mega` |
| **Arduino Uno R3** | `ATmega328P-PU` (AVR · 16 MHz) | **5.0V** (`5V LOGIC`) | 10-bit (`0–1023`, `A0–A5`) | — | `D3, D5, D6, D9–D11` | `arduino:avr:uno` |

Board selection updates automatically via **`GET /api/board/check`** (`arduino-cli board list`), **Web Serial USB VID/PID** matching, and **Firmata `ANALOG_MAPPING`** inference.

---

## Feature Showcase

### 1. Arduino Due 2D Orthographic Digital Twin & Live Telemetry
Full `1020×540` orthographic PCB twin (`ATSAM3X8E` QFP-144, `ATMEGA16U2`, dual Micro-USB ports, clickable tactile `RESET` button, glowing `ON`/`L`/`TX`/`RX` SMD LEDs), docked **Pin Inspector** (`3.3V` 12-bit 60-sample SVG Sparkline + Min/Avg/Max), **Active Pin Watchlist**, and **Firmata & Serial Console**.

![Arduino Due Demo Workbench](docs/screenshots/due-workbench-demo.png)

### 2. Arduino Mega 2560 Support
Supports all 54 digital pins (`D22–D53` `2×18` header, `D2–D13` & `D44–D46` PWM) and 16 analog inputs (`A0–A15`) with `5.0V` 10-bit ADC scaling (`0–1023`).

![Arduino Mega 2560 Demo Workbench](docs/screenshots/mega-workbench-demo.png)

### 3. Arduino Uno R3 Support
Authentic compact Uno R3 silhouette with 28-pin DIP `ATMEGA328P-PU`, USB Type-B port, `ICSP` header, `D13` LED mirroring, `D3/D5/D6/D9/D10/D11` PWM, and `A0–A5` `5.0V` 10-bit inputs.

![Arduino Uno R3 Demo Workbench](docs/screenshots/uno-workbench-demo.png)

### 4. Context-Aware 3-Step Setup & Firmata Flashing Wizard
Tracks a 4-state connection/firmware state machine (`UNSUPPORTED_BROWSER`, `DISCONNECTED`, `NO_FIRMATA`, `CONNECTED`):
- **Step 1 (Hardware & USB Verification):** Board-specific manual diagrams, interactive `A/B/C` callouts, reactive dependency checklist with `?` warning indicators, and automatic Web Serial / plain-HTTP LAN troubleshooting guidance.
- **Step 2 (Server-Side Firmata Flashing):** Compiles and flashes `StandardFirmata v2.5+` directly from the backend (`POST /api/board/flash-firmata`) with streaming progress, then runs the `0xF9` (`REPORT_VERSION`) handshake at `57600` baud (with **Smart Jump-In** directly to Step 2 when a board is detected without Firmata).
- **Step 3 ("You're ready"):** Transitions the header status pill to **Online** (`#10B981`) and unlocks live pin control.

| Arduino Due Setup Manual | Arduino Uno R3 Setup Manual |
| --- | --- |
| ![Setup Wizard Due Step 1](docs/screenshots/setup-wizard-step1.png) | ![Setup Wizard Uno Step 1](docs/screenshots/setup-wizard-uno.png) |

---

## Core Capabilities

- **Interactive Dot-Grid Workbench:** Drag-to-pan, cursor-centered wheel/pinch zoom (`50%–250%`), Fit-to-Center, and toggleable overlays (`Pin Numbers`, `Alternate Functions (PWM/SDA/SCL)`, `Live Voltage Badges`).
- **Zero-Delay Pin Hover Tooltip:** Shows pin name, alternate hardware function, current mode, and live voltage/value `8px` above any hovered pin.
- **Per-Mode Pin Inspector:**
  - **Digital Output:** `LOW (0.0V)` / `HIGH` toggle + `Pulse 500ms` momentary trigger.
  - **PWM Output (`0–255`):** Range slider, numeric input, `0%–100%` presets, duty cycle, and estimated voltage.
  - **DAC Output (`0–4095`, Due `DAC0`/`DAC1`):** High-res slider, direct voltage input (`0.55V–2.75V`), and `DC Level` / `Sine Test` toggle.
  - **Digital Input / Input Pull-Up:** Live `HIGH (1)` / `LOW (0)` pill and rising/falling edge counter with reset.
  - **Analog Input:** Tabular voltage readout, raw integer (`0–4095` or `0–1023`), rolling 60-sample SVG Sparkline, and Min/Avg/Max stats.
- **Active Pin Watchlist:** Pin multiple outputs and inputs side-by-side with inline toggles, mini PWM sliders, and mini sparklines.
- **Demo Mode:** Simulates live analog sine/noise waves on `A0–A3`, interactive pin states, and LED feedback for Due, Mega 2560, and Uno R3 without hardware connected.
- **Browser & Hardware Safety Guardrails:** Non-blocking compatibility banner for browsers/origins without `navigator.serial`, plus `disconnect` event recovery with 1-click **Reconnect**.

---

## Quick Start

### Prerequisites
- **Node.js** 18+ (tested on Node 26)
- **Google Chrome, Microsoft Edge, or Opera** (for Web Serial `navigator.serial` over `http://localhost:3000` or HTTPS)
- **Arduino CLI (`arduino-cli`)** with cores & libraries installed for server-side Firmata flashing:
  ```powershell
  arduino-cli core update-index
  arduino-cli core install arduino:sam arduino:avr
  arduino-cli lib install Firmata Servo
  ```

### Run Locally
```bash
npm install
npm run dev
```
Open **`http://localhost:3000`** in Chrome or Edge for live USB Serial control (or open over LAN / click **Continue in Demo Mode** to explore all three boards without hardware).

### Typecheck & Production Build
```bash
npm run build
```

---

## Server API Endpoints

Mounted via [vite.config.ts](vite.config.ts) (`server/boardApi.mjs`):
- `GET /api/board/check` — Runs `arduino-cli board list --format json` and returns detected `boardId` (`due` | `mega` | `uno`), port metadata, and FQBN.
- `POST /api/board/flash-firmata` — Accepts `{ boardId, port }` and streams NDJSON compile/upload progress (`10%` → `28%` → `68%` → `92%` → `100%`) using `StandardFirmata.ino`.

---

## Project Structure

```text
├── public/assets/wizard/      # Manual-style wizard PNG illustrations (Due & Uno)
├── docs/screenshots/          # App feature screenshots
├── server/boardApi.mjs        # arduino-cli USB detection & Firmata flashing API
├── src/
│   ├── components/
│   │   ├── ArduinoBoard.tsx   # Multi-board 2D orthographic SVG digital twin
│   │   ├── PinInspector.tsx   # Dynamic per-mode pin inspector & telemetry
│   │   ├── PinTooltip.tsx     # Zero-delay pin hover quick-peek card
│   │   ├── SafetyGuardrails.tsx
│   │   ├── SerialConsole.tsx  # Collapsible Firmata TX/RX/Error console drawer
│   │   ├── SetupWizard.tsx    # 3-step Setup & Troubleshooting Wizard modal
│   │   ├── Sparkline.tsx      # Rolling 60-sample SVG chart
│   │   ├── TopBar.tsx         # Board switcher, USB connect, baud, Demo Mode
│   │   ├── WatchlistPanel.tsx # Multi-pin inline control & sparkline sidebar
│   │   ├── WizardManualGraphic.tsx
│   │   └── WorkbenchCanvas.tsx
│   ├── data/                  # Board profiles & pinout definitions (Due, Mega, Uno)
│   ├── firmata/               # StandardFirmata v2.5+ codec & Web Serial client
│   ├── hooks/useDueBoard.ts   # Board state machine, Demo Mode & Firmata sync
│   └── types/                 # TypeScript domain & Web Serial ambient types
└── vite.config.ts
```
