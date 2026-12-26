"use client";

import { useEffect } from "react";
import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { useAuth } from "./AuthProvider";
import { MessageBubble, MessageComposer } from "./Messaging";
import { uploadImage } from "@/lib/cloudinary";
import { getDb } from "@/lib/firebase";
import { useSupportMessages } from "@/lib/hooks";
import { markSupportSeen } from "@/lib/headerAlerts";
import { notifyCustomer } from "@/lib/notifications";
import { MAX_SUPPORT_MESSAGE } from "@/lib/support";

/**
 * Live chat between one customer and the team. The customer writes from the Reports page;
 * staff open it from the Support chat tab. Each send also updates the thread's needs_reply flag.
 */
export function SupportChat({ customerId, customerName, staff }: { customerId: string; customerName: string; staff: boolean }) {
  const { user, profile } = useAuth();
  const { data: messages, loading } = useSupportMessages(customerId);
  // Opening the chat counts as reading it, which clears the header dot.
  const newest = messages.at(-1)?.at?.toMillis() ?? 0;
  useEffect(() => {
    if (!staff && newest) markSupportSeen(customerId, newest);
  }, [staff, customerId, newest]);

  async function send(body: string, image?: string) {
    if (!user || !profile) throw new Error("Please log in again.");
    const db = getDb();
    const batch = writeBatch(db);
    const thread = doc(db, "support", customerId);
    const message = doc(collection(db, "support", customerId, "messages"));
    if (staff) {
      batch.update(thread, { needs_reply: false, updated_at: serverTimestamp() });
    } else {
      batch.set(
        thread,
        { customer_id: customerId, customer_name: customerName, needs_reply: true, last_text: body.slice(0, 120) || "📷 Photo", updated_at: serverTimestamp() },
        { merge: true },
      );
    }
    batch.set(message, { text: body, ...(image && { image }), by_uid: user.uid, by_name: profile.name, by_role: profile.role, at: serverTimestamp() });
    await batch.commit();
    if (staff) {
      void notifyCustomer(customerId, { kind: "support", title: "New message from Lux-Wash", body: body.slice(0, 120) || "📷 Photo", href: "/reports" });
    }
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
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} mine={m.by_uid === user?.uid} />
            ))}
          </ul>
        )}
      </div>

      <MessageComposer
        key={customerId}
        placeholder={staff ? "Reply to the customer…" : "Write your message…"}
        maxLength={MAX_SUPPORT_MESSAGE}
        upload={(file) => uploadImage(file, "support", customerId)}
        send={send}
      />
    </div>
  );
}
