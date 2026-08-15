export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVELS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const threshold = LEVELS[(process.env.LOG_LEVEL as LogLevel) ?? "info"] ?? 20;

function write(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  if (LEVELS[level] < threshold) return;
  const time = new Date().toISOString();
  const tag = `[${level.toUpperCase()}]`;
  const suffix = meta && Object.keys(meta).length > 0 ? " " + JSON.stringify(meta) : "";
  const stream = level === "error" ? console.error : console.log;
  stream(`${time} ${tag} ${message}${suffix}`);
}

export const logger = {
  debug: (message: string, meta?: Record<string, unknown>) => write("debug", message, meta),
  info: (message: string, meta?: Record<string, unknown>) => write("info", message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => write("warn", message, meta),
  error: (message: string, meta?: Record<string, unknown>) => write("error", message, meta),
};