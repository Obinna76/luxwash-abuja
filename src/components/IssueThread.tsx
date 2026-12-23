"use client";

import { useState } from "react";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { CheckCircle2, Loader2, RotateCcw, Send } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { getDb } from "@/lib/firebase";
import { useIssueMessages } from "@/lib/hooks";
import { transformed } from "@/lib/cloudinary";
import type { Issue } from "@/lib/issues";
import { fmtDate } from "@/lib/subscriptions";

const when = (t: { toDate(): Date } | null) =>
  t ? t.toDate().toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

/** Photos, conversation and reply box for one report. Used by staff and by the customer. */
export function IssueThread({ issue, staff }: { issue: Issue; staff: boolean }) {
  const { user, profile } = useAuth();
  const { data: messages, loading } = useIssueMessages(issue.id);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const open = issue.status === "open";
  const canReply = open || staff;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !profile || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      await addDoc(collection(getDb(), "issues", issue.id, "messages"), {
        text: text.trim(),
        by_uid: user.uid,
        by_name: profile.name,
        by_role: profile.role,
        at: serverTimestamp(),
      });
      setText("");
    } catch {
      setError("Could not send your message. Please try again.");
    }
    setBusy(false);
  }

  async function setStatus(status: "open" | "resolved") {
    setBusy(true);
    setError("");
    try {
      await updateDoc(doc(getDb(), "issues", issue.id), { status, updated_at: serverTimestamp() });
    } catch {
      setError("Could not update the report.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      {issue.description && <p className="text-sm leading-relaxed text-brand-900/75">{issue.description}</p>}

      {issue.photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:max-w-md">
          {issue.photos.map((p) => (
            <a key={p} href={p} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg ring-1 ring-brand-900/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={transformed(p, "c_fill,w_400,h_400,f_auto,q_auto")} alt="Photo of the item" className="aspect-square w-full object-cover" />
            </a>
          ))}
        </div>
      )}

      <div className="rounded-xl bg-brand-50/60 p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-900/45">Conversation</p>
        {loading ? (
          <p className="text-sm text-brand-900/55">Loading…</p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-brand-900/55">No messages yet.</p>
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => {
              const mine = m.by_uid === user?.uid;
              return (
                <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${mine ? "bg-brand-700 text-white" : "bg-white text-brand-900 shadow-sm"}`}>
                    <p className={`text-[11px] font-semibold ${mine ? "text-white/70" : "text-brand-900/50"}`}>
                      {m.by_role === "customer" ? m.by_name : `Lux-Wash · ${m.by_name}`} · {when(m.at)}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed">{m.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {canReply && (
        <form onSubmit={send} className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder={staff ? "Reply to the customer…" : "Tell us what you think…"}
            aria-label="Message"
            className="min-h-[2.75rem] flex-1 resize-none rounded-lg border border-brand-900/10 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
          />
          <button disabled={busy || !text.trim()} className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send
          </button>
        </form>
      )}
      {!canReply && <p className="text-xs text-brand-900/50">This report is resolved. Contact us on WhatsApp if you need to reopen it.</p>}
      {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}

      {staff && (
        <div className="flex flex-wrap items-center gap-2 border-t border-brand-900/[0.06] pt-4">
          {open ? (
            <button onClick={() => setStatus("resolved")} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-leaf-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              <CheckCircle2 size={15} /> Mark resolved
            </button>
          ) : (
            <button onClick={() => setStatus("open")} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-inset ring-brand-900/10 disabled:opacity-50">
              <RotateCcw size={15} /> Reopen
            </button>
          )}
          <span className="text-xs text-brand-900/50">Raised {fmtDate(issue.created_at)} by {issue.created_by_name}</span>
        </div>
      )}
    </div>
  );
}
