import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { naira, plans } from "@/lib/site";

const from = Math.min(...plans.map((p) => p.price));

/** Mobile-only sticky call-to-action bar at the bottom of the landing page. */
export function BottomNav() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-900/[0.08] bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgb(11_27_63/0.08)] backdrop-blur md:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="leading-tight">
          <p className="text-xs text-brand-900/55">Plans from</p>
          <p className="text-base font-extrabold text-brand-900">
            {naira(from)}
            <span className="text-xs font-medium text-brand-900/55"> / month</span>
          </p>
        </div>
        <Link
          href="/signup"
          className="whitespace-nowrap inline-flex items-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
        >
          Get started <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
