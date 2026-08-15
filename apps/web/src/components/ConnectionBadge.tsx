import type { ConnectionStatus } from "../websocket/protocol";

interface Props {
  status: ConnectionStatus;
  wsConnected: boolean;
}

function labelFor(status: ConnectionStatus): string {
  switch (status.status) {
    case "CONNECTED":
      return "Connected";
    case "CONNECTING":
      return "Connecting...";
    case "DISCONNECTING":
      return "Disconnecting...";
    case "ERROR":
      return "Error";
    case "ADB_UNAVAILABLE":
      return "ADB unavailable";
    default:
      return "Disconnected";
  }
}

function dotFor(status: ConnectionStatus): string {
  switch (status.status) {
    case "CONNECTED":
      return "●";
    case "CONNECTING":
    case "DISCONNECTING":
      return "◌";
    case "ADB_UNAVAILABLE":
      return "⚠";
    default:
      return "○";
  }
}

export function ConnectionBadge({ status, wsConnected }: Props) {
  const cls = `badge badge-${status.status.toLowerCase()}`;
  const info = status.deviceInfo;
  return (
    <div className="conn">
      <div className={cls}>
        <span className="badge-dot">{dotFor(status)}</span>
        <span className="badge-label">{labelFor(status)}</span>
      </div>
      {status.status === "DISCONNECTED" && !status.message && (
        <div className="conn-sub">Retrying automatically...</div>
      )}
      {status.message && <div className="conn-sub conn-msg">{status.message}</div>}
      {info && (
        <div className="conn-detail">
          <span>{info.model}</span>
          <span>
            Android {info.androidVersion}
            {info.resolution ? ` · ${info.resolution.width}×${info.resolution.height}` : ""}
          </span>
          {status.device && <span>ADB: {status.device}</span>}
        </div>
      )}
      {!wsConnected && status.status !== "ADB_UNAVAILABLE" && (
        <div className="conn-sub">WebSocket offline — reconnecting...</div>
      )}
    </div>
  );
}