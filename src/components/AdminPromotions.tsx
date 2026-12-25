"use client";

import { useCallback, useEffect, useState } from "react";
import { collection, doc } from "firebase/firestore";
import { Gift, ImagePlus, Loader2, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, checkImage, transformed, uploadImage } from "@/lib/cloudinary";
import { getDb, getFirebaseAuth } from "@/lib/firebase";
import {
  MAX_BUTTON_LABEL,
  MAX_DESCRIPTION,
  MAX_HEADLINE,
  promotionProblem,
  promotionState,
  type Promotion,
  type PromotionFields,
  type PromotionPlacement,
  type PromotionState,
  type PromotionStatus,
} from "@/lib/promotions";
import { LogoIcon, type IconType } from "./Logo";
import { Badge, Card, CardHeader, EmptyState, Skeleton, inputClass, labelClass, primaryBtn, secondaryBtn, type BadgeTone } from "./dashboard/ui";

const STATE: Record<PromotionState, [string, BadgeTone]> = {
  draft: ["Draft", "gray"],
  scheduled: ["Scheduled", "blue"],
  live: ["Live", "green"],
  ended: ["Ended", "amber"],
};

const EMPTY: PromotionFields = {
  headline: "",
  description: "",
  image: "",
  button_label: "",
  button_link: "",
  start_date: "",
  end_date: "",
  status: "draft",
  show_on_referrals: false,
  show_on_plan: false,
};

/** Pages whose top card can use a promotion's image. */
const PLACEMENTS: { key: PromotionPlacement; page: string; card: string; icon: IconType }[] = [
  { key: "show_on_referrals", page: "Refer & earn page", card: "referral card", icon: Gift },
  { key: "show_on_plan", page: "My plan page", card: "plan card", icon: LogoIcon },
];

