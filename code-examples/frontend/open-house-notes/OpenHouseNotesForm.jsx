"use client";

import { useState } from "react";

/** Generic generate boundary. This is not the production open-house route. */
export const OPEN_HOUSE_GENERATE_ENDPOINT = "/api/open-house/generate";

const emptyVisit = () => ({ address: "", notes: "" });

function parseListInput(value) {
  if (typeof value !== "string" || !value.trim()) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function OpenHouseNotesForm({ onCreated }) {
  const [sellerNames, setSellerNames] = useState("");
  const [sellerEmails, setSellerEmails] = useState("");
  const [visit, setVisit] = useState(emptyVisit);
  const [extraNotes, setExtraNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  function updateVisit(field, value) {
    setVisit((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);

    if (!visit.notes.trim()) {
      setError("Open house notes text is required.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(OPEN_HOUSE_GENERATE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(60000),
        body: JSON.stringify({
          visit,
          sellerNames: parseListInput(sellerNames),
          sellerEmails: parseListInput(sellerEmails),
          extraNotes: extraNotes || "",
        }),
      });

      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("Failed to generate summary.");
      }
      if (!res.ok) {
        throw new Error(data?.error || "Failed to generate summary");
      }

      setSellerNames("");
      setSellerEmails("");
      setVisit(emptyVisit());
      setExtraNotes("");
      onCreated?.(data.note);
    } catch (err) {
      const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
      setError(timedOut ? "Timed out — try again." : err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Seller names
        <input
          value={sellerNames}
          onChange={(event) => setSellerNames(event.target.value)}
        />
      </label>
      <label>
        Seller emails
        <input
          value={sellerEmails}
          onChange={(event) => setSellerEmails(event.target.value)}
        />
      </label>
      <label>
        Address
        <input
          value={visit.address}
          onChange={(event) => updateVisit("address", event.target.value)}
        />
      </label>
      <label>
        Visitor notes
        <textarea
          value={visit.notes}
          onChange={(event) => updateVisit("notes", event.target.value)}
          rows={8}
        />
      </label>
      <label>
        Extra notes
        <textarea
          value={extraNotes}
          onChange={(event) => setExtraNotes(event.target.value)}
          rows={4}
        />
      </label>

      {error ? <p>{error}</p> : null}

      <button type="submit" disabled={loading}>
        {loading ? "Generating…" : "Generate"}
      </button>
    </form>
  );
}
