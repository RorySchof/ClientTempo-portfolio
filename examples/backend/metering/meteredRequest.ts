import type { UsageStore } from "./usageStore";

export type MeteredAuth = {
  userId: string;
};

export type MeteredRequestDeps<TInput, TOutput> = {
  authenticate: (request: Request) => Promise<MeteredAuth | null>;
  parseInput: (body: unknown) => TInput | null;
  usage: UsageStore;
  generate: (input: TInput, auth: MeteredAuth) => Promise<unknown>;
  validate: (generated: unknown, input: TInput) => TOutput | null;
  persist?: (output: TOutput, auth: MeteredAuth) => Promise<TOutput>;
};

function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

/**
 * Metered generation lifecycle.
 *
 * Derived from production generation routes:
 * authenticate, validate input, consume usage, generate, validate output,
 * persist, and restore usage if generation or persistence fails.
 *
 * Allowances, bucket order, and provider calls are omitted.
 */
export async function handleMeteredRequest<TInput, TOutput>(
  request: Request,
  deps: MeteredRequestDeps<TInput, TOutput>
): Promise<Response> {
  const auth = await deps.authenticate(request);
  if (!auth) {
    return json({ error: "Unauthorized" }, 401);
  }

  let spent = false;
  try {
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }

    const input = deps.parseInput(body);
    if (input == null) {
      return json({ error: "Invalid input" }, 400);
    }

    spent = await deps.usage.consume(auth.userId, 1);
    if (!spent) {
      return json({ error: "Usage exhausted" }, 402);
    }

    const generated = await deps.generate(input, auth);
    const output = deps.validate(generated, input);
    if (!output) {
      await deps.usage.restore(auth.userId, 1);
      spent = false;
      return json({ error: "Generation returned no usable fields" }, 502);
    }

    const saved = deps.persist ? await deps.persist(output, auth) : output;
    return json({ result: saved });
  } catch {
    if (spent) {
      await deps.usage.restore(auth.userId, 1);
    }
    return json({ error: "Failed to complete request" }, 500);
  }
}
