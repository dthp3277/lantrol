import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ADBManager } from "./adb/adb-manager.js";
import { registerApi } from "./api/index.js";
import { ConfigManager } from "./config/config-manager.js";
import type { AppConfig } from "./config/config-manager.js";
import { ConnectionManager } from "./connection/connection-manager.js";
import { logger } from "./logger.js";
import { setupWebSocket } from "./websocket/websocket-server.js";

const SERVER_ROOT = path.resolve(import.meta.dirname, "..");
const REPO_ROOT = path.resolve(SERVER_ROOT, "../..");

const configDir = process.env.CONFIG_DIR ?? path.join(REPO_ROOT, "config");
const dataDir = process.env.DATA_DIR ?? path.join(REPO_ROOT, "data");
fs.mkdirSync(configDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

const configManager = new ConfigManager(path.join(configDir, "config.json"));
const config = configManager.get();

const adb = new ADBManager(config.adb.path, config.tv.host, config.tv.port, config.adb.connectTimeout);
const connections = new ConnectionManager(
  adb,
  config.adb.healthCheckInterval,
  config.adb.reconnectInterval
);

const webDist = path.join(SERVER_ROOT, "../web/dist");

async function main(): Promise<void> {
  const app = Fastify();

  registerApi(app, configManager, connections);

  if (fs.existsSync(webDist)) {
    await app.register(fastifyStatic, { root: webDist });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith("/api") || request.url.startsWith("/ws")) {
        reply.code(404).send({ error: "Not found" });
        return;
      }
      reply.sendFile("index.html");
    });
  } else {
    app.get("/", async () => ({
      note: "Frontend not built yet. Run `npm run build -w @lantrol/web` from the repo root.",
    }));
  }

  await app.listen({ host: config.server.host, port: config.server.port });
  logger.info(`HTTP server listening on ${config.server.host}:${config.server.port}`);

  setupWebSocket(app.server, adb, connections);

  // Start the ADB lifecycle. The web app stays up even if ADB or the TV is unavailable.
  await connections.start();

  printBanner(config);

  const shutdown = async (): Promise<void> => {
    logger.info("Shutting down...");
    connections.stop();
    await app.close();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

function getLanIp(): string | null {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name] ?? []) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return null;
}

function printBanner(config: AppConfig): void {
  const lan = getLanIp();
  const status = connections.getStatus();
  console.log("");
  console.log("  Android TV Remote");
  console.log("  -----------------");
  if (lan) console.log(`  Server: http://${lan}:${config.server.port}`);
  console.log(`  Local:  http://localhost:${config.server.port}`);
  console.log(`  TV:     ${config.tv.host}:${config.tv.port}`);
  console.log(`  ADB:    ${status.status === "ADB_UNAVAILABLE" ? "unavailable" : "available"}`);
  console.log(
    `  TV:     ${status.status === "CONNECTED" ? "connected" : status.status.toLowerCase()}`
  );
  console.log("");
}

void main();