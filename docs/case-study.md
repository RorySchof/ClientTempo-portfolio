# Engineering case study

ClientTempo is a live AI SaaS product I designed, built, deployed, and operate as a sole developer. This case study describes the engineering problems involved in shipping that product. It is written for technical review, not as marketing copy.

The production implementation is private. The discussion below covers constraints, approach, and tradeoffs without publishing source, schemas, prompts, or billing rules.

## Building a multi-workflow AI SaaS product

### Problem

Agents need help with several different writing jobs: answering a client, summarizing showings, reporting on an open house, drafting a listing, and thinking through a question that does not fit a form. Those jobs share accounts, usage, billing, and, where the workflow keeps history, saved results. They do not share the same input, output, or review workflow.

A single generic chat box would have been faster to ship. It would also have produced weaker drafts and a weaker product.

### Engineering considerations

- Each workflow needs a dedicated input surface and a reviewable result.
- Shared platform concerns—identity, usage, storage, and billing—should not be reimplemented five times.
- Model output is probabilistic. The product still has to display a consistent result, and persist it when the workflow keeps history.
- The system has to remain operable by one developer.

### Approach

I built ClientTempo as one application with shared platform services and separate workflow paths. The dashboard is the entry point. Each tool has its own screens and server-side generation path. Workflows that keep history list saved results so they can be reopened later. Real-estate Q&A is a conversational session and is not stored as a draft. Billing, credits, authentication, and email intake sit underneath the tools rather than inside any one of them.

### Tradeoffs

Separate workflows increase surface area: more screens, more server paths, more output shapes. The benefit is a product that matches how agents actually work. Shared helpers keep the platform rules consistent, at the cost of careful boundaries so one workflow’s format does not leak into another.

### What this demonstrates

Product engineering across UI, server logic, persistence, and third-party services, with a bias toward a maintainable solo-operated system rather than a demo of a single API call.

## Authentication and protected functionality

### Problem

The product stores client-related drafts and spends paid usage. Signed-out visitors must not reach tools, saved work, or billing actions. Sign-in also has to stay out of the way of a small SaaS: account creation, sessions, and recovery should not become a custom identity project.

### Engineering considerations

- Page access and API access both need enforcement.
- The server must know the current user before loading or writing account data.
- Authentication is not the same as entitlement. A signed-in free user and a signed-in subscriber are both authenticated; they do not have the same commercial rights.
- Secrets for the identity provider belong on the server and in hosting configuration.
- Provider callbacks are a different trust problem from agent sessions.

### Approach

Clerk handles sign-up, sign-in, and sessions. Product pages used by agents require authentication. Agent-facing handlers that spend usage or mutate account data resolve the current user first and reject unauthenticated requests. After identity is established, the application loads plan and usage context before generation or billing work continues. Stripe and Mailgun callbacks authenticate the calling service rather than requiring an agent session.

### Tradeoffs

A hosted identity provider reduces the amount of custom auth code and the operational risk of storing credentials. It also makes the product dependent on Clerk’s session model and on correctly protecting both pages and handlers. Agent-facing handlers remain untrusted until the session is resolved. Provider callbacks have to be authenticated as coming from the expected service.

### What this demonstrates

Practical SaaS authentication: hosted identity, protected UI, protected APIs, a clear split between “who is this user?” and “what is this account allowed to consume?”, and a separate authentication path for provider callbacks.

## Subscription billing and the payment lifecycle

### Problem

ClientTempo is a paid product. Agents can start free, subscribe, change plans, and buy additional usage. Payment success in the browser is not enough. Cards fail, users close Checkout, subscribers manage plans later, and Stripe delivers webhooks more than once.

### Engineering considerations

- New subscriptions and one-time credit purchases are different payment shapes.
- Existing subscribers need a supported way to change or repair a plan.
- Plan state in the application has to follow confirmed payment state.
- Webhook endpoints are public. They must verify Stripe signatures.
- Stripe retries. Processing the same event twice must not grant usage twice.
- Event payloads can be stale or arrive out of order. Current payment state sometimes has to be read back from Stripe.

### Approach

Stripe Checkout and the Billing Portal cover subscription, purchase, and later plan management. The application maps the Stripe customer to the signed-in account and updates plan state from verified billing events.

Webhook handling verifies the signature, treats billing events as safe to process under retry, and updates account entitlement only after the payment condition for that update is met. Paid usage changes follow confirmed billing events rather than an optimistic “Checkout completed, assume paid” path.

### Tradeoffs

