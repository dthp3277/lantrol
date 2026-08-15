import { useEffect, useState } from "react";
import type { AppConfig, ClientMessage } from "../websocket/protocol";

interface Props {
  sendWithAck: (msg: ClientMessage) => Promise<boolean>;
}

export function Settings({ sendWithAck }: Props) {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/config")
      .then((res) => res.json())
      .then((cfg: AppConfig) => {
        if (!cancelled) setConfig(cfg);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load configuration");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!config) {
    return <div className="settings">{error ?? "Loading configuration..."}</div>;
  }

  const update = (patch: Partial<AppConfig>) => setConfig({ ...config, ...patch });

  const save = async () => {
    setSaved(false);
    setError(null);
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = (await res.json()) as AppConfig;
      setConfig(updated);
      setSaved(true);
    } catch (err) {
      setError(String(err));
    }
  };

  const control = (action: "connect" | "disconnect" | "reconnect") => {
    void sendWithAck({ type: "control", action });
  };

  return (
    <div className="settings">
      <section>
        <h3>TV</h3>
        <label>
          Name
          <input
            value={config.tv.name}
            onChange={(e) => update({ tv: { ...config.tv, name: e.target.value } })}
          />
        </label>
        <label>
          Host
          <input
            value={config.tv.host}
            onChange={(e) => update({ tv: { ...config.tv, host: e.target.value } })}
          />
        </label>
        <label>
          Port
          <input
            type="number"
            value={config.tv.port}
            onChange={(e) => update({ tv: { ...config.tv, port: Number(e.target.value) } })}
          />
        </label>
      </section>

      <section>
        <h3>ADB</h3>
        <label>
          Path
          <input
            value={config.adb.path}
            onChange={(e) => update({ adb: { ...config.adb, path: e.target.value } })}
          />
        </label>
      </section>

      <section>
        <h3>Connection</h3>
        <div className="settings-buttons">
          <button onClick={() => control("connect")}>Connect</button>
          <button onClick={() => control("reconnect")}>Reconnect</button>
          <button onClick={() => control("disconnect")}>Disconnect</button>
        </div>
      </section>

      <section className="settings-actions">
        <button onClick={() => void save()}>Save configuration</button>
        {saved && <span className="settings-ok">Saved ✓</span>}
        {error && <span className="settings-err">{error}</span>}
      </section>
      <p className="settings-note">
        A restart is required for server host/port changes. TV host/port take effect on the next
        connect.
      </p>
    </div>
  );
}