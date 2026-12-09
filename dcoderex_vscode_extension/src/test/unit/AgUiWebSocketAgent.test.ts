import { AgUiWebSocketAgent } from "../../backend/AgUiWebSocketAgent";
import {
  BaseEvent,
  RunAgentInput,
  RunAgentParameters,
} from "../../backend/messages";
import { ConnectionManager } from "../../backend/ConnectionManager";
import {
  vi,
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  beforeAll,
  afterAll,
} from "vitest";

// Mock WebSocket - synchronous for testing
class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  readyState = MockWebSocket.OPEN; // Start as OPEN for synchronous testing
  url: string;
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  sentMessages: string[] = [];

  constructor(url: string) {
    this.url = url;
    // Call onopen synchronously via microtask
    queueMicrotask(() => {
      this.readyState = MockWebSocket.OPEN;
      this.onopen?.();
    });
  }

  send(data: string) {
    this.sentMessages.push(data);
  }

  close(code?: number, reason?: string) {
    this.readyState = MockWebSocket.CLOSED;
    queueMicrotask(() => {
      this.onclose?.(new CloseEvent("close", { code, reason }));
    });
  }

  simulateMessage(data: object) {
    queueMicrotask(() => {
      this.onmessage?.(
        new MessageEvent("message", { data: JSON.stringify(data) }),
      );
    });
  }

  simulateError() {
    queueMicrotask(() => {
      this.onerror?.(new Event("error"));
    });
  }

  simulateClose(code = 1000, reason = "test") {
    this.close(code, reason);
  }
}

// Replace global WebSocket with mock
const originalWebSocket = global.WebSocket;
beforeAll(() => {
  global.WebSocket = MockWebSocket as any;
});

afterAll(() => {
  global.WebSocket = originalWebSocket;
});

describe("AgUiWebSocketAgent", () => {
  let agent: AgUiWebSocketAgent;
  let connectionManager: ConnectionManager;

  beforeEach(() => {
    // Reset singletons
    (ConnectionManager as any).instance = null;
    connectionManager = ConnectionManager.getInstance();
    agent = new AgUiWebSocketAgent();
  });

  afterEach(() => {
    agent.disconnect();
    connectionManager.disconnect();
  });

  describe("prepareRunAgentInput", () => {
    it("generates threadId when not provided", () => {
      const params: RunAgentParameters = {};
      const input = agent.prepareRunAgentInput(params);

      expect(input.threadId).toBeDefined();
      expect(input.threadId).toMatch(/^thread-\d+$/);
    });

    it("preserves provided threadId", () => {
      const params: RunAgentParameters = { threadId: "custom-thread-123" };
      const input = agent.prepareRunAgentInput(params);

      expect(input.threadId).toBe("custom-thread-123");
    });

    it("includes runId when provided", () => {
      const params: RunAgentParameters = { runId: "run-456" };
      const input = agent.prepareRunAgentInput(params);

      expect(input.runId).toBe("run-456");
    });
  });

  describe("connectToBackend", () => {
    it("connects to the provided URL", async () => {
      await agent.connectToBackend("ws://localhost:8000/ws");
      expect(agent.isConnected()).toBe(true);
    });

    it("sets up status change callback", async () => {
      const statusChanges: string[] = [];
      agent.onStatusChange((status) => statusChanges.push(status));

      await agent.connectToBackend("ws://localhost:8000/ws");

      expect(statusChanges).toContain("connecting");
      expect(statusChanges).toContain("connected");
    });
  });

  describe("run", () => {
    it("returns an Observable that emits events", async () => {
      await agent.connectToBackend("ws://localhost:8000/ws");

      const input: RunAgentInput = {
        threadId: "test-thread",
        runId: "test-run",
        messages: [],
        context: [],
        tools: [],
        forwardedProps: {},
      };

      const observable = agent.run(input);
      expect(observable).toBeDefined();
      expect(typeof observable.subscribe).toBe("function");
    });

    it("sends RunAgentInput as first message", async () => {
      await agent.connectToBackend("ws://localhost:8000/ws");

      const input: RunAgentInput = {
        threadId: "test-thread",
        runId: "test-run",
        messages: [],
        context: [],
        tools: [],
        forwardedProps: {},
      };

      agent.run(input);

      const ws = (connectionManager as any).ws as MockWebSocket;
      expect(ws.sentMessages.length).toBeGreaterThan(0);

      const firstMessage = JSON.parse(ws.sentMessages[0]);
      expect(firstMessage.threadId).toBe("test-thread");
      expect(firstMessage.runId).toBe("test-run");
    });
  });

  describe("abortRun", () => {
    it("sends CANCELLATION frame", async () => {
      await agent.connectToBackend("ws://localhost:8000/ws");

      const input: RunAgentInput = {
        threadId: "test-thread",
        runId: "test-run",
        messages: [],
        context: [],
        tools: [],
        forwardedProps: {},
      };

      agent.run(input);
      agent.abortRun();

      const ws = (connectionManager as any).ws as MockWebSocket;
      const lastMessage = JSON.parse(
        ws.sentMessages[ws.sentMessages.length - 1],
      );
      expect(lastMessage.type).toBe("CANCELLATION");
    });
  });

  describe("disconnect", () => {
    it("disconnects from backend", async () => {
      await agent.connectToBackend("ws://localhost:8000/ws");

      agent.disconnect();

      expect(agent.isConnected()).toBe(false);
    });
  });
});
