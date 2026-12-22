export type Granularity = "day" | "week" | "month";
export type Bucket = { label: string; value: number };

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const startOfWeek = (d: Date) => {
  const s = startOfDay(d);
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); // Monday
  return s;
};
export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

const short = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-NG", opts);

/** Start dates (oldest first) for the buckets shown on a chart, ending with the current one. */
export function bucketStarts(g: Granularity, now = new Date()): Date[] {
  const out: Date[] = [];
  if (g === "day") {
    for (let i = 13; i >= 0; i--) out.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i));
  } else if (g === "week") {
    const w = startOfWeek(now);
    for (let i = 7; i >= 0; i--) out.push(new Date(w.getFullYear(), w.getMonth(), w.getDate() - i * 7));
  } else {
    for (let i = 5; i >= 0; i--) out.push(new Date(now.getFullYear(), now.getMonth() - i, 1));
  }
  return out;
}

export function bucketLabel(g: Granularity, d: Date) {
  return g === "month" ? short(d, { month: "short" }) : short(d, { day: "numeric", month: "short" });
}

/** Sums `value` into the bucket each `date` falls in. Dates outside the window are ignored. */
export function bucketize(rows: { date: Date; value: number }[], g: Granularity, now = new Date()): Bucket[] {
  const starts = bucketStarts(g, now);
  const sums = starts.map(() => 0);
  for (const r of rows) {
    let idx = -1;
    for (let i = starts.length - 1; i >= 0; i--) {
      if (r.date >= starts[i]) {
        idx = i;
        break;
      }
    }
    if (idx >= 0) sums[idx] += r.value;
  }
  return starts.map((s, i) => ({ label: bucketLabel(g, s), value: sums[i] }));
}

/** Earliest date needed to cover every granularity's window. */
export const windowStart = (g: Granularity, now = new Date()) => bucketStarts(g, now)[0];

export function csvEscape(v: string | number) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
