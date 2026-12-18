"use client";

import { useEffect, useState } from "react";
import ReplyPreview from "./ReplyPreview";

/** Generic record boundary. This is not the production notes route. */
export const CLIENT_REPLY_RECORD_ENDPOINT = "/api/client-replies";

export default function ReplyDetailPage({ id }) {
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setNote(null);
      try {
        const res = await fetch(
          `${CLIENT_REPLY_RECORD_ENDPOINT}?id=${encodeURIComponent(id)}`
        );
        let data;
        try {
          data = await res.json();
        } catch {
          throw new Error("Failed to load reply.");
        }
        if (!res.ok) throw new Error(data.error || "Failed to load reply.");
        if (!cancelled) setNote(data.note || null);
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load reply");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div>
      {loading ? <p>Loading reply…</p> : null}
      {error ? <p>{error}</p> : null}
      {!loading && !error && !note ? <p>Reply not found.</p> : null}

      {note ? (
        <ReplyPreview
          note={note}
          onNoteChange={setNote}
          generated={note.generated}
          emailSubject={note.emailSubject}
          clientEmails={note.clientEmails}
        />
      ) : null}
    </div>
  );
}
