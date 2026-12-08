"use client";
import { useState } from "react";
import { sendContact } from "@/lib/db";
import { clean, validPhone } from "@/lib/format";
import { IMG } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { wa } from "@/lib/whatsapp";
import { Icon, PageHero, Reveal, Spinner } from "../ui";

export default function ContactPage() {
  const { settings, toast } = useStore();
  const [f, setF] = useState({ name: "", phone: "", email: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2 || !validPhone(f.phone) || f.message.trim().length < 5) return toast("Please add your name, a valid phone number and a message.", "err");
    setBusy(true);
    try { await sendContact({ name: clean(f.name, 80), phone: f.phone, email: clean(f.email, 120) || undefined, message: clean(f.message, 1500) }); setSent(true); }
    catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  };
  const cards = [
    { icon: Icon.wa, t: "WhatsApp", v: settings.phone, href: wa.general() },
    { icon: Icon.phone, t: "Call", v: settings.phone, href: `tel:${settings.phone}` },
    { icon: Icon.mail, t: "Email", v: settings.email, href: `mailto:${settings.email}` },
    { icon: Icon.pin, t: "Visit", v: settings.address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.mapQuery)}` },
  ];
  return (
    <>
      <PageHero kicker="Get in touch" title="We'd love to glam you" text="Questions about a booking, training or an order? Message us and we'll get back to you quickly." image={IMG.bridalPortrait} />
      <section className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c, i) => (
            <Reveal key={c.t} delay={i * 80}>
              <a href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener" className="card group flex h-full flex-col gap-3 p-6 transition hover:-translate-y-1">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-champagne text-gold-deep transition group-hover:bg-espresso group-hover:text-gold-light"><c.icon className="h-5 w-5" /></span>
                <span className="font-[family-name:var(--font-display)] text-2xl">{c.t}</span>
                <span className="break-words text-sm text-cocoa/75">{c.v}</span>
              </a>
            </Reveal>
          ))}
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <Reveal>
            <form onSubmit={submit} className="card grid gap-4 p-7" noValidate>
              <h2 className="text-4xl">Send a message</h2>
              {sent ? <p className="pop rounded-2xl bg-blush/50 p-4">Thank you! We received your message and will reply soon.</p> : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="field"><span>Name *</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
                    <label className="field"><span>Phone *</span><input className="input" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
                  </div>
                  <label className="field"><span>Email</span><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
                  <label className="field"><span>Message *</span><textarea className="input" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
                  <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : "Send message"}</button>
                </>
              )}
            </form>
          </Reveal>
          <Reveal delay={150} className="flex flex-col gap-6">
            <div className="overflow-hidden rounded-[28px] border border-brown/10 bg-champagne">
              <iframe title="Map to The Makeup Plug 256, Kooki Towers" src={`https://www.google.com/maps?q=${encodeURIComponent(settings.mapQuery)}&output=embed`} className="h-80 w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
            <div className="card p-6">
              <h3 className="flex items-center gap-2 text-2xl"><Icon.clock className="h-5 w-5 text-gold" />Business hours</h3>
              <ul className="mt-3 grid gap-2 text-sm">{settings.hours.map((h) => <li key={h.day} className="flex justify-between gap-4 border-b border-brown/10 pb-2"><span>{h.day}</span><span className="text-right text-cocoa/75">{h.time}</span></li>)}</ul>
              <div className="mt-5 flex gap-3">
                <a href={`https://www.tiktok.com/@${settings.tiktok}`} target="_blank" rel="noopener" className="btn btn-ghost btn-sm"><Icon.tiktok className="h-4 w-4" />@{settings.tiktok}</a>
                <a href={`https://www.instagram.com/${settings.instagram}`} target="_blank" rel="noopener" className="btn btn-ghost btn-sm"><Icon.ig className="h-4 w-4" />@{settings.instagram}</a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
