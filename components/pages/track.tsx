"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { getOrder } from "@/lib/db";
import { fmtDateTime, ugx } from "@/lib/format";
import type { Order } from "@/lib/types";
import { wa } from "@/lib/whatsapp";
import { Icon, Spinner } from "../ui";

const STEPS: Order["status"][] = ["pending", "processing", "ready", "out_for_delivery", "delivered"];
const LABEL: Record<string, string> = { pending: "Order received", processing: "Being prepared", ready: "Ready", out_for_delivery: "Out for delivery", delivered: "Delivered", collected: "Collected", cancelled: "Cancelled" };

function Track() {
  const params = useSearchParams();
  const [ref, setRef] = useState(params.get("ref") || "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null | undefined>();
  const [busy, setBusy] = useState(false);
  const find = async (e?: React.FormEvent) => {
    e?.preventDefault(); if (!ref.trim()) return;
    setBusy(true);
    const o = await getOrder(ref.trim().toUpperCase(), phone.replace(/\s/g, ""));
    // Opened from a link without a phone: only show "not found" after the customer has typed their phone.
    setOrder(o || (e || phone ? null : undefined)); setBusy(false);
  };
  useEffect(() => { if (params.get("ref")) find(); /* eslint-disable-next-line */ }, []);
  const stepIdx = order ? (order.status === "collected" ? 4 : STEPS.indexOf(order.status)) : -1;
  return (
    <section className="mx-auto max-w-2xl px-5 pb-24 pt-36 sm:px-8">
      <h1 className="text-6xl">Track your order</h1>
      <form onSubmit={find} className="card mt-8 grid gap-4 p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="field"><span>Order reference</span><input className="input uppercase" placeholder="MP-…" value={ref} onChange={(e) => setRef(e.target.value)} /></label>
        <label className="field"><span>Phone used</span><input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : "Track"}</button>
      </form>
      {order === null && <p className="mt-6 text-center text-cocoa/70">We couldn&apos;t find that order. Check the reference and phone number, or <a className="underline" href={wa.order(ref)} target="_blank" rel="noopener">ask on WhatsApp</a>.</p>}
      {order && (
        <div className="pop card mt-8 p-6">
          <div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{order.ref}</p><p className="text-sm text-cocoa/60">{fmtDateTime(order.createdAt)}</p></div>
          {order.status === "cancelled" ? <p className="mt-4 text-rose">This order was cancelled.</p> : (
            <ol className="mt-6 grid gap-0">
              {STEPS.map((s, i) => (
                <li key={s} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className={`grid h-8 w-8 place-items-center rounded-full ${i <= stepIdx ? "bg-gold text-espresso" : "bg-champagne text-cocoa/40"}`}>{i <= stepIdx ? <Icon.check className="h-4 w-4" /> : i + 1}</span>
                    {i < STEPS.length - 1 && <span className={`h-8 w-px ${i < stepIdx ? "bg-gold" : "bg-brown/15"}`} />}
                  </div>
                  <p className={`pt-1 ${i <= stepIdx ? "" : "text-cocoa/50"}`}>{s === "delivered" && order.fulfilment === "collection" ? "Collected" : s === "out_for_delivery" && order.fulfilment === "collection" ? "Awaiting collection" : LABEL[s]}</p>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-6 flex justify-between border-t border-brown/10 pt-4"><span>Total</span><span className="font-medium">{ugx(order.total)}</span></div>
          <p className="mt-1 text-sm text-cocoa/70">Payment: <b>{order.paymentStatus === "paid" ? "Paid ✓" : order.paymentStatus === "pending" ? "Awaiting verification" : order.paymentStatus}</b></p>
        </div>
      )}
    </section>
  );
}
export default function TrackPage() { return <Suspense><Track /></Suspense>; }
