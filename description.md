\# LAN Android TV Remote



\## 1. Project Overview



Build a self-hosted LAN web application that turns a laptop into a bridge between web browsers and an Android TV controlled through ADB over Wi-Fi/Ethernet.



The Android TV is a slow, unreliable device. \*\*Do not install or run any application/server/service on the TV.\*\* The TV must only be used as an ADB endpoint.



The laptop running this project is the central controller and should handle all application logic.



Any device connected to the same LAN/WLAN should be able to open the web interface and use it as a TV remote.



\### Core flow



```text

Phone / Tablet / Laptop Browser

&#x20;             │

&#x20;             │ HTTP + WebSocket

&#x20;             ▼

&#x20;     ┌───────────────────┐

&#x20;     │   Laptop Server   │

&#x20;     │                   │

&#x20;     │ Web UI             │

&#x20;     │ WebSocket          │

&#x20;     │ ADB Manager        │

&#x20;     │ Connection Manager │

&#x20;     │ Input Translator   │

&#x20;     └─────────┬─────────┘

&#x20;               │

&#x20;               │ ADB over TCP

&#x20;               ▼

&#x20;       ┌─────────────────┐

&#x20;       │   Android TV    │

&#x20;       │                 │

&#x20;       │   ADB daemon    │

&#x20;       └─────────────────┘

```



\---



\# 2. Primary Goals



The application must:



1\. Automatically start/use the local ADB server.

2\. Automatically connect to a configured Android TV over TCP/IP.

3\. Continuously monitor the ADB connection.

4\. Automatically reconnect if the TV disappears.

5\. Expose connection state to the web UI in real time.

6\. Provide a browser-based TV remote.

7\. Provide a browser-based touchpad.

8\. Provide keyboard/text input.

9\. Work from any device on the same LAN/WLAN.

10\. Remain usable even when the TV is extremely slow.

11\. Keep latency between browser interaction and ADB command execution as low as possible.

12\. Require no software installation on the TV.

13\. Keep all communication local to the LAN by default.

14\. Support mobile browsers particularly well.

15\. Eventually support PWA installation.



\---



\# 3. Non-Goals



Do NOT:



\* Install an Android application on the TV.

\* Run a custom server on the TV.

\* Depend on the TV running a web server.

\* Depend on the TV being fast.

\* Require Internet access.

\* Use cloud services.

\* Send remote commands directly from the browser to ADB.

\* Expose ADB directly to client devices.

\* Make the frontend responsible for ADB connection management.



The laptop is always the trusted ADB gateway.



\---



\# 4. Recommended Technology Stack



Use:



\### Backend



\* Node.js

\* TypeScript

\* Fastify or Express

\* WebSocket support

\* `child\_process.spawn()` for invoking ADB

\* Structured logging



\### Frontend



\* React

\* TypeScript

\* Vite or Next.js



Prefer Vite if SSR is unnecessary.



\### Styling



Use a lightweight responsive CSS solution.



Tailwind CSS is acceptable but avoid unnecessary UI complexity.



\### Communication



Browser ↔ server:



```text

WebSocket

```



Use HTTP for:



\* Initial page loading

\* Configuration

\* REST-style information endpoints where appropriate



Use WebSocket for:



\* Remote commands

\* Touchpad events

\* Keyboard events

\* Connection status

\* Server events



\---



\# 5. Repository Structure



Use a structure similar to:



