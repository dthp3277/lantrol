import type { ClientMessage } from "../websocket/protocol";

interface Props {
  send: (msg: ClientMessage) => boolean;
}

const APPS = [{ id: "youtube", label: "YouTube" }];

export function AppsRow({ send }: Props) {
  return (
    <div className="action-row" aria-label="Apps">
      {APPS.map(({ id, label }) => (
        <button
          key={id}
          className="action-btn"
          onPointerDown={() => send({ type: "launch", app: id })}
        >
          {label}
        </button>
      ))}
    </div>
  );
}