import { BaseEvent } from "@ag-ui/client";
import { ConnectionStatus, ExtensionToWebviewMessage } from "./messages";

/**
 * Manages WebSocket connection lifecycle with exponential backoff reconnection.
 * Singleton pattern to ensure single connection across the extension.
 */
export class ConnectionManager {
  private static instance: ConnectionManager | null = null;
  private ws: WebSocket | null = null;
  private url: string = "";
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private baseReconnectDelay = 1000; // 1 second
  private isIntentionalDisconnect = false;
  private messageQueue: object[] = [];
  private onMessageCallbacks: Set<(event: BaseEvent) => void> = new Set();
  private onStatusChangeCallback: ((status: ConnectionStatus) => void) | null =
    null;

  private constructor() {}

  /**
   * Get singleton instance.
   */
  public static getInstance(): ConnectionManager {
    if (!ConnectionManager.instance) {
      ConnectionManager.instance = new ConnectionManager();
    }
    return ConnectionManager.instance;
  }

  /**
   * Connect to the backend WebSocket.
   * @param url - WebSocket URL
   * @param isReconnect - Whether this is a reconnection attempt (preserves reconnectAttempts counter)
   */
  public async connect(url: string, isReconnect = false): Promise<void> {
    this.url = url;
    this.isIntentionalDisconnect = false;
    if (!isReconnect) {
      this.reconnectAttempts = 0;
    }
    this.updateStatus("connecting");

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(url);
        this.setupEventHandlers(resolve, reject);
      } catch (error) {
        this.updateStatus("error");
        reject(error);
      }
    });
  }

  /**
   * Set up WebSocket event handlers.
   */
  private setupEventHandlers(
    resolve: (value: void) => void,
    reject: (reason: Error) => void,
  ): void {
    if (!this.ws) return;

    this.ws.onopen = () => {
      console.log("[ConnectionManager] WebSocket connected");
      this.reconnectAttempts = 0;
      this.updateStatus("connected");
      this.flushMessageQueue();
      resolve();
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (error) {
        console.error("[ConnectionManager] Failed to parse message:", error);
      }
    };

    this.ws.onclose = (event) => {
      console.log(
        "[ConnectionManager] WebSocket closed:",
        event.code,
        event.reason,
      );
      this.ws = null;
      if (!this.isIntentionalDisconnect) {
        this.updateStatus("disconnected");
        this.scheduleReconnect();
      } else {
        this.updateStatus("disconnected");
      }
    };

    this.ws.onerror = (error) => {
      console.error("[ConnectionManager] WebSocket error:", error);
      this.updateStatus("error");
      reject(new Error("WebSocket connection failed"));
    };
  }

  /**
   * Handle incoming WebSocket message.
   */
  private handleMessage(data: unknown): void {
    // Forward AG-UI events to all registered callbacks
    if (this.isBaseEvent(data)) {
      const event = data as BaseEvent;
      this.onMessageCallbacks.forEach((callback) => callback(event));
    }
  }

  /**
   * Type guard for BaseEvent.
   */
  private isBaseEvent(data: unknown): data is BaseEvent {
    return typeof data === "object" && data !== null && "type" in data;
  }

  /**
   * Send a message through the WebSocket.
   */
  public send(data: object): void {
    const message = JSON.stringify(data);
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(message);
    } else {
      // Queue message for when connection is restored
      this.messageQueue.push(data);
    }
  }

  /**
   * Flush queued messages after reconnection.
   */
  private flushMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      if (message && this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(message));
      }
    }
  }

  /**
   * Disconnect intentionally (no reconnection).
   */
  public disconnect(): void {
    this.isIntentionalDisconnect = true;
    this.messageQueue = [];
    if (this.ws) {
      this.ws.close(1000, "Intentional disconnect");
      this.ws = null;
    }
  }

  /**
   * Schedule reconnection with exponential backoff.
   */
  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error("[ConnectionManager] Max reconnection attempts reached");
      this.updateStatus("error");
      return;
    }

    const delay = this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts);
    this.reconnectAttempts++;
    console.log(
      `[ConnectionManager] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`,
    );

    setTimeout(() => {
      if (!this.isIntentionalDisconnect && this.url) {
        this.connect(this.url, true).catch(() => {
          // Connection failed, will retry via onclose handler
        });
      }
    }, delay);
  }

  /**
   * Register callback for incoming messages.
   */
  public onMessage(callback: (event: BaseEvent) => void): void {
    this.onMessageCallbacks.add(callback);
  }

  /**
   * Unregister a previously registered message callback.
   */
  public offMessage(callback: (event: BaseEvent) => void): void {
    this.onMessageCallbacks.delete(callback);
  }

  /**
   * Register callback for status changes.
   */
  public onStatusChange(callback: (status: ConnectionStatus) => void): void {
    this.onStatusChangeCallback = callback;
  }

  /**
   * Update connection status and notify callback.
   */
  private updateStatus(status: ConnectionStatus): void {
    if (this.onStatusChangeCallback) {
      this.onStatusChangeCallback(status);
    }
  }

  /**
   * Check if currently connected.
   */
  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}
