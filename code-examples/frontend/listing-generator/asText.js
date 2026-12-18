/** Coerce a value to a plain string for local listing state. */
export function asText(value) {
  return typeof value === "string" ? value : "";
}
