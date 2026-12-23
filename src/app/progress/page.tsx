"use client";

import { useState } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Droplets, Inbox, PackageCheck, Shirt, Truck, Wind } from "lucide-react";
import { CustomerPage, HeroPanel } from "@/components/CustomerPage";
import { ItemRow } from "@/components/MyClothes";
import { useAuth } from "@/components/AuthProvider";
import { Card, CardHeader, EmptyState, Skeleton, segBtn } from "@/components/dashboard/ui";
import { useMyItems } from "@/lib/hooks";
import { ITEM_STATUSES, type ItemStatus } from "@/lib/items";

const STAGES: { key: ItemStatus; icon: LucideIcon; blurb: string }[] = [
  { key: "received", icon: Inbox, blurb: "Tagged and checked in" },
  { key: "washing", icon: Droplets, blurb: "In the wash" },
  { key: "drying", icon: Wind, blurb: "Drying and ironing" },
  { key: "ready", icon: PackageCheck, blurb: "Clean and packed" },
  { key: "out_for_delivery", icon: Truck, blurb: "On the way to you" },
];
const label = (k: ItemStatus) => ITEM_STATUSES.find((s) => s.key === k)!.label;

function Content() {
  const { user } = useAuth();
  const { data: items, loading } = useMyItems(user?.uid);
  const [stage, setStage] = useState<ItemStatus | "all">("all");

  const open = items.filter((i) => i.current_status !== "delivered");
  const count = (k: ItemStatus) => open.filter((i) => i.current_status === k).length;
  const cleaning = open.filter((i) => ["received", "washing", "drying"].includes(i.current_status)).length;
  const ready = count("ready") + count("out_for_delivery");
  const delivered = items.length - open.length;

  if (loading) {
    return (
      <>
        <Skeleton className="h-60 rounded-3xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </>
    );
  }

  const groups = STAGES.filter((s) => stage === "all" || s.key === stage)
    .map((s) => ({ ...s, items: open.filter((i) => i.current_status === s.key) }))
    .filter((g) => g.items.length > 0)
    .reverse(); // furthest along first

  return (
    <>
      <HeroPanel>
        <p className="text-sm font-medium text-white/60">Laundry in progress</p>
        <h2 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {open.length === 0 ? "All caught up" : `${open.length} item${open.length === 1 ? "" : "s"} with us`}
        </h2>
        <p className="mt-2 text-sm text-white/70">
          {cleaning} being cleaned · {ready} ready or on the way · {delivered} delivered
        </p>

        {/* Stage pipeline */}
        <ol className="mt-7 grid grid-cols-5 gap-1.5 sm:gap-3">
          {STAGES.map((s) => {
            const n = count(s.key);
            const active = stage === s.key;
            return (
              <li key={s.key}>
                <button
                  onClick={() => setStage(active ? "all" : s.key)}
                  aria-pressed={active}
                  className={`group flex w-full flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center transition sm:px-2 ${
                    active ? "bg-white text-brand-900" : "bg-white/[0.07] hover:bg-white/[0.14]"
                  }`}
                >
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-full sm:h-10 sm:w-10 ${
                      active ? "bg-brand-700 text-white" : n > 0 ? "bg-leaf-400 text-brand-900" : "bg-white/10 text-white/50"
                    }`}
                  >
                    <s.icon size={17} />
                  </span>
                  <span className="text-xl font-extrabold tabular-nums leading-none sm:text-2xl">{n}</span>
                  <span className={`hidden text-[11px] font-semibold leading-tight sm:block ${active ? "text-brand-900/60" : "text-white/60"}`}>
                    {label(s.key)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-center text-[11px] text-white/45 sm:hidden">Tap a stage to filter</p>
      </HeroPanel>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button onClick={() => setStage("all")} className={segBtn(stage === "all")}>
          All stages <span className="tabular-nums opacity-70">{open.length}</span>
        </button>
        {STAGES.map((s) => (
          <button key={s.key} onClick={() => setStage(s.key)} className={segBtn(stage === s.key)}>
            {label(s.key)} <span className="tabular-nums opacity-70">{count(s.key)}</span>
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={Shirt}
            title={stage === "all" ? "Nothing in progress" : `No items at ${label(stage)}`}
            text={stage === "all" ? "Book a pickup and you can follow every item here, stage by stage." : "Choose another stage to see where your items are."}
          />
        </Card>
      ) : (
        groups.map((g) => (
          <Card key={g.key}>
            <CardHeader icon={g.icon} title={label(g.key)} subtitle={`${g.blurb} · ${g.items.length} item${g.items.length === 1 ? "" : "s"}`} />
            <ul className="divide-y divide-brand-900/[0.06]">
              {g.items.map((i) => (
                <ItemRow key={i.id} item={i} />
              ))}
            </ul>
          </Card>
        ))
      )}

      <Link
        href="/clothes"
        className="flex items-center justify-between rounded-2xl border border-brand-900/[0.06] bg-white p-4 text-sm font-semibold text-brand-900 shadow-card transition hover:bg-brand-50/50 sm:p-5"
      >
        <span>
          See all my clothes <span className="font-normal text-brand-900/55">· including {delivered} delivered</span>
        </span>
        <ArrowRight size={16} className="text-brand-700" />
      </Link>
    </>
  );
}

export default function ProgressPage() {
  return (
    <CustomerPage title="In progress">
      <Content />
    </CustomerPage>
  );
}
