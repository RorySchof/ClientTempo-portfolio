# Architecture

ClientTempo is a full-stack SaaS application. A signed-in agent uses a Next.js web app. Server-side handlers enforce authentication, usage limits, billing state, persistence, AI generation, and email intake.

This document describes the system at a level useful for engineering review. It does not describe the private production implementation.

## System context

```mermaid
flowchart LR
  Agent[Agent browser]
  App[Next.js application on Vercel]
  Clerk[Clerk]
  Stripe[Stripe]
  Redis[Upstash Redis]
  AI[Hosted model provider]
  Mail[Mailgun]

  Agent --> App
  App --> Clerk
  App --> Stripe
  App --> Redis
  App --> AI
  App --> Mail
  Stripe -->|signed webhooks| App
  Mail -->|inbound webhooks| App
```

The browser talks to the application. The application talks to identity, billing, storage, model providers, and email. Payment and inbound-email providers also call back into the application through server endpoints.

## Application boundary

The product is a Next.js App Router application hosted on Vercel.

The UI is built with React. Application code uses TypeScript and JavaScript, with Tailwind CSS for styling. Sign-in and legal pages are public. Authenticated product, billing, and in-app pricing pages require a session.

Server-side code is the trust boundary. Model calls, credit checks, billing operations, and persistence run on the server. The browser does not hold provider secrets and does not call model APIs directly.

Conceptually, the application has three layers:

| Layer | Responsibility |
| --- | --- |
| Product UI | Dashboard, workflow screens, billing, and account surfaces |
| Server handlers | Authentication, validation, usage checks, generation, storage, billing, and email intake |
| External services | Clerk, Stripe, Redis, model providers, and Mailgun |

## Authentication

Clerk provides sign-up, sign-in, and session management.

Authenticated product pages require a valid session. Agent-facing handlers resolve the current user before reading saved content, spending usage, or starting checkout. Provider callbacks, such as billing and inbound-email webhooks, authenticate the calling service rather than requiring an agent session.

Identity and commercial entitlement are related but distinct. Clerk establishes who the user is. Plan and usage state determine what paid or metered actions the account may take.

## Billing

Stripe is the payment system.

The application uses Stripe Checkout, the Billing Portal, and signed webhooks. Checkout and the portal support subscription and purchase flows. Webhooks keep plan and usage changes aligned with confirmed payment events.

The application stores the commercial state needed to authorize product use. Stripe remains the source of payment truth. Webhook handling is designed around caller verification, duplicate delivery, and retries. Details of event mapping and grant rules stay in the private implementation.

## Redis

Upstash Redis stores application data needed by a serverless deployment, including:

- saved workflow results such as client-reply drafts, showing notes, open-house notes, and listings
- usage balances
- records used to make repeated billing events safe to process
- operational usage records for model calls

Real-estate Q&A is a conversational session. Those conversations are not stored as saved drafts.

Redis is the product store for these concerns. It is accessed from server-side code. Internal key layouts, scripts, and record shapes are private.

## AI providers

Generation runs on the server through OpenAI and other hosted model providers.

Each product workflow has its own generation path. The application sends the agent’s input to a model provider, then normalizes and validates the result before it is shown to the agent. Persistence depends on the workflow: tools that keep history save a validated result, while a conversational Q&A session is returned for the current interaction and is not stored as a draft. Writing instructions used in production are private product material and are not part of this repository.

If generation fails, the system is designed so a failed attempt does not silently consume the agent’s usage. Exact metering rules are private.

## Email

Mailgun supports email-driven workflows.

For selected tools, an agent can forward a message instead of using the in-app form. The application receives the inbound event, authenticates the request, associates it with an account, runs the corresponding generation path, stores the result, and can email a copy back to the agent.

Inbound handling is authenticated and metered. Stripe billing events have duplicate-processing protection. Duplicate protection for inbound email is applied where a stable message identifier is available. Not every inbound workflow uses the same duplicate-handling path.

## Deployment

The application is deployed on Vercel. Production configuration and secrets live in the hosting and service-provider environments, outside this repository.

The public website at [https://www.clienttempo.com/](https://www.clienttempo.com/) describes the product. The signed-in application runs at [app.clienttempo.com](https://app.clienttempo.com).

## Request flow: authenticated generation

```mermaid
sequenceDiagram
  participant Agent
  participant App as Next.js server
  participant Auth as Clerk
  participant Store as Redis
  participant Model as AI provider

  Agent->>App: Submit workflow input
  App->>Auth: Resolve session
  Auth-->>App: User identity
  App->>Store: Enforce usage
  App->>Model: Generate result
  Model-->>App: Model result
  App->>Store: Save result if the workflow keeps history
  App-->>Agent: Return result for review
```

The important architectural point is the order of responsibility: identify the user, enforce usage, generate on the server, validate the result, persist it when the workflow keeps history, and return it for review. Real-estate Q&A follows the same server-side generation boundary, but the conversation is not saved as a draft. The private code contains the exact checks, schemas, and recovery behavior.

## Request flow: billing event

```mermaid
flowchart LR
  Stripe[Stripe webhook] --> Verify[Verify the caller]
  Verify --> Handle[Update plan and usage from confirmed billing state]
  Handle --> Ack[Acknowledge the event]
```

This diagram is intentionally simplified. External services retry. The application has to verify the caller, handle retries and failed processing safely, and keep plan state aligned with payment state. The private implementation contains the exact processing sequence.

## What this architecture is meant to show

ClientTempo is a small commercial system with several production concerns in one codebase:

- authenticated multi-workflow product UI
- metered usage
- subscription and purchase billing
- persistent saved work for workflows that keep history
- server-side AI generation
- inbound and outbound email
- hosted operation on Vercel

Those concerns interact. A generation request is also an authorization, metering, and failure-handling problem, and for some workflows a persistence problem. A payment event is also an identity and entitlement problem. The [case study](case-study.md) discusses those decisions in more detail.
