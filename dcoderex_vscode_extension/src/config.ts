import * as vscode from "vscode";

/**
 * Configuration management for the Dcoderex extension.
 * Reads settings from VS Code workspace configuration.
 */

const CONFIG_SECTION = "dcoderex";

/**
 * Get the backend WebSocket URL from VS Code settings.
 * Falls back to default if not configured.
 */
export function getBackendUrl(): string {
  const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
  const url = config.get<string>("backendUrl");
  return url?.trim() || "ws://127.0.0.1:8000/ws";
}

/**
 * Get the backend HTTP URL for REST endpoints.
 * Derives from WebSocket URL by replacing ws:// with http:// and removing /ws path.
 */
export function getBackendHttpUrl(): string {
  const wsUrl = getBackendUrl();
  try {
    const url = new URL(wsUrl);
    url.protocol = url.protocol.replace("ws", "http");
    url.pathname = url.pathname.replace(/\/ws\/?$/, "");
    return url.toString();
  } catch {
    return "http://127.0.0.1:8000";
  }
}

/**
 * Validate WebSocket URL format.
 */
export function isValidWebSocketUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "ws:" || parsed.protocol === "wss:";
  } catch {
    return false;
  }
}
