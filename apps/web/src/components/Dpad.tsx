import type { AndroidKey, ClientMessage } from "../websocket/protocol";

interface Props {
  send: (msg: ClientMessage) => boolean;
}

export function Dpad({ send }: Props) {
  const press = (key: AndroidKey) => {
    send({ type: "key", key });
  };

  return (
    <div className="dpad" aria-label="D-pad">
      <button className="dpad-btn dpad-up" onPointerDown={() => press("DPAD_UP")} aria-label="Up">
        ▲
      </button>
      <button className="dpad-btn dpad-left" onPointerDown={() => press("DPAD_LEFT")} aria-label="Left">
        ◀
      </button>
      <button className="dpad-btn dpad-center" onPointerDown={() => press("DPAD_CENTER")} aria-label="OK">
        OK
      </button>
      <button className="dpad-btn dpad-right" onPointerDown={() => press("DPAD_RIGHT")} aria-label="Right">
        ▶
      </button>
      <button className="dpad-btn dpad-down" onPointerDown={() => press("DPAD_DOWN")} aria-label="Down">
        ▼
      </button>
    </div>
  );
}