/** Calls a promotions route as the signed-in admin, and throws the server's message on failure. */
async function api(path: string, method = "GET", body?: object) {
  const token = await getFirebaseAuth().currentUser?.getIdToken();
  const res = await fetch(`/api/promotions${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data;
}

function Editor({ promotion, onClose, onSaved }: { promotion: Promotion | null; onClose: () => void; onSaved: () => void }) {
  const [id] = useState(() => promotion?.id ?? doc(collection(getDb(), "promotions")).id);
  const [f, setF] = useState<PromotionFields>(promotion ?? EMPTY);
  const [file, setFile] = useState<{ file: File; preview: string } | null>(null);
  const [busy, setBusy] = useState<PromotionStatus | "">("");
  const [error, setError] = useState("");
  const published = promotion?.status === "published";

  useEffect(() => () => {
    if (file) URL.revokeObjectURL(file.preview);
  }, [file]);

  const set = (key: keyof PromotionFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [key]: e.target.value });

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    const problem = checkImage(picked);
    setError(problem ?? "");
    if (!problem) setFile({ file: picked, preview: URL.createObjectURL(picked) });
  }

  async function save(status: PromotionStatus) {
    const fields = { ...f, status };
    // Check before uploading, so a missing field doesn't leave an unused image behind.
    const problem = promotionProblem({
      ...fields,
      headline: f.headline.trim(),
      description: f.description.trim(),
      button_label: f.button_label.trim(),
      button_link: f.button_link.trim(),
    });
    if (problem) return setError(problem);
    setBusy(status);
    setError("");
    try {
      const image = file ? await uploadImage(file.file, "promotion", id) : f.image;
      if (promotion) await api(`/${id}`, "PATCH", { ...fields, image });
      else await api("", "POST", { ...fields, image, id });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy("");
    }
  }

  const preview = file?.preview ?? (f.image && transformed(f.image, "c_fill,w_800,h_450,f_auto,q_auto"));

  return (
    <Card>
      <CardHeader icon={Megaphone} title={promotion ? "Edit promotion" : "New promotion"} subtitle="Customers only see published offers, between their dates" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(published ? "published" : "draft");
        }}
        className="space-y-4 p-4 sm:p-5"
      >
        <label className={labelClass}>
          Headline
          <input required maxLength={MAX_HEADLINE} className={inputClass} value={f.headline} onChange={set("headline")} />
        </label>
        <label className={labelClass}>
          Short description
          <textarea rows={3} maxLength={MAX_DESCRIPTION} className={inputClass} value={f.description} onChange={set("description")} />
        </label>

        <div>
          <p className={labelClass}>
            Image <span className="font-normal text-brand-900/45">(optional)</span>
          </p>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="mt-1.5 aspect-video w-full max-w-sm rounded-lg bg-brand-50 object-cover" />
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <label className={`${secondaryBtn} cursor-pointer focus-within:ring-4 focus-within:ring-brand-500/20`}>
              <ImagePlus size={16} /> {preview ? "Change image" : "Add image"}
              <input type="file" accept={ACCEPTED_IMAGE_TYPES} className="sr-only" onChange={pick} />
            </label>
            {preview && (
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setF({ ...f, image: "" });
                }}
                className={`${secondaryBtn} text-red-600`}
              >
                <Trash2 size={16} /> Remove image
              </button>
            )}
          </div>
          <fieldset className="mt-4 space-y-2" disabled={!preview}>
            <legend className={labelClass}>Show this image on</legend>
            {PLACEMENTS.map(({ key, page }) => (
              <label key={key} className="flex items-center gap-2.5 text-sm font-medium text-brand-900">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-brand-700"
                  checked={!!preview && f[key]}
                  onChange={(e) => setF({ ...f, [key]: e.target.checked })}
                />
                {page}
              </label>
            ))}
            <p className="text-xs text-brand-900/55">
              Shows while the promotion is live. Tick more than one promotion for a page and its card scrolls through them. Wide
              3:1 images fit without being cropped.
            </p>
          </fieldset>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Button label
            <input maxLength={MAX_BUTTON_LABEL} placeholder="e.g. See plans" className={inputClass} value={f.button_label} onChange={set("button_label")} />
          </label>
          <label className={labelClass}>
            Button link
            <input placeholder="/plan or https://…" className={inputClass} value={f.button_link} onChange={set("button_link")} />
          </label>
          <label className={labelClass}>
            Start date
            <input type="date" className={inputClass} value={f.start_date} onChange={set("start_date")} />
          </label>
          <label className={labelClass}>
            End date <span className="font-normal text-brand-900/45">(last day shown)</span>
            <input type="date" min={f.start_date} className={inputClass} value={f.end_date} onChange={set("end_date")} />
          </label>
        </div>

        {error && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2 border-t border-brand-900/[0.06] pt-4">
          <button type="button" disabled={!!busy} onClick={() => save("published")} className={primaryBtn}>
            {busy === "published" && <Loader2 size={16} className="animate-spin" />}
            {published ? "Save changes" : "Publish"}
          </button>
          <button type="button" disabled={!!busy} onClick={() => save("draft")} className={secondaryBtn}>
            {busy === "draft" && <Loader2 size={16} className="animate-spin" />}
            {published ? "Unpublish and save" : "Save draft"}
          </button>
          <button type="button" disabled={!!busy} onClick={onClose} className={secondaryBtn}>
            Cancel
          </button>
        </div>
      </form>
    </Card>
  );
}

export function AdminPromotions() {
  const [list, setList] = useState<Promotion[] | null>(null);
  const [editing, setEditing] = useState<Promotion | "new" | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api("?all=1").then(
        (d) => setList(d.promotions),
        (err: Error) => {
          setError(err.message);
          setList([]);
        },
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function act(id: string, method: "PATCH" | "DELETE", body?: object) {
    setBusy(id);
    setError("");
    try {
      await api(`/${id}`, method, body);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy("");
  }

  if (editing) {
    return (
      <Editor
        promotion={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          setError("");
          load();
        }}
      />
    );
  }

  return (
    <Card>
      <CardHeader
        icon={Megaphone}
        title="All promotions"
        subtitle="Banner and Promotions page"
        action={
          <button onClick={() => setEditing("new")} className={primaryBtn}>
            <Plus size={16} /> New
          </button>
        }
      />
      {error && (
        <p role="alert" className="px-4 pt-4 text-sm font-semibold text-red-600 sm:px-5">
          {error}
        </p>
      )}
      {list === null ? (
        <div className="p-4 sm:p-5">
          <Skeleton className="h-16" />
        </div>
      ) : list.length === 0 ? (
        !error && <EmptyState icon={Megaphone} title="No promotions yet" text="Create one and save it as a draft, or publish it straight away." />
      ) : (
        <ul className="divide-y divide-brand-900/[0.06]">
          {list.map((p) => {
            const [text, tone] = STATE[promotionState(p)];
            return (
              <li key={p.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-brand-900">{p.headline}</p>
                    <Badge tone={tone}>{text}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-brand-900/55">
                    {p.start_date || "No start date"} to {p.end_date || "no end date"}
                    {p.image && PLACEMENTS.filter(({ key }) => p[key]).map(({ card }) => ` · On ${card}`)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setEditing(p)} disabled={!!busy} className={secondaryBtn}>
                    <Pencil size={15} /> Edit
                  </button>
                  {p.image &&
                    PLACEMENTS.map(({ key, card, icon: Icon }) => (
                      <button key={key} onClick={() => act(p.id, "PATCH", { [key]: !p[key] })} disabled={!!busy} className={secondaryBtn}>
                        <Icon size={15} /> {p[key] ? `Remove from ${card}` : `Add to ${card}`}
                      </button>
                    ))}
                  <button
                    onClick={() => act(p.id, "PATCH", { status: p.status === "published" ? "draft" : "published" })}
                    disabled={!!busy}
                    className={secondaryBtn}
                  >
                    {busy === p.id && <Loader2 size={15} className="animate-spin" />}
                    {p.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    onClick={() => window.confirm(`Delete "${p.headline}"? This can't be undone.`) && act(p.id, "DELETE")}
                    disabled={!!busy}
                    aria-label={`Delete ${p.headline}`}
                    className={`${secondaryBtn} text-red-600 hover:bg-red-50`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
