"use client";
import { serviceHref } from "@/lib/site";
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { createBooking, getAvailability, saveMyPhone, takenSlots } from "@/lib/db";
import { SignInGate } from "./auth";
import { clean, fmtDate, localISODate, ugx, priceRange, validPhone } from "@/lib/format";
import { startPayment, paymentsEnabled } from "@/lib/payments";
import { useStore } from "@/lib/store";
import type { Availability, Booking, GalleryImage, Product, Service } from "@/lib/types";
import { wa } from "@/lib/whatsapp";
import { ProductImage } from "./chrome";
import { Icon, Modal, Reveal, Spinner, Tilt } from "./ui";

/* ---------------- services ---------------- */
export function ServiceCard({ s, i, onBook }: { s: Service; i: number; onBook: (s: Service) => void }) {
  return (
    <Reveal delay={i * 110} className="h-full">
      <Tilt className="group h-full">
        <article className="card flex h-full flex-col overflow-hidden p-3">
          <div className="arch relative aspect-[4/5] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt={`${s.name} makeup by The Makeup Plug 256`} loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-[1.6s] ease-[var(--ease-lux)] group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/70 via-transparent to-transparent" />
            {s.isMobile && <span className="badge absolute left-1/2 top-6 -translate-x-1/2 bg-cream/90 text-espresso"><Icon.pin className="h-3 w-3" />We come to you</span>}
            <p className={`absolute inset-x-0 bottom-5 text-center font-[family-name:var(--font-display)] text-cream ${s.priceMax ? "text-2xl" : "text-3xl"}`}>{priceRange(s)}</p>
          </div>
          <div className="flex flex-1 flex-col px-3 pb-3 pt-5">
            <h3 className="text-[1.75rem]">{s.name}</h3>
            <p className="mt-1 font-[family-name:var(--font-display)] text-lg italic text-gold-deep">{s.tagline}</p>
            <p className="mt-2 text-sm text-cocoa/75">{s.description}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <button onClick={() => onBook(s)} className="btn btn-primary btn-sm flex-1">Book now</button>
              <Link href={serviceHref(s.slug)} className="btn btn-ghost btn-sm">Details</Link>
            </div>
          </div>
        </article>
      </Tilt>
    </Reveal>
  );
}

function nextDays(n: number) {
  const out: Date[] = [];
  const d = new Date(); d.setHours(0, 0, 0, 0);
  for (let i = 0; i < n; i++) { const x = new Date(d); x.setDate(d.getDate() + i); out.push(x); }
  return out;
}

export function BookingModal({ service, onClose }: { service: Service | null; onClose: () => void }) {
  return (
    <Modal open={!!service} onClose={onClose} title={service ? `Book ${service.name}` : ""}>
      {service && <BookingForm service={service} onDone={onClose} />}
    </Modal>
  );
}

