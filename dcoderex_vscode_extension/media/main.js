// Dcoderex Chat - Webview Logic
// This script runs inside the webview context

(function () {
    // Acquire the VS Code API (must be called once per session)
    const vscode = acquireVsCodeApi();

    // DOM elements
    const chatMessages = document.getElementById('chat-messages');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const connectionStatus = document.getElementById('connection-status');
    const statusIndicator = connectionStatus.querySelector('.status-indicator');
    const statusText = connectionStatus.querySelector('.status-text');

    // State
    let messageIdCounter = 0;
    let isStreaming = false;
    let currentStreamingMessage = null;

    // Initialize from persisted state
    const previousState = vscode.getState();
    if (previousState?.messages) {
        previousState.messages.forEach(msg => renderMessage(msg));
        scrollToBottom();
    }

    // Handle messages from extension
    window.addEventListener('message', (event) => {
        const message = event.data;
        switch (message.type) {
            case 'agui_event':
                handleAgUiEvent(message.event);
                break;
            case 'connection_status':
                updateConnectionStatus(message.status);
                break;
            case 'error':
                showToast(message.message, 'error');
                break;
        }
    });

    // Send button click handler
    sendButton.addEventListener('click', sendMessage);

    // Enter key handler (Shift+Enter for newline)
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Auto-resize textarea
    messageInput.addEventListener('input', () => {
        messageInput.style.height = 'auto';
        messageInput.style.height = Math.min(messageInput.scrollHeight, 150) + 'px';
    });

    /**
     * Send user message to extension
     */
    function sendMessage() {
        const content = messageInput.value.trim();
        if (!content) return;

        // Clear input
        messageInput.value = '';
        messageInput.style.height = 'auto';

        // Send to extension
        vscode.postMessage({ type: 'user_message', content });

        // Render user message immediately
        renderMessage({
            id: `msg-${++messageIdCounter}`,
            role: 'user',
            content,
            timestamp: Date.now(),
        });

        saveState();
    }

    /**
     * Handle AG-UI events from the backend
     */
    function handleAgUiEvent(event) {
        switch (event.type) {
            case 'RUN_STARTED':
                console.log('[Webview] Run started:', event.runId);
                break;

            case 'TEXT_MESSAGE_START':
                startStreamingMessage(event.messageId);
                break;

            case 'TEXT_MESSAGE_CONTENT':
                appendStreamingContent(event.delta);
                break;

            case 'TEXT_MESSAGE_END':
                endStreamingMessage(event.messageId);
                break;

            case 'TOOL_CALL_START':
                renderToolCallStart(event);
                break;

            case 'TOOL_CALL_ARGS':
                appendToolCallArgs(event);
                break;

            case 'TOOL_CALL_END':
                renderToolCallEnd(event);
                break;

            case 'RUN_FINISHED':
                console.log('[Webview] Run finished:', event.runId, event.outcome);
                isStreaming = false;
                currentStreamingMessage = null;
                break;

            case 'RUN_ERROR':
                console.error('[Webview] Run error:', event.message);
                showToast(`Error: ${event.message}`, 'error');
                isStreaming = false;
                currentStreamingMessage = null;
                break;

            case 'STATE_SNAPSHOT':
            case 'STATE_DELTA':
            case 'MESSAGES_SNAPSHOT':
                // State updates handled implicitly through message events
                break;

            default:
                console.log('[Webview] Unhandled event:', event.type);
        }
    }

    /**
     * Start a new streaming assistant message
     */
    function startStreamingMessage(messageId) {
        isStreaming = true;
        currentStreamingMessage = {
            id: messageId,
            role: 'assistant',
            content: '',
            timestamp: Date.now(),
            streaming: true,
        };
        renderMessage(currentStreamingMessage);
    }

    /**
     * Append content to streaming message
     */
    function appendStreamingContent(delta) {
        if (!currentStreamingMessage) return;

        currentStreamingMessage.content += delta;
        updateMessageContent(currentStreamingMessage.id, currentStreamingMessage.content, true);
    }

    /**
     * End streaming message
     */
    function endStreamingMessage(messageId) {
        if (currentStreamingMessage && currentStreamingMessage.id === messageId) {
            currentStreamingMessage.streaming = false;
            updateMessageContent(messageId, currentStreamingMessage.content, false);
            currentStreamingMessage = null;
            isStreaming = false;
            saveState();
        }
    }

    /**
     * Render tool call start
     */
    function renderToolCallStart(event) {
        const toolCall = {
            id: `tool-${event.toolCallId}`,
            role: 'tool',
            content: `🔧 ${event.toolCallName}(${event.arguments || '...'})`,
            timestamp: Date.now(),
            toolCallId: event.toolCallId,
        };
        renderMessage(toolCall);
    }

    /**
     * Append tool call arguments (streaming)
     */
    function appendToolCallArgs(event) {
        const existing = document.getElementById(`tool-${event.toolCallId}`);
        if (existing) {
            const contentEl = existing.querySelector('.message-content');
            if (contentEl) {
                contentEl.textContent = `🔧 ${event.toolCallName}(${event.arguments || '...'})`;
            }
        }
    }

    /**
     * Render tool call end with result
     */
    function renderToolCallEnd(event) {
        const existing = document.getElementById(`tool-${event.toolCallId}`);
        if (existing) {
            const contentEl = existing.querySelector('.message-content');
            if (contentEl) {
                contentEl.textContent = `✅ ${event.toolCallName} → ${event.result || 'Done'}`;
            }
        }
        saveState();
    }

    /**
     * Render a message in the chat
     */
    function renderMessage(message) {
        const messageEl = document.createElement('div');
        messageEl.id = message.id;
        messageEl.className = `message ${message.role}`;

        const time = new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        let headerHtml = '';
        if (message.role !== 'user') {
            headerHtml = `
        <div class="message-header">
          <span class="message-role">${message.role}</span>
          <span class="message-time">${time}</span>
        </div>
      `;
        }

        let contentHtml = '';
        if (message.streaming) {
            contentHtml = `
        <div class="message-content">
          ${escapeHtml(message.content)}
          <div class="streaming-indicator">
            <span></span><span></span><span></span>
          </div>
        </div>
      `;
        } else {
            contentHtml = `<div class="message-content">${escapeHtml(message.content)}</div>`;
        }

        messageEl.innerHTML = headerHtml + contentHtml;
        chatMessages.appendChild(messageEl);
        scrollToBottom();
    }

    /**
     * Update message content (for streaming)
     */
    function updateMessageContent(messageId, content, isStreaming) {
        const messageEl = document.getElementById(messageId);
        if (!messageEl) return;

        const contentEl = messageEl.querySelector('.message-content');
        if (!contentEl) return;

        if (isStreaming) {
            contentEl.innerHTML = `${escapeHtml(content)}<div class="streaming-indicator"><span></span><span></span><span></span></div>`;
        } else {
            contentEl.textContent = content;
        }
        scrollToBottom();
    }

    /**
     * Update connection status indicator
     */
    function updateConnectionStatus(status) {
        statusIndicator.className = 'status-indicator ' + status;
        const statusLabels = {
            connecting: 'Connecting...',
            connected: 'Connected',
            disconnected: 'Disconnected',
            error: 'Connection Error',
        };
        statusText.textContent = statusLabels[status] || status;
    }

    /**
     * Show toast notification
     */
    function showToast(message, type = 'error') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease-out reverse';
            setTimeout(() => toast.remove(), 300);
        }, 5000);
    }

    /**
     * Scroll chat to bottom
     */
    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    /**
     * Save state to VS Code
     */
    function saveState() {
        const messages = [];
        chatMessages.querySelectorAll('.message').forEach(el => {
            const contentEl = el.querySelector('.message-content');
            const role = el.classList.contains('user') ? 'user' :
                el.classList.contains('assistant') ? 'assistant' : 'tool';
            messages.push({
                id: el.id,
                role,
                content: contentEl?.textContent || '',
                timestamp: parseInt(el.dataset.timestamp) || Date.now(),
            });
        });
        vscode.setState({ messages });
    }

    /**
     * Escape HTML to prevent XSS
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
})();