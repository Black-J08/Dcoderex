import { BaseEvent, RunAgentInput, RunAgentParameters } from "@ag-ui/client";

/**
 * Connection status for the WebSocket connection.
 */
export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

/**
 * Messages sent from extension to webview.
 */
export type ExtensionToWebviewMessage =
  | { type: "agui_event"; event: BaseEvent }
  | { type: "connection_status"; status: ConnectionStatus }
  | { type: "error"; message: string };

/**
 * Messages sent from webview to extension.
 */
export type WebviewToExtensionMessage =
  | { type: "user_message"; content: string }
  | { type: "cancel_run" }
  | { type: "tool_approval"; toolCallId: string; approved: boolean };

/**
 * Re-export AG-UI types for convenience.
 */
export type { BaseEvent, RunAgentInput, RunAgentParameters };
