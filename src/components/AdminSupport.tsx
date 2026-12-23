"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { Badge, Card, CardHeader } from "./dashboard/ui";
import { SupportChat } from "./SupportChat";
import { useSupportThreads } from "@/lib/hooks";
import type { SupportThread } from "@/lib/support";

/** Staff view of every customer's support chat. Threads waiting for a reply are listed first. */
export function AdminSupport() {
  const { data: threads, loading } = useSupportThreads();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const ordered = [...threads].sort((a, b) => Number(b.needs_reply) - Number(a.needs_reply));
  const selected: SupportThread | undefined = threads.find((t) => t.id === selectedId);

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <Card>
        <CardHeader icon={MessageSquare} title="Conversations" subtitle={`${threads.filter((t) => t.needs_reply).length} waiting for a reply`} />
        {loading ? (
          <p className="px-5 py-4 text-sm text-brand-900/55 sm:px-6">Loading…</p>
        ) : ordered.length === 0 ? (
          <p className="px-5 py-6 text-sm text-brand-900/55 sm:px-6">No support chats yet.</p>
        ) : (
          <ul className="max-h-[560px] divide-y divide-brand-900/[0.06] overflow-y-auto">
            {ordered.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => setSelectedId(t.id)}
                  aria-current={t.id === selectedId}
                  className={`flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-brand-50/40 sm:px-6 ${t.id === selectedId ? "bg-brand-50/60" : ""}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-brand-900">{t.customer_name}</p>
                    <p className="truncate text-xs text-brand-900/55">{t.last_text}</p>
                  </div>
                  {t.needs_reply && <Badge tone="amber">Reply</Badge>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        {selected ? (
          <>
            <CardHeader icon={MessageSquare} title={selected.customer_name} subtitle="Support chat" />
            <div className="p-5 sm:p-6">
              <SupportChat customerId={selected.id} customerName={selected.customer_name} staff />
            </div>
          </>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-brand-900/55 sm:px-6">Select a conversation to reply.</p>
        )}
      </Card>
    </div>
  );
}
