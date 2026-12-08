"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { ugx } from "@/lib/format";
import { wa } from "@/lib/whatsapp";
import { Icon } from "../ui";

export default function CartPage() {
  const { cart, setQty, removeItem, cartTotal, clearCart } = useStore();
  return (
    <section className="mx-auto max-w-[1100px] px-5 pb-24 pt-36 sm:px-8">
      <h1 className="text-6xl">Your bag</h1>
      {cart.length === 0 ? (
        <div className="py-20 text-center">
          <Icon.bag className="mx-auto h-16 w-16 text-gold" />
          <p className="mt-4 text-xl">Your bag is empty.</p>
          <Link href="/shop" className="btn btn-primary mt-6">Continue shopping</Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-brown/10 border-y border-brown/10">
            {cart.map((i) => (
              <li key={i.productId + (i.variant || "")} className="flex gap-5 py-5">
                <Link href={`/product?slug=${i.slug}`} className="h-32 w-24 shrink-0 overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.image ? <img src={i.image} alt="" className="h-full w-full object-cover" /> : <span className="placeholder-art block h-full w-full" />}
                </Link>
                <div className="flex flex-1 flex-wrap items-start justify-between gap-4">
                  <div>
                    <Link href={`/product?slug=${i.slug}`} className="font-[family-name:var(--font-display)] text-2xl">{i.name}</Link>
                    {i.variant && <p className="text-sm text-cocoa/70">{i.variant}</p>}
                    <p className="mt-1 text-gold-deep">{ugx(i.price)}</p>
                    <button className="mt-3 text-xs text-cocoa/60 underline" onClick={() => removeItem(i.productId, i.variant)}>Remove</button>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex items-center rounded-full border border-brown/20">
                      <button className="h-10 w-10" onClick={() => setQty(i.productId, i.variant, i.qty - 1)} aria-label="Decrease">−</button>
                      <span className="w-8 text-center">{i.qty}</span>
                      <button className="h-10 w-10" onClick={() => setQty(i.productId, i.variant, i.qty + 1)} aria-label="Increase">+</button>
                    </div>
                    <span className="w-28 text-right font-medium">{ugx(i.price * i.qty)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <aside className="card h-fit p-6 lg:sticky lg:top-28">
            <h2 className="text-3xl">Order summary</h2>
            <div className="mt-5 flex justify-between"><span>Subtotal</span><span>{ugx(cartTotal)}</span></div>
            <p className="mt-1 text-xs text-cocoa/60">Delivery fee (if any) is shown at checkout.</p>
            <Link href="/checkout" className="btn btn-primary mt-6 w-full">Proceed to checkout</Link>
            <a href={wa.order()} target="_blank" rel="noopener" className="btn btn-ghost mt-3 w-full"><Icon.wa className="h-4 w-4" />Order assistance</a>
            <button className="mt-4 w-full text-xs text-cocoa/50 underline" onClick={clearCart}>Empty bag</button>
          </aside>
        </div>
      )}
    </section>
  );
}
