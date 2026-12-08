"use client";
import { useState, type ReactNode } from "react";
import { isDemo, resetPassword, signIn, signInWithGoogle, signUp, subscribe } from "@/lib/db";
import type { SessionUser } from "@/lib/db";
import { validEmail } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Modal, Spinner } from "./ui";

const G = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

export function GoogleButton({ className = "", onDone }: { className?: string; onDone?: (u: SessionUser) => void }) {
  const { refreshUser, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", email: "" });
  const go = async () => {
    if (isDemo) return setOpen(true);
    setBusy(true);
    try {
      const u = await signInWithGoogle();
      await refreshUser();
      if (u) { toast(`Welcome, ${(u.name || "").split(" ")[0] || "back"}!`); onDone?.(u); }
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  };
  const demoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2 || !validEmail(f.email)) return toast("Enter your name and Gmail address.", "err");
    const u = await signInWithGoogle({ name: f.name.trim(), email: f.email.trim().toLowerCase() });
    await refreshUser(); setOpen(false); if (u) onDone?.(u); toast(`Welcome, ${f.name.trim().split(" ")[0]}!`);
  };
  return (
    <>
      <button type="button" onClick={go} disabled={busy} className={`flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full border border-brown/20 bg-white px-6 font-medium text-[#3c4043] shadow-sm transition hover:shadow-md ${className}`}>
        {busy ? <Spinner /> : <G />} Continue with Google
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Continue with Google">
        <form onSubmit={demoSubmit} className="grid gap-4">
          <p className="rounded-2xl bg-champagne/60 p-3 text-xs">Preview mode: real Google sign-in switches on when the site is connected to Firebase. For now, type the name and Gmail address to try it.</p>
          <label className="field"><span>Name</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
          <label className="field"><span>Gmail address</span><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
          <button className="btn btn-primary">Sign in</button>
        </form>
      </Modal>
    </>
  );
}

/** "Send me offers and news" box. Unticked by default: marketing needs the customer's own yes. */
export function OffersBox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-left text-sm text-cocoa/80">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#b68d40]" />
      <span>Send me offers and news from The Makeup Plug 256 by email. You can unsubscribe at any time.</span>
    </label>
  );
}

/** Google, or email + password (sign in, create account, forgot password). */
export function AuthPanel({ onDone }: { onDone?: (u: SessionUser) => void }) {
  const { refreshUser, toast } = useStore();
  const [mode, setMode] = useState<"in" | "up" | "reset">("up");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [offers, setOffers] = useState(false);
  const [busy, setBusy] = useState(false);
  const done = (u: SessionUser) => {
    if (offers && u.email) subscribe(u.email).catch(() => undefined);
    onDone?.(u);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = f.email.trim().toLowerCase();
    if (!validEmail(email)) return toast("Enter a valid email address.", "err");
    if (mode === "up" && f.name.trim().length < 2) return toast("Please enter your name.", "err");
    setBusy(true);
    try {
      if (mode === "reset") {
        await resetPassword(email);
        toast("If that email has an account, a reset link is on its way. Check your inbox and spam.");
        setMode("in");
      } else {
        const u = mode === "in" ? await signIn(email, f.password) : await signUp(f.name.trim(), email, f.password);
        await refreshUser();
        toast(`Welcome${u.name ? ", " + u.name.split(" ")[0] : ""}!`);
        done(u);
      }
    } catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  };
  const tab = (m: "in" | "up", label: string) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
      className={`min-h-10 flex-1 rounded-full px-3 text-sm font-medium transition ${mode === m ? "bg-espresso text-cream" : "text-cocoa hover:bg-cream/70"}`}>{label}</button>
  );
  return (
    <div className="grid gap-4 text-left">
      <GoogleButton onDone={done} />
      <div className="flex items-center gap-3 text-xs uppercase tracking-[.2em] text-cocoa/50"><span className="h-px flex-1 bg-brown/15" />or with email<span className="h-px flex-1 bg-brown/15" /></div>
      {mode !== "reset" && <div className="flex gap-1 rounded-full bg-champagne/60 p-1" role="tablist">{tab("up", "Create account")}{tab("in", "Sign in")}</div>}
      <form onSubmit={submit} className="grid gap-3">
        {mode === "reset" && <p className="text-sm text-cocoa/70">Enter your email and we&apos;ll send you a link to choose a new password.</p>}
        {mode === "up" && <label className="field"><span>Your name</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>}
        <label className="field"><span>Email</span><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
        {mode !== "reset" && <label className="field"><span>{mode === "up" ? "Create a password (8+ characters)" : "Password"}</span><input className="input" type="password" minLength={mode === "up" ? 8 : undefined} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={mode === "up" ? "new-password" : "current-password"} /></label>}
        <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : mode === "up" ? "Create account" : mode === "in" ? "Sign in" : "Send reset link"}</button>
        {mode === "in" && <button type="button" className="text-sm text-cocoa/60 underline" onClick={() => setMode("reset")}>Forgot your password?</button>}
        {mode === "reset" && <button type="button" className="text-sm text-cocoa/60 underline" onClick={() => setMode("in")}>Back to sign in</button>}
      </form>
      {mode !== "reset" && <OffersBox checked={offers} onChange={setOffers} />}
    </div>
  );
}

/** Asks customers to sign in (Google or email) before a form, so their details fill in automatically. */
export function SignInGate({ children, why }: { children: ReactNode; why: string }) {
  const { user } = useStore();
  if (user) return <>{children}</>;
  return (
    <div className="pop grid gap-4">
      <p className="text-center font-[family-name:var(--font-display)] text-2xl">Sign in to continue</p>
      <p className="text-center text-sm text-cocoa/70">{why} Your name and email are filled in for you, and you can see all your bookings and orders in one place.</p>
      <AuthPanel />
    </div>
  );
}
