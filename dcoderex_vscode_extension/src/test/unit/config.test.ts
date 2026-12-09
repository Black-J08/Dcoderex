import {
  getBackendUrl,
  getBackendHttpUrl,
  isValidWebSocketUrl,
} from "../../config";
import { vi, describe, it, expect, beforeEach } from "vitest";

// Mock vscode module
vi.mock("vscode", () => {
  const mockGetConfiguration = vi.fn();
  return {
    workspace: {
      getConfiguration: mockGetConfiguration,
    },
  };
});

// Get the mock function after vi.mock is hoisted
import * as vscode from "vscode";
const mockGetConfiguration = vi.mocked(vscode.workspace.getConfiguration);

describe("Config Module", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getBackendUrl", () => {
    it("returns default URL when setting not configured", () => {
      mockGetConfiguration.mockReturnValue({
        get: vi.fn().mockReturnValue(undefined),
      });

      const url = getBackendUrl();
      expect(url).toBe("ws://127.0.0.1:8000/ws");
    });

    it("returns configured URL from workspace settings", () => {
      mockGetConfiguration.mockReturnValue({
        get: vi.fn().mockReturnValue("ws://custom-host:9000/ws"),
      });

      const url = getBackendUrl();
      expect(url).toBe("ws://custom-host:9000/ws");
    });

    it("trims whitespace from configured URL", () => {
      mockGetConfiguration.mockReturnValue({
        get: vi.fn().mockReturnValue("  ws://custom-host:9000/ws  "),
      });

      const url = getBackendUrl();
      expect(url).toBe("ws://custom-host:9000/ws");
    });
  });

  describe("getBackendHttpUrl", () => {
    it("derives HTTP URL from WebSocket URL", () => {
      mockGetConfiguration.mockReturnValue({
        get: vi.fn().mockReturnValue("ws://127.0.0.1:8000/ws"),
      });

      const url = getBackendHttpUrl();
      expect(url).toBe("http://127.0.0.1:8000/");
    });

    it("handles WSS URLs", () => {
      mockGetConfiguration.mockReturnValue({
        get: vi.fn().mockReturnValue("wss://example.com:8443/ws"),
      });

      const url = getBackendHttpUrl();
      expect(url).toBe("https://example.com:8443/");
    });

    it("falls back to default on invalid URL", () => {
      mockGetConfiguration.mockReturnValue({
        get: vi.fn().mockReturnValue("invalid-url"),
      });

      const url = getBackendHttpUrl();
      expect(url).toBe("http://127.0.0.1:8000");
    });
  });

  describe("isValidWebSocketUrl", () => {
    it("returns true for valid ws:// URLs", () => {
      expect(isValidWebSocketUrl("ws://localhost:8000/ws")).toBe(true);
    });

    it("returns true for valid wss:// URLs", () => {
      expect(isValidWebSocketUrl("wss://example.com/ws")).toBe(true);
    });

    it("returns false for http:// URLs", () => {
      expect(isValidWebSocketUrl("http://localhost:8000")).toBe(false);
    });

    it("returns false for invalid URLs", () => {
      expect(isValidWebSocketUrl("not-a-url")).toBe(false);
    });

    it("returns false for empty string", () => {
      expect(isValidWebSocketUrl("")).toBe(false);
    });
  });
});
