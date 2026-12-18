function tryParseObject(text: string): Record<string, unknown> | null {
  try {
    const obj = JSON.parse(text) as unknown;
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      return obj as Record<string, unknown>;
    }
  } catch {
    /* not valid JSON */
  }
  return null;
}

/**
 * Recover a JSON object from untrusted model text.
 *
 * Derived from production showing-notes parsing: try the whole string, then a
 * fenced block, then the longest balanced object found in surrounding prose.
 */
export function extractJsonObject(text: unknown): Record<string, unknown> | null {
  if (!text || typeof text !== "string") return null;
  const s = text.trim();

  const direct = tryParseObject(s);
  if (direct) return direct;

  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) {
    const fenced = tryParseObject(fence[1].trim());
    if (fenced) return fenced;
  }

  let best: Record<string, unknown> | null = null;
  let bestLen = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== "{") continue;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let j = i; j < s.length; j++) {
      const ch = s[j];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          const candidate = tryParseObject(s.slice(i, j + 1));
          if (candidate && j + 1 - i > bestLen) {
            best = candidate;
            bestLen = j + 1 - i;
          }
          break;
        }
      }
    }
  }
  return best;
}

export function messageContentToString(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          const text = (part as { text?: unknown }).text;
          return typeof text === "string" ? text : "";
        }
        return "";
      })
      .join("");
  }
  return "";
}
