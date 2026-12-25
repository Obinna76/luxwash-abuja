"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown } from "lucide-react";
import { Badge, Card, CardHeader } from "./dashboard/ui";
import { IssueThread } from "./IssueThread";
import { useCustomerIssues } from "@/lib/hooks";
import type { Issue } from "@/lib/issues";
import { fmtDate } from "@/lib/subscriptions";

function IssueRow({ issue, defaultOpen }: { issue: Issue; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const isOpen = issue.status === "open";
  return (
    <li>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-brand-50/40 sm:px-5">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${isOpen ? "bg-amber-50 text-amber-600" : "bg-leaf-50 text-leaf-600"}`}>
          <AlertTriangle size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-brand-900">{issue.category}</p>
          <p className="truncate text-xs text-brand-900/55">
            {issue.item_type} · <span className="font-mono">{issue.tag_code}</span> · {fmtDate(issue.created_at)}
          </p>
        </div>
        <Badge tone={isOpen ? "amber" : "green"}>{isOpen ? "Needs your reply" : "Resolved"}</Badge>
        <ChevronDown size={18} className={`shrink-0 text-brand-900/40 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-brand-900/[0.06] bg-brand-50/20 px-4 py-5 sm:px-5">
          <IssueThread issue={issue} staff={false} />
        </div>
      )}
    </li>
  );
}

/** Problems the team has reported about the customer's clothes, with photos and a reply box. */
export function IssuesCard({ uid, showEmpty = false }: { uid: string; showEmpty?: boolean }) {
  const { data: issues, loading } = useCustomerIssues(uid);
  if (!loading && issues.length === 0 && !showEmpty) return null;
  const openCount = issues.filter((i) => i.status === "open").length;
  const hasOpen = openCount > 0;
  return (
    <Card id="reports">
      <CardHeader
        icon={AlertTriangle}
        title="Reports about your clothes"
        subtitle={hasOpen ? "We found a problem. Tell us what you think." : "Problems we have reported"}
        action={
          hasOpen ? (
            <span className="inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-red-500 px-2 text-xs font-bold leading-6 text-white">{openCount}</span>
          ) : undefined
        }
      />
      {loading ? (
        <p className="px-4 py-3 text-sm text-brand-900/55 sm:px-5">Loading…</p>
      ) : issues.length === 0 ? (
        <p className="px-4 py-6 text-sm text-brand-900/55 sm:px-5">No reports. We will let you know here if anything needs your attention.</p>
      ) : (
        <ul className="divide-y divide-brand-900/[0.06]">
          {issues.map((i, n) => (
            <IssueRow key={i.id} issue={i} defaultOpen={i.status === "open" && n === issues.findIndex((x) => x.status === "open")} />
          ))}
        </ul>
      )}
    </Card>
  );
}
