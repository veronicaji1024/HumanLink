// Audit logging for HumanLink authorization events.
// Outputs structured JSON entries via the plugin logger, compatible with
// the HumanLink audit spec (see protocol/SDK↔AI Gateway.md §audit).

import type { HumanLinkAuditEntry } from "./types.js";

export type AuditLogger = {
  info?: (...args: unknown[]) => void;
  warn?: (...args: unknown[]) => void;
};

export function recordAudit(logger: AuditLogger, entry: HumanLinkAuditEntry): void {
  const line = `humanlink: audit ${JSON.stringify(entry)}`;

  if (entry.outcome === "error") {
    logger.warn?.(line);
  } else {
    logger.info?.(line);
  }
}

export function buildAuditEntry(
  toolName: string,
  params: Record<string, unknown>,
  riskLevel: string,
  outcome: HumanLinkAuditEntry["outcome"],
  extra?: {
    challengeId?: string;
    errorMessage?: string;
    agentId?: string;
    sessionId?: string;
  },
): HumanLinkAuditEntry {
  return {
    timestamp: new Date().toISOString(),
    toolName,
    params,
    riskLevel,
    outcome,
    challengeId: extra?.challengeId,
    errorMessage: extra?.errorMessage,
    agentId: extra?.agentId,
    sessionId: extra?.sessionId,
  };
}
