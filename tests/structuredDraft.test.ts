import { describe, expect, it } from "vitest";
import { extractJsonObject } from "@/examples/backend/output/extractJsonObject";
import {
  normalizeStructuredDraft,
  parseStructuredDraft,
} from "@/examples/backend/output/structuredDraft";

describe("structured output parsing", () => {
  it("extracts JSON from fenced model text", () => {
    const parsed = extractJsonObject(
      'Here is the result:\n```json\n{"title":"Oak","summary":"Bright kitchen","draft":"Welcome."}\n```'
    );
    expect(parsed?.title).toBe("Oak");
  });

  it("extracts the longest balanced object from surrounding prose", () => {
    const parsed = extractJsonObject(
      'note {"ignore":true} then {"title":"Oak","summary":"Nice","points":["Park"],"draft":"Hello"} end'
    );
    expect(parsed?.draft).toBe("Hello");
  });

  it("normalizes mixed values and rejects drafts without usable text", () => {
    const normalized = normalizeStructuredDraft({
      title: 12,
      summary: ["Line one", "Line two"],
      points: "Park, Kitchen",
      draft: { text: "Welcome home." },
    });
    expect(normalized.title).toBe("12");
    expect(normalized.points).toEqual(["Park", "Kitchen"]);
    expect(normalized.draft).toBe("Welcome home.");

    expect(parseStructuredDraft({ summary: "Only summary" })).toBeNull();
    expect(
      parseStructuredDraft({
        summary: "Ready",
        draft: "Final draft",
      })
    ).toMatchObject({ summary: "Ready", draft: "Final draft" });
  });
});
