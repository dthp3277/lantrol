import fs from "node:fs";
import path from "node:path";

export interface ServerConfig {
  host: string;
  port: number;
}

export interface TVConfig {
  host: string;
  port: number;
  name: string;
}

export interface ADBConfig {
  path: string;
  connectTimeout: number;
  reconnectInterval: number;
  healthCheckInterval: number;
}

export interface AppConfig {
  tv: TVConfig;
  server: ServerConfig;
  adb: ADBConfig;
}

const DEFAULT_CONFIG: AppConfig = {
  tv: { host: "192.168.50.3", port: 5555, name: "Living Room TV" },
  server: { host: "0.0.0.0", port: 3000 },
  adb: { path: "adb", connectTimeout: 5000, reconnectInterval: 2000, healthCheckInterval: 3000 },
};

function strEnv(name: string, fallback: string): string {
  const raw = process.env[name];
  return raw !== undefined && raw !== "" ? raw : fallback;
}

function numEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function applyEnv(base: AppConfig): AppConfig {
  return {
    tv: {
      host: strEnv("TV_HOST", base.tv.host),
      port: numEnv("TV_PORT", base.tv.port),
      name: strEnv("TV_NAME", base.tv.name),
    },
    server: {
      host: strEnv("SERVER_HOST", base.server.host),
      port: numEnv("SERVER_PORT", base.server.port),
    },
    adb: {
      path: strEnv("ADB_PATH", base.adb.path),
      connectTimeout: numEnv("ADB_CONNECT_TIMEOUT", base.adb.connectTimeout),
      reconnectInterval: numEnv("ADB_RECONNECT_INTERVAL", base.adb.reconnectInterval),
      healthCheckInterval: numEnv("ADB_HEALTH_CHECK_INTERVAL", base.adb.healthCheckInterval),
    },
  };
}

export class ConfigManager {
  private config: AppConfig;

  constructor(private readonly configPath: string) {
    this.config = this.load();
  }

  private load(): AppConfig {
    let fileConfig: Partial<AppConfig> = {};
    try {
      const raw = fs.readFileSync(this.configPath, "utf-8");
      fileConfig = JSON.parse(raw) as Partial<AppConfig>;
    } catch {
      // No config file yet (or invalid JSON) -> defaults are used.
    }
    const merged: AppConfig = {
      tv: { ...DEFAULT_CONFIG.tv, ...fileConfig.tv },
      server: { ...DEFAULT_CONFIG.server, ...fileConfig.server },
      adb: { ...DEFAULT_CONFIG.adb, ...fileConfig.adb },
    };
    return applyEnv(merged);
  }

  get(): AppConfig {
    return structuredClone(this.config);
  }

  async update(patch: Partial<AppConfig>): Promise<AppConfig> {
    const merged: AppConfig = {
      tv: { ...this.config.tv, ...(patch.tv ?? {}) },
      server: { ...this.config.server, ...(patch.server ?? {}) },
      adb: { ...this.config.adb, ...(patch.adb ?? {}) },
    };
    await fs.promises.mkdir(path.dirname(this.configPath), { recursive: true });
    await fs.promises.writeFile(this.configPath, JSON.stringify(merged, null, 2), "utf-8");
    this.config = applyEnv(merged);
    return this.get();
  }
}