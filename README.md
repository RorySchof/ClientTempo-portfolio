# ClientTempo

**Live product:** [https://www.clienttempo.com/](https://www.clienttempo.com/)

**ClientTempo** is a live AI SaaS product for real-estate professionals. It helps agents turn client emails, showing feedback, open-house notes, and property details into structured drafts they can review before sending.

I designed, built, deployed, and operate ClientTempo as the sole developer. This repository is a curated public engineering showcase derived from that work. The live product is the working demonstration. Production source stays private.

| | |
| --- | --- |
| **Website** | [https://www.clienttempo.com/](https://www.clienttempo.com/) |
| **Application** | [https://app.clienttempo.com](https://app.clienttempo.com) |
| **Status** | Live product |

---

## The product

Agents spend a large share of their time rewriting the same kinds of messages and notes. ClientTempo provides dedicated workflows for that work, plus accounts, usage limits, billing, and email intake.

| Workflow | What the agent gets |
| --- | --- |
| **Client Reply** | A structured draft from an incoming client email: summary, coaching insight, action items, and reply text for review. |
| **Showing Notes** | An organized client update from showing feedback, including insights and next steps. |
| **Open House Notes** | A seller-facing report and follow-up content from open-house visitor notes. |
| **Listing Generator** | An MLS-style listing description drafted from property details the agent provides. |
| **RealGPT** | A conversational assistant for real-estate questions that do not fit a single form. |

Some workflows also accept forwarded email. Generated results are drafts for the agent to review. Plans are credit-based: agents can start free, subscribe, or purchase additional usage.

---

## Technology

These are the technologies used by the live product, as documented in [Architecture](docs/architecture.md).

| Area | Technologies |
| --- | --- |
| Application | Next.js (App Router), React, TypeScript and JavaScript, Tailwind CSS |
| Authentication | Clerk |
| Billing | Stripe (Checkout, Billing Portal, webhooks) |
| Data | Upstash Redis |
| AI | OpenAI and other hosted model providers |
| Email | Mailgun |
| Hosting | Vercel |

---

## My role

I am the sole developer responsible for ClientTempo:

- Product design and workflow definition
- Application architecture
- Full-stack implementation
- Authentication, billing, and usage entitlements
- AI and email integrations
- Deployment and ongoing production operation

There is no separate engineering team behind the product.

---

## Frontend examples

The five directories under [`code-examples/frontend/`](code-examples/frontend) are **inspectable, production-derived source examples**. They are not standalone runnable applications. Generic endpoint names are intentional: they are not the production routes, and this repository does not implement those APIs.

| Example | What it demonstrates | Source |
| --- | --- | --- |
| **RealGPT** | Typed conversational UI, asynchronous request handling, timeout and error management, keyboard and input edge cases, Markdown rendering | [`RealGPTClient.tsx`](code-examples/frontend/realgpt/RealGPTClient.tsx), [`RealGPTMarkdown.tsx`](code-examples/frontend/realgpt/RealGPTMarkdown.tsx) |
| **Showing Notes** | Dynamic form state, stable row identities, draft hydration, cancelled load, busy-state coordination | [`ShowingNotesForm.jsx`](code-examples/frontend/showing-notes/ShowingNotesForm.jsx) |
| **Listing Generator** | Asynchronous loading, editing, dirty-state tracking, save and regeneration, clipboard handling | [`ListingDetail.jsx`](code-examples/frontend/listing-generator/ListingDetail.jsx), [`asText.js`](code-examples/frontend/listing-generator/asText.js) |
| **Client Reply** | Defensive generated-text handling, parent/child state coordination, editing, copy, email integration | [`ReplyDetailPage.jsx`](code-examples/frontend/client-reply/ReplyDetailPage.jsx), [`ReplyPreview.jsx`](code-examples/frontend/client-reply/ReplyPreview.jsx) |
| **Open House Notes** | Structured input parsing, validation, generation handling, editable seller reports | [`OpenHouseNotesForm.jsx`](code-examples/frontend/open-house-notes/OpenHouseNotesForm.jsx), [`NoteDetail.jsx`](code-examples/frontend/open-house-notes/NoteDetail.jsx) |

---

## Backend examples

[`examples/backend/`](examples/backend) contains adapted engineering modules, not production handlers. They show retry-safe event processing, a metered request lifecycle, and structured model-output validation. Production secrets, billing rules, persistence internals, and provider calls are omitted. In-memory stores stand in for durable storage.

| Module | What it demonstrates | Source | Tests |
| --- | --- | --- | --- |
| Retry-safe events | Signature check, claim-once processing, release on failure | [`examples/backend/events/`](examples/backend/events) | [`tests/retrySafeEvent.test.ts`](tests/retrySafeEvent.test.ts) |
| Metered request | Authenticate, consume usage, generate, validate, restore on failure | [`examples/backend/metering/`](examples/backend/metering) | [`tests/meteredRequest.test.ts`](tests/meteredRequest.test.ts) |
| Structured output | Recover JSON from untrusted text, normalize, validate | [`examples/backend/output/`](examples/backend/output) | [`tests/structuredDraft.test.ts`](tests/structuredDraft.test.ts) |

To typecheck and run the public backend-example tests:

```bash
npm install
npm run typecheck
npm test
```

These commands run the adapted backend examples in this repository. The production testing work is described in [Testing](docs/testing.md).

---

## Architecture and engineering decisions

The live product is the system these notes describe:

- [Architecture](docs/architecture.md) — stack, service boundaries, authentication, billing, storage, AI, email, and request flow
- [Case study](docs/case-study.md) — engineering problems, decisions, and tradeoffs behind the live product

---

## Testing

ClientTempo is a production SaaS application with automated verification across its core commercial and reliability workflows. Testing covers subscription billing, webhook integrity and retries, credit consumption and recovery, inbound email processing, usage metering, and failure handling. The documented test suites are implemented and passing.

The private repository has two testing environments. Launch branch `v1-launch` uses five local verification scripts containing 73 named checks. Development branch `testing/automated-tests` adds 98 Vitest cases, Redis integration tests, one Playwright signup smoke test, and a GitHub Actions workflow that runs those tests and a production build. The 73 local checks and the 98 Vitest cases are separate suites. The development-branch workflow is development automation. `v1-launch` remains the production launch branch.

This repository’s runnable tests cover the adapted backend examples. The production suites, environment details, and technical boundaries are in [Testing](docs/testing.md).

---

## Disclosure

Production source, prompts, credentials, private integrations, internal schemas, and sensitive business logic are intentionally excluded. See [Disclosure](docs/disclosure.md).

This repository is published for evaluation. It is not an open-source license and does not grant rights to ClientTempo or its private production implementation. See [LICENSE.md](LICENSE.md) and [NOTICE.md](NOTICE.md).
