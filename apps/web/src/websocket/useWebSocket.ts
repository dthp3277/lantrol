import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientMessage, ConnectionStatus, ServerMessage } from "./protocol";

const EMPTY_STATUS: ConnectionStatus = {
  status: "DISCONNECTED",
  device: null,
  deviceInfo: null,
};

function genId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function useWebSocket() {
  const [status, setStatus] = useState<ConnectionStatus>(EMPTY_STATUS);
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const pendingRef = useRef(new Map<string, (success: boolean) => void>());
  const retryRef = useRef<number | undefined>(undefined);
  const closedRef = useRef(false);

  useEffect(() => {
    closedRef.current = false;
    let ws: WebSocket | null = null;

    const connect = () => {
      const proto = location.protocol === "https:" ? "wss" : "ws";
      ws = new WebSocket(`${proto}://${location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closedRef.current) return;
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        let msg: ServerMessage;
        try {
          msg = JSON.parse(event.data) as ServerMessage;
        } catch {
          return;
        }
        if (msg.type === "connection_status") {
          setStatus(msg);
        } else if (msg.type === "command_result") {
          const resolve = pendingRef.current.get(msg.requestId);
          if (resolve) {
            pendingRef.current.delete(msg.requestId);
            resolve(msg.success);
          }
        }
      };

      ws.onclose = () => {
        wsRef.current = null;
        setWsConnected(false);
        if (!closedRef.current) {
          retryRef.current = window.setTimeout(connect, 1000);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      closedRef.current = true;
      if (retryRef.current !== undefined) window.clearTimeout(retryRef.current);
      ws?.close();
    };
  }, []);

  const send = useCallback((msg: ClientMessage): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(msg));
    return true;
  }, []);

  const sendWithAck = useCallback((msg: ClientMessage): Promise<boolean> => {
    return new Promise((resolve) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        resolve(false);
        return;
      }
      const requestId = msg.requestId ?? genId();
      pendingRef.current.set(requestId, resolve);
      ws.send(JSON.stringify({ ...msg, requestId }));
    });
  }, []);

  return { status, wsConnected, send, sendWithAck };
}