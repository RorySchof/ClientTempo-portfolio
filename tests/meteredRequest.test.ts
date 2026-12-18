import { describe, expect, it } from "vitest";
import { handleMeteredRequest } from "@/examples/backend/metering/meteredRequest";
import { createMemoryUsageStore } from "@/examples/backend/metering/usageStore";

function request(body: unknown) {
  return new Request("http://localhost/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("metered request lifecycle", () => {
  it("rejects unauthenticated requests before consuming usage", async () => {
    const usage = createMemoryUsageStore({ user_1: 2 });
    const response = await handleMeteredRequest(request({ text: "hello" }), {
      authenticate: async () => null,
      parseInput: (body) => body,
      usage,
      generate: async () => ({ draft: "x", summary: "y" }),
      validate: (generated) => generated,
    });
    expect(response.status).toBe(401);
    expect(await usage.remaining("user_1")).toBe(2);
  });

  it("restores usage when generation returns no usable output", async () => {
    const usage = createMemoryUsageStore({ user_1: 1 });
    const response = await handleMeteredRequest(request({ text: "hello" }), {
      authenticate: async () => ({ userId: "user_1" }),
      parseInput: (body) =>
        body && typeof body === "object" && "text" in body ? body : null,
      usage,
      generate: async () => ({}),
      validate: () => null,
    });
    expect(response.status).toBe(502);
    expect(await usage.remaining("user_1")).toBe(1);
  });

  it("restores usage when persistence throws", async () => {
    const usage = createMemoryUsageStore({ user_1: 1 });
    const response = await handleMeteredRequest(request({ text: "hello" }), {
      authenticate: async () => ({ userId: "user_1" }),
      parseInput: (body) => body,
      usage,
      generate: async () => ({ draft: "Hello", summary: "Summary" }),
      validate: (generated) => generated as { draft: string; summary: string },
      persist: async () => {
        throw new Error("store failed");
      },
    });
    expect(response.status).toBe(500);
    expect(await usage.remaining("user_1")).toBe(1);
  });

  it("keeps usage consumed after a successful request", async () => {
    const usage = createMemoryUsageStore({ user_1: 1 });
    const response = await handleMeteredRequest(request({ text: "hello" }), {
      authenticate: async () => ({ userId: "user_1" }),
      parseInput: (body) => body,
      usage,
      generate: async () => ({ draft: "Hello", summary: "Summary" }),
      validate: (generated) => generated as { draft: string; summary: string },
    });
    expect(response.status).toBe(200);
    expect(await usage.remaining("user_1")).toBe(0);
  });
});
