"use client";

import Link from "next/link";
import { ArrowRight, Shirt } from "lucide-react";
import { useMyItemTotal, useMyOpenItems, useMyRecentItems } from "@/lib/hooks";
import { ITEM_STATUSES, type Item } from "@/lib/items";
import { Card, CardHeader, EmptyState, Skeleton } from "./dashboard/ui";
import { ItemRow, mergeItems } from "./MyClothes";

const PREVIEW_COUNT = 4;

/**
 * Most advanced items first, so the customer sees what is closest to ready or delivered.
 * Items still in progress come before delivered ones; within each group, the higher stage wins,
 * then the newest item.
 */
export function previewItems(items: Item[], count = PREVIEW_COUNT) {
  const stage = (i: Item) => ITEM_STATUSES.findIndex((s) => s.key === i.current_status);
  const sorted = [...items].sort((a, b) => {
    const aDone = a.current_status === "delivered" ? 1 : 0;
    const bDone = b.current_status === "delivered" ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    if (stage(a) !== stage(b)) return stage(b) - stage(a);
    return (b.created_at?.toMillis() ?? 0) - (a.created_at?.toMillis() ?? 0);
  });
  return sorted.slice(0, count);
}

export function ClothesPreview({ uid }: { uid: string }) {
  const open = useMyOpenItems(uid);
  const recent = useMyRecentItems(uid, PREVIEW_COUNT); // fills the list when little is in progress
  const loading = open.loading || recent.loading;
  const items = mergeItems(open.data, recent.data);
  const total = useMyItemTotal(uid, open.data.length);
  const shown = previewItems(items);

  return (
    <Card id="clothes">
      <CardHeader
        icon={Shirt}
        title="My clothes"
        subtitle={total ? `${total} tagged item${total === 1 ? "" : "s"} in total` : "Track every tagged item"}
        action={
          items.length > 0 && (
            <Link href="/clothes" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
              View all <ArrowRight size={15} />
            </Link>
          )
        }
      />
      {loading ? (
        <div className="space-y-3 p-4 sm:p-5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <EmptyState
          icon={Shirt}
          title="No clothes yet"
          text="Once we collect your laundry, every item will be tagged and appear here."
        />
      ) : (
        <ul className="divide-y divide-brand-900/[0.06]">
          {shown.map((i) => (
            <ItemRow key={i.id} item={i} />
          ))}
        </ul>
      )}
    </Card>
  );
}
