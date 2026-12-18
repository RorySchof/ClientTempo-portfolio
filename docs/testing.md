# Testing

This document describes ClientTempo testing accurately. It does not claim that the production application currently has continuous-integration coverage.

## Current production launch branch

The production launch branch does **not** have an automated GitHub Actions test workflow.

On that branch, routine commands are development, production build, start, and lint. There is no `npm test` script on the launch branch, and no GitHub Actions workflow runs tests for production deploys.

Verification for the live product has relied on:

- manual use of the application
- linting and production builds
- targeted local scripts for billing, webhook retries, credit safety, inbound email, and usage recording

Those scripts are development aids. They are not wired to `npm test`, they are not a substitute for a published CI pipeline, and they are not included in this repository.

### What the launch-branch scripts verify

The launch-branch scripts exercise the commercial and reliability paths that matter most in this product. They are described here by area, not by publishing the scripts themselves.

**Billing.** Offline checks cover subscription Checkout, Billing Portal routing for existing subscribers, credit purchases, paid activation and renewal, plan changes, failed payment followed by recovery, and rejection of unknown prices. These checks mock Stripe, Redis, and Clerk. They do not call live Stripe.

**Webhook retries.** Separate offline checks cover signature rejection, duplicate delivery, redelivery after a processing failure, and retry after a partial success. The same billing scripts note that mocked dependencies do not prove a live end-to-end Stripe integration.

**Credit safety.** Local checks cover server-side consume and restore behavior, rejection when usage is exhausted, concurrent consume attempts, and restore after unusable generation. Some of these checks use isolated Redis data. Some also inspect route source to confirm that generation paths restore usage on failure.

**Inbound email.** Simulated inbound posts against a local application cover request authentication, unknown or incomplete messages, successful client-reply intake, duplicate message handling where a stable identifier is present, out-of-usage rejection, and retry after a failed attempt. This verification is focused on client-reply inbound mail. It is not a full Mailgun production integration, and it does not stand in for every inbound workflow.

**Usage recording.** Checks cover parsing of model-usage data, fail-closed handling of unknown models, keeping usage events free of prompt or message content, bounding stored history, and recording usage after generation. This is operational accounting, not customer billing.

This repository does not report pass counts or claim that these scripts currently pass. They were written as local verification tools, not as a public test suite.

## Private development branch

Automated testing work exists on a separate **private** development branch. That branch is not the production launch branch.

Private development-branch work includes:

- unit tests for credit logic
- the same offline Stripe billing and webhook-retry checks, wired as runnable test commands
- Redis integration tests for unreleased usage-ledger work
- a narrow signup UI smoke test that checks the sign-up interface is visible
- a GitHub Actions workflow used during that development, covering unit tests, Redis integration tests, offline Stripe tests, the smoke test, and a production build

The same private branch also contains **unreleased** implementation work. That unreleased work is not part of the launch branch and is not described here.

Private automation is not launch-branch CI. It is also not evidence that every testing priority listed later in this document is covered. This portfolio does not publish:

- production or private-branch test files
- test harnesses
- CI configuration from the private repository
- unreleased product code

Until automated tests are part of the production launch branch, it would be inaccurate to describe ClientTempo as having production CI coverage.

## Launch branch versus private development

| Area | Launch branch | Private development branch |
| --- | --- | --- |
| Role | Current production application | Unreleased testing and implementation work |
| Commands | `dev`, `build`, `start`, `lint` | Adds unit, Stripe, Redis, and end-to-end test commands |
| GitHub Actions | None | Private workflow used during development |
| Billing and retries | Local offline scripts | Same scripts, plus a private CI job |
| Credits | Local safety checks | Additional unit tests |
| Inbound email | Local client-reply inbound checks | Same local checks; not a new public suite |
| Usage recording | Local usage-ledger checks | Additional tests for unreleased ledger work |
| Browser coverage | Manual use | One signup UI smoke test |

## Testing limitations

These limits should be read with the rest of this document:

- The launch branch has no automated CI and no `npm test` command.
- Offline Stripe checks mock Stripe, Redis, and Clerk. They do not prove live payment integration.
- Credit, inbound, and usage scripts that touch Redis are local checks, not a hosted regression suite.
- Inbound verification is concentrated on client-reply mail.
- The Playwright check is a signup UI smoke test, not a full authenticated product walkthrough.
- There is no dedicated automated suite for every schema, page, or provider combination.
- This portfolio repository publishes tests for the adapted backend examples only. It does not publish production tests, frontend example tests, or a production CI badge.
- No pass counts, coverage percentages, or current run results are published here.

## What this means for the live product

The live application is in production and is operated as a commercial service. Testing maturity should be read as:

| Area | Current public claim |
| --- | --- |
| Production launch branch | No automated GitHub Actions test workflow |
| Local production verification | Lint, build, manual checks, and targeted scripts for billing, webhook retries, credit safety, inbound email, and usage recording |
| Private development branch | Automated credit, billing, Redis, and signup-smoke coverage exists; unreleased work also exists there |
| This portfolio repository | Inspectable frontend source examples, adapted backend examples, and tests for those backend examples only |

I would rather state that clearly than imply a test suite that recruiters cannot inspect and that the launch branch does not currently run.

## Testing priorities versus existing coverage

The risks worth testing in this system include:

- unauthenticated access to tools, saved work, and billing actions
- usage enforcement on the server
- restoration of usage after a failed generation
- Stripe signature verification
- duplicate webhook delivery
- inbound-message handling
- plan changes, cancellations, and purchases
- persistence of saved drafts
- generation failure handling

Those priorities come from the product’s actual failure modes: money, usage, identity, and retries.

They are a statement of what matters, not a claim that each item is currently automated on the launch branch or fully covered by private tests. Launch-branch scripts and private-branch automation concentrated on billing, webhook retries, credit safety, inbound mail, and usage recording. Other priorities remain part of manual verification.

## Related documents

- [Case study](case-study.md) — billing, credits, webhooks, generation, and verification
- [Disclosure](disclosure.md) — why production tests stay private
- [Architecture](architecture.md) — system boundaries those checks cover