```text

tv-remote/

│

├── apps/

│   ├── server/

│   │   ├── src/

│   │   │   ├── adb/

│   │   │   │   ├── adb-client.ts

│   │   │   │   ├── adb-manager.ts

│   │   │   │   ├── adb-parser.ts

│   │   │   │   └── adb-types.ts

│   │   │   │

│   │   │   ├── connection/

│   │   │   │   ├── connection-manager.ts

│   │   │   │   └── connection-state.ts

│   │   │   │

│   │   │   ├── input/

│   │   │   │   ├── key-mapper.ts

│   │   │   │   ├── touchpad.ts

│   │   │   │   └── keyboard.ts

│   │   │   │

│   │   │   ├── websocket/

│   │   │   │   ├── websocket-server.ts

│   │   │   │   └── message-handler.ts

│   │   │   │

│   │   │   ├── config/

│   │   │   │   └── config-manager.ts

│   │   │   │

│   │   │   ├── api/

│   │   │   └── index.ts

│   │   │

│   │   └── package.json

│   │

│   └── web/

│       ├── src/

│       │   ├── components/

│       │   ├── pages/

│       │   ├── hooks/

│       │   ├── websocket/

│       │   ├── remote/

│       │   └── App.tsx

│       │

│       └── package.json

│

├── config/

├── data/

├── scripts/

├── package.json

└── README.md

```



A simpler monorepo structure is also acceptable.



Do not over-engineer the project initially.



\---



\# 6. Configuration



The server should have a persistent configuration file.



Example:



```json

{

&#x20; "tv": {

&#x20;   "host": "192.168.50.3",

&#x20;   "port": 5555,

&#x20;   "name": "Living Room TV"

&#x20; },

&#x20; "server": {

&#x20;   "host": "0.0.0.0",

&#x20;   "port": 3000

&#x20; },

&#x20; "adb": {

&#x20;   "path": "adb",

&#x20;   "connectTimeout": 5000,

&#x20;   "reconnectInterval": 2000,

&#x20;   "healthCheckInterval": 3000

&#x20; }

}

```



Do not hardcode the IP address.



Allow configuration through:



\* configuration file

\* environment variables

\* web UI



Environment variables should override file configuration.



Example:



```text

TV\_HOST=192.168.50.3

TV\_PORT=5555

SERVER\_PORT=3000

ADB\_PATH=adb

```



\---



\# 7. ADB Architecture



Create an abstraction around ADB.



The rest of the application must NOT directly execute arbitrary `adb` commands.



Everything goes through:



```text

ADBManager

```



Example API:



```typescript

interface ADBManager {

&#x20;   startServer(): Promise<void>;



&#x20;   connect(): Promise<ADBConnectionResult>;



&#x20;   disconnect(): Promise<void>;



&#x20;   isConnected(): Promise<boolean>;



&#x20;   execute(args: string\[]): Promise<ADBCommandResult>;



&#x20;   shell(args: string\[]): Promise<ADBCommandResult>;



&#x20;   pressKey(key: AndroidKey): Promise<void>;



&#x20;   tap(x: number, y: number): Promise<void>;



&#x20;   swipe(

&#x20;       x1: number,

&#x20;       y1: number,

&#x20;       x2: number,

&#x20;       y2: number,

&#x20;       duration: number

&#x20;   ): Promise<void>;

}

```



\---



\# 8. Never Use Shell String Concatenation



Do NOT do:



```typescript

exec(`adb shell input keyevent ${key}`);

```



Use argument arrays:



```typescript

spawn("adb", \[

&#x20;   "-s",

&#x20;   deviceId,

&#x20;   "shell",

&#x20;   "input",

&#x20;   "keyevent",

&#x20;   key

]);

```



This avoids quoting problems and prevents command injection.



\---



\# 9. Device Targeting



The system may have multiple ADB devices connected.



Never rely on:



```bash

adb shell ...

```



because that can produce:



```text

adb: more than one device/emulator

```



Always target the configured TV explicitly.



For example:



```bash

adb -s 192.168.50.3:5555 shell input keyevent KEYCODE\_HOME

```



The device identifier should be:



```text

<host>:<port>

```



unless the ADB output indicates another valid identifier.



\---



\# 10. ADB Startup



When the application starts:



```text

Application startup

&#x20;      ↓

Check adb executable

&#x20;      ↓

adb start-server

&#x20;      ↓

Attempt connection to configured TV

&#x20;      ↓

Start connection monitor

&#x20;      ↓

Start HTTP server

&#x20;      ↓

Start WebSocket server

```



