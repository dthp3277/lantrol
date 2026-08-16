import type { AndroidKey, ClientMessage } from "../websocket/protocol";

interface Props {
  send: (msg: ClientMessage) => boolean;
}

function Row({
  send,
  label,
  keys,
}: {
  send: (msg: ClientMessage) => boolean;
  label: string;
  keys: Array<{ key: AndroidKey; text: string; hint?: string }>;
}) {
  return (
    <div className="action-row" aria-label={label}>
      {keys.map(({ key, text, hint }) => (
        <button key={key} className="action-btn" onPointerDown={() => send({ type: "key", key })} aria-label={hint ?? key}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function ActionRow({ send }: Props) {
  return (
    <div className="actions">
      <Row
        send={send}
        label="Navigation"
        keys={[
          { key: "HOME", text: "HOME", hint: "Home" },
          { key: "BACK", text: "BACK", hint: "Back" },
          { key: "MENU", text: "MENU", hint: "Menu" },
          { key: "RECENTS", text: "RECENTS", hint: "Recents" },
        ]}
      />
      <Row
        send={send}
        label="Volume"
        keys={[
          { key: "VOLUME_DOWN", text: "VOL −", hint: "Volume down" },
          { key: "VOLUME_MUTE", text: "MUTE", hint: "Mute" },
          { key: "VOLUME_UP", text: "VOL +", hint: "Volume up" },
        ]}
      />
      <Row
        send={send}
        label="Media"
        keys={[
          { key: "MEDIA_PLAY_PAUSE", text: "PLAY/PAUSE", hint: "Play / pause" },
          { key: "MEDIA_PREVIOUS", text: "PREV", hint: "Previous" },
          { key: "MEDIA_NEXT", text: "NEXT", hint: "Next" },
        ]}
      />
      <Row
        send={send}
        label="Pointer"
        keys={[{ key: "SWITCH_POINTER", text: "switch pointer", hint: "Switch pointer mode" }]}
      />
    </div>
  );
}