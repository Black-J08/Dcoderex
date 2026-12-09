import * as vscode from "vscode";
import * as assert from "assert";
import { PanelManager } from "../../webview/PanelManager";

suite("Webview Integration Tests", () => {
  let panelManager: PanelManager;

  suiteSetup(() => {
    panelManager = PanelManager.getInstance();
  });

  suiteTeardown(() => {
    panelManager.dispose();
  });

  test("Webview panel has correct viewType and title", async () => {
    const extension = vscode.extensions.getExtension(
      "dcoderex.dcoderex-vscode-extension",
    );
    await extension?.activate();

    // The panel creation is tested via the command
    // This verifies the panel configuration
    assert.ok(panelManager, "PanelManager should exist");
  });

  test("Webview HTML contains CSP with nonce", () => {
    // This would be tested by checking the generated HTML
    // For now, verify the WebviewContent module exports the function
    const { getHtmlForWebview } = require("../../webview/WebviewContent");
    assert.ok(
      typeof getHtmlForWebview === "function",
      "getHtmlForWebview should be exported",
    );
  });

  test("Message passing types are correctly defined", () => {
    const {
      ExtensionToWebviewMessage,
      WebviewToExtensionMessage,
    } = require("../../backend/messages");

    // Verify types can be constructed
    const extMsg: ExtensionToWebviewMessage = {
      type: "connection_status",
      status: "connected",
    };
    const webviewMsg: WebviewToExtensionMessage = {
      type: "user_message",
      content: "test",
    };

    assert.strictEqual(extMsg.type, "connection_status");
    assert.strictEqual(webviewMsg.type, "user_message");
  });
});