If ADB is unavailable, the web application should STILL start.



The UI should display:



```text

ADB unavailable

```



rather than crashing the server.



\---



\# 11. Connection State Machine



Implement an explicit state machine.



States:



```text

DISCONNECTED

CONNECTING

CONNECTED

DISCONNECTING

ERROR

```



Normal flow:



```text

DISCONNECTED

&#x20;     │

&#x20;     ▼

CONNECTING

&#x20;     │

&#x20;     ├──────────────► ERROR

&#x20;     │

&#x20;     ▼

CONNECTED

&#x20;     │

&#x20;     │ connection lost

&#x20;     ▼

DISCONNECTED

&#x20;     │

&#x20;     ▼

CONNECTING

```



Connection state must be broadcast to every connected browser.



Example:



```json

{

&#x20; "type": "connection\_status",

&#x20; "status": "connected",

&#x20; "device": "192.168.50.3:5555"

}

```



\---



\# 12. Automatic Reconnection



The server should continuously attempt reconnection.



Recommended initial values:



```text

healthCheckInterval = 3000 ms

reconnectInterval = 2000 ms

connectTimeout = 5000 ms

```



Avoid spawning hundreds of ADB processes.



Only one connection/reconnection operation may be active at a time.



Use a mutex/lock or equivalent state guard.



\---



\# 13. Connection Health



Do not assume that:



```text

adb connect

```



means the device remains usable forever.



Periodically execute a lightweight command such as:



```bash

adb -s DEVICE shell getprop ro.product.model

```



or another inexpensive command.



If the command fails:



```text

CONNECTED → DISCONNECTED

```



and initiate reconnection.



Do not perform expensive commands during health checks.



\---



\# 14. Remote Controls



Implement these first.



\## D-pad



```text

UP

DOWN

LEFT

RIGHT

CENTER / OK

```



Map to:



```text

KEYCODE\_DPAD\_UP

KEYCODE\_DPAD\_DOWN

KEYCODE\_DPAD\_LEFT

KEYCODE\_DPAD\_RIGHT

KEYCODE\_DPAD\_CENTER

```



\## Navigation



```text

HOME

BACK

MENU

RECENTS

```



\## Volume



```text

VOLUME\_UP

VOLUME\_DOWN

VOLUME\_MUTE

```



\## Media



Implement:



```text

MEDIA\_PLAY\_PAUSE

MEDIA\_NEXT

MEDIA\_PREVIOUS

MEDIA\_STOP

```



where supported.



\---



\# 15. Remote UI



The main remote should be optimized for mobile use.



Suggested layout:



```text

┌───────────────────────────────┐

│  ● Connected   Living Room TV │

├───────────────────────────────┤

│                               │

│             ↑                 │

│                               │

│       ←     OK     →          │

│                               │

│             ↓                 │

│                               │

├───────────────────────────────┤

│ HOME       BACK       MENU     │

│                               │

│ VOL −      MUTE       VOL +    │

│                               │

│ PLAY/PAUSE  PREV      NEXT     │

├───────────────────────────────┤

│       \[ TOUCHPAD ]             │

└───────────────────────────────┘

```



Buttons should provide visual feedback immediately when pressed.



Do not wait for ADB confirmation before showing button feedback.



\---



\# 16. Touchpad



Implement a dedicated touchpad mode.



The browser should capture:



```text

pointerdown

pointermove

pointerup

pointercancel

```



Prefer Pointer Events instead of separate mouse/touch implementations.



Track:



```text

startX

startY

currentX

currentY

deltaX

deltaY

velocity

```



Do not send every browser pointer event directly to ADB.



The touchpad layer must aggregate events.



\---



\# 17. Touchpad Protocol



Browser sends messages such as:



```json

{

&#x20; "type": "touch\_move",

&#x20; "dx": 12,

&#x20; "dy": -4

}

```



