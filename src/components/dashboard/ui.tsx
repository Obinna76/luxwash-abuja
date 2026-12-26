import type { ReactNode } from "react";
import type { IconType } from "../Logo";

/** Shared building blocks for the customer dashboard. */

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`rounded-2xl border border-brand-900/[0.06] bg-white shadow-card ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({
  icon: Icon,
  title,
  subtitle,
  action,
}: {
  icon: IconType;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-brand-900/[0.06] px-4 py-3 sm:px-5">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
          <Icon size={18} />
        </span>
        <div>
          <h2 className="text-[15px] font-bold text-brand-900">{title}</h2>
          {subtitle && <p className="text-xs text-brand-900/55">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

const badgeTone = {
  green: "bg-leaf-50 text-leaf-600 ring-leaf-500/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-500/20",
  red: "bg-red-50 text-red-700 ring-red-500/20",
  blue: "bg-brand-50 text-brand-700 ring-brand-500/20",
  gray: "bg-slate-50 text-slate-600 ring-slate-500/20",
};

export type BadgeTone = keyof typeof badgeTone;

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold leading-4 ring-1 ring-inset ${badgeTone[tone]}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-brand-100/60 ${className}`} />;
}

export const inputClass =
  "mt-1.5 w-full rounded-lg border border-brand-900/10 bg-white px-3.5 py-2.5 text-sm text-brand-900 outline-none transition placeholder:text-brand-900/35 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

export const labelClass = "block text-sm font-semibold text-brand-900/80";

export const primaryBtn =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap [&_svg]:size-3.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60";

export const secondaryBtn =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap [&_svg]:size-3.5 rounded-lg border border-brand-900/10 bg-white px-3 py-2 text-xs font-semibold text-brand-900 transition hover:bg-brand-50 disabled:opacity-60";

export function EmptyState({ icon: Icon, title, text }: { icon: IconType; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-700">
        <Icon size={22} />
      </span>
      <p className="mt-3 text-sm font-semibold text-brand-900">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-brand-900/55">{text}</p>
    </div>
  );
}

/** Segmented filter button (used for tabs/filters inside cards). */
export const segBtn = (active: boolean) =>
  `whitespace-nowrap inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
    active ? "bg-brand-700 text-white" : "bg-white text-brand-900/70 ring-1 ring-inset ring-brand-900/10 hover:bg-brand-50"
  }`;

export function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  tone = "brand",
  onClick,
}: {
  icon?: IconType;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "brand" | "amber" | "red" | "green";
  /** When set, the whole tile is a button (e.g. jump to the section it summarises). */
  onClick?: () => void;
}) {
  const ic = { brand: "bg-brand-50 text-brand-700", amber: "bg-amber-50 text-amber-600", red: "bg-red-50 text-red-600", green: "bg-leaf-50 text-leaf-600" }[tone];
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`rounded-2xl border border-brand-900/[0.06] bg-white p-4 shadow-card sm:p-5 ${
        onClick ? "w-full text-left transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-brand-900/55 sm:text-sm">{label}</p>
        {Icon && (
          <span className={`grid h-8 w-8 place-items-center rounded-lg ${ic}`}>
            <Icon size={16} />
          </span>
        )}
      </div>
      <p className="mt-2 truncate text-xl font-extrabold tracking-tight text-brand-900 tabular-nums sm:text-2xl">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-brand-900/50">{hint}</p>}
    </Tag>
  );
}
