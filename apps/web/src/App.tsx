import { useState } from "react";
import { ActionRow } from "./components/ActionRow";
import { AppsRow } from "./components/AppsRow";
import { ConnectionBadge } from "./components/ConnectionBadge";
import { Dpad } from "./components/Dpad";
import { Keyboard } from "./components/Keyboard";
import { Settings } from "./components/Settings";
import { Touchpad } from "./components/Touchpad";
import { useWebSocket } from "./websocket/useWebSocket";

type Tab = "remote" | "touchpad" | "keyboard" | "settings";

export default function App() {
  const { status, wsConnected, send, sendWithAck } = useWebSocket();
  const [tab, setTab] = useState<Tab>("remote");

  return (
    <div className="app">
      <header className="app-header">
        <ConnectionBadge status={status} wsConnected={wsConnected} />
      </header>

      <nav className="tab-bar">
        <button className={tab === "remote" ? "active" : ""} onClick={() => setTab("remote")}>
          Remote
        </button>
        <button className={tab === "touchpad" ? "active" : ""} onClick={() => setTab("touchpad")}>
          Touchpad
        </button>
        <button className={tab === "keyboard" ? "active" : ""} onClick={() => setTab("keyboard")}>
          Keyboard
        </button>
        <button className={tab === "settings" ? "active" : ""} onClick={() => setTab("settings")}>
          Settings
        </button>
      </nav>

      <main className="app-main">
        {tab === "remote" && (
          <>
            <Dpad send={send} />
            <ActionRow send={send} />
            <AppsRow send={send} />
          </>
        )}
        {tab === "touchpad" && (
          <Touchpad
            send={send}
            resolution={status.deviceInfo?.resolution ?? null}
            connected={status.status === "CONNECTED"}
          />
        )}
        {tab === "keyboard" && <Keyboard send={send} />}
        {tab === "settings" && <Settings sendWithAck={sendWithAck} />}
      </main>
    </div>
  );
}