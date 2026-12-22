"use client";

import { useState } from "react";
import type { Bucket } from "@/lib/reports";

const compact = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${+(n / 1e3).toFixed(1)}K` : n.toLocaleString("en-NG"));

function niceMax(v: number) {
  if (v <= 0) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Single-series column chart: thin rounded columns, hairline grid, hover/focus tooltip, table view. */
export function ColumnChart({
  title,
  subtitle,
  data,
  format,
  axisPrefix = "",
}: {
  title: string;
  subtitle?: string;
  data: Bucket[];
  format: (n: number) => string;
  axisPrefix?: string;
}) {
  const [table, setTable] = useState(false);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const total = data.reduce((n, d) => n + d.value, 0);
  const last = data.length - 1;

  return (
    <figure className="rounded-2xl border border-brand-900/[0.06] bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <figcaption className="text-base font-bold text-brand-900">{title}</figcaption>
          {subtitle && <p className="text-xs font-semibold text-brand-900/50">{subtitle}</p>}
        </div>
        <button onClick={() => setTable(!table)} className="text-xs font-semibold text-brand-700 hover:text-brand-800">
          {table ? "View chart" : "View as table"}
        </button>
      </div>

      {table ? (
        <table className="mt-4 w-full text-left text-sm">
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-brand-900/[0.06] first:border-0">
                <th className="py-2 font-semibold text-brand-900/70">{d.label}</th>
                <td className="py-2 text-right font-bold text-brand-900">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="mt-5" role="img" aria-label={`${title}. ${data.map((d) => `${d.label}: ${format(d.value)}`).join(", ")}`}>
          <div className="flex">
            <div className="flex h-44 w-12 shrink-0 flex-col justify-between pr-2 text-right text-[11px] font-semibold text-brand-900/45" aria-hidden="true">
              <span>{axisPrefix}{compact(max)}</span>
              <span>{axisPrefix}{compact(max / 2)}</span>
              <span>{axisPrefix}0</span>
            </div>
            <div className="relative h-44 flex-1">
              <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-brand-100" />
              <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-brand-100" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-brand-100" />
              <div className="absolute inset-0 flex">
                {data.map((d, i) => {
                  const pct = (d.value / max) * 100;
                  return (
                    <div key={d.label} tabIndex={0} className="group relative flex flex-1 items-end justify-center outline-none">
                      <div className="absolute inset-0 rounded-lg group-hover:bg-brand-50 group-focus-visible:bg-brand-50" />
                      <div
                        className="relative w-[60%] max-w-6 rounded-t-[4px] bg-brand-700"
                        style={{ height: `${pct}%`, minHeight: d.value > 0 ? 2 : 0 }}
                      />
                      {i === last && d.value > 0 && (
                        <span
                          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-bold text-brand-900"
                          style={{ bottom: `calc(${pct}% + 4px)` }}
                        >
                          {format(d.value)}
                        </span>
                      )}
                      <div
                        role="tooltip"
                        className="pointer-events-none absolute left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-brand-900 px-2.5 py-1.5 text-xs font-bold text-white shadow-lift group-hover:block group-focus-visible:block"
                        style={{ bottom: `calc(${pct}% + 24px)` }}
                      >
                        {d.label}: {format(d.value)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="mt-2 flex pl-12" aria-hidden="true">
            {data.map((d) => (
              <span key={d.label} className="min-w-0 flex-1 truncate text-center text-[11px] font-semibold text-brand-900/55">
                {d.label}
              </span>
            ))}
          </div>
          {total === 0 && <p className="mt-3 text-center text-xs font-semibold text-brand-900/45">No activity in this period yet.</p>}
        </div>
      )}
    </figure>
  );
}
