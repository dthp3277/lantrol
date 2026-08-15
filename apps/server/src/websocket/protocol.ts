import type { AndroidKey } from "../adb/adb-types.js";
import type { ConnectionStatus } from "../connection/connection-state.js";

export interface TouchMessage {
  type: "touch";
  action: "tap" | "swipe";
  x?: number;
  y?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  duration?: number;
  requestId?: string;
}

export interface KeyMessage {
  type: "key";
  key: AndroidKey;
  requestId?: string;
}

export interface TextMessage {
  type: "text";
  text: string;
  requestId?: string;
}

export interface ControlMessage {
  type: "control";
  action: "connect" | "disconnect" | "reconnect";
  requestId?: string;
}

export interface LaunchMessage {
  type: "launch";
  app: string;
  requestId?: string;
}

export type ClientMessage = KeyMessage | TouchMessage | TextMessage | ControlMessage | LaunchMessage;

export type ServerMessage =
  | ({ type: "connection_status" } & ConnectionStatus)
  | { type: "command_result"; requestId: string; success: boolean; error?: string }
  | { type: "error"; code: string; message: string };