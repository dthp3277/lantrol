import type { ADBManager } from "../adb/adb-manager.js";
import type { ConnectionManager } from "../connection/connection-manager.js";
import { isAndroidKey } from "../input/key-mapper.js";
import { typeText } from "../input/keyboard.js";
import { normalizeTouch } from "../input/touchpad.js";
import { isLaunchableApp, launchApp } from "../launcher/apps.js";
import { logger } from "../logger.js";
import type { ClientMessage } from "./protocol.js";

type Send = (msg: object) => void;

export function createMessageHandler(adb: ADBManager, connections: ConnectionManager, send: Send) {
  return async (raw: string): Promise<void> => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw) as ClientMessage;
    } catch {
      send({ type: "error", code: "INVALID_JSON", message: "Malformed message" });
      return;
    }

    if (msg === null || typeof msg !== "object" || typeof msg.type !== "string") {
      send({ type: "error", code: "INVALID_MESSAGE", message: "Message must have a string 'type'" });
      return;
    }

    const ack = (success: boolean, error?: string): void => {
      if (msg.requestId) {
        send({ type: "command_result", requestId: msg.requestId, success, error });
      }
    };

    try {
      switch (msg.type) {
        case "key": {
          if (!isAndroidKey(msg.key)) {
            send({ type: "error", code: "INVALID_KEY", message: `Unknown key: ${msg.key}` });
            return;
          }
          const res = await adb.pressKey(msg.key);
          ack(res.success);
          break;
        }
        case "touch": {
          if (msg.action !== "tap" && msg.action !== "swipe") {
            send({ type: "error", code: "INVALID_TOUCH_ACTION", message: `Unknown touch action: ${msg.action}` });
            return;
          }
          const normalized = normalizeTouch(msg, connections.getStatus().deviceInfo?.resolution ?? null);
          if (msg.action === "tap") {
            const res = await adb.tap(normalized.x1, normalized.y1);
            ack(res.success);
          } else {
            const res = await adb.swipe(normalized.x1, normalized.y1, normalized.x2, normalized.y2, normalized.duration);
            ack(res.success);
          }
          break;
        }
        case "text": {
          if (typeof msg.text !== "string") {
            send({ type: "error", code: "INVALID_TEXT", message: "text must be a string" });
            return;
          }
          await typeText(
            (text) => adb.inputText(text),
            (keycode) => adb.keyevent(keycode),
            msg.text
          );
          ack(true);
          break;
        }
        case "control": {
          if (msg.action === "connect" || msg.action === "reconnect") {
            await connections.connect();
          } else if (msg.action === "disconnect") {
            await connections.disconnect();
          } else {
            send({ type: "error", code: "INVALID_CONTROL", message: `Unknown control action: ${msg.action}` });
            return;
          }
          ack(true);
          break;
        }
        case "launch": {
          if (!isLaunchableApp(msg.app)) {
            send({ type: "error", code: "INVALID_APP", message: `Unknown app: ${msg.app}` });
            return;
          }
          const ok = await launchApp(adb, msg.app);
          ack(ok);
          break;
        }
        default: {
          send({ type: "error", code: "UNKNOWN_TYPE", message: `Unknown message type: ${String((msg as { type?: unknown }).type)}` });
        }
      }
    } catch (err) {
      logger.error("Command failed", { type: msg.type, error: String(err) });
      ack(false, String(err));
    }
  };
}