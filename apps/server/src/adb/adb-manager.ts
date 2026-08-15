import { ADBClient } from "./adb-client.js";
import { parseConnectOutput, parseWmSize } from "./adb-parser.js";
import type { ADBCommandResult, ADBConnectionResult, ADBDeviceInfo, AndroidKey } from "./adb-types.js";
import { KEYCODES } from "../input/key-mapper.js";
import { logger } from "../logger.js";

const MOCK = process.env.MOCK_ADB === "1";

/**
 * The only place in the application that talks to adb.
 * Nothing else in the codebase may execute arbitrary adb commands.
 */
export class ADBManager {
  private readonly client: ADBClient;
  private readonly timeoutMs: number;
  private adbAvailable = false;

  constructor(adbPath: string, host: string, port: number, connectTimeoutMs: number) {
    this.client = new ADBClient({ adbPath, host, port, timeoutMs: connectTimeoutMs });
    this.timeoutMs = connectTimeoutMs;
  }

  get deviceId(): string {
    return this.client.getDeviceId();
  }

  isAvailable(): boolean {
    return this.adbAvailable;
  }

  async checkAvailable(): Promise<boolean> {
    if (MOCK) {
      this.adbAvailable = true;
      return true;
    }
    const res = await this.client.run(["version"], this.timeoutMs);
    this.adbAvailable = res.success;
    if (res.success) {
      const firstLine = res.stdout.trim().split("\n")[0];
      logger.info(`ADB executable found (${firstLine})`);
    } else {
      logger.error(`ADB unavailable: ${res.stderr.trim() || res.stdout.trim() || "process failed to start"}`);
    }
    return this.adbAvailable;
  }

  async startServer(): Promise<ADBCommandResult> {
    if (MOCK) return { stdout: "", stderr: "", code: 0, success: true };
    const res = await this.client.run(["start-server"], this.timeoutMs);
    if (res.success) logger.info("ADB server started");
    else logger.warn(`adb start-server failed: ${res.stderr.trim() || res.stdout.trim()}`);
    return res;
  }

  async connect(): Promise<ADBConnectionResult> {
    const res = MOCK
      ? { stdout: `connected to ${this.deviceId}`, stderr: "", code: 0, success: true }
      : await this.client.run(["connect", this.deviceId], this.timeoutMs);
    const parsed = parseConnectOutput(res.stdout);
    if (parsed.unauthorized) {
      logger.warn(parsed.message);
    } else if (parsed.ok) {
      logger.info(`TV connected: ${this.deviceId}`);
    } else {
      logger.info(`TV not reachable yet: ${parsed.message}`);
    }
    return { ok: parsed.ok, message: parsed.message, unauthorized: parsed.unauthorized };
  }

  async disconnect(): Promise<void> {
    if (MOCK) return;
    await this.client.run(["disconnect", this.deviceId], this.timeoutMs);
    logger.info(`TV disconnected: ${this.deviceId}`);
  }

  async isConnected(): Promise<boolean> {
    if (MOCK) return true;
    const res = await this.client.runOnDevice(["shell", "getprop", "ro.product.model"], this.timeoutMs);
    return res.success && res.stdout.trim().length > 0;
  }

  async getDeviceInfo(): Promise<ADBDeviceInfo> {
    if (MOCK) {
      return {
        model: "Mock Android TV",
        androidVersion: "15",
        resolution: { width: 1920, height: 1080 },
        device: this.deviceId,
      };
    }
    const [model, version, size] = await Promise.all([
      this.client.runOnDevice(["shell", "getprop", "ro.product.model"], this.timeoutMs),
      this.client.runOnDevice(["shell", "getprop", "ro.build.version.release"], this.timeoutMs),
      this.client.runOnDevice(["shell", "wm", "size"], this.timeoutMs),
    ]);
    return {
      model: model.stdout.trim() || "Unknown model",
      androidVersion: version.stdout.trim() || "Unknown",
      resolution: parseWmSize(size.stdout),
      device: this.deviceId,
    };
  }

  async pressKey(key: AndroidKey): Promise<ADBCommandResult> {
    return this.keyevent(KEYCODES[key]);
  }

  async keyevent(keycode: string): Promise<ADBCommandResult> {
    if (MOCK) return { stdout: "", stderr: "", code: 0, success: true };
    return this.client.runOnDevice(["shell", "input", "keyevent", keycode], this.timeoutMs);
  }

  async tap(x: number, y: number): Promise<ADBCommandResult> {
    if (MOCK) return { stdout: "", stderr: "", code: 0, success: true };
    return this.client.runOnDevice(
      ["shell", "input", "tap", String(Math.round(x)), String(Math.round(y))],
      this.timeoutMs
    );
  }

  async swipe(x1: number, y1: number, x2: number, y2: number, durationMs: number): Promise<ADBCommandResult> {
    if (MOCK) return { stdout: "", stderr: "", code: 0, success: true };
    return this.client.runOnDevice(
      [
        "shell",
        "input",
        "swipe",
        String(Math.round(x1)),
        String(Math.round(y1)),
        String(Math.round(x2)),
        String(Math.round(y2)),
        String(durationMs),
      ],
      this.timeoutMs
    );
  }

  async launchPackage(packageName: string): Promise<ADBCommandResult> {
    if (MOCK) return { stdout: "", stderr: "", code: 0, success: true };
    return this.client.runOnDevice(
      ["shell", "monkey", "-p", packageName, "-c", "android.intent.category.LAUNCHER", "1"],
      this.timeoutMs
    );
  }

  async inputText(text: string): Promise<ADBCommandResult> {
    if (MOCK) return { stdout: "", stderr: "", code: 0, success: true };
    // Spaces are sent as %s which Android's `input text` expands to a space.
    const escaped = text.replace(/ /g, "%s");
    return this.client.runOnDevice(["shell", "input", "text", escaped], this.timeoutMs);
  }
}