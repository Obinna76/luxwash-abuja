"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Gift, Share2, UserRound, Users } from "lucide-react";
import { CustomerPage, HeroPanel } from "@/components/CustomerPage";
import { HeroToggle, PromoImageCard } from "@/components/PromoImageCard";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Card, CardHeader, EmptyState, Skeleton, primaryBtn, secondaryBtn } from "@/components/dashboard/ui";
import { FREE_PER_REFERRAL, type ReferralSummary } from "@/lib/referrals";

const day = (ms: number | null) => (ms ? new Date(ms).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "");

function Content() {
  const { user } = useAuth();
  const [data, setData] = useState<ReferralSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!user) return;
    let current = true;
    user
      .getIdToken()
      .then((token) => fetch("/api/referrals/me", { headers: { Authorization: `Bearer ${token}` } }))
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const body = await r.json();
        if (current) setData(body);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [user]);

  if (failed) {
    return (
      <Card>
        <EmptyState icon={Gift} title="Couldn't load your referrals" text="Check your connection and reload the page." />
      </Card>
    );
  }
  if (!data) {
    return (
      <>
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </>
    );
  }

  const link = `${window.location.origin}/signup?ref=${data.code}`;
  const message = `Join me on Lux-Wash for laundry pickup and delivery in Abuja. Sign up with my link: ${link}`;

  async function copy(value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNote(done);
    } catch {
      setNote("Couldn't copy. Press and hold the text to copy it.");
    }
  }

  async function share() {
    if (!navigator.share) return copy(link, "Link copied.");
    try {
      await navigator.share({ title: "Lux-Wash Abuja", text: "Join me on Lux-Wash. Sign up with my link:", url: link });
    } catch (err) {
      if ((err as Error).name !== "AbortError") copy(link, "Link copied.");
    }
  }

  const stats = [
    { label: "Friends joined", value: data.referred.length },
    { label: "Clothes earned", value: data.earned },
    { label: "Clothes used", value: data.used },
  ];

  const howItWorks = (
    <p className="text-sm leading-relaxed text-white/75">
      Get {FREE_PER_REFERRAL} free clothes each time a friend signs up with your link and pays for their first plan. They&apos;re used
      automatically when you go over your weekly limit, and they never expire.
    </p>
  );

  return (
    <>
      <PromoImageCard
        placement="show_on_referrals"
        toggleLabel="How it works"
        badge={
          <>
            <p className="text-[11px] font-semibold text-white/80 sm:text-sm">Free clothes left</p>
            <p className="text-2xl font-extrabold leading-none tabular-nums tracking-tight sm:mt-1 sm:text-5xl">{data.balance}</p>
          </>
        }
        fallback={
          <HeroPanel>
            <p className="text-xs font-medium text-white/60">Free clothes left</p>
            <p className="mt-0.5 text-3xl font-extrabold tabular-nums tracking-tight">{data.balance}</p>
            <HeroToggle label="How it works">{howItWorks}</HeroToggle>
          </HeroPanel>
        }
      >
        {howItWorks}
      </PromoImageCard>

      <Card>
        <CardHeader icon={Share2} title="Invite a friend" subtitle="Share your link or give them your code" />
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-50/70 p-4">
            <div>
              <p className="text-xs font-medium text-brand-900/55">Your code</p>
              <p className="font-mono text-2xl font-extrabold tracking-widest text-brand-900">{data.code}</p>
            </div>
            <button onClick={() => copy(data.code, "Code copied.")} className={secondaryBtn}>
              <Copy size={15} /> Copy
            </button>
          </div>
          <p className="break-all text-sm text-brand-900/60">{link}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={share} className={`${primaryBtn} flex-1`}>
              <Share2 size={16} /> Share link
            </button>
            <button onClick={() => copy(link, "Link copied.")} className={secondaryBtn}>
              <Copy size={15} /> Copy link
            </button>
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={secondaryBtn}>
              WhatsApp
            </a>
          </div>
          <p role="status" className="text-sm font-semibold text-leaf-600">
            {note}
          </p>
        </div>
      </Card>

      <dl className="grid grid-cols-3 divide-x divide-brand-900/[0.06] rounded-2xl border border-brand-900/[0.06] bg-white py-3 text-center shadow-card">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse justify-end gap-1 px-2">
            <dt className="text-xs font-medium text-brand-900/55">{s.label}</dt>
            <dd className="text-2xl font-extrabold tabular-nums text-brand-900">{s.value}</dd>
          </div>
        ))}
      </dl>

      {data.referredBy && (
        <Card>
          <div className="flex items-center gap-3 p-4 sm:px-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
              <UserRound size={18} />
            </span>
            <div>
              <p className="text-xs font-medium text-brand-900/55">You were referred by</p>
              <p className="font-bold text-brand-900">{data.referredBy}</p>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader icon={Users} title="People you referred" subtitle={`${data.referred.length} so far`} />
        {data.referred.length === 0 ? (
          <EmptyState icon={Users} title="No one yet" text="Friends who sign up with your link or code will show here." />
        ) : (
          <ul className="divide-y divide-brand-900/[0.06]">
            {data.referred.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-brand-900">{r.name}</p>
                  <p className="text-xs text-brand-900/55">Joined {day(r.joined)}</p>
                </div>
                {r.status === "rewarded" ? (
                  <Badge tone="green">
                    <Check size={12} /> +{FREE_PER_REFERRAL} earned
                  </Badge>
                ) : (
                  <Badge tone="amber">Waiting for payment</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default function ReferralsPage() {
  return (
    <CustomerPage title="Refer & earn">
      <Content />
    </CustomerPage>
  );
}
