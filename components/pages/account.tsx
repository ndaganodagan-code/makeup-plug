"use client";
import Link from "next/link";
import { useNav } from "@/lib/nav";
import { useEffect, useState } from "react";
import { myOrders, signIn, signOut, signUp } from "@/lib/db";
import { fmtDateTime, ugx, validEmail } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { Spinner } from "../ui";
import { GoogleButton } from "../auth";

export default function AccountPage() {
  const { user, refreshUser, toast } = useStore();
  const router = useNav();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => { if (user?.role === "customer") myOrders(user.email).then(setOrders); }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validEmail(f.email)) return toast("Enter a valid email.", "err");
    setBusy(true);
    try {
      const u = mode === "in" ? await signIn(f.email.trim(), f.password) : await signUp(f.name.trim(), f.email.trim(), f.password);
      await refreshUser();
      toast(`Welcome${u.name ? ", " + u.name : ""}!`);
      if (u.role === "admin") router.push("/admin");
    } catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  };

  if (user) {
    return (
      <section className="mx-auto max-w-3xl px-5 pb-24 pt-36 sm:px-8">
        <p className="font-[family-name:var(--font-script)] text-4xl text-gold">Hello</p>
        <h1 className="text-5xl">{user.name || user.email}</h1>
        <div className="mt-6 flex gap-3">
          {user.role === "admin" && <Link href="/admin" className="btn btn-primary">Admin dashboard</Link>}
          <button className="btn btn-ghost" onClick={async () => { await signOut(); await refreshUser(); }}>Sign out</button>
        </div>
        <h2 className="mt-12 text-3xl">Your orders</h2>
        {orders.length === 0 ? <p className="mt-3 text-cocoa/70">No orders yet. <Link href="/shop" className="underline">Visit the shop</Link>.</p> : (
          <ul className="mt-4 grid gap-3">
            {orders.map((o) => (
              <li key={o.id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
                <div><p className="font-medium">{o.ref}</p><p className="text-xs text-cocoa/60">{fmtDateTime(o.createdAt)} · {o.items.length} item(s)</p></div>
                <div className="text-right"><p>{ugx(o.total)}</p><p className="text-xs capitalize text-cocoa/60">{o.status.replace(/_/g, " ")} · {o.paymentStatus}</p></div>
                <Link href={`/track?ref=${o.ref}`} className="btn btn-ghost btn-sm">Track</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }
  return (
    <section className="mx-auto max-w-md px-5 pb-24 pt-36 sm:px-8">
      <h1 className="text-center text-5xl">Sign in</h1>
      <div className="card mt-8 grid gap-4 p-7 text-center">
        <p className="text-sm text-cocoa/70">One tap with your Google account. No passwords, and your details fill in automatically when you book, enrol or shop.</p>
        <GoogleButton />
      </div>
      <details className="mt-6 text-center text-sm text-cocoa/60">
        <summary className="cursor-pointer">Staff sign-in</summary>
        <form onSubmit={submit} className="card mt-4 grid gap-4 p-6 text-left">
          <label className="field"><span>Email</span><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
          <label className="field"><span>Password</span><input className="input" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></label>
          <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : "Sign in"}</button>
        </form>
      </details>
    </section>
  );
}