export function BookingForm({ service, onDone }: { service: Service; onDone?: () => void }) {
  const { toast, user, refreshUser } = useStore();
  const [avail, setAvail] = useState<Availability | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [taken, setTaken] = useState<string[]>([]);
  const [f, setF] = useState({ name: "", phone: "", email: "", location: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Booking | null>(null);
  const [payMsg, setPayMsg] = useState("");
  const days = useMemo(() => nextDays(28), []);

  useEffect(() => { getAvailability().then(setAvail); }, []);
  useEffect(() => { if (user) setF((x) => ({ ...x, name: x.name || user.name || "", email: user.email, phone: x.phone || user.phone || "" })); }, [user]);
  useEffect(() => { if (date) { setTime(""); takenSlots(date).then(setTaken); } }, [date]);

  const slotsFor = (d: Date) => {
    if (!avail) return [];
    const iso = localISODate(d);
    if (avail.blockedDates.includes(iso)) return [];
    let s = avail.weekly[String(d.getDay())] || [];
    if (iso === localISODate()) { const h = new Date().getHours() + 2; s = s.filter((t) => parseInt(t) >= h); }
    return s;
  };
  const daySlots = date ? slotsFor(new Date(date + "T00:00:00")).filter((t) => !taken.includes(t)) : [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) return toast("Please pick a date and time.", "err");
    if (f.name.trim().length < 2) return toast("Please enter your name.", "err");
    if (!validPhone(f.phone)) return toast("Enter a valid Ugandan phone number, e.g. 0706547110.", "err");
    if (service.isMobile && f.location.trim().length < 4) return toast("Please enter the address or venue where we should come.", "err");
    setBusy(true);
    try {
      const b = await createBooking({
        serviceId: service.id, serviceName: service.name, price: service.price, date, time,
        name: clean(f.name, 80), phone: f.phone.replace(/\s/g, ""), email: clean(f.email, 120) || undefined,
        location: service.isMobile ? clean(f.location, 300) : undefined, notes: clean(f.notes, 800) || undefined,
      });
      setDone(b);
      if (user && f.phone !== user.phone) { saveMyPhone(f.phone.replace(/\s/g, "")).then(refreshUser); }
    } catch (err) { toast((err as Error).message, "err"); }
    finally { setBusy(false); }
  };

  const pay = async (method: "mtn" | "airtel" | "card") => {
    if (!done) return;
    const r = await startPayment({ kind: "booking", ref: done.ref, amount: done.price, method, customer: { name: done.name, phone: done.phone, email: done.email }, title: `${done.serviceName} booking` });
    setPayMsg(r.message);
  };

  if (done) {
    return (
      <div className="pop text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-gold-light to-gold text-espresso"><Icon.check className="h-10 w-10" /></div>
        <h4 className="mt-5 text-3xl">Booking request received</h4>
        <p className="mt-2 text-cocoa/75">We&apos;ll confirm your appointment shortly by phone or WhatsApp.</p>
        <dl className="mx-auto mt-6 grid max-w-sm gap-2 rounded-3xl bg-ivory p-5 text-left text-sm">
          <div className="flex justify-between gap-4"><dt className="text-cocoa/60">Reference</dt><dd className="font-semibold tracking-wide">{done.ref}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-cocoa/60">Service</dt><dd>{done.serviceName}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-cocoa/60">When</dt><dd>{fmtDate(done.date)} · {done.time}</dd></div>
          {done.location && <div className="flex justify-between gap-4"><dt className="text-cocoa/60">Location</dt><dd className="text-right">{done.location}</dd></div>}
          <div className="flex justify-between gap-4"><dt className="text-cocoa/60">Price</dt><dd>{service.priceMax && service.priceMax > service.price ? <>{priceRange(service)}<span className="block text-xs text-cocoa/60">Final price confirmed with you</span></> : ugx(done.price)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-cocoa/60">Status</dt><dd><span className="badge bg-champagne">Awaiting confirmation</span></dd></div>
        </dl>
        {paymentsEnabled && !payMsg && !(service.priceMax && service.priceMax > service.price) && (
          <div className="mt-6">
            <p className="text-sm text-cocoa/70">Pay now to secure your slot (optional):</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button className="btn btn-sm btn-ghost" onClick={() => pay("mtn")}>MTN MoMo</button>
              <button className="btn btn-sm btn-ghost" onClick={() => pay("airtel")}>Airtel Money</button>
              <button className="btn btn-sm btn-ghost" onClick={() => pay("card")}>Visa / Mastercard</button>
            </div>
          </div>
        )}
        {payMsg && <p className="mt-4 rounded-2xl bg-blush/50 p-3 text-sm">{payMsg}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a className="btn btn-wa" href={wa.booking(done.ref, done.serviceName, fmtDate(done.date), done.time)} target="_blank" rel="noopener"><Icon.wa className="h-4 w-4" />Send to WhatsApp</a>
          {onDone && <button className="btn btn-ghost" onClick={onDone}>Done</button>}
        </div>
      </div>
    );
  }

  return (
    <SignInGate why="Sign in with Google to book your appointment.">
    <form onSubmit={submit} className="grid gap-5" noValidate>
      <div className="flex items-center justify-between rounded-3xl bg-gradient-to-r from-champagne to-blush/70 p-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-brown">{service.isMobile ? "Mobile makeup service" : "Studio appointment"}</p>
          <p className="font-[family-name:var(--font-display)] text-2xl">{service.name}</p>
        </div>
        <p className="font-[family-name:var(--font-display)] text-2xl text-gold-deep">{priceRange(service)}</p>
      </div>
      {service.isMobile && <p className="-mt-2 text-xs text-cocoa/70">We come to your home, hotel or venue. The price shown is the full service price; no transport charge is added automatically.</p>}

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-brown">1. Choose a date</legend>
        {!avail ? <Spinner /> : (
          <div className="scroll-x gap-2 pb-1">
            {days.map((d) => {
              const iso = localISODate(d); const has = slotsFor(d).length > 0;
              return (
                <button type="button" key={iso} disabled={!has} onClick={() => setDate(iso)} aria-pressed={date === iso}
                  className={`flex h-20 w-16 flex-col items-center justify-center rounded-2xl border text-sm transition ${date === iso ? "border-espresso bg-espresso text-cream" : "border-brown/15 bg-ivory hover:border-gold"} disabled:opacity-35`}>
                  <span className="text-[10px] uppercase tracking-widest opacity-70">{d.toLocaleDateString("en-UG", { weekday: "short" })}</span>
                  <span className="font-[family-name:var(--font-display)] text-2xl leading-none">{d.getDate()}</span>
                  <span className="text-[10px] opacity-70">{d.toLocaleDateString("en-UG", { month: "short" })}</span>
                </button>
              );
            })}
          </div>
        )}
      </fieldset>

      {date && (
        <fieldset className="pop">
          <legend className="mb-2 text-sm font-medium text-brown">2. Choose a time</legend>
          {daySlots.length === 0 ? <p className="text-sm text-cocoa/70">No free slots on this day. Please choose another date.</p> : (
            <div className="flex flex-wrap gap-2">
              {daySlots.map((t) => <button type="button" key={t} className="chip" aria-pressed={time === t} onClick={() => setTime(t)}>{t}</button>)}
            </div>
          )}
        </fieldset>
      )}

      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-medium text-brown">3. Your details</legend>
        <label className="field"><span>Full name *</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" required /></label>
        <label className="field"><span>Phone number *</span><input className="input" type="tel" inputMode="tel" placeholder="07XX XXX XXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" required /></label>
        <p className="text-xs text-cocoa/60 sm:col-span-2">Signed in as {user?.email}. Your phone number is remembered for next time.</p>
        {service.isMobile && (
          <label className="field sm:col-span-2"><span>Your address or venue *</span><input className="input" placeholder="e.g. Speke Resort Munyonyo, Room 214" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} required /></label>
        )}
        <label className="field sm:col-span-2"><span>Additional instructions</span><textarea className="input" placeholder="Occasion, look inspiration, skin concerns, number of people…" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
      </fieldset>
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : <>Request booking · {priceRange(service)}</>}</button>
      <p className="text-center text-xs text-cocoa/60">Your appointment is confirmed once we approve it. Prefer chatting? <a className="underline" href={wa.service(service.name, priceRange(service))} target="_blank" rel="noopener">Book on WhatsApp</a></p>
    </form>
    </SignInGate>
  );
}

/* ---------------- products ---------------- */
export function ProductCard({ p, i = 0 }: { p: Product; i?: number }) {
  const { addToCart } = useStore();
  const out = p.stock <= 0;
  const needsVariant = p.variants.length > 0;
  return (
    <Reveal delay={(i % 4) * 90} className="h-full">
      <article className="group flex h-full flex-col">
        <Link href={`/product?slug=${p.slug}`} className="relative block aspect-[4/5] overflow-hidden rounded-[26px] bg-champagne">
          <div className="h-full w-full transition-transform duration-[1.4s] ease-[var(--ease-lux)] group-hover:scale-105"><ProductImage p={p} /></div>
          {p.images[1] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.images[1]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
          )}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {p.isNew && <span className="badge bg-cream/90 text-espresso">New</span>}
            {p.bestSeller && <span className="badge bg-gold text-espresso">Best seller</span>}
            {out && <span className="badge bg-espresso text-cream">Sold out</span>}
          </div>
        </Link>
        <div className="flex flex-1 flex-col px-1 pt-4">
          <p className="text-[11px] uppercase tracking-[.16em] text-brown/60">{p.category}</p>
          <Link href={`/product?slug=${p.slug}`} className="mt-1 font-[family-name:var(--font-display)] text-xl leading-tight hover:text-gold-deep">{p.name}</Link>
          {p.variants.length > 0 && <p className="mt-1 text-xs text-cocoa/60">{p.variants.length} {p.group === "cosmetics" ? "shades" : "colours"}</p>}
          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
            <span className="font-medium text-gold-deep">{ugx(p.price)}</span>
            {needsVariant ? (
              <Link href={`/product?slug=${p.slug}`} className="btn btn-ghost btn-sm">Choose</Link>
            ) : (
              <button disabled={out} onClick={() => addToCart({ productId: p.id, slug: p.slug, name: p.name, price: p.price, image: p.images[0] })} className="btn btn-primary btn-sm" aria-label={`Add ${p.name} to bag`}>
                <Icon.bag className="h-4 w-4" /> Add
              </button>
            )}
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/* ---------------- gallery lightbox ---------------- */
export function Lightbox({ images, index, onClose, onIndex }: { images: GalleryImage[]; index: number | null; onClose: () => void; onIndex: (i: number) => void }) {
  const [touchX, setTouchX] = useState<number | null>(null);
  useEffect(() => {
    if (index === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex((index + 1) % images.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + images.length) % images.length);
    };
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [index, images.length, onClose, onIndex]);
  if (index === null || !images[index]) return null;
  const img = images[index];
  const full = () => { const el = document.getElementById("lb-img"); el?.requestFullscreen?.().catch(() => {}); };
  return (
    <div className="fixed inset-0 z-[85] flex flex-col bg-espresso/95 backdrop-blur" role="dialog" aria-modal="true" aria-label="Image viewer"
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => { if (touchX === null) return; const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) onIndex((index + (dx < 0 ? 1 : -1) + images.length) % images.length); setTouchX(null); }}>
      <div className="flex items-center justify-between p-4 text-cream">
        <p className="text-sm"><span className="text-gold-light">{img.category}</span> · {img.caption}</p>
        <div className="flex gap-2">
          <button onClick={full} className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream/10" aria-label="Full screen">⤢</button>
          <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream/10" aria-label="Close">✕</button>
        </div>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-4 pb-4">
        <button onClick={() => onIndex((index - 1 + images.length) % images.length)} className="absolute left-3 z-10 grid h-12 w-12 place-items-center rounded-full bg-cream/10 text-2xl text-cream hover:bg-cream/20" aria-label="Previous">‹</button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img id="lb-img" key={img.id} src={img.src} alt={img.caption} className="pop max-h-[82vh] max-w-full rounded-2xl object-contain shadow-2xl" />
        <button onClick={() => onIndex((index + 1) % images.length)} className="absolute right-3 z-10 grid h-12 w-12 place-items-center rounded-full bg-cream/10 text-2xl text-cream hover:bg-cream/20" aria-label="Next">›</button>
      </div>
      <p className="pb-4 text-center text-xs text-cream/50">{index + 1} / {images.length}</p>
    </div>
  );
}

export function Marquee({ items, className = "" }: { items: string[]; className?: string }) {
  const row = (
    <div className="marquee__track" aria-hidden>
      {items.map((t, i) => (
        <span key={i} className="flex items-center gap-12 whitespace-nowrap font-[family-name:var(--font-display)] text-[clamp(1.8rem,4vw,3.2rem)] italic">
          {t}<span className="text-gold" style={{ fontStyle: "normal" } as CSSProperties}>✦</span>
        </span>
      ))}
    </div>
  );
  return <div className={`marquee py-6 ${className}`}>{row}{row}</div>;
}
