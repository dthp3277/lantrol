# LANtrol — LAN Android TV Remote

Turn a laptop into a self-hosted ADB gateway so any browser on your local network can act as a wireless remote for an Android TV.

No software is installed or run on the TV — the TV is used purely as an ADB-over-network endpoint. The laptop runs everything.

```text
Phone / Tablet / Laptop Browser
            │
            │ HTTP + WebSocket
            ▼
    ┌────────────────────┐
    │   Laptop server    │   Web UI · WebSocket · ADB manager
    │   (Node.js)        │   Connection manager · Input translator
    └─────────┬──────────┘
              │ ADB over TCP (5555)
              ▼
      ┌────────────────┐
      │   Android TV   │   ADB daemon (no custom software)
      └────────────────┘
```

## Requirements

- **Node.js 20+** (tested on v24)
- **adb** (Android platform-tools) available on the laptop — install via `winget install Google.PlatformTools` or manually from <https://developer.android.com/tools/releases/platform-tools>

### Enable ADB-over-network on the TV

1. Go to **Settings → About** and press **Build**/**Build number** 7 times to unlock Developer options.
2. **Settings → Developer options** → enable **USB debugging** and **Network debugging** (or "Wireless debugging" / "ADB debugging over network" depending on the TV/Android version).
3. Note the TV's LAN IP (e.g. `192.168.1.11`) and ADB port (usually `5555`).
4. On first connection the TV may show an **authorization prompt** — accept it once. After that, connections are automatic.

## Setup

```bash
npm install
npm run build
```

## Configure

Edit `config/config.json` (created on first run with defaults):

```json
{
  "tv":     { "host": "192.168.1.11", "port": 5555, "name": "Living Room TV" },
  "server": { "host": "0.0.0.0", "port": 3000 },
  "adb":    { "path": "adb", "connectTimeout": 5000, "reconnectInterval": 2000, "healthCheckInterval": 3000 }
}
```

The TV IP is **not** hardcoded. You can also configure it in the web UI (**Settings** tab), and environment variables override the file:

```text
TV_HOST=192.168.1.11
TV_PORT=5555
TV_NAME="Living Room TV"
SERVER_HOST=0.0.0.0
SERVER_PORT=3000
ADB_PATH=adb
ADB_CONNECT_TIMEOUT=5000
ADB_RECONNECT_INTERVAL=2000
ADB_HEALTH_CHECK_INTERVAL=3000
LOG_LEVEL=info          # debug | info | warn | error
MOCK_ADB=1              # simulate a TV for testing without hardware
```

## Run

**Production** (serves the built web UI on `http://<laptop-ip>:3000`):

```bash
npm start
```

**Development** (hot-reload server on :3000 + Vite dev server on :5173 with proxy):

```bash
npm run dev
```

Startup output shows the LAN URL to open from your phone:

```text
Android TV Remote
  Server: http://192.168.1.7:3000
  Local:  http://localhost:3000
  TV:     192.168.1.11:5555
  ADB:    available
  TV:     connected
```

If `adb` is missing or the TV is off, the web app **still starts** and shows "ADB unavailable" or "Disconnected · Retrying automatically..." instead of crashing.

### Test without a TV

```powershell
$env:MOCK_ADB = "1"; npm start
```

The server fakes a connected 1920×1080 TV so you can develop the UI end to end.

## Use

Open `http://<laptop-ip>:3000` from any device on the same LAN/WLAN.

- **Remote** — D-pad (↑ ↓ ← → OK), HOME, BACK, MENU, RECENTS, VOL− / MUTE / VOL+, PLAY/PAUSE, PREV, NEXT. Buttons give instant visual feedback (optimistic UI) and never wait on ADB.
- **Touchpad** — two modes:
  - **Navigation** (default, most reliable across TVs): tap = OK, swipe = D-pad.
  - **Pointer**: tap = `input tap`, drag = `input swipe`, scaled to the TV's reported resolution.
- **Keyboard** — type text and SEND TEXT; ⌫ BACK, ENTER, ESC and arrow keys map to the TV's key events. Text is never concatenated into a shell string.
- **Settings** — view/edit TV + ADB config, save (`PUT /api/config`), and manual **Connect / Reconnect / Disconnect**.
- **Apps** — one-tap launchers for allowlisted apps (currently **YouTube**) via `adb shell monkey` with the package's launcher activity.

All browsers on the LAN receive live connection state over WebSocket; multiple clients can control the TV simultaneously.

## Architecture

```text
apps/server  Node.js + TypeScript + Fastify + ws   (the ADB gateway)
  src/adb/        adb-client (spawn, arg arrays, explicit -s device targeting),
                  adb-manager (the ONLY adb entry point), adb-parser, adb-types
  src/connection/ connection-state (state machine) + connection-manager
                  (health checks, auto-reconnect, one-op-at-a-time guard)
  src/input/      key-mapper, keyboard (safe text translation), touchpad
  src/websocket/  websocket-server + message-handler + protocol
  src/config/     config-manager (file + env overrides)
  src/api/        REST: GET /api/status, GET/PUT /api/config

apps/web     React + TypeScript + Vite (mobile-first)
  src/websocket/useWebSocket  connection + protocol client
  src/components/             Dpad, ActionRow, Touchpad, Keyboard, Settings, ConnectionBadge
```

Key rules enforced:

- **ADB is isolated** behind `ADBManager`; nothing else spawns `adb`.
- **Never shell-string concatenation** — every command uses `spawn("adb", [...args])`.
- **Explicit device targeting** — every device command uses `adb -s <host>:<port> ...` to avoid "more than one device/emulator" errors.
- **The TV is untrusted** — the laptop is the brain; the app keeps working when the TV disappears and reconnects automatically.
- **No arbitrary shell execution from browsers** — only the allowlisted `key / touch / text / control / launch` messages.

## Test matrix

| Scenario | Expected behavior |
| --- | --- |
| Start server, TV available | Auto-connects, UI shows ● Connected |
| Start server, TV powered off | Server stays up, UI shows Disconnected · Retrying |
| TV powered on later | Auto-reconnects without restart |
| TV rebooted / ADB daemon restarts | Connection lost → auto-reconnect |
| `adb` restarted / unavailable | Detected → recovery, UI shows "ADB unavailable" |
| Browser refresh | WebSocket reconnects, current state sent immediately |
| Multiple browsers (phone + laptop) | Both control the TV, both see status |
| Network interruption and return | Disconnected → automatic reconnect |

## Security

- Intended for a **trusted LAN**. Server binds to `0.0.0.0` so other devices can reach it.
- **Never expose the TV's ADB port (5555) to the LAN.** Only the laptop talks ADB; browsers talk only to `laptop:3000`.
- No arbitrary command execution is exposed to browsers.
- Optional auth (PIN/password) is a future feature.

## Future features (not part of MVP)

- PWA manifest + service worker + installable UI
- Terminal/web QR code for instant phone access
- Device discovery (mDNS / network scan / ADB discovery)
- More app launchers (Netflix, Settings, browser) — add entries to the allowlist in `apps/server/src/launcher/apps.ts`
- Screenshot / screen streaming (`adb exec-out screencap`)
- Multi-TV management

## Commands

```bash
npm install         # install all workspaces
npm run build       # build server (tsc) + web (vite)
npm start           # run production server on :3000
npm run dev         # dev server (:3000) + Vite HMR (:5173)
npm run typecheck   # typecheck both packages
```

## License

Private / internal project.