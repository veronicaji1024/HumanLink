import { describe, expect, it, vi } from "vitest";
import { createBeforeToolCallHandler } from "./hook.js";
import type { HumanLinkSdkClient } from "./sdk-client.js";
import type { SdkAuthResult } from "./types.js";

function createMockSdkClient(result: SdkAuthResult): HumanLinkSdkClient {
  return {
    requestAndWaitForAuth: vi.fn().mockResolvedValue(result),
    requestChallenge: vi.fn(),
    pollStatus: vi.fn(),
    checkHealth: vi.fn(),
  } as unknown as HumanLinkSdkClient;
}

const logger = { info: vi.fn(), warn: vi.fn() };

const defaultConfig = {
  fallback: "deny" as const,
  timeoutSeconds: 30,
};

const ctx = {
  agentId: "agent-1",
  sessionKey: "sess-key",
  sessionId: "sess-1",
  toolName: "bash",
};

describe("createBeforeToolCallHandler", () => {
  describe("risk gating", () => {
    it("allows low-risk tools without calling SDK", async () => {
      const sdk = createMockSdkClient({ outcome: "approved", challengeId: "ch-1" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      const result = await handler(
        { toolName: "read", params: { file: "foo.ts" } },
        { ...ctx, toolName: "read" },
      );

      expect(result).toBeUndefined();
      expect(sdk.requestAndWaitForAuth).not.toHaveBeenCalled();
    });

    it("calls SDK for high-risk tools", async () => {
      const sdk = createMockSdkClient({ outcome: "approved", challengeId: "ch-1" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      await handler(
        { toolName: "bash", params: { command: "rm -rf /" } },
        ctx,
      );

      expect(sdk.requestAndWaitForAuth).toHaveBeenCalledWith(
        expect.objectContaining({
          tool: "bash",
          risk_level: "high",
        }),
      );
    });
  });

  describe("approved", () => {
    it("returns undefined (allow) when SDK approves", async () => {
      const sdk = createMockSdkClient({ outcome: "approved", challengeId: "ch-1" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      const result = await handler(
        { toolName: "bash", params: { command: "rm -rf /" } },
        ctx,
      );

      expect(result).toBeUndefined();
    });

    it("records audit on approval", async () => {
      vi.clearAllMocks();
      const sdk = createMockSdkClient({ outcome: "approved", challengeId: "ch-1" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      await handler({ toolName: "bash", params: { command: "rm -rf /" } }, ctx);

      expect(logger.info).toHaveBeenCalledWith(expect.stringContaining('"outcome":"approved"'));
    });
  });

  describe("denied", () => {
    it("returns block when SDK denies", async () => {
      const sdk = createMockSdkClient({ outcome: "denied", challengeId: "ch-2" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      const result = await handler(
        { toolName: "bash", params: { command: "rm -rf /" } },
        ctx,
      );

      expect(result).toEqual({
        block: true,
        blockReason: "HumanLink: biometric authorization denied by user",
      });
    });
  });

  describe("timeout", () => {
    it("blocks with fallback=deny", async () => {
      const sdk = createMockSdkClient({ outcome: "timeout", challengeId: "ch-3" });
      const handler = createBeforeToolCallHandler(
        sdk,
        { ...defaultConfig, fallback: "deny" },
        logger,
      );

      const result = await handler(
        { toolName: "bash", params: { command: "rm -rf /" } },
        ctx,
      );

      expect(result).toEqual({
        block: true,
        blockReason: expect.stringContaining("fallback: deny"),
      });
    });

    it("allows with fallback=allow", async () => {
      const sdk = createMockSdkClient({ outcome: "timeout" });
      const handler = createBeforeToolCallHandler(
        sdk,
        { ...defaultConfig, fallback: "allow" },
        logger,
      );

      const result = await handler(
        { toolName: "bash", params: { command: "rm -rf /" } },
        ctx,
      );

      expect(result).toBeUndefined();
    });

    it("returns requireApproval with fallback=ui", async () => {
      const sdk = createMockSdkClient({ outcome: "timeout" });
      const handler = createBeforeToolCallHandler(
        sdk,
        { ...defaultConfig, fallback: "ui" },
        logger,
      );

      const result = await handler(
        { toolName: "bash", params: { command: "rm -rf /" } },
        ctx,
      );

      expect(result).toEqual({
        requireApproval: expect.objectContaining({
          title: "HumanLink Unavailable",
          severity: "warning",
          timeoutBehavior: "deny",
        }),
      });
    });
  });

  describe("error", () => {
    it("blocks with fallback=deny on SDK error", async () => {
      const sdk = createMockSdkClient({ outcome: "error", message: "ECONNREFUSED" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      const result = await handler(
        { toolName: "bash", params: { command: "rm -rf /" } },
        ctx,
      );

      expect(result).toEqual({
        block: true,
        blockReason: expect.stringContaining("ECONNREFUSED"),
      });
    });

    it("records audit with error message", async () => {
      vi.clearAllMocks();
      const sdk = createMockSdkClient({ outcome: "error", message: "SDK down" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      await handler({ toolName: "bash", params: { command: "rm -rf /" } }, ctx);

      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('"outcome":"error"'));
    });
  });

  describe("medium-risk tools", () => {
    it("calls SDK for medium-risk bash commands", async () => {
      const sdk = createMockSdkClient({ outcome: "approved", challengeId: "ch-5" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      await handler({ toolName: "bash", params: { command: "ls -la" } }, ctx);

      expect(sdk.requestAndWaitForAuth).toHaveBeenCalledWith(
        expect.objectContaining({ risk_level: "medium" }),
      );
    });
  });

  describe("display summary", () => {
    it("formats bash command summary", async () => {
      const sdk = createMockSdkClient({ outcome: "approved", challengeId: "ch-6" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      await handler({ toolName: "bash", params: { command: "echo hello" } }, ctx);

      expect(sdk.requestAndWaitForAuth).toHaveBeenCalledWith(
        expect.objectContaining({ display_summary: "bash: echo hello" }),
      );
    });

    it("formats file_write summary with path", async () => {
      const sdk = createMockSdkClient({ outcome: "approved", challengeId: "ch-7" });
      const handler = createBeforeToolCallHandler(sdk, defaultConfig, logger);

      await handler(
        { toolName: "file_write", params: { file_path: "/etc/hosts" } },
        { ...ctx, toolName: "file_write" },
      );

      expect(sdk.requestAndWaitForAuth).toHaveBeenCalledWith(
        expect.objectContaining({ display_summary: "file_write: /etc/hosts" }),
      );
    });
  });
});