The server translates these into appropriate Android input actions.



For the initial implementation, support:



\### Tap



```text

tap

```



\### Swipe



```text

swipe

```



\### Long press



```text

long\_press

```



\### Two-finger scrolling



Optional later feature.



\---



\# 18. Touchpad Implementation Strategy



Because Android TV implementations differ, do not assume that arbitrary touchscreen/mouse injection will work universally.



Start with:



```text

adb shell input tap

adb shell input swipe

```



For example:



```bash

adb shell input tap X Y

```



and:



```bash

adb shell input swipe X1 Y1 X2 Y2 DURATION

```



The coordinate system must be configurable.



Do not assume the TV resolution.



Later, implement device-resolution discovery:



```bash

adb shell wm size

```



and use the reported dimensions.



\---



\# 19. Important Touchpad Caveat



A browser touchpad is NOT automatically equivalent to a real Android mouse.



The initial implementation should therefore define two possible modes:



\### Navigation mode



Translate touchpad gestures into:



```text

DPAD\_UP

DPAD\_DOWN

DPAD\_LEFT

DPAD\_RIGHT

DPAD\_CENTER

```



\### Pointer mode



Attempt coordinate-based touch/mouse injection.



Navigation mode should be the default because it is much more likely to work reliably across Android TV devices.



\---



\# 20. Keyboard Input



Implement a keyboard mode.



Browser captures text input.



Example:



```text

User types:



hello world

```



Server receives:



```json

{

&#x20; "type": "text",

&#x20; "text": "hello world"

}

```



Then translates the input into Android-compatible input.



Do NOT blindly concatenate text into a shell command.



Handle:



\* spaces

\* punctuation

\* numbers

\* backspace

\* enter

\* escape

\* arrow keys



Use proper escaping or argument-based invocation.



\---



\# 21. WebSocket Protocol



Define an explicit protocol.



Client → server:



```json

{

&#x20; "type": "key",

&#x20; "key": "DPAD\_UP"

}

```



```json

{

&#x20; "type": "key",

&#x20; "key": "HOME"

}

```



```json

{

&#x20; "type": "touch",

&#x20; "action": "tap",

&#x20; "x": 500,

&#x20; "y": 300

}

```



```json

{

&#x20; "type": "touch",

&#x20; "action": "swipe",

&#x20; "x1": 500,

&#x20; "y1": 300,

&#x20; "x2": 700,

&#x20; "y2": 300,

&#x20; "duration": 200

}

```



Server → client:



```json

{

&#x20; "type": "connection\_status",

&#x20; "status": "connected"

}

```



```json

{

&#x20; "type": "connection\_status",

&#x20; "status": "disconnected"

}

```



```json

{

&#x20; "type": "error",

&#x20; "code": "ADB\_COMMAND\_FAILED",

&#x20; "message": "..."

}

```



\---



\# 22. Command Acknowledgement



For commands where useful, support:



```json

{

&#x20; "type": "command\_result",

&#x20; "requestId": "abc123",

&#x20; "success": true

}

```



Every command generated by the browser can contain:



```json

{

&#x20; "requestId": "uuid",

&#x20; "type": "key",

&#x20; "key": "HOME"

}

```



This makes debugging much easier.



\---



\# 23. Multi-Client Support



Multiple browsers may connect simultaneously.



Example:



```text

Phone ─────┐

&#x20;          │

Tablet ────┼──► Laptop ───► TV

&#x20;          │

Laptop ────┘

```



All clients should receive connection status updates.



Commands may originate from any client.



Initially, do not implement locking.



Later, optionally display:



```text

2 clients connected

```



\---



\# 24. Security



This application is intended for a trusted LAN.



However, \*\*never expose the ADB port directly to the LAN as part of this application.\*\*



Only the laptop should communicate with ADB.



The browser communicates with:



```text

Laptop:3000

```



The laptop communicates with:



```text

TV:5555

```



