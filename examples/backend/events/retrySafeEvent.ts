import type { ClaimStore } from "./claimStore";
import { verifySignature } from "./verifySignature";

export type SignedEvent = {
  id: string;
  type: string;
  data: Record<string, unknown>;
};

export type EventHandler = (event: SignedEvent) => Promise<void>;

export type RetrySafeEventDeps = {
  secret: string | undefined;
  claims: ClaimStore;
  handlers: Record<string, EventHandler>;
  now?: () => number;
};

function jsonError(message: string, status: number) {
  return new Response(message, { status });
}

function parseEvent(rawBody: string): SignedEvent | null {
  try {
    const parsed = JSON.parse(rawBody) as Partial<SignedEvent>;
    if (
      !parsed ||
      typeof parsed.id !== "string" ||
      !parsed.id.trim() ||
      typeof parsed.type !== "string" ||
      !parsed.type.trim() ||
      !parsed.data ||
      typeof parsed.data !== "object" ||
      Array.isArray(parsed.data)
    ) {
      return null;
    }
    return {
      id: parsed.id.trim(),
      type: parsed.type.trim(),
      data: parsed.data as Record<string, unknown>,
    };
  } catch {
    return null;
  }
}

/**
 * Retry-safe signed event processing.
 *
 * Derived from production Stripe webhook handling:
 * verify the raw body, claim the event id, apply once, and release the claim
 * if processing fails so the provider can retry.
 *
 * Commercial event mapping, grants, and persistence are omitted.
 */
export async function handleRetrySafeEvent(
  request: Request,
  deps: RetrySafeEventDeps
): Promise<Response> {
  const signature = request.headers.get("x-showcase-signature");
  const rawBody = await request.text();

  if (
    !verifySignature(
      rawBody,
      signature,
      deps.secret,
      deps.now ? deps.now() : Date.now()
    )
  ) {
    return jsonError("Event signature verification failed", 400);
  }

  const event = parseEvent(rawBody);
  if (!event) {
    return jsonError("Invalid event payload", 400);
  }

  let claimed = false;
  try {
    claimed = await deps.claims.claim(event.id);
  } catch {
    return jsonError("Idempotency check failed", 500);
  }

  if (!claimed) {
    return new Response("ok", { status: 200 });
  }

  try {
    const handler = deps.handlers[event.type];
    if (!handler) {
      await deps.claims.release(event.id);
      return jsonError("Unsupported event type", 400);
    }
    await handler(event);
    return new Response("ok", { status: 200 });
  } catch {
    try {
      await deps.claims.release(event.id);
    } catch {
      // The provider can still retry; a stuck claim is preferable to applying twice
      // only if release itself fails. The public example still returns 500.
    }
    return jsonError("Event processing failed", 500);
  }
}
