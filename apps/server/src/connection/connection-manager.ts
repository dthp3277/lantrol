import type { ADBDeviceInfo } from "../adb/adb-types.js";
import { ADBManager } from "../adb/adb-manager.js";
import { logger } from "../logger.js";
import type { ConnectionStatus, ConnectionState, DeviceInfoSummary } from "./connection-state.js";

type Listener = (status: ConnectionStatus) => void;

/**
 * Owns the authoritative ADB <-> TV connection state machine.
 * Enforces that only one connect/reconnect operation runs at a time.
 */
export class ConnectionManager {
  private state: ConnectionState = "DISCONNECTED";
  private adbAvailable = false;
  private deviceInfo: DeviceInfoSummary | null = null;
  private message: string | undefined;
  private busy = false;
  private disposed = false;
  private healthTimer: NodeJS.Timeout | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private readonly listeners = new Set<Listener>();

  constructor(
    private readonly adb: ADBManager,
    private readonly healthCheckIntervalMs: number,
    private readonly reconnectIntervalMs: number
  ) {}

  getStatus(): ConnectionStatus {
    const status: ConnectionStatus = this.adbAvailable
      ? {
          status: this.state,
          device: this.adb.deviceId,
          deviceInfo: this.deviceInfo,
        }
      : { status: "ADB_UNAVAILABLE", device: null, deviceInfo: null };
    if (this.message !== undefined) status.message = this.message;
    return status;
  }

  onStatusChange(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async start(): Promise<void> {
    this.adbAvailable = await this.adb.checkAvailable();
    if (this.adbAvailable) {
      await this.adb.startServer();
    } else {
      this.broadcast();
    }
    await this.attemptConnect();
    this.startHealthMonitor();
  }

  async connect(): Promise<void> {
    await this.attemptConnect();
  }

  async disconnect(): Promise<void> {
    if (this.state === "DISCONNECTED") return;
    this.setState("DISCONNECTING");
    try {
      await this.adb.disconnect();
    } catch (err) {
      logger.warn("adb disconnect failed", { error: String(err) });
    }
    this.clearReconnect();
    this.deviceInfo = null;
    this.setState("DISCONNECTED");
  }

  stop(): void {
    this.disposed = true;
    this.clearHealthMonitor();
    this.clearReconnect();
  }

  private async attemptConnect(): Promise<void> {
    if (this.busy || this.disposed) return;
    this.busy = true;
    try {
      if (!this.adbAvailable) {
        this.adbAvailable = await this.adb.checkAvailable();
        if (!this.adbAvailable) {
          this.setState("DISCONNECTED");
          this.scheduleReconnect();
          return;
        }
        await this.adb.startServer();
      }

      this.setState("CONNECTING");
      const result = await this.adb.connect();
      if (result.ok) {
        try {
          const info = await this.adb.getDeviceInfo();
          this.deviceInfo = info;
        } catch (err) {
          logger.warn("Could not fetch device info", { error: String(err) });
          this.deviceInfo = null;
        }
        this.message = undefined;
        this.clearReconnect();
        this.setState("CONNECTED");
      } else {
        this.deviceInfo = null;
        this.message = result.message;
        this.setState("DISCONNECTED");
        this.scheduleReconnect();
      }
    } catch (err) {
      logger.error("Connection attempt failed", { error: String(err) });
      this.setState("ERROR");
      this.scheduleReconnect();
    } finally {
      this.busy = false;
    }
  }

  private async healthCheck(): Promise<void> {
    if (this.state !== "CONNECTED") return;
    const ok = await this.adb.isConnected();
    if (!ok) {
      logger.warn("TV connection lost");
      this.deviceInfo = null;
      this.setState("DISCONNECTED");
      this.scheduleReconnect();
    }
  }

  private startHealthMonitor(): void {
    this.clearHealthMonitor();
    this.healthTimer = setInterval(() => {
      void this.healthCheck();
    }, this.healthCheckIntervalMs);
  }

  private clearHealthMonitor(): void {
    if (this.healthTimer) {
      clearInterval(this.healthTimer);
      this.healthTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed) return;
    this.clearReconnect();
    logger.info(`Reconnecting in ${this.reconnectIntervalMs}ms...`);
    this.reconnectTimer = setTimeout(() => {
      void this.attemptConnect();
    }, this.reconnectIntervalMs);
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private setState(state: ConnectionState): void {
    if (this.state === state) return;
    this.state = state;
    this.broadcast();
  }

  private broadcast(): void {
    const status = this.getStatus();
    for (const listener of this.listeners) {
      try {
        listener(status);
      } catch (err) {
        logger.error("status listener error", { error: String(err) });
      }
    }
  }
}