import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import type { ADBManager } from "../adb/adb-manager.js";
import type { ConnectionManager } from "../connection/connection-manager.js";
import { logger } from "../logger.js";
import { createMessageHandler } from "./message-handler.js";
import type { ServerMessage } from "./protocol.js";

export function setupWebSocket(
  httpServer: Server,
  adb: ADBManager,
  connections: ConnectionManager
): void {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (socket, request) => {
    const remote = request.socket.remoteAddress ?? "unknown";
    logger.info(`WebSocket client connected (${remote})`);

    const send = (msg: object): void => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(msg));
      }
    };

    // Immediately send the authoritative connection state (no waiting for a health check).
    const initial: ServerMessage = { type: "connection_status", ...connections.getStatus() };
    send(initial);

    const handler = createMessageHandler(adb, connections, send);

    socket.on("message", (data) => {
      void handler(data.toString());
    });

    const unsubscribe = connections.onStatusChange((status) => {
      const msg: ServerMessage = { type: "connection_status", ...status };
      send(msg);
    });

    socket.on("close", () => {
      unsubscribe();
      logger.info("WebSocket client disconnected");
    });

    socket.on("error", (err) => {
      logger.warn("WebSocket socket error", { error: err.message });
    });
  });
}