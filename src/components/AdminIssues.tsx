"use client";

import { useMemo, useState } from "react";
import { collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { AlertTriangle, ChevronDown, ImagePlus, Loader2, Plus, X } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { Badge, EmptyState, Skeleton, primaryBtn, secondaryBtn, segBtn } from "./dashboard/ui";
import { IssueThread } from "./IssueThread";
import { getDb } from "@/lib/firebase";
import { useAllIssues, useCustomers, useItemsOf } from "@/lib/hooks";
import { ISSUE_CATEGORIES, MAX_ISSUE_PHOTOS, type Issue, type IssueCategory } from "@/lib/issues";
import { ACCEPTED_IMAGE_TYPES, uploadImage } from "@/lib/cloudinary";
import { statusName } from "@/lib/items";
import { notifyCustomer } from "@/lib/notifications";
import { fmtDate } from "@/lib/subscriptions";

const input = "w-full rounded-lg border border-brand-900/10 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

function NewReport({ onDone }: { onDone: () => void }) {
  const { user, profile } = useAuth();
  const { data: customers } = useCustomers();
  const [q, setQ] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [itemId, setItemId] = useState("");
  const [category, setCategory] = useState<IssueCategory>(ISSUE_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const { data: items } = useItemsOf(customerId || undefined);
  const customer = customers.find((c) => c.id === customerId);
  const matches = q.trim()
    ? customers.filter((c) => [c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(q.trim().toLowerCase()))).slice(0, 6)
    : [];
  const item = items.find((i) => i.id === itemId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !profile || !customer || !item) return;
    setError("");
    try {
      setBusy("Creating report…");
      const ref = doc(collection(getDb(), "issues"));
      const photos: string[] = [];
      for (let i = 0; i < files.length; i++) {
        setBusy(`Uploading photo ${i + 1} of ${files.length}…`);
        photos.push(await uploadImage(files[i], "issue", ref.id));
      }
      setBusy("Saving…");
      await setDoc(ref, {
        customer_id: customer.id,
        customer_name: customer.name,
        item_id: item.id,
        tag_code: item.tag_code,
        item_type: item.type,
        category,
        description: description.trim(),
        photos,
        status: "open",
        created_by_name: profile.name,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      void notifyCustomer(customer.id, {
        kind: "report",
        title: "New problem report",
        body: `${category} · ${item.type} (${item.tag_code})`,
        href: "/reports",
      });
      onDone();
    } catch (err) {
      setError((err as Error).message || "Could not create the report.");
    }
    setBusy("");
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-brand-900">New problem report</h2>
        <button type="button" onClick={onDone} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-brand-900/50 hover:bg-brand-50">
          <X size={18} />
        </button>
      </div>

      <div>
        <label className="text-sm font-semibold text-brand-900/80">Customer</label>
        {customer ? (
          <div className="mt-1.5 flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2.5 text-sm">
            <span className="font-semibold">{customer.name} <span className="font-normal text-brand-900/55">· {customer.phone}</span></span>
            <button type="button" onClick={() => { setCustomerId(""); setItemId(""); }} className="text-xs font-semibold text-brand-700">Change</button>
          </div>
        ) : (
          <>
            <input className={`${input} mt-1.5`} placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            {matches.map((c) => (
              <button key={c.id} type="button" onClick={() => { setCustomerId(c.id); setQ(""); }} className="mt-2 block w-full rounded-lg bg-brand-50 px-3 py-2 text-left text-sm hover:bg-brand-100">
                <span className="font-semibold">{c.name}</span> <span className="text-brand-900/55">{c.phone}</span>
              </button>
            ))}
          </>
        )}
      </div>

      {customer && (
        <div>
          <label className="text-sm font-semibold text-brand-900/80">Item</label>
          <select className={`${input} mt-1.5`} value={itemId} onChange={(e) => setItemId(e.target.value)} required>
            <option value="">{items.length ? "Choose the item…" : "This customer has no items yet"}</option>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.tag_code} · {i.type} · {statusName(i.current_status)}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold text-brand-900/80">What is the problem?</span>
          <select className={`${input} mt-1.5`} value={category} onChange={(e) => setCategory(e.target.value as IssueCategory)}>
            {ISSUE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-brand-900/80">Photos (up to {MAX_ISSUE_PHOTOS})</span>
          <input
            type="file"
            multiple
            accept={ACCEPTED_IMAGE_TYPES}
            onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, MAX_ISSUE_PHOTOS))}
            className="mt-1.5 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-700"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-semibold text-brand-900/80">Details for the customer</span>
        <textarea
          className={`${input} mt-1.5 min-h-24`}
          maxLength={1000}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what you found, for example: a coffee stain on the left sleeve that did not come out."
        />
      </label>

      {files.length > 0 && (
        <p className="flex items-center gap-2 text-xs text-brand-900/55"><ImagePlus size={14} /> {files.length} photo{files.length > 1 ? "s" : ""} selected</p>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onDone} className={secondaryBtn}>Cancel</button>
        <button disabled={!!busy || !customer || !item || !description.trim()} className={primaryBtn}>
          {busy ? <><Loader2 size={15} className="animate-spin" /> {busy}</> : "Send report to customer"}
        </button>
      </div>
    </form>
  );
}

function ReportRow({ issue }: { issue: Issue }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 p-4 text-left sm:p-5">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${issue.status === "open" ? "bg-amber-50 text-amber-600" : "bg-leaf-50 text-leaf-600"}`}>
          <AlertTriangle size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-brand-900">{issue.customer_name} · {issue.category}</p>
          <p className="truncate text-xs text-brand-900/55">{issue.item_type} · <span className="font-mono">{issue.tag_code}</span> · {fmtDate(issue.created_at)}</p>
        </div>
        <Badge tone={issue.status === "open" ? "amber" : "green"}>{issue.status === "open" ? "Open" : "Resolved"}</Badge>
        <ChevronDown size={18} className={`shrink-0 text-brand-900/40 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-brand-900/[0.06] p-4 sm:p-5">
          <IssueThread issue={issue} staff />
        </div>
      )}
    </li>
  );
}

export function AdminIssues() {
  const { data: issues, loading } = useAllIssues();
  const [filter, setFilter] = useState<"open" | "resolved" | "all">("open");
  const [creating, setCreating] = useState(false);
  const counts = useMemo(() => ({
    open: issues.filter((i) => i.status === "open").length,
    resolved: issues.filter((i) => i.status === "resolved").length,
    all: issues.length,
  }), [issues]);
  const shown = issues.filter((i) => filter === "all" || i.status === filter);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["open", "resolved", "all"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={segBtn(filter === f)}>
              {f === "open" ? "Open" : f === "resolved" ? "Resolved" : "All"} <span className="tabular-nums opacity-70">{counts[f]}</span>
            </button>
          ))}
        </div>
        {!creating && (
          <button onClick={() => setCreating(true)} className={primaryBtn}>
            <Plus size={16} /> New report
          </button>
        )}
      </div>

      {creating && <NewReport onDone={() => setCreating(false)} />}

      {loading ? (
        <div className="space-y-2">{[0, 1, 2].map((k) => <Skeleton key={k} className="h-20" />)}</div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
          <EmptyState icon={AlertTriangle} title="No reports" text="Raise a report when an item has a problem, such as a stain that did not come out." />
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((i) => <ReportRow key={i.id} issue={i} />)}
        </ul>
      )}
    </section>
  );
}
