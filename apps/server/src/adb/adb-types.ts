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

export interface ADBCommandResult {
  stdout: string;
  stderr: string;
  code: number | null;
  success: boolean;
}

export interface ADBConnectionResult {
  ok: boolean;
  message: string;
  unauthorized: boolean;
}

export interface ADBDeviceInfo {
  model: string;
  androidVersion: string;
  resolution: { width: number; height: number } | null;
  device: string;
}