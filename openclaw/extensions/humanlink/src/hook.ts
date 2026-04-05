// Core before_tool_call hook implementation for HumanLink biometric authorization.
// Orchestrates: risk assessment → SDK challenge → audit logging → block/allow decision.

import type { HumanLinkSdkClient } from "./sdk-client.js";
import type { AuditLogger } from "./audit.js";
import { buildAuditEntry, recordAudit } from "./audit.js";
import { assessRisk } from "./risk-policy.js";
import type {
  HumanLinkFallback,
  HumanLinkRiskPolicyConfig,
  SdkAuthResult,
} from "./types.js";

// Match the OpenClaw hook handler signature without importing core types directly.
type BeforeToolCallEvent = {
  toolName: string;
  params: Record<string, unknown>;
  runId?: string;
  toolCallId?: string;
};

type BeforeToolCallContext = {
  agentId?: string;
  sessionKey?: string;
  sessionId?: string;
  runId?: string;
  toolName: string;
  toolCallId?: string;
};

type BeforeToolCallResult = {
  params?: Record<string, unknown>;
  block?: boolean;
  blockReason?: string;
  requireApproval?: {
    title: string;
    description: string;
    severity?: "info" | "warning" | "critical";
    timeoutMs?: number;
    timeoutBehavior?: "allow" | "deny";
  };
};

export type HookConfig = {
  fallback: HumanLinkFallback;
  riskPolicy?: HumanLinkRiskPolicyConfig;
  timeoutSeconds: number;
};

export function createBeforeToolCallHandler(
  sdkClient: HumanLinkSdkClient,
  config: HookConfig,
  logger: AuditLogger,
): (
  event: BeforeToolCallEvent,
  ctx: BeforeToolCallContext,
) => Promise<BeforeToolCallResult | void> {
  return async (event, ctx) => {
    const { toolName, params } = event;

    // 1. Risk assessment
    const risk = assessRisk(toolName, params, config.riskPolicy);

    if (risk.level !== "high") {
      return undefined; // only high risk triggers biometric auth
    }

    // 2. Request biometric authorization from HumanLink SDK
    const challengeRequest = {
      tool: toolName,
      params,
      risk_level: risk.level as "high" | "medium",
      display_summary: formatDisplaySummary(toolName, params),
      session_id: ctx.sessionId,
      agent_id: ctx.agentId,
    };

    let result: SdkAuthResult;
    try {
      result = await sdkClient.requestAndWaitForAuth(challengeRequest);
    } catch (err) {
      // Defensive: SDK client should never throw, but guard anyway
      result = { outcome: "error", message: String(err) };
    }

    // 3. Handle outcome
    switch (result.outcome) {
      case "approved": {
        recordAudit(
          logger,
          buildAuditEntry(toolName, params, risk.level, "approved", {
            challengeId: result.challengeId,
            agentId: ctx.agentId,
            sessionId: ctx.sessionId,
          }),
        );
        return undefined; // allow
      }

      case "denied": {
        recordAudit(
          logger,
          buildAuditEntry(toolName, params, risk.level, "denied", {
            challengeId: result.challengeId,
            agentId: ctx.agentId,
            sessionId: ctx.sessionId,
          }),
        );
        return {
          block: true,
          blockReason: "HumanLink: biometric authorization denied by user",
        };
      }

      case "timeout": {
        recordAudit(
          logger,
          buildAuditEntry(toolName, params, risk.level, "timeout", {
            challengeId: result.challengeId,
            agentId: ctx.agentId,
            sessionId: ctx.sessionId,
          }),
        );
        return applyFallback(config.fallback, "authorization timed out", config.timeoutSeconds);
      }

      case "error": {
        recordAudit(
          logger,
          buildAuditEntry(toolName, params, risk.level, "error", {
            errorMessage: result.message,
            agentId: ctx.agentId,
            sessionId: ctx.sessionId,
          }),
        );
        return applyFallback(config.fallback, result.message, config.timeoutSeconds);
      }
    }
  };
}

// ---------------------------------------------------------------------------
// Fallback strategy
// ---------------------------------------------------------------------------

function applyFallback(
  fallback: HumanLinkFallback,
  reason: string,
  timeoutSeconds: number,
): BeforeToolCallResult | undefined {
  switch (fallback) {
    case "deny":
      return {
        block: true,
        blockReason: `HumanLink: ${reason} (fallback: deny)`,
      };

    case "allow":
      return undefined;

    case "ui":
      return {
        requireApproval: {
          title: "HumanLink Unavailable",
          description: `HumanLink biometric auth failed: ${reason}. Falling back to UI approval.`,
          severity: "warning",
          timeoutMs: timeoutSeconds * 1000,
          timeoutBehavior: "deny",
        },
      };
  }
}

// ---------------------------------------------------------------------------
// Display summary formatting
// ---------------------------------------------------------------------------

function formatDisplaySummary(toolName: string, params: Record<string, unknown>): string {
  if (toolName === "exec" || toolName === "bash") {
    const cmd = (params.command ?? params.cmd ?? params.script ?? "") as string;
    return `${toolName}: ${cmd.slice(0, 200)}`;
  }

  if (toolName === "file_write") {
    const path = (params.file_path ?? params.path ?? params.filePath ?? "") as string;
    return `file_write: ${path}`;
  }

  return `${toolName}: ${JSON.stringify(params).slice(0, 200)}`;
}
