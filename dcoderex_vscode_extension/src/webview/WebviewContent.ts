import * as vscode from "vscode";

/**
 * Generate a cryptographic nonce for CSP.
 */
export function generateNonce(): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let nonce = "";
  for (let i = 0; i < 32; i++) {
    nonce += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return nonce;
}

/**
 * Generate the HTML content for the webview with proper CSP and resource URIs.
 */
export function getHtmlForWebview(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
): string {
  const nonce = generateNonce();
  const cspSource = webview.cspSource;

  // Convert local resource paths to webview URIs
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "media", "main.js"),
  );
  const styleUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "media", "main.css"),
  );
  const codiconUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "media", "codicon.css"),
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${cspSource} https:; script-src 'nonce-${nonce}'; style-src ${cspSource};">
  <link href="${styleUri}" rel="stylesheet">
  <link href="${codiconUri}" rel="stylesheet">
  <title>Dcoderex Chat</title>
</head>
<body>
  <div class="chat-container">
    <div class="chat-header">
      <h1>Dcoderex Chat</h1>
      <div class="connection-status" id="connection-status">
        <span class="status-indicator"></span>
        <span class="status-text">Connecting...</span>
      </div>
    </div>
    <div class="chat-messages" id="chat-messages"></div>
    <div class="chat-input-area">
      <textarea id="message-input" placeholder="Type a message... (Enter to send, Shift+Enter for new line)"></textarea>
      <button id="send-button" class="codicon codicon-send" aria-label="Send message"></button>
    </div>
  </div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}
