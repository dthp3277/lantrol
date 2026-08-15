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