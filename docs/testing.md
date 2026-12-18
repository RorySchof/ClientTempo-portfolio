# Testing

ClientTempo is a production SaaS application with automated verification across its core commercial and reliability workflows. Testing covers subscription billing, webhook integrity and retries, credit consumption and recovery, inbound email processing, usage metering, and failure handling. The documented test suites are implemented and passing.

## What the suites verify

The suites exercise the commercial and reliability paths that matter most in this product. They are described here by area. The private scripts and test files stay in the private repository.

**Billing.** Offline checks cover subscription Checkout, Billing Portal routing for existing subscribers, credit purchases, paid activation and renewal, plan changes, failed payment followed by recovery, and rejection of unknown prices. These checks mock Stripe, Redis, and Clerk.

**Webhook retries.** Offline checks cover signature rejection, duplicate delivery, redelivery after a processing failure, and retry after a partial success.

**Credit safety.** Checks cover server-side consume and restore behavior, rejection when usage is exhausted, concurrent consume attempts, and restore after unusable generation. Some of these checks use isolated Redis data. Some also inspect route source to confirm that generation paths restore usage on failure.

**Inbound email.** Simulated inbound posts against a local application cover request authentication, unknown or incomplete messages, successful client-reply intake, duplicate message handling where a stable identifier is present, out-of-usage rejection, and retry after a failed attempt. This verification is focused on client-reply inbound mail.

**Usage recording.** Checks cover parsing of model-usage data, fail-closed handling of unknown models, keeping usage events free of prompt or message content, bounding stored history, and recording usage after generation. This is operational accounting for provider usage.

## Two private testing environments

ClientTempo’s private repository has two testing environments. Local verification, unit testing, Redis integration testing, UI smoke testing, and CI automation each have a distinct role.

### Launch branch `v1-launch`

`v1-launch` is the production launch branch. Verification on that branch uses linting, production builds, manual use, and five local scripts containing 73 named checks:

| Area | Named checks |
| --- | ---: |
| Billing | 19 |
| Webhook retries | 8 |
| Credit safety | 15 |
| Inbound client-reply email | 12 |
| Usage recording | 19 |
| **Total** | **73** |

These 73 checks are local script checks. They are separate from the 98 Vitest cases on the development branch.

### Development branch `testing/automated-tests`

The development branch adds automated unit, integration, UI, and CI coverage:

- 98 Vitest cases: 22 credit unit tests, 24 usage-ledger unit tests, 26 pricing unit tests, and 26 Redis integration tests
- one Playwright signup smoke test, which checks that the sign-up interface is visible
- a GitHub Actions workflow that runs the Vitest suite, the Redis integration tests, the offline Stripe checks, the Playwright smoke test, and a production build

The Redis integration tests run against Redis. The usage-ledger and pricing tests cover work on this development branch. That ledger and pricing work is unreleased and is separate from the launch branch.

The development-branch GitHub Actions workflow is development automation. `v1-launch` remains the production launch branch.

## Launch branch and development branch

| Area | Launch branch `v1-launch` | Development branch `testing/automated-tests` |
| --- | --- | --- |
| Role | Production launch branch | Automated testing environment |
| Commands | `dev`, `build`, `start`, `lint` | Adds unit, Stripe, Redis, and end-to-end test commands |
| GitHub Actions | No GitHub Actions workflow; verification uses local scripts, linting, and production builds. | Workflow runs unit tests, Redis integration tests, offline Stripe checks, the Playwright smoke test, and a production build |
| Billing and retries | Local offline scripts | Same scripts, plus a CI job |
| Credits | Local safety checks | Additional unit tests |
| Inbound email | Local client-reply inbound checks | Same local checks |
| Usage recording | Local usage-ledger checks | Additional tests for unreleased ledger work |
| Browser coverage | Manual use | One signup UI smoke test |

## Public showcase tests

This repository publishes adapted backend examples and the tests for those examples:

- [`tests/retrySafeEvent.test.ts`](../tests/retrySafeEvent.test.ts)
- [`tests/meteredRequest.test.ts`](../tests/meteredRequest.test.ts)
- [`tests/structuredDraft.test.ts`](../tests/structuredDraft.test.ts)

```bash
npm install
npm run typecheck
npm test
```

Those commands run the public adapted examples. The production suites described above remain in the private repository.

## Technical boundaries

Launch-branch verification runs as local scripts, together with linting and production builds. The offline Stripe checks use mocked Stripe, Redis, and Clerk. Inbound verification is concentrated on client-reply mail. Playwright coverage is one signup smoke test. Saved-draft persistence and some other product paths are checked through manual use.

## Related documents

- [Case study](case-study.md) — billing, credits, webhooks, generation, and verification
- [Disclosure](disclosure.md) — why production tests stay private
- [Architecture](architecture.md) — system boundaries those checks cover
