"use client";

import { useState } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Droplets, Inbox, PackageCheck, Shirt, Truck, Wind } from "lucide-react";
import { CustomerPage, HeroPanel } from "@/components/CustomerPage";
import { ItemRow } from "@/components/MyClothes";
import { useAuth } from "@/components/AuthProvider";
import { Card, CardHeader, EmptyState, Skeleton, primaryBtn } from "@/components/dashboard/ui";
import { useMyItemTotal, useMyOpenItems } from "@/lib/hooks";
import { ITEM_STATUSES, type ItemStatus } from "@/lib/items";

const STAGES: { key: ItemStatus; short: string; icon: LucideIcon; blurb: string }[] = [
  { key: "received", short: "Received", icon: Inbox, blurb: "Tagged and checked in" },
  { key: "washing", short: "Washing", icon: Droplets, blurb: "In the wash" },
  { key: "drying", short: "Drying", icon: Wind, blurb: "Drying and ironing" },
  { key: "ready", short: "Ready", icon: PackageCheck, blurb: "Clean and packed" },
  { key: "out_for_delivery", short: "Delivery", icon: Truck, blurb: "On the way to you" },
];
const label = (k: ItemStatus) => ITEM_STATUSES.find((s) => s.key === k)!.label;

function Content() {
  const { user } = useAuth();
  const { data: open, loading } = useMyOpenItems(user?.uid);
  const total = useMyItemTotal(user?.uid, open.length);
  const [stage, setStage] = useState<ItemStatus | "all">("all");

  const count = (k: ItemStatus) => open.filter((i) => i.current_status === k).length;
  const cleaning = open.filter((i) => ["received", "washing", "drying"].includes(i.current_status)).length;
  const ready = count("ready") + count("out_for_delivery");
  const delivered = total === null ? null : Math.max(0, total - open.length);

  if (loading) {
    return (
      <>
        <Skeleton className="h-44 rounded-3xl" />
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
        <p className="text-xs font-medium text-white/60">Laundry in progress</p>
        <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {open.length === 0 ? "All caught up" : `${open.length} item${open.length === 1 ? "" : "s"} with us`}
        </h2>
        <p className="mt-0.5 text-xs text-white/70">
          {cleaning} being cleaned · {ready} ready or on the way{delivered !== null && ` · ${delivered} delivered`}
        </p>

        {/* Stage pipeline, which doubles as the filter */}
        <ol className="mt-3 grid grid-cols-5">
          {STAGES.map((s, idx) => {
            const n = count(s.key);
            const active = stage === s.key;
            return (
              <li key={s.key} className="relative">
                {idx > 0 && <span aria-hidden className="absolute right-1/2 top-[1.375rem] h-0.5 w-full bg-white/15" />}
                <button
                  onClick={() => setStage(active ? "all" : s.key)}
                  aria-pressed={active}
                  aria-label={`${label(s.key)}: ${n}`}
                  className={`relative flex w-full flex-col items-center gap-1 rounded-xl py-1.5 text-center transition ${
                    active ? "bg-white/15" : "hover:bg-white/[0.08]"
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 place-items-center rounded-full ${
                      active ? "bg-white text-brand-900" : n > 0 ? "bg-leaf-400 text-brand-900" : "bg-brand-800 text-white/50 ring-1 ring-inset ring-white/15"
                    }`}
                  >
                    <s.icon size={15} />
                  </span>
                  <span className={`text-base font-extrabold tabular-nums leading-none sm:text-xl ${n || active ? "" : "text-white/40"}`}>{n}</span>
                  <span className="text-[10px] font-semibold leading-tight text-white/65 sm:text-xs">{s.short}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </HeroPanel>

      {stage !== "all" && (
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="text-brand-900/60">
            Showing <span className="font-semibold text-brand-900">{label(stage)}</span>
          </p>
          <button onClick={() => setStage("all")} className="font-semibold text-brand-700 hover:text-brand-800">
            Show all stages
          </button>
        </div>
      )}

      {groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={Shirt}
            title={stage === "all" ? "Nothing in progress" : `No items at ${label(stage)}`}
            text={stage === "all" ? "Book a pickup and you can follow every item here, stage by stage." : "Choose another stage to see where your items are."}
          />
          {stage === "all" && (
            <div className="-mt-4 flex justify-center pb-8">
              <Link href="/pickups" className={primaryBtn}>
                Book a pickup
              </Link>
            </div>
          )}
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
          See all my clothes{" "}
          {delivered !== null && <span className="font-normal text-brand-900/55">· including {delivered} delivered</span>}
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