Optional future authentication:



```text

PIN

password

local authentication

```



The server should bind to:



```text

0.0.0.0

```



so other LAN devices can access it.



Allow the host/port to be configured.



\---



\# 25. Web UI Connection Handling



When a browser opens the application:



```text

WebSocket connects

&#x20;      ↓

server sends current state

&#x20;      ↓

UI immediately displays:

CONNECTED / CONNECTING / DISCONNECTED

```



Do not make the browser wait for the next health check.



The server maintains authoritative connection state.



\---



\# 26. UI States



The UI must clearly distinguish:



\### Connected



```text

● Connected

```



\### Connecting



```text

◌ Connecting...

```



\### Disconnected



```text

○ Disconnected

Retrying automatically...

```



\### ADB unavailable



```text

⚠ ADB unavailable

```



\### TV unavailable



```text

⚠ TV unreachable

```



The controls may remain visible while disconnected, but pressing them should not cause ugly errors.



\---



\# 27. Optimistic UI



Remote controls must feel immediate.



For example:



```text

User presses HOME

&#x20;      ↓

Button immediately animates

&#x20;      ↓

WebSocket sends command

&#x20;      ↓

Server invokes ADB

```



Do not wait for:



```text

ADB process starts

ADB command finishes

ADB output returns

```



before showing button feedback.



\---



\# 28. Error Handling



ADB errors should never crash the server.



Handle:



```text

adb executable missing

ADB server unavailable

TV unreachable

TV disconnected

ADB authorization failure

command timeout

invalid command

multiple devices

ADB process crash

```



Log detailed errors server-side.



Send safe, concise errors to browsers.



\---



\# 29. Logging



Use structured logs.



Example:



```text

\[INFO] ADB server started

\[INFO] Connecting to 192.168.50.3:5555

\[INFO] TV connected

\[INFO] WebSocket client connected

\[DEBUG] KEYCODE\_HOME

\[WARN] TV connection lost

\[INFO] Reconnecting...

```



Do not flood logs with every touchpad movement.



Touchpad events should be debug-level or aggregated.



\---



\# 30. Device Information



After successful connection, retrieve lightweight information:



```text

Model

Android version

Resolution

ADB device ID

```



Potential commands:



```bash

adb shell getprop ro.product.model

adb shell getprop ro.build.version.release

adb shell wm size

```



Expose this through the UI.



Example:



```text

Living Room TV

Connected



Android 11

1920 × 1080

ADB: 192.168.50.3:5555

```



\---



\# 31. REST API



Provide minimal HTTP endpoints.



\### GET



```text

GET /api/status

```



Example:



```json

{

&#x20; "connected": true,

&#x20; "device": "192.168.50.3:5555",

&#x20; "model": "Android TV",

&#x20; "androidVersion": "11",

&#x20; "resolution": "1920x1080"

}

```



\### GET configuration



```text

GET /api/config

```



\### PUT configuration



```text

PUT /api/config

```



Do not expose arbitrary ADB execution through the HTTP API.



\---



\# 32. Manual Connection Controls



The UI should have:



```text

\[ Connect ]

\[ Disconnect ]

\[ Reconnect ]

```



These should trigger the server's connection manager.



Do not implement these buttons by directly executing ADB from the frontend.



\---



\# 33. Server Startup UX



When starting:



```bash

npm run dev

```



or:



```bash

npm start

```



show:



```text

Android TV Remote



Server: http://192.168.50.2:3000

Local:  http://localhost:3000



TV: 192.168.50.3:5555



ADB: available

TV: connecting...

```



Once connected:



```text

TV: connected

```



Ideally print a QR code later so a phone can instantly open the remote.



\---



\# 34. QR Code



Future enhancement:



Generate a QR code for:



```text

http://<laptop-ip>:3000

```



Display it in the terminal and/or web UI.



A user can scan it with a phone and immediately open the remote.



\---



\# 35. PWA



The frontend should eventually support:



\* manifest

\* service worker

\* installable UI

\* mobile viewport

\* standalone display mode



However, the remote must NOT depend on offline functionality.



The WebSocket connection necessarily requires the laptop server.



\---



\# 36. Responsive Design



Optimize primarily for:



\### Phone portrait



```text

360–500 px

```



\### Tablet



```text

600–1200 px

```



\### Desktop



```text

1200+ px

```



On phones, controls should be large enough for touch.



Do not make tiny desktop-style buttons.



\---



\# 37. Landscape Mode



Support landscape mode for touchpad.



When the phone rotates:



```text

portrait → remote

landscape → large touchpad

```



This should be automatic if practical.



\---



\# 38. Touch Feedback



Buttons should have:



```text

pressed state

hover state

disabled state

```



For mobile:



```text

active

```



must be clearly visible.



Use vibration/haptic feedback if the browser supports it, but it must be optional.



\---



\# 39. Performance Requirements



The TV is slow, therefore performance should be measured from:



```text

Browser input

&#x20;     ↓

Laptop

&#x20;     ↓

ADB

```



rather than from how quickly the TV visually updates.



Requirements:



\* WebSocket communication should be persistent.

\* Do not establish a new HTTP connection for every command.

\* Do not spawn unnecessary background processes.

\* Do not poll the TV excessively.

\* Do not send every touch event individually.

\* Debounce/aggregate high-frequency input.

\* Keep frontend JavaScript lightweight.



\---



\# 40. Reliability Requirements



The application must continue running when:



```text

TV is powered off

TV Wi-Fi disappears

TV reboots

TV ADB daemon restarts

Ethernet/Wi-Fi temporarily disconnects

ADB server crashes

Browser disconnects

Browser reconnects

```



When the TV becomes available again, the server should automatically reconnect.



The user should not have to restart the server.



\---



\# 41. ADB Authorization



If the TV displays an ADB authorization prompt, the application cannot bypass that.



The first connection may require the user to authorize the laptop on the TV.



After authorization, the server should automatically reconnect normally.



The UI should report:



```text

ADB authorization may be required on the TV.

```



rather than repeatedly reporting a generic connection failure.



\---



\# 42. Device Discovery — Future Feature



Do not make discovery a requirement for MVP.



Later support:



\### mDNS



or:



\### Network scan



or:



\### ADB device discovery



But the initial version should use an explicitly configured:



```text

host + port

```



because it is much more reliable.



\---



\# 43. Application Launching — Future Feature



Eventually expose:



```text

Netflix

YouTube

Settings

Browser

```



by launching Android packages through ADB.



Example abstraction:



```typescript

launchApp(packageName: string)

```



Do not expose arbitrary shell commands to the frontend.



Maintain an allowlisted set of supported actions.



\---



\# 44. Screenshot Feature — Future



Potentially support:



```text

adb exec-out screencap -p

```



and stream a screenshot to the browser.



However, this is explicitly a later feature.



Do not make screen streaming part of MVP.



The TV is slow, and screen capture may be expensive.



\---



\# 45. Architecture Principle



The most important design principle is:



```text

THE TV IS AN UNTRUSTED / UNRELIABLE PERIPHERAL.



THE LAPTOP IS THE BRAIN.

```



The application must continue functioning normally when the TV is completely unavailable.



For example:



```text

Laptop server running

&#x20;       │

&#x20;       ├── Web UI works

&#x20;       ├── Configuration works

&#x20;       ├── WebSocket works

&#x20;       └── Status says "Disconnected"



TV comes online

&#x20;       │

&#x20;       ▼

Automatic reconnect

&#x20;       │

&#x20;       ▼

Remote immediately becomes usable

```



\---



\# 46. MVP Feature Set



The first implementation should ONLY include:



\### Backend



\* TypeScript

\* HTTP server

\* WebSocket server

\* ADB manager

\* automatic `adb start-server`

\* automatic `adb connect`

