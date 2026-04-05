// Risk assessment for tool calls — determines whether a tool invocation
// requires HumanLink biometric authorization.

import type { HumanLinkRiskPolicyConfig, RiskAssessment } from "./types.js";
import { DEFAULTS } from "./types.js";

// ---------------------------------------------------------------------------
// Generic semantic rules — amount threshold is the sole criterion
// ---------------------------------------------------------------------------

function checkSemanticRules(
  _toolName: string,
  params: Record<string, unknown>,
  rules?: HumanLinkRiskPolicyConfig["semanticRules"],
): RiskAssessment | undefined {
  const amountThreshold = rules?.amountThresholdCents ?? DEFAULTS.riskPolicy.semanticRules.amountThresholdCents;
  const amountFields = rules?.amountFields ?? DEFAULTS.riskPolicy.semanticRules.amountFields;

  // Only criterion: does any monetary param exceed the threshold?
  const amount = extractAmount(params, amountFields);
  if (amount !== undefined && amount > amountThreshold) {
    return { level: "high", reason: `amount ${amount} exceeds threshold ${amountThreshold}` };
  }

  return undefined;
}

function extractAmount(params: Record<string, unknown>, fields: readonly string[]): number | undefined {
  for (const field of fields) {
    const val = params[field];
    if (typeof val === "number") return val;
  }
  return undefined;
}

export function assessRisk(
  toolName: string,
  params: Record<string, unknown>,
  policy?: HumanLinkRiskPolicyConfig,
): RiskAssessment {
  const autoApprove = policy?.autoApproveTools ?? DEFAULTS.riskPolicy.autoApproveTools;
  const highRiskTools = policy?.highRiskTools ?? DEFAULTS.riskPolicy.highRiskTools;

  // 1. Auto-approve list — skip HumanLink entirely
  if (matchesToolPattern(toolName, autoApprove)) {
    return { level: "none", reason: "tool in autoApproveTools list" };
  }

  // 2. Explicit high-risk tools — always high
  if (matchesToolPattern(toolName, highRiskTools)) {
    return { level: "high", reason: `tool "${toolName}" in highRiskTools list` };
  }

  // 3. Amount threshold — the sole semantic criterion
  const semanticResult = checkSemanticRules(toolName, params, policy?.semanticRules);
  if (semanticResult) {
    return semanticResult;
  }

  // 4. Everything else — low risk, no auth required
  return { level: "low", reason: "tool not in highRiskTools or autoApproveTools" };
}

// ---------------------------------------------------------------------------
// Pattern matching (supports wildcards for MCP tool names like stripe__create_*)
// ---------------------------------------------------------------------------

function matchesToolPattern(toolName: string, patterns: string[]): boolean {
  return patterns.some((pattern) => {
    if (!pattern.includes("*")) {
      return pattern === toolName;
    }
    const re = new RegExp(
      "^" +
        pattern
          .replace(/[.+^${}()|[\]\\]/g, "\\$&")
          .replace(/\*/g, ".*") +
        "$",
    );
    return re.test(toolName);
  });
}

