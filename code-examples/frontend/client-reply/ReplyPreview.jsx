"use client";

import { useEffect, useState } from "react";

/** Generic save boundary. This is not the production notes route. */
export const CLIENT_REPLY_RECORD_ENDPOINT = "/api/client-replies";

function asText(value) {
  return typeof value === "string" ? value : "";
}

function asList(value) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === "string" && item.trim())
    : [];
}

function savedReplyText(generated) {
  if (typeof generated === "string") return generated;
  if (!generated || typeof generated !== "object") return "";
  if (typeof generated.reply === "string" && generated.reply) return generated.reply;
  if (typeof generated.text === "string" && generated.text) return generated.text;
  return "";
}

function reviewSource(note, generated) {
  if (note && typeof note === "object") return note;
  if (generated && typeof generated === "object") return generated;
  return {};
}

function ItemList({ title, items }) {
  const list = asList(items);
  return (
    <section>
      <h3>{title}</h3>
      {list.length === 0 ? (
        <p>—</p>
      ) : (
        <ul>
          {list.map((item, index) => (
            <li key={`${title}-${index}`}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ReplyPreview({
  note,
  onNoteChange,
  generated,
  emailSubject = "",
  clientEmails = [],
}) {
  const source = reviewSource(note, generated);
  const resolvedGenerated = note?.generated || generated;
  const resolvedSubject = note?.emailSubject ?? emailSubject;
  const resolvedEmails = note?.clientEmails ?? clientEmails;
  const savedReply = savedReplyText(resolvedGenerated);
  const summary = asText(source.summary).trim();
  const coaching = asText(source.coaching).trim();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveMessage, setSaveMessage] = useState(null);
  const [emailDraft, setEmailDraft] = useState(() => savedReply);
  const [copyFeedback, setCopyFeedback] = useState(null);

  useEffect(() => {
    setEmailDraft(savedReplyText(note?.generated || generated));
    setEditing(false);
    setSaveError(null);
    setSaveMessage(null);
  }, [note?.id]);

  const dirty = emailDraft !== savedReply;
  const mailtoTo = asList(resolvedEmails).join(",");
  const mailtoSubject = String(resolvedSubject || "").trim() || "Re: Your inquiry";
  const mailtoHref =
    `mailto:${mailtoTo}?subject=${encodeURIComponent(mailtoSubject)}` +
    `&body=${encodeURIComponent(emailDraft || "")}`;

  async function handleSave() {
    if (!note) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const res = await fetch(CLIENT_REPLY_RECORD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: note.id,
          reply: emailDraft,
        }),
      });
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("Failed to save reply.");
      }
      if (!res.ok) throw new Error(data?.error || "Failed to save reply");
      onNoteChange?.(data.note);
      setEmailDraft(savedReplyText(data.note?.generated) || emailDraft);
      setEditing(false);
      setSaveMessage("Saved");
      setTimeout(() => setSaveMessage(null), 2000);
    } catch (err) {
      setSaveError(err.message || "Failed to save reply");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyReply(event) {
    event.preventDefault();
    if (!emailDraft) return;
    try {
      await navigator.clipboard.writeText(emailDraft);
      setCopyFeedback("Copied!");
      setTimeout(() => setCopyFeedback(null), 2000);
    } catch {
      setCopyFeedback("Couldn't copy — try again.");
    }
  }

  return (
    <div>
      <section>
        <h2>Summary</h2>
        <p>{summary || "—"}</p>
      </section>

      <section>
        <h2>Coaching</h2>
        <p>{coaching || "—"}</p>
      </section>

      <ItemList title="Action items" items={source.actionItems} />

      <section>
        <h2>Draft reply</h2>
        {editing ? (
          <textarea
            value={emailDraft}
            onChange={(event) => setEmailDraft(event.target.value)}
            rows={12}
            aria-label="Draft reply"
          />
        ) : (
          <p>{emailDraft || "—"}</p>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !dirty || !note}
        >
          {saving ? "Saving…" : "Save Changes"}
        </button>
        <button type="button" onClick={() => setEditing(true)} disabled={editing}>
          Edit
        </button>
        <a href={mailtoHref}>Send to Client</a>
        <button type="button" onClick={handleCopyReply}>
          Copy Reply
        </button>
        {saveError ? <p>{saveError}</p> : null}
        {saveMessage ? <p>{saveMessage}</p> : null}
        {copyFeedback ? <p>{copyFeedback}</p> : null}
      </section>
    </div>
  );
}
