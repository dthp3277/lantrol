import { useRef, useState } from "react";
import type { ClientMessage } from "../websocket/protocol";

interface Props {
  send: (msg: ClientMessage) => boolean;
  resolution: { width: number; height: number } | null;
  connected: boolean;
}

const SWIPE_THRESHOLD_PX = 30;

export function Touchpad({ send, resolution, connected }: Props) {
  const [mode, setMode] = useState<"nav" | "pointer">("nav");
  const [active, setActive] = useState(false);
  const padRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const movedRef = useRef(false);

  const scalePoint = (clientX: number, clientY: number): { x: number; y: number } => {
    const el = padRef.current;
    if (!el || !resolution) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const scale = Math.min(rect.width / resolution.width, rect.height / resolution.height);
    const offsetX = (rect.width - resolution.width * scale) / 2;
    const offsetY = (rect.height - resolution.height * scale) / 2;
    const tx = (px - offsetX) / scale;
    const ty = (py - offsetY) / scale;
    return {
      x: Math.round(Math.min(Math.max(tx, 0), resolution.width)),
      y: Math.round(Math.min(Math.max(ty, 0), resolution.height)),
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    padRef.current?.setPointerCapture(e.pointerId);
    startRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
    setActive(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > SWIPE_THRESHOLD_PX) movedRef.current = true;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current) return;
    const start = startRef.current;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    setActive(false);
    startRef.current = null;

    if (!movedRef.current) {
      if (mode === "nav") {
        send({ type: "key", key: "DPAD_CENTER" });
      } else {
        const p = scalePoint(e.clientX, e.clientY);
        send({ type: "touch", action: "tap", x: p.x, y: p.y });
      }
      return;
    }

    if (mode === "nav") {
      if (Math.abs(dx) > Math.abs(dy)) {
        send({ type: "key", key: dx > 0 ? "DPAD_RIGHT" : "DPAD_LEFT" });
      } else {
        send({ type: "key", key: dy > 0 ? "DPAD_DOWN" : "DPAD_UP" });
      }
    } else {
      const p1 = scalePoint(start.x, start.y);
      const p2 = scalePoint(e.clientX, e.clientY);
      send({ type: "touch", action: "swipe", x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, duration: 200 });
    }
  };

  const onPointerCancel = () => {
    startRef.current = null;
    setActive(false);
  };

  return (
    <div className="touchpad-wrap">
      <div className="touchpad-toolbar">
        <button
          className={`mode-btn ${mode === "nav" ? "active" : ""}`}
          onClick={() => setMode("nav")}
        >
          Navigation
        </button>
        <button
          className={`mode-btn ${mode === "pointer" ? "active" : ""}`}
          onClick={() => setMode("pointer")}
        >
          Pointer
        </button>
      </div>
      <div
        ref={padRef}
        className={`touchpad ${active ? "active" : ""} ${connected ? "" : "disabled"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={onPointerCancel}
        aria-label="Touchpad"
      >
        <div className="touchpad-hint">
          {mode === "nav"
            ? "Tap to select · Swipe to navigate"
            : "Tap to click · Drag to swipe"}
        </div>
      </div>
    </div>
  );
}