import type { FastifyInstance } from "fastify";
import type { AppConfig } from "../config/config-manager.js";
import { ConfigManager } from "../config/config-manager.js";
import type { ConnectionManager } from "../connection/connection-manager.js";

export function registerApi(
  app: FastifyInstance,
  configManager: ConfigManager,
  connections: ConnectionManager
): void {
  app.get("/api/status", async () => connections.getStatus());

  app.get("/api/config", async () => configManager.get());

  app.put("/api/config", async (request, reply) => {
    const body = request.body;
    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      reply.code(400);
      return { error: "Request body must be an object" };
    }
    const updated = await configManager.update(body as Partial<AppConfig>);
    return updated;
  });
}