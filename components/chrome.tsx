"use client";
import { routeOf, serviceHref } from "@/lib/site";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNav } from "@/lib/nav";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore, useData } from "@/lib/store";
import { isDemo, listProducts, listServices, subscribe } from "@/lib/db";
import { ugx, priceRange, validEmail } from "@/lib/format";
import { wa } from "@/lib/whatsapp";
import { IMG } from "@/lib/seed";
import { Icon, PhotoPlaceholder, Spinner } from "./ui";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Makeup Services" },
  { href: "/lessons", label: "Makeup Lessons" },
  { href: "/shop", label: "Shop" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const path = routeOf(usePathname());
  const { cartCount, setCartOpen, setSearchOpen, bump, user, settings } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 30);
      setHidden(y > 400 && y > last.current + 4);
      if (y < last.current - 4) setHidden(false);
      last.current = y;
    };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setMenu(false), [path]);
  if (path?.startsWith("/admin")) return null;
  const lightTop = ["/product", "/cart", "/checkout", "/track", "/account"].some((x) => path?.startsWith(x));
  const darkHero = menu || (!scrolled && !lightTop);
  return (
    <>
      {isDemo && <DemoBar />}
      <header className={`fixed inset-x-0 z-50 transition-all duration-700 ease-[var(--ease-lux)] ${isDemo ? "top-8" : "top-0"} ${hidden && !menu ? "-translate-y-[140%]" : ""}`}>
        <div className={`mx-auto mt-3 flex max-w-[1320px] items-center gap-3 rounded-full px-4 py-2.5 transition-all duration-700 sm:mx-4 sm:px-6 xl:mx-auto ${(scrolled || lightTop) && !menu ? "mx-3 bg-cream/85 shadow-[0_10px_40px_-20px_rgba(43,27,21,.45)] backdrop-blur-xl" : "mx-3 bg-transparent"}`}>
          <Link href="/" className="flex items-center gap-2.5" aria-label={settings.businessName}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG.mark} alt="" className="h-10 w-auto drop-shadow" width={46} height={40} />
            <span className={`hidden leading-none sm:block ${darkHero ? "text-cream" : "text-espresso"}`}>
              <span className="block font-[family-name:var(--font-script)] text-[1.6rem]">Makeup Plug</span>
              <span className="block text-[10px] tracking-[.32em] opacity-70">THE · 256 · KAMPALA</span>
            </span>
          </Link>
          <nav className="ml-auto hidden xl:block" aria-label="Main">
            <ul className="flex items-center gap-0.5">
              {NAV.map((n) => {
                const active = n.href === "/" ? path === "/" : path?.startsWith(n.href);
                return (
                  <li key={n.href}>
                    <Link href={n.href} className={`group relative rounded-full px-3 py-2 text-[13px] tracking-wide transition-colors ${darkHero ? "text-cream/85 hover:text-cream" : "text-cocoa hover:text-espresso"} ${active ? (darkHero ? "!text-gold-light" : "!text-gold-deep") : ""}`}>
                      {n.label}
                      <span className={`absolute inset-x-3 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-500 ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className={`ml-auto flex items-center gap-1 xl:ml-3 ${darkHero ? "text-cream" : "text-espresso"}`}>
            <button onClick={() => setSearchOpen(true)} className="grid h-11 w-11 place-items-center rounded-full transition hover:bg-gold/15" aria-label="Search"><Icon.search className="h-5 w-5" /></button>
            <Link href={user?.role === "admin" ? "/admin" : "/account"} className="grid h-11 w-11 place-items-center rounded-full transition hover:bg-gold/15" aria-label="My account"><Icon.user className="h-5 w-5" /></Link>
            <button onClick={() => setCartOpen(true)} className="relative grid h-11 w-11 place-items-center rounded-full transition hover:bg-gold/15" aria-label={`Shopping bag, ${cartCount} items`}>
              <Icon.bag className="h-5 w-5" />
              {cartCount > 0 && <span key={bump} className="bump absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-semibold text-espresso">{cartCount}</span>}
            </button>
            <a href={wa.general()} target="_blank" rel="noopener" className="hidden h-11 items-center gap-2 rounded-full bg-[#1f8f4e] px-4 text-xs font-medium tracking-wide text-white transition hover:brightness-110 md:inline-flex" aria-label="Chat on WhatsApp"><Icon.wa className="h-4 w-4" />WhatsApp</a>
            <button onClick={() => setMenu((m) => !m)} className="grid h-11 w-11 place-items-center rounded-full xl:hidden" aria-label="Menu" aria-expanded={menu}>
              <span className="relative block h-3 w-6">
                <span className={`absolute left-0 top-0 h-px w-6 bg-current transition-all duration-500 ${menu ? "top-1.5 rotate-45" : ""}`} />
                <span className={`absolute bottom-0 left-0 h-px w-6 bg-current transition-all duration-500 ${menu ? "bottom-1.5 -rotate-45" : "w-4"}`} />
              </span>
            </button>
          </div>
        </div>
      </header>
      {/* mobile menu */}
      <div className={`fixed inset-0 z-40 bg-espresso transition-[clip-path] duration-[900ms] ease-[var(--ease-lux)] xl:hidden ${menu ? "[clip-path:circle(150%_at_100%_0)]" : "pointer-events-none [clip-path:circle(0%_at_100%_0)]"}`}>
        <nav className="flex h-full flex-col justify-center gap-1 overflow-y-auto px-8 pt-24" aria-label="Mobile">
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href} className="group flex items-baseline gap-4 py-1.5 text-cream" style={{ transition: `transform .8s var(--ease-lux) ${menu ? i * 45 : 0}ms, opacity .8s ${menu ? i * 45 : 0}ms`, transform: menu ? "none" : "translateY(30px)", opacity: menu ? 1 : 0 }}>
              <span className="w-6 text-xs text-gold-light/60">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-[family-name:var(--font-display)] text-4xl transition group-hover:text-gold-light">{n.label}</span>
            </Link>
          ))}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={wa.general()} target="_blank" rel="noopener" className="btn btn-wa"><Icon.wa className="h-4 w-4" />WhatsApp us</a>
            <Link href="/services" className="btn btn-gold">Book makeup</Link>
          </div>
        </nav>
      </div>
      <CartDrawer />
      <SearchOverlay />
    </>
  );
}

function DemoBar() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-8 items-center justify-center gap-2 bg-gold-deep px-3 text-center text-[11px] tracking-wide text-cream">
      <span className="truncate">Preview mode: bookings and orders are saved in this browser only. Cosmetics are samples until real photos are uploaded.</span>
      <Link href="/admin" className="shrink-0 underline underline-offset-2">Open admin</Link>
    </div>
  );
}

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQty, removeItem, cartTotal } = useStore();
  const router = useNav();
  useEffect(() => {
    if (!cartOpen) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [cartOpen, setCartOpen]);
  if (!cartOpen) return null;
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div className="absolute inset-0 bg-espresso/50 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
      <aside className="drawer-enter absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl">
        <div className="flex items-center justify-between border-b border-brown/10 px-6 py-5">
          <h2 className="text-3xl">Your bag</h2>
          <button onClick={() => setCartOpen(false)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-champagne" aria-label="Close">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="grid h-full place-items-center text-center">
              <div>
                <Icon.bag className="mx-auto h-14 w-14 text-gold" />
                <p className="mt-4 font-[family-name:var(--font-display)] text-2xl">Your bag is empty</p>
                <p className="mt-1 text-sm text-cocoa/70">Find a handbag or beauty essential you love.</p>
                <button className="btn btn-primary mt-6" onClick={() => { setCartOpen(false); router.push("/shop"); }}>Start shopping</button>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-brown/10">
              {cart.map((i) => (
                <li key={i.productId + (i.variant || "")} className="flex gap-4 py-4">
                  <div className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.image ? <img src={i.image} alt="" className="h-full w-full object-cover" /> : <div className="placeholder-art h-full w-full" />}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <p className="font-medium leading-snug">{i.name}</p>
                    {i.variant && <p className="text-xs text-cocoa/70">{i.variant}</p>}
                    <p className="mt-1 text-sm text-gold-deep">{ugx(i.price)}</p>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-brown/20">
                        <button className="h-9 w-9" onClick={() => setQty(i.productId, i.variant, i.qty - 1)} aria-label="Decrease quantity">−</button>
                        <span className="w-6 text-center text-sm">{i.qty}</span>
                        <button className="h-9 w-9" onClick={() => setQty(i.productId, i.variant, i.qty + 1)} aria-label="Increase quantity">+</button>
                      </div>
                      <button className="text-xs text-cocoa/60 underline hover:text-rose" onClick={() => removeItem(i.productId, i.variant)}>Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {cart.length > 0 && (
          <div className="border-t border-brown/10 px-6 py-5">
            <div className="flex justify-between text-lg"><span>Subtotal</span><span className="font-medium">{ugx(cartTotal)}</span></div>
            <p className="mt-1 text-xs text-cocoa/60">Delivery or collection is chosen at checkout.</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button className="btn btn-ghost" onClick={() => { setCartOpen(false); router.push("/cart"); }}>View bag</button>
              <button className="btn btn-primary" onClick={() => { setCartOpen(false); router.push("/checkout"); }}>Checkout</button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useStore();
  const [q, setQ] = useState("");
  const router = useNav();
  const { data: products } = useData(() => (searchOpen ? listProducts() : Promise.resolve([])), [searchOpen]);
  const { data: services } = useData(() => (searchOpen ? listServices() : Promise.resolve([])), [searchOpen]);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchOpen) setTimeout(() => inputRef.current?.focus(), 50);
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [searchOpen, setSearchOpen]);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return { p: [], s: [] };
    return {
      p: (products || []).filter((p) => `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(t)).slice(0, 6),
      s: (services || []).filter((s) => `${s.name} ${s.description}`.toLowerCase().includes(t)).slice(0, 4),
    };
  }, [q, products, services]);
  if (!searchOpen) return null;
  const go = (href: string) => { setSearchOpen(false); setQ(""); router.push(href); };
  return (
    <div className="fixed inset-0 z-[75] bg-espresso/70 p-4 backdrop-blur-md sm:p-10" role="dialog" aria-modal="true" aria-label="Search" onMouseDown={(e) => e.target === e.currentTarget && setSearchOpen(false)}>
      <div className="pop mx-auto mt-12 max-w-2xl overflow-hidden rounded-[28px] bg-cream shadow-2xl">
        <form onSubmit={(e) => { e.preventDefault(); go(`/shop?q=${encodeURIComponent(q)}`); }} className="flex items-center gap-3 border-b border-brown/10 px-6">
          <Icon.search className="h-5 w-5 text-gold" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search handbags, cosmetics, makeup services…" className="h-16 flex-1 bg-transparent text-lg outline-none" aria-label="Search" />
          <button type="button" onClick={() => setSearchOpen(false)} className="text-xs uppercase tracking-widest text-cocoa/60">Esc</button>
        </form>
        <div className="max-h-[60vh] overflow-y-auto p-3">
          {!q && (
            <div className="flex flex-wrap gap-2 p-3">
              {["Tote bags", "Lipstick", "Extra Glam", "Bridal", "Makeup course", "Crossbody"].map((s) => (
                <button key={s} className="chip" onClick={() => setQ(s)}>{s}</button>
              ))}
            </div>
          )}
          {q && results.s.length === 0 && results.p.length === 0 && (
            <p className="p-6 text-center text-cocoa/70">No matches for “{q}”. <a className="underline" href={wa.general()} target="_blank" rel="noopener">Ask us on WhatsApp</a>.</p>
          )}
          {results.s.map((s) => (
            <button key={s.id} onClick={() => go(serviceHref(s.slug))} className="flex w-full items-center gap-4 rounded-2xl p-3 text-left hover:bg-champagne/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" className="h-14 w-14 rounded-xl object-cover object-top" />
              <span className="flex-1"><span className="block font-medium">{s.name}</span><span className="text-xs text-cocoa/60">Makeup service</span></span>
              <span className="text-sm text-gold-deep">{priceRange(s)}</span>
            </button>
          ))}
          {results.p.map((p) => (
            <button key={p.id} onClick={() => go(`/product?slug=${p.slug}`)} className="flex w-full items-center gap-4 rounded-2xl p-3 text-left hover:bg-champagne/50">
              <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.images[0] ? <img src={p.images[0]} alt="" className="h-full w-full object-cover" /> : <span className="placeholder-art block h-full w-full" />}
              </span>
              <span className="flex-1"><span className="block font-medium">{p.name}</span><span className="text-xs text-cocoa/60">{p.category}</span></span>
              <span className="text-sm text-gold-deep">{ugx(p.price)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  const path = routeOf(usePathname());
  const { settings, toast } = useStore();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  if (path?.startsWith("/admin")) return null;
  const sub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validEmail(email)) return toast("Please enter a valid email address.", "err");
    setBusy(true);
    try { await subscribe(email.trim().toLowerCase()); toast("You're on the list! Beauty updates are coming your way."); setEmail(""); }
    catch (err) { toast((err as Error).message, "err"); }
    finally { setBusy(false); }
  };
  return (
    <footer className="grain relative overflow-hidden bg-espresso text-cream">
      <div className="relative mx-auto max-w-[1240px] px-5 pb-28 pt-20 sm:px-8">
        <div className="grid gap-10 border-b border-cream/10 pb-14 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="font-[family-name:var(--font-script)] text-4xl text-gold-light">Stay glamorous</p>
            <h2 className="mt-1 text-[clamp(2rem,4vw,3rem)]">Beauty updates, new arrivals and offers.</h2>
          </div>
          <form onSubmit={sub} className="flex flex-col gap-3 self-end sm:flex-row" aria-label="Newsletter">
            <label className="sr-only" htmlFor="nl">Email</label>
            <input id="nl" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" className="h-14 flex-1 rounded-full border border-cream/20 bg-cream/5 px-6 text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none" />
            <button className="btn btn-gold h-14" disabled={busy}>{busy ? <Spinner /> : "Subscribe"}</button>
          </form>
        </div>
        <div className="grid gap-10 pt-14 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG.logo} alt="The Makeup Plug 256 logo" className="h-28 w-auto" width={112} height={112} loading="lazy" />
            <p className="mt-4 text-sm text-cream/60">Your destination for beauty, style and confidence.</p>
          </div>
          <div>
            <h3 className="text-xl text-gold-light">Explore</h3>
            <ul className="mt-4 grid gap-2 text-sm text-cream/70">
              {NAV.slice(1).map((n) => <li key={n.href}><Link className="hover:text-gold-light" href={n.href}>{n.label}</Link></li>)}
              <li><Link className="hover:text-gold-light" href="/track">Track an order</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl text-gold-light">Visit the studio</h3>
            <ul className="mt-4 grid gap-3 text-sm text-cream/70">
              <li className="flex gap-3"><Icon.pin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{settings.address}</li>
              <li className="flex gap-3"><Icon.phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><a href={`tel:${settings.phone}`}>{settings.phone}</a></li>
              <li className="flex gap-3"><Icon.mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><a className="break-all" href={`mailto:${settings.email}`}>{settings.email}</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl text-gold-light">Hours</h3>
            <ul className="mt-4 grid gap-2 text-sm text-cream/70">
              {settings.hours.map((h) => <li key={h.day}><span className="block text-cream">{h.day}</span>{h.time}</li>)}
            </ul>
            <div className="mt-6 flex gap-3">
              <a href={`https://www.tiktok.com/@${settings.tiktok}`} target="_blank" rel="noopener" aria-label="TikTok" className="grid h-11 w-11 place-items-center rounded-full border border-cream/20 transition hover:border-gold hover:text-gold-light"><Icon.tiktok className="h-5 w-5" /></a>
              <a href={`https://www.instagram.com/${settings.instagram}`} target="_blank" rel="noopener" aria-label="Instagram" className="grid h-11 w-11 place-items-center rounded-full border border-cream/20 transition hover:border-gold hover:text-gold-light"><Icon.ig className="h-5 w-5" /></a>
              <a href={wa.general()} target="_blank" rel="noopener" aria-label="WhatsApp" className="grid h-11 w-11 place-items-center rounded-full border border-cream/20 transition hover:border-gold hover:text-gold-light"><Icon.wa className="h-5 w-5" /></a>
            </div>
          </div>
        </div>
        <p className="mt-16 select-none text-center font-[family-name:var(--font-display)] overflow-hidden whitespace-nowrap text-[clamp(2.6rem,10.5vw,9.5rem)] leading-none text-cream/[.06]">The Makeup Plug</p>
        <div className="mt-6 flex flex-col items-center justify-between gap-3 text-xs text-cream/50 sm:flex-row">
          <p>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</p>
          <p>Prices in Ugandan Shillings (UGX) · MTN MoMo · Airtel Money · Visa · Mastercard</p>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppFloat() {
  const path = routeOf(usePathname());
  const [open, setOpen] = useState(false);
  const { settings } = useStore();
  if (path?.startsWith("/admin")) return null;
  const items = [
    { label: "Enquire about makeup", href: wa.makeup() },
    { label: "Makeup lessons", href: wa.lessons(800000) },
    { label: "Order assistance", href: wa.order() },
    { label: "General enquiry", href: wa.general() },
  ];
  return (
    <div className="fixed bottom-5 right-5 z-[65] flex flex-col items-end gap-3">
      {open && (
        <div className="pop w-64 overflow-hidden rounded-3xl bg-cream shadow-2xl">
          <div className="bg-[#1f8f4e] px-5 py-4 text-white">
            <p className="font-medium">Chat with us</p>
            <p className="text-xs opacity-80">{settings.phone} · usually replies quickly</p>
          </div>
          <ul className="p-2">
            {items.map((i) => (
              <li key={i.label}><a href={i.href} target="_blank" rel="noopener" className="flex items-center justify-between rounded-2xl px-4 py-3 text-sm hover:bg-champagne/60">{i.label}<Icon.arrow className="h-4 w-4 text-gold" /></a></li>
            ))}
          </ul>
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} aria-label="WhatsApp options" aria-expanded={open} className="relative grid h-16 w-16 place-items-center rounded-full bg-[#1f8f4e] text-white shadow-[0_14px_40px_-10px_rgba(31,143,78,.8)] transition hover:scale-105">
        <span className="absolute inset-0 animate-ping rounded-full bg-[#1f8f4e] opacity-25" />
        <Icon.wa className="relative h-8 w-8" />
      </button>
    </div>
  );
}

export function Loader() {
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem("mp-intro"); } catch {}
    if (seen) { setGone(true); return; }
    const t = setTimeout(() => { setDone(true); try { sessionStorage.setItem("mp-intro", "1"); } catch {} }, 1300);
    const t2 = setTimeout(() => setGone(true), 2600);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, []);
  if (gone) return null;
  return (
    <div className={`loader ${done ? "done" : ""}`} aria-hidden>
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={IMG.mark} alt="" className="mx-auto" />
        <p className="mt-5 font-[family-name:var(--font-script)] text-3xl text-gold-light">The Makeup Plug 256</p>
      </div>
    </div>
  );
}

export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; };
    const loop = () => { cx += (x - cx) * 0.12; cy += (y - cy) * 0.12; if (ref.current) ref.current.style.transform = `translate(${cx}px, ${cy}px)`; raf = requestAnimationFrame(loop); };
    window.addEventListener("pointermove", move); raf = requestAnimationFrame(loop);
    if (ref.current) ref.current.style.opacity = "1";
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} className="cursor-glow opacity-0" aria-hidden />;
}

/** Scroll progress line at the very top. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    };
    on(); addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  return <div ref={ref} className="fixed left-0 top-0 z-[61] h-[2px] w-full origin-left bg-gradient-to-r from-gold-deep via-gold-light to-gold" aria-hidden />;
}

export function ProductImage({ p, className = "" }: { p: { images: string[]; group: "handbags" | "cosmetics"; name: string }; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return p.images[0] ? <img src={p.images[0]} alt={p.name} loading="lazy" className={`h-full w-full object-cover ${className}`} /> : <PhotoPlaceholder group={p.group} name={p.name} />;
}
