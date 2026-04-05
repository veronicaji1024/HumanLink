# HumanLink Landing Page v2 — 全文提取

---

## Nav (EN)

HumanLink
Problem | How It Works | Before and After | Try Demo →

## Nav (中文)

HumanLink
问题 | 工作原理 | 前后对比 | 体验 Demo →

---

## Hero (EN)

Cryptographic proof of human presence, for every critical action.

MCP defines how agents call tools.
HumanLink defines how agents prove a human said yes.

▶ Watch Demo | See How →

## Hero (中文)

每一次关键操作，都要你亲手确认。

MCP 定义了 Agent 如何调用工具。
HumanLink 定义了 Agent 如何证明——是你本人说了"同意"。

▶ 观看 Demo | 了解原理 →

---

## The Problem (EN)

Agent actions today leave no verifiable human trail.

### 1 — Agent autonomy without accountability.
Agents transfer funds, delete files, send emails — all on your behalf. But when things go wrong, there's no proof you ever said yes.

### 2 — Platform logs are self-serving.
Operation logs are written by the platform itself. Users can't independently verify them. Regulators can't audit them. Courts won't trust them.

### 3 — Software confirmations are forgeable.
UI clicks, session tokens, checkbox confirmations — all software artifacts that can be spoofed, replayed, or fabricated after the fact.

### 4 — Legal disputes are unresolvable.
"I never authorized that transfer." Without cryptographic proof of physical human presence, there's no way to settle the dispute.

## 问题 (中文)

Agent 替你做的每一件事，都没有留下"是你本人同意的"证据。

### 1 — Agent 自主行动，无人为此负责。
Agent 替你转账、收钱，一切都以你的名义进行。但出了问题，没有任何证据能证明你在那一刻作为真实的人类亲自许可过。

### 2 — 平台日志，只为平台自己服务。
操作日志是平台自己写的——用户查不了，监管审不了，法庭也不认。

### 3 — 软件层面的"确认"，随时可以伪造。
点了按钮、勾了同意框——这些全是软件生成的记录，都能被篡改、复制，甚至事后捏造。

### 4 — 出了纠纷，谁也说不清。
"我从来没同意过那笔转账。"——没有你亲手按下的物理证据，这种纠纷永远扯不清。

---

## How It Works (EN)

One press. One assertion. One unforgeable record.

**01 — Agent triggers a high-risk action.**
Your AI agent attempts a sensitive operation — a $5,000 Stripe refund, deleting critical files, or sending funds. The local AI Gateway (OpenClaw) intercepts it based on policy rules.

**02 — HumanLink generates a cryptographic challenge.**
A one-time challenge is created — binding the exact operation parameters, your device DID, a unique nonce, and a 30-second window. The agent never sees or touches this challenge.

**03 — You press your fingerprint. Done.**
Your HumanLink device verifies your biometric, signs with a hardware private key that never leaves the secure chip, and produces a HumanPresenceAssertion — verifiable by anyone, forgeable by no one.

## 工作原理 (中文)

一次按压。一份证明。谁都改不了，谁也造不了假。

**01 — Agent 发起一笔高风险支付。**
你的 AI Agent 要执行一笔敏感操作——比如 $5,000 的退款或转账。AI 网关（OpenClaw）自动识别风险，把操作拦下来。

**02 — HumanLink 生成一道验证。**
系统自动锁定这笔操作的所有细节——金额、收款方、时间，打包成一道只能用一次、30 秒内过期的验证请求。Agent 全程碰不到。

**03 — 你按下指纹，搞定。**
HumanLink 设备确认是你本人，用锁在芯片里、永远取不出来的密钥给这笔操作签字——生成一份防伪授权记录，谁都能查，谁也造不了假。

---

## Before & After (EN)

From "trust me" logs to cryptographic proof.

**Without HumanLink:**
- Software-only authorization
- Platform-generated logs only
- UI clicks as "proof" of consent
- No biometric presence verification
- Disputes become he-said-she-said
- Agents can be hijacked silently

**With HumanLink:**
- Hardware-signed assertion per action
- Physical biometric confirmation
- Operation-bound, non-reusable proof
- Independently verifiable by any party
- On-chain audit trail

## 前后对比 (中文)

从平台说了算的日志，到谁都能验的防伪证明。

**没有 HumanLink：**
- 授权全靠软件
- 日志是平台自己写的
- 点个按钮就算"同意"
- 不验证操作时是否有人在场
- 出了事各执一词
- Agent 被劫持了你都不知道

**使用 HumanLink：**
- 必须本人指纹确认才能执行
- 每笔操作都有硬件签发的防伪授权记录
- 一次授权只对一笔操作有效，用完即废
- 任何第三方都能独立验证
- 全程留痕，链上可查

---

## Live Demo (EN)

Agent requests a $5,000 Stripe refund.

Watch how OpenClaw intercepts the high-risk operation and HumanLink secures it with physical human authorization.

**User:** Refund $5,000 to charge ch_3PzN for customer Alice
**Agent:** Calling stripe.create_refund(ch_3PzN, 5000, USD)...
**OpenClaw:** High-risk operation intercepted. Refund $5,000 exceeds $500 threshold. Requires physical human authorization via HumanLink.
**HumanLink:** Challenge generated. Awaiting fingerprint on device. Press to authorize...
**HumanLink:** ✓ Biometric match (score: 188) / ✓ ECDSA-P256 signature verified / ✓ Assertion valid — 10/10 checks passed
**Stripe:** Refund re_1Px7... created. $5,000.00 returned to customer Alice.
Assertion ID: urn:uuid:550e8400-e29b-41d4... / Audit record written to ~/.humanlink/audit.log

## 实时 Demo (中文)

Agent 请求一笔 $5,000 的 Stripe 退款。

看看 AI 网关怎么拦截这笔高风险操作，HumanLink 又是怎么用一次指纹按压完成授权的。

**用户：** 为客户 Alice 退款 $5,000，对应收费 ch_3PzN
**Agent：** 正在调用 stripe.create_refund(ch_3PzN, 5000, USD)...
**OpenClaw：** 高风险操作已拦截。退款 $5,000 超过 $500 阈值。需要通过 HumanLink 进行人类授权。
**HumanLink：** 验证已生成。等待设备上的指纹确认。请按压以授权...
**HumanLink：** ✓ 指纹匹配通过 / ✓ 硬件签名验证通过 / ✓ 授权有效——10/10 项检查全部通过
**Stripe：** 退款 re_1Px7... 已创建。已向客户 Alice 退还 $5,000.00。
审计记录已写入，链上可查。

---

## CTA (EN)

Ready to try it?
Plug in the HumanLink device, launch the local demo, and experience cryptographic human authorization in action.
Launch Live Demo →

## CTA (中文)

准备好体验了吗？
插入 HumanLink，亲手按下那一下——让 Agent 再也不能替你做主。
启动 Demo →

---

## Footer (EN)

HumanLink Protocol v0.3 · Built for the Agent Era
GitHub · Docs · Protocol Spec

## Footer (中文)

HumanLink Protocol v0.3 · 为 Agent 时代而生
GitHub · 文档 · 协议规范
