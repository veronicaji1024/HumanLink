# HumanLink — 全文提取

---

## humanlink-demo.html

HumanLink
Demo | Protocol | Docs
U盾 Connected
did:key:z6Mk...7a3f
Try HumanLink live.
Type a command below. Try requesting a high-value Stripe refund to trigger physical authorization.
Welcome to HumanLink Demo. Your AI Agent is connected via OpenClaw gateway with Stripe sandbox.
Try: "Refund $5000 to charge ch_3PzN for Alice"

Device: HumanLink U盾
ESP32 + JM-101 + ATECC608A
Device DID: did:key:z6Mk...7a3f
Sensor: JM-101 Optical 500dpi
Secure Chip: ATECC608A Slot-0
Fingerprints: 1 enrolled (slot-01)
Status: ● Ready

Authorization Request
Audit Log
No authorization events yet. Try a high-value refund.

---

## humanlink-landing.html

HumanLink
导航：Problem | How it Works | Demo | Try Demo →
Local Agent | Cloud Platform | Enterprise

Cryptographic proof of human presence, for every critical action.
MCP defines how agents call tools.
HumanLink defines how agents prove a human said yes.

▶ Watch Demo | See How →

### The Problem
Agent actions today leave no verifiable human trail.

🤖 Agent autonomy without accountability.
Agents transfer funds, delete files, send emails — all on your behalf.
But when things go wrong, there's no proof you ever said yes.

📋 Platform logs are self-serving.
Operation logs are written by the platform itself. Users can't independently verify them.
Regulators can't audit them. Courts won't trust them.

🔓 Software confirmations are forgeable.
UI clicks, session tokens, checkbox confirmations — all software artifacts that can be spoofed, replayed, or fabricated after the fact.

⚖️ Legal disputes are unresolvable.
"I never authorized that transfer." Without cryptographic proof of physical human presence, there's no way to settle the dispute.

### Before & After
From "trust me" logs to cryptographic proof.

**Without HumanLink:**
- Software-only authorization
- Platform-generated logs only
- UI clicks as "proof" of consent
- No biometric presence verification
- Disputes become he-said-she-said
- Agents can be hijacked silently

**With HumanLink:**
- Cryptographic human proof
- Hardware-signed assertion per action
- Physical biometric confirmation
- Operation-bound, non-reusable proof
- Independently verifiable by any party
- On-chain audit trail (optional)

### How It Works
One press. One assertion. One unforgeable record.

**01 — Agent triggers a high-risk action.**
Your AI agent attempts a sensitive operation — a $5,000 Stripe refund, deleting critical files, or sending funds.
The local AI Gateway (OpenClaw) intercepts it based on policy rules.

**02 — HumanLink generates a cryptographic challenge.**
A one-time challenge is created — binding the exact operation parameters, your device DID, a unique nonce, and a 30-second window.
The agent never sees or touches this challenge.

**03 — You press your fingerprint. Done.**
Your HumanLink device verifies your biometric, signs with a hardware private key that never leaves the secure chip,
and produces a HumanPresenceAssertion — verifiable by anyone, forgeable by no one.

### Live Demo
Agent requests a $5,000 Stripe refund.
Watch how OpenClaw intercepts the high-risk operation and HumanLink secures it with physical human authorization.

```
You:        Refund $5,000 to charge ch_3PzN for customer Alice
Agent    →  Calling stripe.create_refund(ch_3PzN, 5000, USD)
OpenClaw →  ⚠ Policy: refund $5,000 > threshold $500
OpenClaw →  Requires human authorization via HumanLink
HumanLink → Challenge generated: action=refund amount=$5,000
HumanLink → Waiting for fingerprint on device did:key:z6Mk...7a3f
HumanLink → ✓ Biometric match (score: 188)
HumanLink → ✓ ECDSA-P256 signature verified
HumanLink → ✓ Assertion valid (10/10 checks passed)
OpenClaw →  Authorization confirmed. Executing refund...
Stripe   →  ✓ Refund re_1Px7... created. $5,000.00 returned.
```

Assertion ID: urn:uuid:550e8400-e29b-41d4-a716-446655440000
Audit record: Written to ~/.humanlink/audit.log

Ready to try it?
Plug in the HumanLink device, launch the local demo, and experience cryptographic human authorization in action.
Launch Live Demo →

HumanLink Protocol v0.3 · Built for the Agent Era
GitHub · Docs · Protocol Spec
