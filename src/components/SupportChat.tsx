"use client";

import { useState } from "react";
import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { Loader2, Send } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { getDb } from "@/lib/firebase";
import { useSupportMessages } from "@/lib/hooks";
import { MAX_SUPPORT_MESSAGE } from "@/lib/support";

const when = (t: { toDate(): Date } | null) =>
  t ? t.toDate().toLocaleString("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

/**
 * Live chat between one customer and the team. The customer writes from the Reports page;
 * staff open it from the Support chat tab. Each send also updates the thread's needs_reply flag.
 */
export function SupportChat({ customerId, customerName, staff }: { customerId: string; customerName: string; staff: boolean }) {
  const { user, profile } = useAuth();
  const { data: messages, loading } = useSupportMessages(customerId);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!user || !profile || !body) return;
    setBusy(true);
    setError("");
    try {
      const db = getDb();
      const batch = writeBatch(db);
      const thread = doc(db, "support", customerId);
      const message = doc(collection(db, "support", customerId, "messages"));
      if (staff) {
        batch.update(thread, { needs_reply: false, updated_at: serverTimestamp() });
      } else {
        batch.set(
          thread,
          { customer_id: customerId, customer_name: customerName, needs_reply: true, last_text: body.slice(0, 120), updated_at: serverTimestamp() },
          { merge: true },
        );
      }
      batch.set(message, { text: body, by_uid: user.uid, by_name: profile.name, by_role: profile.role, at: serverTimestamp() });
      await batch.commit();
      setText("");
    } catch {
      setError("Could not send your message. Please try again.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <div className="max-h-[420px] min-h-[160px] overflow-y-auto rounded-xl bg-brand-50/60 p-4">
        {loading ? (
          <p className="text-sm text-brand-900/55">Loading…</p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-brand-900/55">{staff ? "No messages yet." : "Send us a message and we will reply here."}</p>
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

      <form onSubmit={send} className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_SUPPORT_MESSAGE}
          rows={2}
          placeholder={staff ? "Reply to the customer…" : "Write your message…"}
          aria-label="Message"
          className="min-h-[2.75rem] flex-1 resize-none rounded-lg border border-brand-900/10 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
        />
        <button disabled={busy || !text.trim()} className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send
        </button>
      </form>
      {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
    </div>
  );
}
