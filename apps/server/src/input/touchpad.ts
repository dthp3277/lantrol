import type { TouchMessage } from "../websocket/protocol.js";

/**
 * Normalizes a touch message coming from a browser into safe integer
 * coordinates. Values are clamped to the configured TV resolution when known.
 */
export function normalizeTouch(
  msg: TouchMessage,
  resolution: { width: number; height: number } | null
): { x1: number; y1: number; x2: number; y2: number; duration: number } {
  const clamp = (value: number | undefined, fallback: number, max: number): number => {
    const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
    return Math.max(0, Math.min(Math.round(n), max));
  };
  const width = resolution?.width ?? 1920;
  const height = resolution?.height ?? 1080;
  return {
    x1: clamp(msg.x ?? msg.x1, 0, width),
    y1: clamp(msg.y ?? msg.y1, 0, height),
    x2: clamp(msg.x2, msg.x1 ?? msg.x ?? 0, width),
    y2: clamp(msg.y2, msg.y1 ?? msg.y ?? 0, height),
    duration: typeof msg.duration === "number" ? Math.max(0, Math.round(msg.duration)) : 200,
  };
}