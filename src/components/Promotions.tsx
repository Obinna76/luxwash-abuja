"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Megaphone, Share2 } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { SubPageHeader } from "./SubPageHeader";
import { Card, EmptyState, Skeleton, primaryBtn, secondaryBtn } from "./dashboard/ui";
import { transformed } from "@/lib/cloudinary";
import type { Promotion } from "@/lib/promotions";

const until = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

/** Loads live offers from the server. `failed` covers both "not available" and network errors. */
function useLive<T>(url: string, key: "promotions" | "promotion") {
  const [state, setState] = useState<{ data: T | null; failed: boolean }>({ data: null, failed: false });
  useEffect(() => {
    let current = true;
    fetch(url)
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const body = await r.json();
        if (current) setState({ data: body[key] as T, failed: false });
      })
      .catch(() => current && setState({ data: null, failed: true }));
    return () => {
      current = false;
    };
  }, [url, key]);
  return state;
}

function Frame({ title, backHref, children }: { title: string; backHref: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <SubPageHeader title={title} backHref={backHref} />
      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">{children}</main>
    </div>
  );
}

export function PromotionList() {
  const { user } = useAuth();
  const { data, failed } = useLive<Promotion[]>("/api/promotions", "promotions");

  return (
    <Frame title="Promotions" backHref={user ? "/dashboard" : "/"}>
      {failed ? (
        <Card>
          <EmptyState icon={Megaphone} title="Couldn't load offers" text="Check your connection and reload the page." />
        </Card>
      ) : !data ? (
        <Skeleton className="h-28 rounded-2xl" />
      ) : data.length === 0 ? (
        <Card>
          <EmptyState icon={Megaphone} title="No offers right now" text="Check back soon." />
        </Card>
      ) : (
        <ul className="space-y-4">
          {data.map((p) => (
            <li key={p.id}>
              <Link href={`/promotions/${p.id}`} className="block overflow-hidden rounded-2xl border border-brand-900/[0.06] bg-white shadow-card transition hover:shadow-lift">
                {p.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={transformed(p.image, "c_fill,w_1200,h_600,f_auto,q_auto")} alt="" className="aspect-[2/1] w-full bg-brand-50 object-cover" />
                )}
                <div className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold text-brand-900">{p.headline}</h2>
                    <p className="mt-1 line-clamp-2 text-sm text-brand-900/65">{p.description}</p>
                    <p className="mt-2 text-xs font-semibold text-brand-700">Ends {until(p.end_date)}</p>
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-brand-900/35" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Frame>
  );
}

export function PromotionDetail({ id }: { id: string }) {
  const { data: p, failed } = useLive<Promotion>(`/api/promotions/${encodeURIComponent(id)}`, "promotion");
  const [note, setNote] = useState("");

  async function share(promotion: Promotion) {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title: promotion.headline, text: promotion.description, url });
      await navigator.clipboard.writeText(url);
      setNote("Link copied.");
    } catch (err) {
      if ((err as Error).name !== "AbortError") setNote("Couldn't share. Copy the address from your browser instead.");
    }
  }

  const internal = p?.button_link.startsWith("/");
  const buttonClass = `${primaryBtn} flex-1`;

  return (
    <Frame title="Offer" backHref="/promotions">
      {failed ? (
        <Card>
          <EmptyState icon={Megaphone} title="This offer isn't available" text="It may have ended. See what's on now." />
          <div className="flex justify-center pb-8">
            <Link href="/promotions" className={primaryBtn}>
              See current offers
            </Link>
          </div>
        </Card>
      ) : !p ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : (
        <Card className="overflow-hidden">
          {p.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={transformed(p.image, "c_limit,w_1400,f_auto,q_auto")} alt="" className="w-full bg-brand-50" />
          )}
          <div className="p-4 sm:p-5">
            <p className="text-xs font-semibold text-brand-700">Ends {until(p.end_date)}</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-900 sm:text-3xl">{p.headline}</h2>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed text-brand-900/70">{p.description}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {internal ? (
                <Link href={p.button_link} className={buttonClass}>
                  {p.button_label} <ArrowRight size={16} />
                </Link>
              ) : (
                <a href={p.button_link} target="_blank" rel="noopener noreferrer" className={buttonClass}>
                  {p.button_label} <ArrowRight size={16} />
                </a>
              )}
              <button onClick={() => share(p)} className={secondaryBtn}>
                <Share2 size={16} /> Share
              </button>
            </div>
            <p role="status" className="mt-2 text-sm text-brand-900/60">
              {note}
            </p>
          </div>
        </Card>
      )}
    </Frame>
  );
}
