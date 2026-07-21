# Vaulter: Master Document

## 1. What Vaulter is

Vaulter helps a founder or junior builder turn a product idea into a **Build Contract** before they start coding with an AI assistant.

It is built for people who can describe what they want to make, but do not yet know the technical questions that determine whether the product will be safe, affordable, and maintainable at launch.

Vaulter does not try to write an entire application. It does something earlier and more fundamental: it asks a small number of plain-English questions, identifies the architectural consequences of the answers, and produces rules that a human developer or coding agent must keep true while building.

The central promise is:

> Before you build quickly, understand what must not break.

## 2. The problem it solves

AI coding tools make it possible to create software quickly. They do not automatically ensure that the resulting software has considered:

- who can access another person's data;
- how money, refunds, and duplicate payment events behave;
- who can trigger an expensive AI call;
- what happens when public traffic is abusive;
- where personal data is stored, logged, and deleted;
- which decisions become costly to change after users arrive.

These concerns are often invisible to a non-technical founder until the application has real users, real data, or real costs. By that point, fixing them can be slow and risky.

Vaulter makes those concerns visible before implementation begins. It acts like an early CTO conversation: it translates product choices into engineering constraints and gives the builder a document to follow.

## 3. Who it is for

### Primary user: the non-technical founder

The founder has an idea, understands the user problem, and may use an AI coding tool or hire a junior builder. They need help asking the questions they do not know to ask.

Vaulter should teach without overwhelming them. It uses product language such as "Can strangers use this?" rather than requiring the founder to understand rate limiting, database authorization, or webhook idempotency in advance.

### Secondary user: the junior engineer or AI coding agent

The builder needs a concise source of truth. Instead of receiving a vague instruction such as "build a paid app with AI," they receive explicit constraints, decisions, checks, and an implementation order.

## 4. The current Vaulter experience

The current MVP is a split-screen Next.js application.

On the left, the founder describes their idea and answers five questions. On the right, Vaulter progressively displays the constraints and implementation signals that the answers unlock.

The five questions are deliberately simple:

1. **Does money move through the product?**
   - Determines whether payment events, refunds, entitlements, and financial history need safeguards.
2. **Can people see or edit things that other people created?**
   - Determines whether account ownership and data isolation need safeguards.
3. **What can a stranger without an account do?**
   - Determines the public attack surface and abuse controls.
4. **Does the product call an AI model, and who pays?**
   - Determines whether AI spend, API-key exposure, and untrusted model output need safeguards.
5. **What data would be harmful to expose, and where are users located?**
   - Determines privacy, retention, deletion, and logging safeguards.

Each answer contributes one or more **invariants**: rules that must remain true regardless of how the application evolves.

## 5. The canonical rubric

Vaulter's core intellectual asset is its rubric: the mapping from plain-English answers to the risks, decisions, and invariants they imply.

For example, if a founder says that users pay for access, Vaulter adds payment-related invariants such as:

- A duplicate payment notification must not create two entitlement periods.
- Financial changes need an append-only history.
- Refunds and chargebacks must revoke access promptly.

If the founder says they pay for AI calls, Vaulter adds AI-cost safeguards such as:

- Check an account's remaining budget before making a provider call.
- Never expose the provider API key in the browser, logs, or errors.
- Treat model output as untrusted before it reaches a database, browser, shell, or tool.

The rubric is more important than any individual model prompt. A model can write prose; Vaulter's value is knowing which product answers should create which constraints.

## 6. What a Build Contract contains

The main generated artifact is the **Build Contract**. It currently contains the following sections.

### Architecture Overview

A short, founder-readable summary of the product's major risks and the necessary safeguards. It names only real technologies that Vaulter has selected, such as Stripe or PostgreSQL. Other ideas are described as capabilities in lowercase prose, such as a per-account AI spend cap.

### Invariants

Non-negotiable rules expressed as `ALWAYS` or `NEVER` statements.

An invariant is not a feature request. It is a rule the implementation must preserve. For example:

> NEVER: A request authenticated as account A returns a row owned by account B.

### Expensive-to-Reverse Decisions

Decisions that become difficult or dangerous to change after launch: payment policy, ownership model, public access, AI spend policy, and personal-data lifecycle.

Each decision includes a recommendation and an explanation of why changing it later is hard.

### Explicit Omissions

Important choices Vaulter cannot infer from the initial answers. These are intentionally visible rather than silently guessed. Examples include pricing, an exact retention period, or the first set of paid features.

### Acceptance Tests

Plain-English Given/When/Then checks that prove a contract rule holds. They are currently a build-ready checklist, not executable tests.

Adversarial checks are explicitly labelled:

> ADVERSARIAL: the attempt must be rejected.

For example, a payment product should prove that sending the same webhook twice does not grant access twice.

### Build Order

A recommended sequence for implementation. The purpose is to stop a builder from adding expensive or public features before ownership, authorization, and cost controls are in place.

### Adversarial Review

A second model pass reviews the first contract as a hostile security reviewer. It adds missing invariants and an acceptance test for every added rule.

