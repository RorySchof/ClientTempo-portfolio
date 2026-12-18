"use client";

import { useEffect, useState } from "react";
import { asText } from "./asText";

/**
 * Generic Listing Generator integration boundaries.
 * These are not the production listing-generator routes.
 */
export const LISTING_RECORD_ENDPOINT = "/api/listings";
export const LISTING_REGENERATE_ENDPOINT = "/api/listings/regenerate";

export default function ListingDetail({ id }) {
  const [listing, setListing] = useState(null);
  const [savedGenerated, setSavedGenerated] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setListing(null);
      setSavedGenerated("");
      setEditing(false);
      setCopied(false);
      setSaveMessage(null);
      try {
        const res = await fetch(
          `${LISTING_RECORD_ENDPOINT}?id=${encodeURIComponent(id)}`
        );
        let data;
        try {
          data = await res.json();
        } catch {
          throw new Error("Failed to load listing.");
        }
        if (!res.ok) throw new Error(data.error || "Failed to load listing");
        if (!cancelled) {
          const next = data.listing || null;
          setListing(next);
          setSavedGenerated(asText(next?.generatedText));
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load listing");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const generatedText = asText(listing?.generatedText);
  const dirty = listing != null && generatedText !== savedGenerated;

  function updateGeneratedText(value) {
    setListing((prev) =>
      prev
        ? {
            ...prev,
            generatedText: value,
          }
        : prev
    );
  }

  async function handleCopy() {
    const text = generatedText.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setCopyFeedback("Copied!");
      setTimeout(() => {
        setCopied(false);
        setCopyFeedback(null);
      }, 2000);
    } catch {
      setCopied(false);
      setCopyFeedback("Couldn't copy — try again.");
    }
  }

  async function handleSave() {
    if (!listing) return;
    setSaving(true);
    setError(null);
    setSaveMessage(null);
    try {
      const res = await fetch(LISTING_RECORD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: listing.id,
          generatedText: asText(listing.generatedText),
        }),
      });
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("Failed to save listing.");
      }
      if (!data || typeof data !== "object") {
        throw new Error("Failed to save listing.");
      }
      if (!res.ok) throw new Error(data.error || "Failed to save listing");
      const saved = data.listing;
      if (!saved || typeof saved !== "object") {
        throw new Error("Failed to save listing.");
      }
      setListing(saved);
      setSavedGenerated(asText(saved.generatedText));
      setEditing(false);
      setSaveMessage("Saved");
      setTimeout(() => setSaveMessage(null), 2000);
    } catch (err) {
      setError(err.message || "Failed to save listing");
    } finally {
      setSaving(false);
    }
  }

  async function handleRegenerate() {
    const inputText = generatedText.trim();
    if (!listing || !inputText) return;
    setRegenerating(true);
    setError(null);
    setSaveMessage(null);
    try {
      const res = await fetch(LISTING_REGENERATE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
        }),
      });
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("Failed to regenerate description.");
      }
      if (!data || typeof data !== "object") {
        throw new Error("Failed to regenerate description.");
      }
      if (!res.ok) throw new Error(data.error || "Failed to regenerate");
      const nextGenerated = asText(data.generatedText ?? data.listing?.generatedText);
      if (!nextGenerated.trim()) {
        throw new Error("Failed to regenerate description.");
      }
      setListing((prev) =>
        prev
          ? {
              ...prev,
              generatedText: nextGenerated,
            }
          : prev
      );
      setEditing(true);
      setSaveMessage("Regenerated — save to keep changes");
    } catch (err) {
      setError(err.message || "Failed to regenerate description");
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <div>
      {loading ? <p>Loading listing…</p> : null}
      {error ? <p>{error}</p> : null}
      {!loading && !error && !listing ? <p>Listing not found.</p> : null}

      {listing ? (
        <section>
          {editing ? (
            <textarea
              value={generatedText}
              onChange={(event) => updateGeneratedText(event.target.value)}
              rows={10}
              aria-label="Generated description"
            />
          ) : (
            <p>{generatedText.trim() || "—"}</p>
          )}
          <button type="button" onClick={handleSave} disabled={saving || !dirty}>
            {saving ? "Saving…" : "Save Changes"}
          </button>
          <button type="button" onClick={() => setEditing(true)} disabled={editing}>
            Edit
          </button>
          <button
            type="button"
            onClick={handleRegenerate}
            disabled={regenerating || !generatedText.trim()}
          >
            {regenerating ? "Regenerating…" : "Regenerate"}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!generatedText.trim()}
          >
            {copied ? "Copied!" : "Copy"}
          </button>
          {copyFeedback ? <p>{copyFeedback}</p> : saveMessage ? <p>{saveMessage}</p> : null}
        </section>
      ) : null}
    </div>
  );
}
