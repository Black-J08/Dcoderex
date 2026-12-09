import * as vscode from "vscode";
import { PanelManager } from "./webview/PanelManager";

/**
 * Extension entry point.
 * Activates the Dcoderex Chat extension and registers the command.
 */

export function activate(context: vscode.ExtensionContext): void {
  console.log("[Dcoderex] Extension activated");

  const panelManager = PanelManager.getInstance();

  // Register the command to open the chat panel
  const disposable = vscode.commands.registerCommand(
    "dcoderex.openChat",
    () => {
      panelManager.createOrShow(context);
    },
  );

  context.subscriptions.push(disposable);

  // Ensure panel is disposed on extension deactivation
  context.subscriptions.push({
    dispose: () => panelManager.dispose(),
  });
}

export function deactivate(): void {
  console.log("[Dcoderex] Extension deactivated");
  // PanelManager handles cleanup via subscriptions
}
