"use client";

import { useEffect, useState } from "react";

/**
 * Generic draft and generate boundaries.
 * These are not the production showing-notes routes.
 */
export const SHOWING_NOTES_DRAFTS_ENDPOINT = "/api/visit-notes/drafts";
export const SHOWING_NOTES_GENERATE_ENDPOINT = "/api/visit-notes/generate";

const emptyShowing = () => ({
  id: crypto.randomUUID(),
  address: "",
  notes: "",
});

function hydrateShowings(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return [emptyShowing()];
  return rows.map((row) => ({
    id: typeof row?.id === "string" && row.id ? row.id : crypto.randomUUID(),
    address: typeof row?.address === "string" ? row.address : "",
    notes: typeof row?.notes === "string" ? row.notes : "",
  }));
}

function draftSnapshot({ sessionId, showings, extraNotes }) {
  return {
    sessionId,
    showings,
    extraNotes,
  };
}

export default function ShowingNotesForm({ onCreated }) {
  const [sessionId, setSessionId] = useState(null);
  const [showings, setShowings] = useState([emptyShowing()]);
  const [extraNotes, setExtraNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const busy = loading || savingDraft;

  useEffect(() => {
    let cancelled = false;

    async function loadDraft() {
      try {
        const res = await fetch(SHOWING_NOTES_DRAFTS_ENDPOINT);
        const data = await res.json();
        if (!res.ok || cancelled || !data.draft) return;
        const draft = data.draft;
        setSessionId(draft.sessionId || null);
        setShowings(hydrateShowings(draft.showings));
        setExtraNotes(typeof draft.extraNotes === "string" ? draft.extraNotes : "");
        setStatusMessage("Draft restored");
      } catch {
        // Leave the form empty if the draft cannot be loaded.
      }
    }

    loadDraft();
    return () => {
      cancelled = true;
    };
  }, []);

  function updateShowing(index, field, value) {
    setShowings((prev) =>
      prev.map((showing, i) =>
        i === index ? { ...showing, [field]: value } : showing
      )
    );
  }

  function addShowing() {
    setShowings((prev) => [...prev, emptyShowing()]);
  }

  function deleteShowing(index) {
    setShowings((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }

  function resetForm() {
    setSessionId(null);
    setShowings([emptyShowing()]);
    setExtraNotes("");
    setStatusMessage(null);
  }

  async function handleSaveProgress() {
    setError(null);
    const nextSessionId = sessionId || crypto.randomUUID();
    if (!sessionId) setSessionId(nextSessionId);

    setSavingDraft(true);
    try {
      const res = await fetch(SHOWING_NOTES_DRAFTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draft: draftSnapshot({
            sessionId: nextSessionId,
            showings,
            extraNotes,
          }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save progress");
      }
      if (data.draft?.sessionId) {
        setSessionId(data.draft.sessionId);
      }
      setStatusMessage("Progress saved");
    } catch (err) {
      setError(err.message || "Failed to save progress");
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);

    const hasNotes = showings.some((showing) => showing.notes.trim());
    if (!hasNotes) {
      setError("Showing notes text is required.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(SHOWING_NOTES_GENERATE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(60000),
        body: JSON.stringify({
          showings,
          extraNotes: extraNotes || "",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate summary");
      }

      resetForm();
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
      {showings.map((showing, index) => (
        <div key={showing.id}>
          <label htmlFor={`showing-address-${showing.id}`}>
            Address
            <input
              id={`showing-address-${showing.id}`}
              value={showing.address}
              onChange={(event) => updateShowing(index, "address", event.target.value)}
            />
          </label>
          <label htmlFor={`showing-notes-${showing.id}`}>
            Notes
            <textarea
              id={`showing-notes-${showing.id}`}
              value={showing.notes}
              onChange={(event) => updateShowing(index, "notes", event.target.value)}
              rows={8}
            />
          </label>
          {showings.length > 1 ? (
            <button type="button" disabled={busy} onClick={() => deleteShowing(index)}>
              Delete row
            </button>
          ) : null}
        </div>
      ))}

      <button type="button" disabled={busy} onClick={addShowing}>
        Add row
      </button>
      <button type="button" disabled={busy} onClick={handleSaveProgress}>
        {savingDraft ? "Saving…" : "Save progress"}
      </button>

      <label>
        Extra notes
        <textarea
          value={extraNotes}
          onChange={(event) => setExtraNotes(event.target.value)}
          rows={4}
        />
      </label>

      {statusMessage ? <p>{statusMessage}</p> : null}
      {error ? <p>{error}</p> : null}

      <button type="submit" disabled={busy}>
        {loading ? "Generating…" : "Generate"}
      </button>
    </form>
  );
}
