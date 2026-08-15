import { useState } from "react";
import type { ClientMessage } from "../websocket/protocol";

interface Props {
  send: (msg: ClientMessage) => boolean;
}

export function Keyboard({ send }: Props) {
  const [value, setValue] = useState("");

  const submit = () => {
    const text = value;
    if (text) send({ type: "text", text });
    setValue("");
  };

  return (
    <div className="keyboard">
      <textarea
        className="keyboard-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Type text to send to the TV..."
        rows={3}
      />
      <div className="keyboard-row">
        <button className="action-btn" onClick={submit}>
          SEND TEXT
        </button>
        <button className="action-btn" onClick={() => send({ type: "key", key: "BACKSPACE" })}>
          ⌫ BACK
        </button>
        <button className="action-btn" onClick={() => send({ type: "key", key: "ENTER" })}>
          ENTER
        </button>
        <button className="action-btn" onClick={() => send({ type: "key", key: "ESCAPE" })}>
          ESC
        </button>
      </div>
      <div className="keyboard-row">
        <button className="action-btn" onClick={() => send({ type: "key", key: "DPAD_UP" })}>
          ▲
        </button>
        <button className="action-btn" onClick={() => send({ type: "key", key: "DPAD_LEFT" })}>
          ◀
        </button>
        <button className="action-btn" onClick={() => send({ type: "key", key: "DPAD_RIGHT" })}>
          ▶
        </button>
        <button className="action-btn" onClick={() => send({ type: "key", key: "DPAD_DOWN" })}>
          ▼
        </button>
      </div>
      <p className="keyboard-note">
        Tip: use the D-pad keys above to move the text cursor on the TV keyboard.
      </p>
    </div>
  );
}