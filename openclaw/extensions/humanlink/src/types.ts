// HumanLink plugin types — core type definitions for the OpenClaw HumanLink integration.

// ---------------------------------------------------------------------------
// Plugin configuration
// ---------------------------------------------------------------------------

export type HumanLinkFallback = "deny" | "ui" | "allow";

export type SemanticRulesConfig = {
  /** Amount threshold in smallest currency unit (e.g. cents) — exceeding → high risk */
  amountThresholdCents?: number;
  /** Parameter field names that represent monetary amounts */
  amountFields?: string[];
};

export type HumanLinkRiskPolicyConfig = {
  semanticRules?: SemanticRulesConfig;
  highRiskTools?: string[];
  autoApproveTools?: string[];
  highRiskPathPatterns?: string[];
};

export type HumanLinkPluginConfig = {
  sdkUrl?: string;
  fallback?: HumanLinkFallback;
  timeoutSeconds?: number;
  riskPolicy?: HumanLinkRiskPolicyConfig;
};

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

export const DEFAULTS = {
  sdkUrl: "http://127.0.0.1:8765",
  fallback: "deny" as HumanLinkFallback,
  timeoutSeconds: 30,
  pollIntervalMs: 500,
  riskPolicy: {
    semanticRules: {
      amountThresholdCents: 10000, // $100
      amountFields: ["amount", "total", "unit_amount", "amount_due"],
    },
    highRiskTools: ["exec", "bash", "file_write"],
    autoApproveTools: ["read", "search", "glob"],
    highRiskPathPatterns: ["~/.ssh/*", "/etc/*", ".env*"],
  },
} as const;

// ---------------------------------------------------------------------------
// HumanLink SDK API types (localhost:8765)
// ---------------------------------------------------------------------------

export type HumanLinkChallengeRequest = {
  tool: string;
  params: Record<string, unknown>;
  risk_level: "high" | "medium" | "low";
  display_summary?: string;
  session_id?: string;
  agent_id?: string;
};

export type HumanLinkChallengeResponse = {
  challenge_id: string;
  status: "pending" | "approved" | "denied" | "expired";
};

export type HumanLinkStatusResponse = {
  challenge_id: string;
  status: "pending" | "approved" | "denied" | "expired";
  assertion?: Record<string, unknown>;
  device_did?: string;
};

// ---------------------------------------------------------------------------
// SDK client result (never throws — always returns a typed outcome)
// ---------------------------------------------------------------------------

export type SdkAuthResult =
  | { outcome: "approved"; challengeId: string; deviceDid?: string }
  | { outcome: "denied"; challengeId: string }
  | { outcome: "timeout"; challengeId?: string }
  | { outcome: "error"; message: string };

// ---------------------------------------------------------------------------
// Risk assessment
// ---------------------------------------------------------------------------

export type RiskLevel = "high" | "medium" | "low" | "none";

export type RiskAssessment = {
  level: RiskLevel;
  reason: string;
};

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

export type HumanLinkAuditEntry = {
  timestamp: string;
  toolName: string;
  params: Record<string, unknown>;
  riskLevel: string;
  challengeId?: string;
  outcome: "approved" | "denied" | "timeout" | "error" | "skipped";
  errorMessage?: string;
  agentId?: string;
  sessionId?: string;
};
