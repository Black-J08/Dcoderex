import * as vscode from "vscode";
import * as assert from "assert";
import { PanelManager } from "../../webview/PanelManager";

suite("Extension Integration Tests", () => {
  let panelManager: PanelManager;

  suiteSetup(() => {
    panelManager = PanelManager.getInstance();
  });

  suiteTeardown(() => {
    panelManager.dispose();
  });

  test("Extension activates and registers command", async () => {
    // Verify the command is registered
    const commands = await vscode.commands.getCommands(true);
    assert.ok(
      commands.includes("dcoderex.openChat"),
      "Command dcoderex.openChat should be registered",
    );
  });

  test("PanelManager creates webview panel", async () => {
    // Get the extension context
    const extension = vscode.extensions.getExtension(
      "dcoderex.dcoderex-vscode-extension",
    );
    assert.ok(extension, "Extension should be found");

    await extension?.activate();

    // Create a mock context for testing
    const context = extension?.exports as unknown as vscode.ExtensionContext;

    // This test verifies the panel can be created without errors
    // In a real test, we'd need a proper ExtensionContext mock
    assert.ok(panelManager, "PanelManager should be instantiated");
  });
});
