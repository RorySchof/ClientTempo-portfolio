"use client";

import { useEffect, useState } from "react";

/** Generic save boundary. This is not the production open-house notes route. */
export const OPEN_HOUSE_RECORD_ENDPOINT = "/api/open-house/notes";

function asText(value) {
  return typeof value === "string" ? value : "";
}

function asList(value) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === "string" && item.trim())
    : [];
}

function openMailto(to, subject, body) {
  const recipients = asList(to).join(",");
  window.location.href =
    `mailto:${recipients}?subject=${encodeURIComponent(subject || "")}` +
    `&body=${encodeURIComponent(body || "")}`;
}

export default function NoteDetail({ note, onNoteChange }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveMessage, setSaveMessage] = useState(null);
  const [emailDraft, setEmailDraft] = useState(() => asText(note?.reportEmail));

  useEffect(() => {
    setEmailDraft(asText(note?.reportEmail));
    setEditing(false);
    setSaveError(null);
    setSaveMessage(null);
  }, [note?.id]);

  if (!note) return null;

  const savedEmail = asText(note.reportEmail);
  const dirty = emailDraft !== savedEmail;

  async function handleSave() {
    if (!note) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const res = await fetch(OPEN_HOUSE_RECORD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: note.id,
          reportEmail: emailDraft,
        }),
      });
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("Failed to save note.");
      }
      if (!res.ok) throw new Error(data?.error || "Failed to save note");
      onNoteChange?.(data.note);
      setEmailDraft(asText(data.note?.reportEmail) || emailDraft);
      setEditing(false);
      setSaveMessage("Saved");
      setTimeout(() => setSaveMessage(null), 2000);
    } catch (err) {
      setSaveError(err.message || "Failed to save note");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      {editing ? (
        <textarea
          value={emailDraft}
          onChange={(event) => setEmailDraft(event.target.value)}
          rows={12}
          aria-label="Seller report email"
        />
      ) : (
        <p>{emailDraft.trim() || "—"}</p>
      )}

      <button type="button" onClick={handleSave} disabled={saving || !dirty}>
        {saving ? "Saving…" : "Save Changes"}
      </button>
      <button type="button" onClick={() => setEditing(true)} disabled={editing}>
        Edit
      </button>
      <button
        type="button"
        onClick={() =>
          openMailto(
            note.sellerEmails,
            asText(note.emailSubject).trim() || "Open House Notes",
            emailDraft
          )
        }
      >
        Send to Seller
      </button>
      {saveError ? <p>{saveError}</p> : null}
      {saveMessage ? <p>{saveMessage}</p> : null}
    </section>
  );
}
