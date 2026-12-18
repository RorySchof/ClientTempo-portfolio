import { extractJsonObject } from "./extractJsonObject";

export type StructuredDraft = {
  title: string;
  summary: string;
  points: string[];
  draft: string;
};

function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value == null) return "";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          const text = (part as { text?: unknown }).text;
          return typeof text === "string" ? text : "";
        }
        return "";
      })
      .join("")
      .trim();
  }
  if (typeof value === "object") {
    for (const key of ["text", "content", "draft", "summary", "title"]) {
      const nested = (value as Record<string, unknown>)[key];
      if (typeof nested === "string") return nested;
    }
  }
  return "";
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => asText(item).trim())
      .filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export function createEmptyDraft(): StructuredDraft {
  return { title: "", summary: "", points: [], draft: "" };
}

/** Coerce mixed model/API values into a stable record. Fields are invented for this showcase. */
export function normalizeStructuredDraft(input: unknown): StructuredDraft {
  const source =
    input && typeof input === "object" && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};

  return {
    title: asText(source.title).trim(),
    summary: asText(source.summary).trim(),
    points: asStringList(source.points),
    draft: asText(source.draft).trim(),
  };
}

export function validateStructuredDraft(draft: StructuredDraft): boolean {
  return Boolean(draft.draft.trim() && draft.summary.trim());
}

export function parseStructuredDraft(raw: unknown): StructuredDraft | null {
  const text =
    typeof raw === "string"
      ? raw
      : raw && typeof raw === "object"
        ? JSON.stringify(raw)
        : "";
  const parsed =
    typeof raw === "object" && raw && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : extractJsonObject(text);
  if (!parsed) return null;
  const draft = normalizeStructuredDraft(parsed);
  return validateStructuredDraft(draft) ? draft : null;
}
