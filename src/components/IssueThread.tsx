"use client";

import { useState } from "react";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { MessageBubble, MessageComposer } from "./Messaging";
import { getDb } from "@/lib/firebase";
import { useIssueMessages } from "@/lib/hooks";
import { notifyCustomer } from "@/lib/notifications";
import { transformed, uploadImage } from "@/lib/cloudinary";
import type { Issue } from "@/lib/issues";
import { fmtDate } from "@/lib/subscriptions";

/** Photos, conversation and reply box for one report. Used by staff and by the customer. */
export function IssueThread({ issue, staff }: { issue: Issue; staff: boolean }) {
  const { user, profile } = useAuth();
  const { data: messages, loading } = useIssueMessages(issue.id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const open = issue.status === "open";
  const canReply = open || staff;

  async function send(body: string, image?: string) {
    if (!user || !profile) throw new Error("Please log in again.");
    await addDoc(collection(getDb(), "issues", issue.id, "messages"), {
      text: body,
      ...(image && { image }),
      by_uid: user.uid,
      by_name: profile.name,
      by_role: profile.role,
      at: serverTimestamp(),
    });
    if (staff) {
      void notifyCustomer(issue.customer_id, {
        kind: "report",
        title: "New reply about your clothes",
        body: `${issue.category} · ${issue.tag_code}`,
        href: "/reports",
      });
    }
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
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} mine={m.by_uid === user?.uid} />
            ))}
          </ul>
        )}
      </div>

      {canReply && (
        <MessageComposer
          placeholder={staff ? "Reply to the customer…" : "Tell us what you think…"}
          maxLength={1000}
          upload={(file) => uploadImage(file, "issue", issue.id)}
          send={send}
        />
      )}
      {!canReply && <p className="text-xs text-brand-900/50">This report is resolved. Contact us on WhatsApp if you need to reopen it.</p>}
      {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}

      {staff && (
        <div className="flex flex-wrap items-center gap-2 border-t border-brand-900/[0.06] pt-4">
          {open ? (
            <button onClick={() => setStatus("resolved")} disabled={busy} className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-leaf-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
              <CheckCircle2 size={15} /> Mark resolved
            </button>
          ) : (
            <button onClick={() => setStatus("open")} disabled={busy} className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-900/10 disabled:opacity-50">
              <RotateCcw size={15} /> Reopen
            </button>
          )}
          <span className="text-xs text-brand-900/50">Raised {fmtDate(issue.created_at)} by {issue.created_by_name}</span>
        </div>
      )}
    </div>
  );
}
