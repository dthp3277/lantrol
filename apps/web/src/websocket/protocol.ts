export type AndroidKey =
  | "DPAD_UP"
  | "DPAD_DOWN"
  | "DPAD_LEFT"
  | "DPAD_RIGHT"
  | "DPAD_CENTER"
  | "HOME"
  | "BACK"
  | "MENU"
  | "RECENTS"
  | "VOLUME_UP"
  | "VOLUME_DOWN"
  | "VOLUME_MUTE"
  | "MEDIA_PLAY_PAUSE"
  | "MEDIA_NEXT"
  | "MEDIA_PREVIOUS"
  | "MEDIA_STOP"
  | "ENTER"
  | "BACKSPACE"
  | "ESCAPE"
  | "TAB"
  | "SWITCH_POINTER";

export type ConnectionState =
  | "DISCONNECTED"
  | "CONNECTING"
  | "CONNECTED"
  | "DISCONNECTING"
  | "ERROR";

export type EffectiveStatus = ConnectionState | "ADB_UNAVAILABLE";

export interface DeviceInfoSummary {
  model: string;
  androidVersion: string;
  resolution: { width: number; height: number } | null;
}

export interface ConnectionStatus {
  status: EffectiveStatus;
  device: string | null;
  deviceInfo: DeviceInfoSummary | null;
  message?: string;
}

export interface KeyMessage {
  type: "key";
  key: AndroidKey;
  requestId?: string;
}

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

export interface AppConfig {
  tv: { host: string; port: number; name: string };
  server: { host: string; port: number };
  adb: {
    path: string;
    connectTimeout: number;
    reconnectInterval: number;
    healthCheckInterval: number;
  };
}