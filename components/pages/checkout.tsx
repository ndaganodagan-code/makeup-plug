"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { placeOrder, saveMyPhone, subscribe } from "@/lib/db";
import { OffersBox, SignInGate } from "../auth";
import { clean, ugx, validEmail, validPhone } from "@/lib/format";
import { paymentsEnabled, startPayment } from "@/lib/payments";
import { useStore } from "@/lib/store";
import type { Order } from "@/lib/types";
import { wa } from "@/lib/whatsapp";
import { Icon, Spinner } from "../ui";

const METHODS = [
  { id: "mtn", label: "MTN Mobile Money", hint: "Approve the prompt on your MTN line", color: "#ffcb05" },
  { id: "airtel", label: "Airtel Money", hint: "Approve the prompt on your Airtel line", color: "#e40000" },
  { id: "card", label: "Visa / Mastercard", hint: "Secure card payment", color: "#1a1f71" },
  { id: "on_delivery", label: "Pay on delivery / collection", hint: "Pay with Mobile Money or cash when you receive your order", color: "#b68d40" },
] as const;

export default function CheckoutPage() {
  const { cart, cartTotal, clearCart, settings, toast, user, refreshUser } = useStore();
  const [f, setF] = useState({ name: "", phone: "", email: "", address: "", area: "", notes: "" });
  const [fulfilment, setFulfilment] = useState<"delivery" | "collection">("delivery");
  const [method, setMethod] = useState<Order["paymentMethod"]>("mtn");
  const [busy, setBusy] = useState(false);
  const [offers, setOffers] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [payState, setPayState] = useState<{ status: string; message: string } | null>(null);
  useEffect(() => { if (user) setF((x) => ({ ...x, name: x.name || user.name || "", email: user.email, phone: x.phone || user.phone || "" })); }, [user]);

  const fee = fulfilment === "delivery" ? settings.deliveryFee : 0;
  const total = cartTotal + fee;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return toast("Please enter your name.", "err");
    if (!validPhone(f.phone)) return toast("Enter a valid Ugandan phone number, e.g. 0772 123 456.", "err");
    if (f.email && !validEmail(f.email)) return toast("That email address doesn't look right.", "err");
    if (fulfilment === "delivery" && f.address.trim().length < 5) return toast("Please enter your delivery address.", "err");
    setBusy(true);
    try {
      const o = await placeOrder({
        items: cart.map((i) => ({ productId: i.productId, variant: i.variant, qty: i.qty })),
        fulfilment,
        paymentMethod: method,
        customer: { name: clean(f.name, 80), phone: f.phone.replace(/\s/g, ""), email: clean(f.email, 120) || undefined, address: fulfilment === "delivery" ? clean(f.address, 300) : undefined, area: clean(f.area, 80) || undefined, notes: clean(f.notes, 500) || undefined },
      });
      setOrder(o);
      clearCart();
      if (offers && (f.email || user?.email)) subscribe(clean(f.email, 120) || user!.email).catch(() => undefined);
      if (user && f.phone !== user.phone) saveMyPhone(f.phone.replace(/\s/g, "")).then(refreshUser);
      if (method !== "on_delivery") {
        const r = await startPayment({ kind: "order", ref: o.ref, amount: o.total, method, customer: o.customer, title: `Order ${o.ref}` });
        setPayState(r);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) { toast((err as Error).message, "err"); }
    finally { setBusy(false); }
  };

  const retry = async () => {
    if (!order || order.paymentMethod === "on_delivery") return;
    setPayState(await startPayment({ kind: "order", ref: order.ref, amount: order.total, method: order.paymentMethod, customer: order.customer, title: `Order ${order.ref}` }));
  };

  if (order) {
    const paid = payState?.status === "paid";
    return (
      <section className="mx-auto max-w-2xl px-5 pb-24 pt-36 text-center sm:px-8">
        <div className="pop mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-gold-light to-gold"><Icon.check className="h-12 w-12" /></div>
        <p className="mt-6 font-[family-name:var(--font-script)] text-4xl text-gold">Thank you, {order.customer.name.split(" ")[0]}</p>
        <h1 className="mt-1 text-5xl">Your order is placed</h1>
        <p className="mt-3 text-cocoa/75">Order reference <b className="tracking-wide">{order.ref}</b>. Keep it to track your order.</p>
        <div className="card mt-8 p-6 text-left">
          <ul className="divide-y divide-brown/10">
            {order.items.map((i) => <li key={i.productId + (i.variant || "")} className="flex justify-between gap-4 py-2 text-sm"><span>{i.qty} × {i.name}{i.variant ? ` (${i.variant})` : ""}</span><span>{ugx(i.price * i.qty)}</span></li>)}
          </ul>
          <div className="mt-3 flex justify-between border-t border-brown/10 pt-3 text-sm"><span>{order.fulfilment === "delivery" ? "Delivery" : "Collection at Kooki Towers"}</span><span>{order.deliveryFee ? ugx(order.deliveryFee) : order.fulfilment === "delivery" ? "Confirmed on WhatsApp" : "Free"}</span></div>
          <div className="mt-2 flex justify-between text-lg font-medium"><span>Total</span><span>{ugx(order.total)}</span></div>
          <div className="mt-4 rounded-2xl bg-ivory p-4 text-sm">
            <p className="font-medium">Payment: {METHODS.find((m) => m.id === order.paymentMethod)?.label}</p>
            <p className="mt-1 text-cocoa/75">
              {order.paymentMethod === "on_delivery" ? "You'll pay when you receive or collect your order." : payState?.message || "Waiting for payment…"}
            </p>
            {!paid && order.paymentMethod !== "on_delivery" && paymentsEnabled && payState && payState.status !== "pending" && <button className="btn btn-primary btn-sm mt-3" onClick={retry}>Try payment again</button>}
          </div>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={wa.order(order.ref)} target="_blank" rel="noopener" className="btn btn-wa"><Icon.wa className="h-4 w-4" />Order assistance</a>
          <Link href={`/track?ref=${order.ref}`} className="btn btn-ghost">Track order</Link>
          <Link href="/shop" className="btn btn-primary">Keep shopping</Link>
        </div>
      </section>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-5 pb-24 pt-44 text-center">
        <h1 className="text-5xl">Your bag is empty</h1>
        <Link href="/shop" className="btn btn-primary mt-8">Go shopping</Link>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-md px-5 pb-24 pt-40 sm:px-8">
        <h1 className="text-center text-5xl">Checkout</h1>
        <div className="card mt-8 p-7"><SignInGate why="Sign in or create an account to place your order." >{null}</SignInGate></div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1180px] px-5 pb-24 pt-36 sm:px-8">
      <h1 className="text-6xl">Checkout</h1>
      <form onSubmit={submit} className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]" noValidate>
        <div className="grid gap-8">
          <fieldset className="card grid gap-4 p-6 sm:grid-cols-2">
            <legend className="sr-only">Contact</legend>
            <h2 className="text-3xl sm:col-span-2">Your details</h2>
            <label className="field"><span>Full name *</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
            <label className="field"><span>Phone number *</span><input className="input" type="tel" placeholder="07XX XXX XXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></label>
            <p className="text-xs text-cocoa/60 sm:col-span-2">Signed in as {user?.email}. Your receipt and order history are linked to this account.</p>
          </fieldset>

          <fieldset className="card grid gap-4 p-6">
            <legend className="sr-only">Delivery</legend>
            <h2 className="text-3xl">Delivery or collection</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["delivery", "collection"] as const).map((x) => (
                <button type="button" key={x} onClick={() => setFulfilment(x)} aria-pressed={fulfilment === x} className={`rounded-3xl border p-5 text-left transition ${fulfilment === x ? "border-espresso bg-espresso text-cream" : "border-brown/15 bg-cream hover:border-gold"}`}>
                  <span className="block font-[family-name:var(--font-display)] text-2xl">{x === "delivery" ? "Delivery" : "Collect in store"}</span>
                  <span className="text-sm opacity-75">{x === "delivery" ? (settings.deliveryFee ? ugx(settings.deliveryFee) : "Fee confirmed before dispatch") : "Kooki Towers, Shop 472 · Free"}</span>
                </button>
              ))}
            </div>
            {fulfilment === "delivery" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="field sm:col-span-2"><span>Delivery address *</span><input className="input" placeholder="Street, building, landmark" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} autoComplete="street-address" /></label>
                <label className="field"><span>Area / town</span><input className="input" placeholder="e.g. Ntinda, Kampala" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} /></label>
                <label className="field"><span>Delivery notes</span><input className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
                <p className="text-xs text-cocoa/60 sm:col-span-2">{settings.deliveryNote}</p>
              </div>
            ) : <p className="text-sm text-cocoa/70">We&apos;ll message you when your order is ready at {settings.address}.</p>}
          </fieldset>

          <fieldset className="card grid gap-3 p-6">
            <legend className="sr-only">Payment</legend>
            <h2 className="text-3xl">Payment</h2>
            {METHODS.map((m) => (
              <label key={m.id} className={`flex cursor-pointer items-center gap-4 rounded-3xl border p-4 transition ${method === m.id ? "border-gold bg-champagne/40" : "border-brown/15 hover:border-gold/60"}`}>
                <input type="radio" name="pm" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="h-5 w-5 accent-[#2b1b15]" />
                <span className="h-9 w-9 shrink-0 rounded-full" style={{ background: m.color }} aria-hidden />
                <span className="flex-1"><span className="block font-medium">{m.label}</span><span className="text-xs text-cocoa/60">{m.hint}</span></span>
              </label>
            ))}
            {!paymentsEnabled && method !== "on_delivery" && <p className="rounded-2xl bg-blush/50 p-3 text-xs">Online payment isn&apos;t switched on yet. Your order will be saved as unpaid and we&apos;ll send Mobile Money payment details on WhatsApp. Orders are only marked paid after we verify the payment.</p>}
          </fieldset>
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-28">
          <h2 className="text-3xl">Summary</h2>
          <ul className="mt-4 grid gap-3">
            {cart.map((i) => (
              <li key={i.productId + (i.variant || "")} className="flex items-center gap-3 text-sm">
                <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.image ? <img src={i.image} alt="" className="h-full w-full object-cover" /> : <span className="placeholder-art block h-full w-full" />}
                  <span className="absolute right-0 top-0 grid h-5 w-5 place-items-center rounded-full bg-espresso text-[10px] text-cream">{i.qty}</span>
                </span>
                <span className="flex-1">{i.name}{i.variant && <span className="block text-xs text-cocoa/60">{i.variant}</span>}</span>
                <span>{ugx(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid gap-2 border-t border-brown/10 pt-4 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{ugx(cartTotal)}</span></div>
            <div className="flex justify-between"><span>{fulfilment === "delivery" ? "Delivery" : "Collection"}</span><span>{fee ? ugx(fee) : fulfilment === "delivery" ? "To be confirmed" : "Free"}</span></div>
            <div className="mt-2 flex justify-between text-xl font-medium"><span>Total</span><span>{ugx(total)}</span></div>
          </div>
          <div className="mt-6"><OffersBox checked={offers} onChange={setOffers} /></div>
          <button className="btn btn-primary mt-6 w-full" disabled={busy}>{busy ? <Spinner /> : method === "on_delivery" ? "Place order" : `Place order & pay ${ugx(total)}`}</button>
          <p className="mt-3 flex items-center justify-center gap-2 text-xs text-cocoa/60">🔒 Payments processed securely in UGX</p>
        </aside>
      </form>
    </section>
  );
}
