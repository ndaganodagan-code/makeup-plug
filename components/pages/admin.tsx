"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { claimOwner, demoAdminHint, importStarterContent, isDemo, needsStarterContent, resetDemo, signIn, signOut } from "@/lib/db";
import { IMG } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { Spinner } from "../ui";
import { GoogleButton } from "../auth";
import * as S from "../admin/sections";

const TABS = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "bookings", label: "Bookings", icon: "◷" },
  { id: "availability", label: "Time slots", icon: "▦" },
  { id: "services", label: "Services", icon: "✦" },
  { id: "lessons", label: "Makeup course", icon: "✎" },
  { id: "orders", label: "Orders", icon: "▣" },
  { id: "payments", label: "Payments", icon: "₪" },
  { id: "books", label: "Bookkeeping", icon: "≡" },
  { id: "products", label: "Products", icon: "◇" },
  { id: "gallery", label: "Gallery", icon: "▧" },
  { id: "testimonials", label: "Testimonials", icon: "❝" },
  { id: "promotions", label: "Promotions", icon: "%" },
  { id: "content", label: "Site content", icon: "⚙" },
  { id: "mailing", label: "Mailing list", icon: "@" },
  { id: "inbox", label: "Inbox", icon: "✉" },
];

export default function AdminPage() {
  const { user, refreshUser } = useStore();
  const [tab, setTab] = useState("overview");
  const [checked, setChecked] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => { refreshUser().finally(() => setChecked(true)); }, [refreshUser]);
  useEffect(() => {
    const h = location.hash.slice(1); if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);
  const go = (t: string) => { setTab(t); setMenu(false); history.replaceState(null, "", `#${t}`); window.scrollTo({ top: 0 }); };

  if (!checked) return <div className="grid min-h-screen place-items-center"><Spinner /></div>;
  if (!user || user.role !== "admin") return <AdminLogin />;

  return (
    <div className="min-h-screen bg-[#f5ede4] lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 z-30 bg-espresso text-cream lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center gap-3 px-5 py-4 lg:py-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG.mark} alt="" className="h-9" />
          <div className="leading-tight"><p className="font-[family-name:var(--font-script)] text-2xl text-gold-light">Makeup Plug</p><p className="text-[10px] tracking-[.3em] text-cream/50">ADMIN</p></div>
        </div>
        {/* Phones: one button opens every section as a grid (the old sideways strip hid most of them). */}
        <div className="px-3 pb-3 lg:hidden">
          <button onClick={() => setMenu(!menu)} aria-expanded={menu}
            className="flex w-full items-center justify-between rounded-xl bg-cream/10 px-4 py-3 text-sm">
            <span className="flex items-center gap-3"><span className="w-4 text-center">{TABS.find((t) => t.id === tab)?.icon}</span>{TABS.find((t) => t.id === tab)?.label}</span>
            <span className="text-gold-light">{menu ? "Close ✕" : `All sections (${TABS.length}) ▾`}</span>
          </button>
        </div>
        <nav className={`${menu ? "grid" : "hidden"} max-h-[70vh] grid-cols-2 gap-1 overflow-y-auto px-3 pb-3 lg:flex lg:max-h-none lg:flex-col lg:overflow-visible lg:pb-6`} aria-label="Admin">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => go(t.id)} aria-current={tab === t.id}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${tab === t.id ? "bg-gold/20 text-gold-light" : "text-cream/70 hover:bg-cream/5 hover:text-cream"}`}>
              <span className="w-4 text-center opacity-80">{t.icon}</span>{t.label}
            </button>
          ))}
        </nav>
        <div className="hidden gap-2 border-t border-cream/10 p-4 text-xs lg:grid">
          <Link href="/" className="text-cream/60 hover:text-cream">← View website</Link>
          <button className="text-left text-cream/60 hover:text-cream" onClick={async () => { await signOut(); await refreshUser(); }}>Sign out</button>
          {isDemo && <button className="text-left text-cream/40 hover:text-cream" onClick={() => { if (window.confirm?.("Reset all demo data?") !== false) resetDemo(); }}>Reset demo data</button>}
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[.25em] text-brown/60">The Makeup Plug 256</p>
            <h1 className="text-4xl sm:text-5xl">{TABS.find((t) => t.id === tab)?.label}</h1>
          </div>
          <div className="flex gap-2 lg:hidden">
            <Link href="/" className="btn btn-ghost btn-sm">View site</Link>
            <button className="btn btn-ghost btn-sm" onClick={async () => { await signOut(); await refreshUser(); }}>Sign out</button>
          </div>
        </div>
        {isDemo && <p className="mb-6 rounded-2xl bg-gold/15 p-3 text-sm text-cocoa">Preview mode: changes are saved in this browser. Connect Firebase (see README) to make them live for every customer.</p>}
        <div key={tab} className="pop">
          {tab === "overview" && <S.Overview go={go} />}
          {tab === "bookings" && <S.Bookings />}
          {tab === "availability" && <S.AvailabilityEditor />}
          {tab === "services" && <S.Services />}
          {tab === "lessons" && <S.Lessons />}
          {tab === "orders" && <S.Orders />}
          {tab === "payments" && <S.Payments />}
          {tab === "books" && <S.Bookkeeping />}
          {tab === "products" && <S.Products />}
          {tab === "gallery" && <S.Gallery />}
          {tab === "testimonials" && <S.Testimonials />}
          {tab === "promotions" && <S.Promotions />}
          {tab === "content" && <S.SettingsEditor />}
          {tab === "mailing" && <S.MailingList />}
          {tab === "inbox" && <S.Inbox />}
        </div>
      </main>
    </div>
  );
}

function AdminLogin() {
  const { refreshUser, toast, user } = useStore();
  const [claiming, setClaiming] = useState(false);
  const claim = async () => {
    setClaiming(true);
    try {
      await claimOwner();
      await refreshUser();
      if (await needsStarterContent()) { await importStarterContent(); toast("Welcome! Your shop, services and gallery are loaded."); }
    } catch (err) { toast((err as Error).message, "err"); }
    setClaiming(false);
  };
  if (!isDemo && user && user.role !== "admin") {
    return (
      <div className="grain relative grid min-h-screen place-items-center bg-espresso p-5">
        <div className="pop relative w-full max-w-sm rounded-[28px] bg-cream p-8 text-center shadow-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG.mark} alt="" className="mx-auto h-14" />
          <h1 className="mt-4 text-3xl">Signed in as {user.email}</h1>
          <p className="mt-3 text-sm text-cocoa/70">This account isn&apos;t an admin yet. If you are setting up the shop for the first time, make this account the owner.</p>
          <button className="btn btn-primary mt-5 w-full" disabled={claiming} onClick={claim}>{claiming ? <Spinner /> : "Make me the owner"}</button>
          <button className="mt-3 text-sm underline" onClick={async () => { await signOut(); await refreshUser(); }}>Use a different account</button>
        </div>
      </div>
    );
  }
  const [f, setF] = useState(isDemo ? { email: demoAdminHint.email, password: "" } : { email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const u = await signIn(f.email, f.password);
      if (u.role !== "admin") { await signOut(); throw new Error("This account does not have admin access."); }
      await refreshUser();
    } catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  };
  return (
    <div className="grain relative grid min-h-screen place-items-center bg-espresso p-5">
      <form onSubmit={submit} className="pop relative w-full max-w-sm rounded-[28px] bg-cream p-8 shadow-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={IMG.mark} alt="" className="mx-auto h-14" />
        <h1 className="mt-4 text-center text-4xl">Admin sign in</h1>
        <div className="mt-6 grid gap-4">
          <label className="field"><span>Email</span><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="username" /></label>
          <label className="field"><span>Password</span><input className="input" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></label>
          <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : "Sign in"}</button>
        </div>
        {isDemo ? <p className="mt-4 rounded-2xl bg-champagne/60 p-3 text-center text-xs">Preview password: <b>{demoAdminHint.password}</b></p>
          : <div className="mt-4"><p className="mb-2 text-center text-xs text-cocoa/60">or, if your Google account has admin access</p><GoogleButton /></div>}
        <Link href="/" className="mt-5 block text-center text-sm text-cocoa/60 underline">Back to website</Link>
      </form>
    </div>
  );
}