Hosted Checkout and the Billing Portal keep card data and much of the subscription UI with Stripe. The remaining work is still substantial: customer mapping, webhook verification, retries, plan changes, cancellations, and keeping the in-app billing page consistent with Stripe. Building custom card forms would have increased PCI and support burden without improving the product.

I kept billing logic conservative. The application prefers confirmed Stripe state over the contents of a possibly delayed event. That requires an additional provider read compared with trusting the webhook body alone. The benefit is that entitlements follow Stripe’s current payment state rather than a possibly stale event payload.

### What this demonstrates

End-to-end subscription integration: Checkout, portal management, signed webhooks, account mapping, and a payment lifecycle that continues after the first successful charge.

## Usage-based credit entitlements

### Problem

AI generation has a real provider cost. The product needs a usage model that free users can try, subscribers can rely on, and heavy users can top up. Usage also has to survive failed generations, repeated requests, and billing changes.

### Engineering considerations

- Usage must be enforced on the server. A disabled button in the UI is not a control.
- Included plan usage and purchased usage are different commercial concepts.
- If generation fails after usage was charged, that usage should be restored.
- Credit changes caused by payments must be safe under webhook retry.

### Approach

Each metered action enforces remaining usage on the server before generation. If the account cannot cover the action, the product directs the user to billing. Paid usage changes follow confirmed billing events. Exact allowances, refill rules, and grant calculations stay private.

When generation fails, returns no usable result, or throws, the system restores the usage spent on that attempt. The client receives a generic error rather than provider internals. Billing-driven grants are applied so a repeated payment event does not credit the account twice.

### Tradeoffs

Credits are easier for a small product to reason about than raw token billing, and they give agents a predictable unit. They also hide model-cost variation behind a product unit, which means provider cost still has to be watched operationally. Keeping commercial usage rules on the server makes the product harder to bypass from the UI, at the cost of more careful accounting around failed generations and payment retries.

### What this demonstrates

Metered SaaS design: server-side enforcement, failure recovery, and a usage model connected to billing rather than to UI state.

## Reliable handling of external service events

### Problem

Stripe and Mailgun call into ClientTempo. Those calls can be retried, delayed, duplicated, or sent with incomplete context. A handler that assumes “this will arrive once, in order, with a perfect payload” will eventually double-apply work or drop a paid event.

### Engineering considerations

- Verify that the caller is the expected provider.
- Handle retries and failed processing safely.
- Make retries safe for billing events, where a duplicate must not grant usage twice.
- Avoid using a webhook as the only source of truth when the provider’s current object state is available.
- Keep failure visible enough to investigate, without leaking secrets in responses.

### Approach

Billing webhooks verify Stripe signatures before any entitlement change. Stripe billing events have duplicate-processing protection. Inbound email endpoints authenticate the provider request before generation and apply the same usage rules as the in-app path. Duplicate protection for inbound email is applied where a stable message identifier is available; inbound workflows do not all share one duplicate-handling path. When payment state may have changed since the event was emitted, the handler consults Stripe rather than trusting a stale snapshot.

If processing fails, a later retry still has to be able to complete the work. Duplicate delivery and failed attempts are both part of the design. Client-facing billing errors stay generic, so Stripe exception text is not returned to the browser.

Verification for these paths includes local billing, webhook-retry, credit-safety, inbound-email, and usage-recording checks, plus development-branch Vitest, Redis integration, Playwright, and GitHub Actions coverage. That testing work is described in [testing.md](testing.md).

### Tradeoffs

Retry-safe processing and re-reading current provider state add code and an extra provider read. The alternative is duplicate credits, missed plan changes, or mishandled inbound work. For a paid product, the extra caution is warranted.

### What this demonstrates

Production webhook hygiene: authentication of inbound calls, retry-safe billing processing, and skepticism toward event payloads as a complete source of truth.

## AI generation workflows and provider integration

### Problem

Each workflow needs a useful draft from messy agent input. The product also needs to keep prompts and keys off the client, and to present or store results the UI can rely on.

### Engineering considerations

- Model calls must stay on the server.
- Different workflows need different instructions and different output shapes.
- Provider APIs differ. The product still needs a consistent result for display and, where applicable, storage.
- Model output can be empty, malformed, or only partly usable.
- Prompts are product IP and operational configuration, not portfolio material.
- Generation consumes paid usage and can fail after the provider has been called.
- Not every AI result is a saved draft. Conversational Q&A is a session, not a stored workflow record.

### Approach

Each workflow has a server-side generation path. The application sends the agent’s input to a hosted model provider, then normalizes and validates the result before returning it. If the provider fails or the result is unusable, the request fails closed and spent usage is restored. Workflows that keep history save the validated result. Real-estate Q&A returns a conversational response for the current session. The UI receives output the agent can review according to the tool.

