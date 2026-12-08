"use client";
import Link from "next/link";
import { useNav } from "@/lib/nav";
import { useEffect, useState } from "react";
import { myOrders, signOut, subscribe } from "@/lib/db";
import { fmtDateTime, ugx } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { AuthPanel } from "../auth";

export default function AccountPage() {
  const { user, refreshUser, toast } = useStore();
  const router = useNav();
  const [joined, setJoined] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => { if (user?.role === "customer") myOrders(user.email).then(setOrders); }, [user]);

  if (user) {
    return (
      <section className="mx-auto max-w-3xl px-5 pb-24 pt-36 sm:px-8">
        <p className="font-[family-name:var(--font-script)] text-4xl text-gold">Hello</p>
        <h1 className="text-5xl">{user.name || user.email}</h1>
        <div className="mt-6 flex gap-3">
          {user.role === "admin" && <Link href="/admin" className="btn btn-primary">Admin dashboard</Link>}
          <button className="btn btn-ghost" onClick={async () => { await signOut(); await refreshUser(); }}>Sign out</button>
        </div>
        {user.role === "customer" && !joined && (
          <div className="card mt-8 flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="text-sm">Get our offers, new arrivals and makeup tips by email.</p>
            <button className="btn btn-ghost btn-sm" onClick={async () => { await subscribe(user.email); setJoined(true); toast("You're on our mailing list. Thank you!"); }}>Send me offers</button>
          </div>
        )}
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
      <p className="mt-3 text-center text-sm text-cocoa/70">Use Google, or create an account with your email and a password. Your details fill in automatically when you book, enrol or shop.</p>
      <div className="card mt-8 p-7">
        <AuthPanel onDone={(u) => { if (u.role === "admin") router.push("/admin"); }} />
      </div>
    </section>
  );
}
