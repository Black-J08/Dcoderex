import * as vscode from "vscode";
import { getHtmlForWebview } from "./WebviewContent";
import { ConnectionManager } from "../backend/ConnectionManager";
import { AgUiWebSocketAgent } from "../backend/AgUiWebSocketAgent";
import { getBackendUrl } from "../config";
import {
  ExtensionToWebviewMessage,
  WebviewToExtensionMessage,
  BaseEvent,
  ConnectionStatus,
} from "../backend/messages";

/**
 * Singleton manager for the webview panel lifecycle.
 * Handles creation, display, and disposal of the chat panel.
 */
export class PanelManager {
  private static instance: PanelManager | null = null;
  private panel: vscode.WebviewPanel | undefined;
  private disposables: vscode.Disposable[] = [];
  private connectionManager: ConnectionManager;
  private agent: AgUiWebSocketAgent;
  private extensionContext: vscode.ExtensionContext | undefined;

  private constructor() {
    this.connectionManager = ConnectionManager.getInstance();
    this.agent = new AgUiWebSocketAgent();
  }

  /**
   * Get singleton instance.
   */
  public static getInstance(): PanelManager {
    if (!PanelManager.instance) {
      PanelManager.instance = new PanelManager();
    }
    return PanelManager.instance;
  }

  /**
   * Create or show the webview panel.
   */
  public async createOrShow(context: vscode.ExtensionContext): Promise<void> {
    this.extensionContext = context;

    // If panel already exists, reveal it
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.One);
      return;
    }

    // Create new panel
    this.panel = vscode.window.createWebviewPanel(
      "dcoderexChat",
      "Dcoderex Chat",
      vscode.ViewColumn.One,
      this.getWebviewOptions(context.extensionUri),
    );

    // Set HTML content
    this.panel.webview.html = getHtmlForWebview(
      this.panel.webview,
      context.extensionUri,
    );

    // Handle panel disposal
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);

    // Handle visibility changes
    this.panel.onDidChangeViewState(
      (e) => {
        if (this.panel?.visible) {
          this.panel.webview.html = getHtmlForWebview(
            this.panel.webview,
            context.extensionUri,
          );
        }
      },
      null,
      this.disposables,
    );

    // Handle messages from webview
    this.panel.webview.onDidReceiveMessage(
      (message: WebviewToExtensionMessage) =>
        this.handleWebviewMessage(message),
      null,
      this.disposables,
    );

    // Register panel serializer for persistence across restarts
    if (vscode.window.registerWebviewPanelSerializer) {
      const self = this;
      vscode.window.registerWebviewPanelSerializer("dcoderexChat", {
        async deserializeWebviewPanel(
          webviewPanel: vscode.WebviewPanel,
          state: unknown,
        ) {
          console.log("[PanelManager] Deserializing webview panel");
          webviewPanel.webview.html = getHtmlForWebview(
            webviewPanel.webview,
            context.extensionUri,
          );
          webviewPanel.webview.options = self.getWebviewOptions(
            context.extensionUri,
          );
        },
      });
    }

    // Set up connection status forwarding BEFORE connecting,
    // so the "connected" status from onopen is forwarded to the webview
    this.setupConnectionStatusForwarding();

    // Connect to backend
    await this.connectToBackend();

    // Set up AG-UI event forwarding
    this.setupEventForwarding();
  }

  /**
   * Get webview options with security settings.
   */
  private getWebviewOptions(extensionUri: vscode.Uri): vscode.WebviewOptions {
    return {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(extensionUri, "media")],
    };
  }

  /**
   * Connect to the backend WebSocket.
   */
  private async connectToBackend(): Promise<void> {
    const url = getBackendUrl();
    try {
      await this.agent.connectToBackend(url);
    } catch (error) {
      console.error("[PanelManager] Failed to connect to backend:", error);
      this.sendToWebview({
        type: "error",
        message: `Failed to connect: ${error}`,
      });
    }
  }

  /**
   * Set up forwarding of connection status to webview.
   */
  private setupConnectionStatusForwarding(): void {
    this.agent.onStatusChange((status: ConnectionStatus) => {
      this.sendToWebview({ type: "connection_status", status });
    });
  }

  /**
   * Set up forwarding of AG-UI events to webview.
   */
  private setupEventForwarding(): void {
    this.connectionManager.onMessage((event: BaseEvent) => {
      this.sendToWebview({ type: "agui_event", event });
    });
  }

  /**
   * Handle messages from the webview.
   */
  private handleWebviewMessage(message: WebviewToExtensionMessage): void {
    switch (message.type) {
      case "user_message":
        this.handleUserMessage(message.content);
        break;
      case "cancel_run":
        this.agent.abortRun();
        break;
      case "tool_approval":
        this.connectionManager.send({
          type: "TOOL_APPROVAL",
          toolCallId: message.toolCallId,
          approved: message.approved,
        });
        break;
    }
  }

  /**
   * Handle user message by running the agent.
   */
  private async handleUserMessage(content: string): Promise<void> {
    try {
      await this.agent.runAgent({
        // The agent will use the current threadId and messages from its state
      });
    } catch (error) {
      console.error("[PanelManager] Agent run failed:", error);
      this.sendToWebview({ type: "error", message: `Agent error: ${error}` });
    }
  }

  /**
   * Send a message to the webview.
   */
  private sendToWebview(message: ExtensionToWebviewMessage): void {
    if (this.panel) {
      this.panel.webview.postMessage(message);
    }
  }

  /**
   * Dispose of the panel and clean up resources.
   */
  public dispose(): void {
    this.panel = undefined;
    this.agent.disconnect();
    this.connectionManager.disconnect();

    while (this.disposables.length) {
      const disposable = this.disposables.pop();
      if (disposable) {
        disposable.dispose();
      }
    }
  }
}