Writing instructions used in production are private. This repository does not include prompts, templates, or provider request code.

### Tradeoffs

Keeping generation on the server protects keys and prompts, and it makes the application responsible for timeouts, provider errors, and output validation. Structured validation after generation costs extra code and still cannot make a model deterministic. The product treats the model as an untrusted producer. For workflows that keep history, the server is the system of record for what gets saved.

Using hosted model APIs kept the first production version shippable for one developer. It also means latency, quota, and provider errors are part of normal operation.

### What this demonstrates

Applied AI engineering inside a product: server-side provider integration, workflow-specific generation, output validation, persistence only where the workflow requires it, and a review-first UX rather than unattended sending.

## Email-based functionality

### Problem

Agents already work from email. Requiring every client message or set of notes to be pasted into a form adds friction. Forwarding a message is a more natural intake path for some workflows, but email is a hostile input channel: unexpected formatting, retries, and the need to get the result back to the right person.

### Engineering considerations

- Inbound requests must be authenticated as coming from the email provider integration.
- The application has to associate a message with the correct account.
- Inbound work is metered like the in-app path.
- Duplicate protection is applied where a stable message identifier is available.
- Generation, persistence, and the outbound copy can fail independently.
- Email content can include client personal information and has to stay inside the authenticated product flow.

### Approach

Mailgun receives forwarded mail for selected workflows and posts to application endpoints. The handler authenticates the request, identifies the account, applies the same usage rules as the in-app path, runs generation, saves the result, and can send the draft back to the agent. Showing notes, open-house notes, and client replies support this intake. Listing Generator and real-estate Q&A remain in-app workflows. Local verification of inbound reliability has concentrated on client-reply mail: authentication, incomplete messages, duplicates where a stable identifier exists, and retry after a failed attempt.

### Tradeoffs

Email intake makes the product more useful in the field and adds a second entry point for several workflows. That second entry point has to reuse the same generation and metering rules as the form path, or the product will drift. I accepted the extra operational surface because forwarding is part of how agents already work.

### What this demonstrates

Integration of an asynchronous channel into a metered SaaS workflow, with authentication, account association, reuse of core generation logic, and outbound delivery.

## Deployment and ongoing production operation

### Problem

A live paid product has to be deployed, configured, and kept running. For a sole developer, the operating model matters as much as the feature list. Secrets, provider dashboards, domain setup, and production errors are part of the job.

### Engineering considerations

- Hosting should fit a Next.js application without a custom server fleet.
- Environment-specific secrets must stay out of source control.
- Third-party services fail independently: identity, payments, Redis, models, and email.
- Production changes need a path that does not require a large release process.
- Legal and trust pages, support contact, and account billing have to exist for a real customer-facing service.

### Approach

The application is hosted on Vercel. Clerk, Stripe, Upstash, model providers, and Mailgun are configured through environment-specific credentials. The public site and the signed-in app are separate surfaces: [https://www.clienttempo.com/](https://www.clienttempo.com/) for product information, [app.clienttempo.com](https://app.clienttempo.com) for the application.

I handle deployment and ongoing operation myself: shipping application changes, keeping provider configuration aligned, and investigating production issues across billing, usage, generation, and email.

### Tradeoffs

Vercel and managed providers let one person run a full SaaS without operating databases, mail servers, or model infrastructure. The cost is vendor dependence and the need to understand each provider’s webhook, auth, and failure behavior. That is an acceptable trade for the current scale of the product.

I have not published customer counts, revenue, latency figures, or incident history here. Those numbers are either private or not necessary for this review.

### What this demonstrates

Ownership beyond local development: a deployed product, production configuration, third-party operations, and continued responsibility after launch.

## Constraints of a sole-developer product

Several decisions follow from operating ClientTempo alone:

- Prefer managed services over custom infrastructure.
- Keep the application one deployable unit.
- Put commercial rules on the server.
- Make external events safe to retry.
- Keep prompts and production source private.
- Test the commercial and reliability paths that move money, usage, and customer messages.

Failure recovery is part of ordinary operation: a failed generation restores usage, a retried billing event must not grant twice, and a failed inbound attempt must remain retryable where duplicate protection is in use. The testing environments, suites, and technical boundaries are described in [testing.md](testing.md). The public/private split is described in [disclosure.md](disclosure.md).

## Summary

ClientTempo required me to ship more than AI text generation. The product depends on authenticated workflows, Stripe billing, credit entitlements, Redis persistence, model-provider integration, email intake, and production hosting. The engineering work is in making those parts behave correctly together, under retries, failed generations, and real customer payment state.