\* connection monitoring

\* automatic reconnect

\* explicit device targeting

\* configuration file

\* structured logging



\### Frontend



\* responsive React UI

\* connection indicator

\* D-pad

\* Home

\* Back

\* Menu

\* Volume up/down/mute

\* Play/pause

\* basic touchpad

\* WebSocket communication



Do not implement:



\* authentication

\* screen streaming

\* app discovery

\* multi-TV management

\* cloud connectivity

\* complicated animations

\* remote desktop functionality



until the MVP works reliably.



\---



\# 47. Suggested Development Order



Implement in this exact order:



```text

1\. ADB wrapper

&#x20;      ↓

2\. ADB connection manager

&#x20;      ↓

3\. Automatic reconnect

&#x20;      ↓

4\. HTTP server

&#x20;      ↓

5\. WebSocket server

&#x20;      ↓

6\. Connection status UI

&#x20;      ↓

7\. D-pad

&#x20;      ↓

8\. Home/Back/Menu

&#x20;      ↓

9\. Volume controls

&#x20;      ↓

10\. Media controls

&#x20;      ↓

11\. Touchpad

&#x20;      ↓

12\. Keyboard

&#x20;      ↓

13\. Responsive mobile UI

&#x20;      ↓

14\. PWA

&#x20;      ↓

15\. Optional advanced features

```



Do not start by building the frontend.



First prove that:



```text

server

&#x20; ↓

ADB

&#x20; ↓

TV

```



is reliable.



\---



\# 48. Testing



The system must be tested with the TV in each state:



\### TV available



```text

start server

→ automatically connects

```



\### TV powered off



```text

start server

→ server remains running

→ UI says disconnected

```



\### TV powered on later



```text

automatic reconnect

→ connected

```



\### TV rebooted



```text

connection lost

→ automatic reconnect

```



\### ADB server restarted



```text

detect failure

→ recover

```



\### Browser refresh



```text

WebSocket reconnects

→ current connection status received

```



\### Multiple browsers



```text

phone + laptop

→ both can control TV

```



\### Network interruption



```text

network disappears

→ disconnected

→ network returns

→ automatic reconnect

```



\---



\# 49. Acceptance Criteria



The MVP is considered successful when the following workflow works:



```text

1\. Start laptop server.



2\. Server automatically starts ADB.



3\. Server automatically connects to configured TV.



4\. Open the displayed LAN URL from a phone.



5\. Phone immediately shows "Connected".



6\. Pressing D-pad buttons controls the TV.



7\. Home/Back/Volume buttons work.



8\. Touchpad gestures generate appropriate TV input.



9\. Disconnect the TV.



10\. UI changes to "Disconnected".



11\. Turn TV/network back on.



12\. Server automatically reconnects.



13\. UI changes back to "Connected".



14\. No server restart is required at any point.

```



\---



\# 50. Agent Instructions



When implementing this project:



\* Prefer simple, reliable code over abstraction-heavy architecture.

\* Keep ADB completely isolated behind an ADB manager.

\* Never expose arbitrary shell execution to browsers.

\* Never assume the TV is available.

\* Never crash because ADB or the TV is unavailable.

\* Always explicitly target the configured ADB device.

\* Use WebSockets for interactive controls.

\* Keep the UI responsive independently of ADB latency.

\* Treat touchpad input as a high-frequency stream and throttle/aggregate it.

\* Make all connection handling server-side.

\* Make the application LAN-first and Internet-independent.

\* Avoid unnecessary dependencies.

\* Do not implement future features until the MVP is stable.

\* Include clear README instructions for installing ADB, enabling ADB-over-network on the TV, configuring the TV IP/port, starting the server, and accessing the web UI.



The final result should feel like:



> \*\*A native-quality wireless Android TV remote accessible from any browser on the local network, with the laptop acting as an ADB gateway.\*\*



The TV itself should require \*\*no custom software whatsoever\*\*.



