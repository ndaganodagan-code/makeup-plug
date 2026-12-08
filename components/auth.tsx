"use client";
import { useState, type ReactNode } from "react";
import { isDemo, signInWithGoogle } from "@/lib/db";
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

export function GoogleButton({ className = "" }: { className?: string }) {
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
      if (u) toast(`Welcome, ${(u.name || "").split(" ")[0] || "back"}!`);
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  };
  const demoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2 || !validEmail(f.email)) return toast("Enter your name and Gmail address.", "err");
    await signInWithGoogle({ name: f.name.trim(), email: f.email.trim().toLowerCase() });
    await refreshUser(); setOpen(false); toast(`Welcome, ${f.name.trim().split(" ")[0]}!`);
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

/** Asks customers to sign in with Google before a form, so their details fill in automatically. */
export function SignInGate({ children, why }: { children: ReactNode; why: string }) {
  const { user } = useStore();
  if (user) return <>{children}</>;
  return (
    <div className="pop grid gap-4 text-center">
      <p className="font-[family-name:var(--font-display)] text-2xl">Sign in to continue</p>
      <p className="text-sm text-cocoa/70">{why} Your name and email are filled in for you, and you can see all your bookings and orders in one place.</p>
      <GoogleButton />
    </div>
  );
}
