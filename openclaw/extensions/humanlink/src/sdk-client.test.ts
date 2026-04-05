import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HumanLinkSdkClient } from "./sdk-client.js";

function createMockFetch() {
  return vi.fn() as unknown as ReturnType<typeof vi.fn> &
    ((url: string, init?: RequestInit) => Promise<Response>);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("HumanLinkSdkClient", () => {
  let fetchMock: ReturnType<typeof createMockFetch>;
  let client: HumanLinkSdkClient;

  beforeEach(() => {
    fetchMock = createMockFetch();
    client = new HumanLinkSdkClient(
      { fetch: fetchMock },
      { sdkUrl: "http://127.0.0.1:8765", timeoutSeconds: 2, pollIntervalMs: 50 },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("requestChallenge", () => {
    it("posts challenge and returns data on success", async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-1", status: "pending" }),
      );

      const result = await client.requestChallenge({
        tool: "bash",
        params: { command: "rm -rf /" },
        risk_level: "high",
      });

      expect(result).toEqual({ ok: true, data: { challenge_id: "ch-1", status: "pending" } });
      expect(fetchMock).toHaveBeenCalledWith(
        "http://127.0.0.1:8765/auth/challenge",
        expect.objectContaining({ method: "POST" }),
      );
    });

    it("returns error on non-2xx response", async () => {
      fetchMock.mockResolvedValueOnce(new Response("bad request", { status: 400 }));

      const result = await client.requestChallenge({
        tool: "bash",
        params: {},
        risk_level: "high",
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toContain("400");
      }
    });

    it("returns error on network failure", async () => {
      fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));

      const result = await client.requestChallenge({
        tool: "bash",
        params: {},
        risk_level: "high",
      });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toContain("ECONNREFUSED");
      }
    });
  });

  describe("requestAndWaitForAuth", () => {
    it("returns approved when challenge resolves immediately", async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-1", status: "approved" }),
      );

      const result = await client.requestAndWaitForAuth({
        tool: "bash",
        params: {},
        risk_level: "high",
      });

      expect(result).toEqual({ outcome: "approved", challengeId: "ch-1" });
    });

    it("polls and returns approved when status changes", async () => {
      // Challenge returns pending
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-2", status: "pending" }),
      );
      // First poll: still pending
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-2", status: "pending" }),
      );
      // Second poll: approved
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-2", status: "approved", device_did: "did:key:z6Mk..." }),
      );

      const result = await client.requestAndWaitForAuth({
        tool: "bash",
        params: {},
        risk_level: "high",
      });

      expect(result).toEqual({
        outcome: "approved",
        challengeId: "ch-2",
        deviceDid: "did:key:z6Mk...",
      });
    });

    it("returns denied when user denies", async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-3", status: "pending" }),
      );
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-3", status: "denied" }),
      );

      const result = await client.requestAndWaitForAuth({
        tool: "bash",
        params: {},
        risk_level: "high",
      });

      expect(result).toEqual({ outcome: "denied", challengeId: "ch-3" });
    });

    it("returns timeout when polling exceeds deadline", async () => {
      // Use a very short timeout client
      const shortClient = new HumanLinkSdkClient(
        { fetch: fetchMock },
        { sdkUrl: "http://127.0.0.1:8765", timeoutSeconds: 0.1, pollIntervalMs: 30 },
      );

      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-4", status: "pending" }),
      );
      // Always return pending
      fetchMock.mockResolvedValue(
        jsonResponse({ challenge_id: "ch-4", status: "pending" }),
      );

      const result = await shortClient.requestAndWaitForAuth({
        tool: "bash",
        params: {},
        risk_level: "high",
      });

      expect(result).toEqual({ outcome: "timeout", challengeId: "ch-4" });
    });

    it("returns error when challenge request fails", async () => {
      fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));

      const result = await client.requestAndWaitForAuth({
        tool: "bash",
        params: {},
        risk_level: "high",
      });

      expect(result).toEqual({
        outcome: "error",
        message: expect.stringContaining("ECONNREFUSED"),
      });
    });

    it("returns error when poll fails mid-polling", async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ challenge_id: "ch-5", status: "pending" }),
      );
      fetchMock.mockRejectedValueOnce(new Error("connection reset"));

      const result = await client.requestAndWaitForAuth({
        tool: "bash",
        params: {},
        risk_level: "high",
      });

      expect(result).toEqual({
        outcome: "error",
        message: expect.stringContaining("connection reset"),
      });
    });
  });

  describe("checkHealth", () => {
    it("returns true when SDK is reachable", async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ did: "did:key:z6Mk..." }));
      expect(await client.checkHealth()).toBe(true);
    });

    it("returns false when SDK is unreachable", async () => {
      fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));
      expect(await client.checkHealth()).toBe(false);
    });
  });
});
