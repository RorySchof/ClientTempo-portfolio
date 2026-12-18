import { describe, expect, it } from "vitest";
import { createMemoryClaimStore } from "@/examples/backend/events/claimStore";
import { handleRetrySafeEvent } from "@/examples/backend/events/retrySafeEvent";
import { signPayload } from "@/examples/backend/events/verifySignature";

const secret = "test-secret";

function signedRequest(body: unknown, timestamp = Date.now()) {
  const rawBody = JSON.stringify(body);
  return new Request("http://localhost/events", {
    method: "POST",
    headers: {
      "x-showcase-signature": signPayload(rawBody, secret, timestamp),
    },
    body: rawBody,
  });
}

describe("retry-safe event processing", () => {
  it("rejects a missing or invalid signature", async () => {
    const response = await handleRetrySafeEvent(
      new Request("http://localhost/events", {
        method: "POST",
        body: JSON.stringify({ id: "evt_1", type: "record.created", data: {} }),
      }),
      { secret, claims: createMemoryClaimStore(), handlers: {} }
    );
    expect(response.status).toBe(400);
  });

  it("applies a valid event once and ignores a duplicate delivery", async () => {
    const claims = createMemoryClaimStore();
    const seen: string[] = [];
    const deps = {
      secret,
      claims,
      handlers: {
        "record.created": async (event: { id: string }) => {
          seen.push(event.id);
        },
      },
    };
    const body = { id: "evt_1", type: "record.created", data: { ok: true } };

    const first = await handleRetrySafeEvent(signedRequest(body), deps);
    const second = await handleRetrySafeEvent(signedRequest(body), deps);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(seen).toEqual(["evt_1"]);
  });

  it("releases the claim after a handler failure so a retry can succeed", async () => {
    const claims = createMemoryClaimStore();
    let attempts = 0;
    const deps = {
      secret,
      claims,
      handlers: {
        "record.created": async () => {
          attempts += 1;
          if (attempts === 1) throw new Error("temporary failure");
        },
      },
    };
    const body = { id: "evt_retry", type: "record.created", data: {} };

    const failed = await handleRetrySafeEvent(signedRequest(body), deps);
    const retried = await handleRetrySafeEvent(signedRequest(body), deps);

    expect(failed.status).toBe(500);
    expect(retried.status).toBe(200);
    expect(attempts).toBe(2);
  });
});