This is designed to catch concerns such as a race condition where many concurrent AI requests bypass a spend limit that appears safe in a single-request test.

## 7. The two downloadable artifacts

### `AGENTS.md`

This is the coding-agent handoff. It contains only hard constraints and a positive implementation action for each one.

Example:

```md
- INV-PAY-1: NEVER. A duplicate payment webhook grants two entitlement periods.
  DO: Store the provider event ID and make webhook processing idempotent.
```

The file intentionally avoids rationale paragraphs, product history, and long planning prose. It is meant to be placed in a project and followed by an AI coding agent or developer.

### `acceptance-tests.md`

This is a readable acceptance-test checklist. It documents the conditions that must be proven before launch. A builder can later translate these checks into API, database, or browser tests.

## 8. How generation works

The generation pipeline runs on the server in `app/api/generate/route.ts`.

1. The browser sends the founder's idea, answers, selected technologies/capabilities, and canonical intake invariants.
2. The server validates the payload with Zod and enforces a small request-size limit.
3. The first OpenAI structured-output call creates the main contract under a schema.
4. The server preserves every canonical intake invariant exactly. It rejects an output that omitted one.
5. The server ensures there is at least one adversarial acceptance test.
6. The second OpenAI structured-output call acts as the red team.
7. Every red-team invariant must include a linked acceptance test using `invariant_id`. The server adds a fallback adversarial test if a response omits one.
8. The server combines the first-pass and red-team tests, then streams the final Build Contract and downloadable files back to the browser.

The UI displays phase updates: analyzing, assembling, red team, streaming, and ready.

## 9. Technologies versus capabilities

Vaulter separates two different ideas.

### Named technologies

These are real products or platforms that can be used by a builder, such as:

- Stripe
- PostgreSQL

### Capabilities

These describe work the system must do, but are not package names:

- rate-limit anonymous requests;
- enforce a per-account AI spend cap;
- retain and delete personal data correctly;
- process payment events idempotently.

This distinction matters because a coding agent should not search for a fictional library named "Webhook Ledger" or "Per-Account Spend Meter." Vaulter must describe those as implementation requirements.

## 10. Safety controls in the MVP

The MVP protects its own OpenAI generation endpoint with:

- Zod validation of all incoming fields;
- a 12 KB request-body limit;
- a per-IP limit of three generations per ten minutes;
- one active generation per IP at a time;
- server-only handling of `OPENAI_API_KEY`;
- generic client-visible errors rather than provider error details;
- no-cache and MIME-sniffing response headers.

The current rate limiter is in memory. It is suitable for a single hackathon deployment instance, but not for a horizontally scaled production deployment. A future version should use shared infrastructure for distributed rate limiting and usage accounting.

## 11. Current project structure

```text
app/
  api/generate/route.ts   Server-side validation, OpenAI calls, red-team pass,
                          artifact generation, and streamed response.
  page.tsx                Founder flow, live invariant display, downloads,
                          and streamed Build Contract UI.
  layout.tsx              App metadata and fonts.
  globals.css             Tailwind setup and global styles.
README.md                 Setup and short project overview.
VAULTER_MASTER_DOCUMENT.md
                          This document.
```

## 12. What Vaulter does not yet do

The current MVP does **not** produce a complete technical architecture. It does not yet generate:

- a detailed component or system diagram;
- a data model for the founder's main product objects;
- authentication, roles, and permissions design;
- API contracts or event flows;
- deployment, monitoring, and operational design;
- executable test code;
- persistence, sharing, or ongoing project review.

This is intentional for the current stage. Vaulter currently produces a strong **safety and implementation contract**. It is not yet a full end-to-end solution architecture tool.

## 13. Product direction

The long-term product should operate in three connected layers:

1. **Teach:** ask founders questions they did not know existed, in language they understand.
2. **Decide:** turn answers into scope, trade-offs, invariants, and explicit unresolved decisions.
3. **Stay:** review future product changes against the contract, like an ongoing CTO partner.

For example, if a founder later says, "Users should now collaborate in shared workspaces," Vaulter should identify that the previous single-owner assumption changed. It should ask about roles, invitations, removal, ownership transfer, exports, and new data-isolation rules before the feature is built.

## 14. Recommended next expansion

The next major capability should be a **Technical Blueprint** that sits alongside the Build Contract.

For each idea, it should explain:

- the product's first successful user journey;
- the main entities and who owns them;
- the system components and how they connect;
- key flows such as signup, payment, sharing, upload, or AI generation;
- MVP scope versus explicitly deferred features;
- a phased implementation plan.

The Build Contract answers: **What must not break?**

The Technical Blueprint answers: **What are we building, and how do its parts fit together?**

Together, they would give a founder the practical guidance of an early CTO conversation and give a junior builder or coding agent the context needed to build responsibly.

## 15. Definition of success

Vaulter succeeds when a founder can say:

> I understand the important decisions in my product, I know what I have not decided yet, and I can give a builder a contract that prevents the obvious ways this product could fail.
