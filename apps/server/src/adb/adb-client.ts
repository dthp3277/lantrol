import { spawn } from "node:child_process";
import type { ADBCommandResult } from "./adb-types.js";

export interface ADBClientOptions {
  adbPath: string;
  host: string;
  port: number;
  timeoutMs: number;
}

export class ADBClient {
  private readonly deviceId: string;

  constructor(private readonly options: ADBClientOptions) {
    this.deviceId = `${options.host}:${options.port}`;
  }

  getDeviceId(): string {
    return this.deviceId;
  }

  /**
   * Runs an adb command without device targeting (start-server, connect, etc.)
   */
  run(args: string[], timeoutMs?: number): Promise<ADBCommandResult> {
    return this.spawn(args, timeoutMs ?? this.options.timeoutMs);
  }

  /**
   * Runs an adb command explicitly targeting the configured TV (<host>:<port>).
   * Never relies on the default device, so "more than one device" errors are avoided.
   */
  runOnDevice(args: string[], timeoutMs?: number): Promise<ADBCommandResult> {
    return this.spawn(["-s", this.deviceId, ...args], timeoutMs ?? this.options.timeoutMs);
  }

  private spawn(args: string[], timeoutMs: number): Promise<ADBCommandResult> {
    return new Promise((resolve) => {
      let proc;
      try {
        proc = spawn(this.options.adbPath, args, { windowsHide: true });
      } catch (err) {
        resolve({ stdout: "", stderr: String(err), code: null, success: false });
        return;
      }

      let stdout = "";
      let stderr = "";
      let settled = false;

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          proc.kill();
        } catch {
          /* ignore */
        }
        resolve({
          stdout,
          stderr: `${stderr}\n[command timed out after ${timeoutMs}ms]`.trim(),
          code: null,
          success: false,
        });
      }, timeoutMs);

      const done = (code: number | null) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ stdout, stderr, code, success: code === 0 });
      };

      proc.stdout.on("data", (chunk: Buffer) => {
        stdout += chunk.toString();
      });
      proc.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString();
      });
      proc.on("error", (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ stdout, stderr: err.message, code: null, success: false });
      });
      proc.on("close", (code) => done(code));
    });
  }
}