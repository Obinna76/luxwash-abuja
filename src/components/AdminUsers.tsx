"use client";

import { Badge } from "./dashboard/ui";
import { useState } from "react";
import { Copy, KeyRound, UserPlus } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useAllUsers, useAllSubscriptions } from "@/lib/hooks";
import { isLive } from "@/lib/subscriptions";

const input = "w-full rounded-lg border border-brand-900/10 bg-white px-3 py-2.5 text-sm text-brand-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";
const roleLabel: Record<string, string> = { customer: "Customer", accountant: "Accountant", admin: "Admin" };

async function call(token: string, body: object) {
  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed.");
  return data;
}

function CreateUser({ onDone }: { onDone: (msg: string) => void }) {
  const { user } = useAuth();
  const empty = { name: "", email: "", phone: "", address: "", password: "", role: "customer" };
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await call(await user!.getIdToken(), { action: "create", ...f });
      onDone(`Created ${roleLabel[f.role]} account for ${f.email}.`);
      setF(empty);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-brand-900/[0.06] bg-white p-6 shadow-card sm:grid-cols-2">
      <h2 className="flex items-center gap-2 text-base font-bold text-brand-900 sm:col-span-2">
        <UserPlus size={20} /> Create a user
      </h2>
      <input required placeholder="Full name" className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <input required type="email" placeholder="Email" className={input} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <input placeholder="Phone (e.g. 0701 234 5678)" className={input} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <input placeholder="Pickup address" className={input} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
      <input required type="password" minLength={8} placeholder="Temporary password (8+ characters)" className={input} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      <select className={input} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
        <option value="customer">Customer</option>
        <option value="accountant">Accountant (staff)</option>
        <option value="admin">Admin (staff)</option>
      </select>
      {error && <p role="alert" className="text-sm font-semibold text-red-600 sm:col-span-2">{error}</p>}
      <button disabled={busy} className="whitespace-nowrap rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-800 disabled:opacity-60 sm:col-span-2 sm:justify-self-start">
        {busy ? "Creating…" : "Create user"}
      </button>
    </form>
  );
}

export function AdminUsers() {
  const { user } = useAuth();
  const { data: users, loading } = useAllUsers();
  const { data: subs } = useAllSubscriptions();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "customer" | "accountant" | "admin">("all");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [link, setLink] = useState<{ email: string; url: string } | null>(null);

  async function act(key: string, body: object, ok?: string) {
    setBusy(key);
    setError("");
    setMsg("");
    try {
      const data = await call(await user!.getIdToken(), body);
      if (ok) setMsg(ok);
      return data;
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function resetLink(email: string) {
    const data = await act(`reset-${email}`, { action: "resetLink", email });
    if (data?.link) setLink({ email, url: data.link });
  }

  const q = search.trim().toLowerCase();
  const shown = users.filter(
    (u) =>
      (roleFilter === "all" || u.role === roleFilter) &&
      (!q || [u.name, u.email, u.phone].some((v) => v?.toLowerCase().includes(q))),
  );
  const planOf = (uid: string) => subs.find((s) => s.customer_id === uid && isLive(s));

  return (
    <section className="space-y-6">
      <CreateUser onDone={(m) => setMsg(m)} />

      <div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="mr-2 text-base font-bold text-brand-900">All users · {users.length}</h2>
          {(["all", "customer", "accountant", "admin"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition capitalize ${roleFilter === r ? "bg-brand-700 text-white" : "bg-white text-brand-900/70 ring-1 ring-inset ring-brand-900/10 hover:bg-brand-50"}`}
            >
              {r}
            </button>
          ))}
          <input
            className="ml-auto w-full rounded-lg border border-brand-900/10 bg-white px-3.5 py-2 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 sm:w-64"
            placeholder="Search name, email, phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {msg && <p className="mb-3 rounded-xl bg-leaf-50 px-4 py-3 text-sm font-semibold text-leaf-600">{msg}</p>}
        {error && <p role="alert" className="mb-3 text-sm font-semibold text-red-600">{error}</p>}

        {link && (
          <div className="mb-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-bold">Password reset link for {link.email}</p>
            <p className="mt-1 break-all text-xs">{link.url}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <button onClick={() => navigator.clipboard?.writeText(link.url)} className="inline-flex items-center gap-1 text-xs font-bold text-brand-700">
                <Copy size={14} /> Copy link
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Hello, here is your Lux-Wash password reset link: ${link.url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-leaf-600"
              >
                Send on WhatsApp
              </a>
              <button onClick={() => setLink(null)} className="text-xs font-bold text-brand-900/60">Close</button>
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-brand-900/60">Loading…</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-brand-900/[0.06] bg-white shadow-card">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-brand-50/60 text-xs font-semibold uppercase tracking-wider text-brand-900/50">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => {
                  const plan = planOf(u.id);
                  const isSelf = u.id === user?.uid;
                  return (
                    <tr key={u.id} className="border-t border-brand-900/[0.06] transition hover:bg-brand-50/40">
                      <td className="p-4">
                        <p className="font-bold text-brand-900">
                          {u.name} {isSelf && <span className="text-xs text-brand-900/50">(you)</span>}
                        </p>
                        {u.disabled && <span className="mt-1 inline-block"><Badge tone="red">Disabled</Badge></span>}
                      </td>
                      <td className="p-4">
                        <p>{u.email}</p>
                        <p className="text-xs text-brand-900/55">{u.phone || "—"}</p>
                      </td>
                      <td className="p-4">
                        <select
                          disabled={isSelf || busy === u.id}
                          value={u.role}
                          onChange={(e) => act(u.id, { action: "setRole", uid: u.id, role: e.target.value }, `${u.name} is now ${roleLabel[e.target.value]}.`)}
                          className="rounded-lg border border-brand-900/10 bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-500 disabled:opacity-50"
                        >
                          <option value="customer">Customer</option>
                          <option value="accountant">Accountant</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="p-4">{u.role === "customer" ? (plan ? <Badge tone={plan.status === "active" ? "green" : plan.status === "pending" ? "amber" : "gray"}>{plan.plan_name} · {plan.status}</Badge> : <span className="text-brand-900/45">No plan</span>) : "—"}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={busy === `reset-${u.email}`}
                            onClick={() => resetLink(u.email)}
                            className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 disabled:opacity-50"
                          >
                            <KeyRound size={13} /> Reset password
                          </button>
                          {!isSelf && (
                            <button
                              disabled={busy === u.id}
                              onClick={() =>
                                act(u.id, { action: "setDisabled", uid: u.id, disabled: !u.disabled }, `${u.name} ${u.disabled ? "enabled" : "disabled"}.`)
                              }
                              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${u.disabled ? "bg-leaf-50 text-leaf-600" : "bg-red-50 text-red-700"}`}
                            >
                              {u.disabled ? "Enable" : "Disable"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-brand-900/50">
          Disabling blocks login straight away. Reset links are valid for a limited time. Only the admin sees this tab.
        </p>
      </div>
    </section>
  );
}
