// HTTP client for the HumanLink SDK daemon running on localhost.
// All errors are caught internally — callers always receive a typed SdkAuthResult.

import type {
  HumanLinkChallengeRequest,
  HumanLinkChallengeResponse,
  HumanLinkStatusResponse,
  SdkAuthResult,
} from "./types.js";
import { DEFAULTS } from "./types.js";

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

export type HumanLinkSdkClientDeps = {
  fetch: FetchFn;
};

export class HumanLinkSdkClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly pollIntervalMs: number;
  private readonly fetchFn: FetchFn;

  constructor(
    deps: HumanLinkSdkClientDeps,
    opts?: { sdkUrl?: string; timeoutSeconds?: number; pollIntervalMs?: number },
  ) {
    this.baseUrl = (opts?.sdkUrl ?? DEFAULTS.sdkUrl).replace(/\/$/, "");
    this.timeoutMs = (opts?.timeoutSeconds ?? DEFAULTS.timeoutSeconds) * 1000;
    this.pollIntervalMs = opts?.pollIntervalMs ?? DEFAULTS.pollIntervalMs;
    this.fetchFn = deps.fetch;
  }

  // ---------------------------------------------------------------------------
  // High-level: request challenge + poll until resolved or timeout
  // ---------------------------------------------------------------------------

  async requestAndWaitForAuth(request: HumanLinkChallengeRequest): Promise<SdkAuthResult> {
    // Step 1: POST /auth/challenge
    const challengeResult = await this.requestChallenge(request);
    if (!challengeResult.ok) {
      return { outcome: "error", message: challengeResult.error };
    }

    const { challenge_id, status } = challengeResult.data;

    // Immediate resolution (SDK may resolve inline)
    if (status === "approved") {
      return { outcome: "approved", challengeId: challenge_id };
    }
    if (status === "denied" || status === "expired") {
      return { outcome: "denied", challengeId: challenge_id };
    }

    // Step 2: poll /auth/status until resolved
    return this.pollUntilResolved(challenge_id);
  }

  // ---------------------------------------------------------------------------
  // Low-level API calls
  // ---------------------------------------------------------------------------

  async requestChallenge(
    request: HumanLinkChallengeRequest,
  ): Promise<{ ok: true; data: HumanLinkChallengeResponse } | { ok: false; error: string }> {
    try {
      const resp = await this.fetchFn(`${this.baseUrl}/auth/challenge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        return { ok: false, error: `SDK returned ${resp.status}: ${body}` };
      }

      const data = (await resp.json()) as HumanLinkChallengeResponse;
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: `SDK unreachable: ${String(err)}` };
    }
  }

  async pollStatus(
    challengeId: string,
  ): Promise<{ ok: true; data: HumanLinkStatusResponse } | { ok: false; error: string }> {
    try {
      const resp = await this.fetchFn(
        `${this.baseUrl}/auth/status?challenge_id=${encodeURIComponent(challengeId)}`,
      );

      if (!resp.ok) {
        const body = await resp.text().catch(() => "");
        return { ok: false, error: `SDK returned ${resp.status}: ${body}` };
      }

      const data = (await resp.json()) as HumanLinkStatusResponse;
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: `SDK unreachable: ${String(err)}` };
    }
  }

  async checkHealth(): Promise<boolean> {
    try {
      const resp = await this.fetchFn(`${this.baseUrl}/device/did`);
      return resp.ok;
    } catch {
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Polling loop
  // ---------------------------------------------------------------------------

  private async pollUntilResolved(challengeId: string): Promise<SdkAuthResult> {
    const deadline = Date.now() + this.timeoutMs;

    while (Date.now() < deadline) {
      const result = await this.pollStatus(challengeId);

      if (!result.ok) {
        return { outcome: "error", message: result.error };
      }

      const { status, device_did } = result.data;

      if (status === "approved") {
        return { outcome: "approved", challengeId, deviceDid: device_did };
      }
      if (status === "denied" || status === "expired") {
        return { outcome: "denied", challengeId };
      }

      // Still pending — wait before next poll
      await sleep(this.pollIntervalMs);
    }

    return { outcome: "timeout", challengeId };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
