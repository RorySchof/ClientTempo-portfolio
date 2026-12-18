import { createHmac, timingSafeEqual } from "node:crypto";

export function signPayload(rawBody: string, secret: string, timestamp: number) {
  const digest = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

function parseSignatureHeader(header: string) {
  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const [key, ...rest] = part.trim().split("=");
      return [key, rest.join("=")];
    })
  );
  const timestamp = Number(parts.t);
  const signature = typeof parts.v1 === "string" ? parts.v1 : "";
  if (!Number.isFinite(timestamp) || !signature) return null;
  return { timestamp, signature };
}

export function verifySignature(
  rawBody: string,
  header: string | null,
  secret: string | undefined,
  now = Date.now(),
  toleranceMs = 5 * 60 * 1000
) {
  if (!header || !secret) return false;
  const parsed = parseSignatureHeader(header);
  if (!parsed) return false;
  if (Math.abs(now - parsed.timestamp) > toleranceMs) return false;

  const expected = createHmac("sha256", secret)
    .update(`${parsed.timestamp}.${rawBody}`)
    .digest("hex");

  const actualBuf = Buffer.from(parsed.signature, "hex");
  const expectedBuf = Buffer.from(expected, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}
