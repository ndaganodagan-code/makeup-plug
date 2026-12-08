"use client";
import { useEffect, useState } from "react";
import { SignInGate } from "../auth";
import { createEnrolment, getCourse, saveMyPhone } from "@/lib/db";
import { clean, ugx, validPhone } from "@/lib/format";
import { IMG } from "@/lib/seed";
import { startPayment, paymentsEnabled } from "@/lib/payments";
import { useData, useStore } from "@/lib/store";
import type { Enrolment } from "@/lib/types";
import { wa } from "@/lib/whatsapp";
import { Icon, PageHero, Reveal, SectionTitle, Spinner, Tilt } from "../ui";

export default function LessonsPage() {
  const { data: course } = useData(getCourse);
  const { toast, user, refreshUser } = useStore();
  const [open, setOpen] = useState<number | null>(0);
  const [f, setF] = useState({ name: "", phone: "", email: "", preferredDates: "", experience: "Beginner", message: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Enrolment | null>(null);
  const [payMsg, setPayMsg] = useState("");
  const price = course?.price ?? 800000;
  useEffect(() => { if (user) setF((x) => ({ ...x, name: x.name || user.name || "", email: user.email, phone: x.phone || user.phone || "" })); }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return toast("Please enter your full name.", "err");
    if (!validPhone(f.phone)) return toast("Enter a valid Ugandan phone number.", "err");
    if (f.preferredDates.trim().length < 3) return toast("Tell us your preferred training dates.", "err");
    setBusy(true);
    try {
      setDone(await createEnrolment({ name: clean(f.name, 80), phone: f.phone.replace(/\s/g, ""), email: clean(f.email, 120) || undefined, preferredDates: clean(f.preferredDates, 300), experience: f.experience, message: clean(f.message, 800) || undefined }));
      if (user && f.phone !== user.phone) saveMyPhone(f.phone.replace(/\s/g, "")).then(refreshUser);
    } catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHero kicker="Individual makeup training" title="THE MAKEUP PLUG – FULL MAKEUP COURSE" text={course?.description} image={IMG.editorialGems}>
        <div className="flex flex-wrap items-center gap-5">
          <span className="text-gilt font-[family-name:var(--font-display)] text-5xl">{ugx(price)}</span>
          <a href="#enrol" className="btn btn-gold">Enrol now</a>
          <a href={wa.lessons(price)} target="_blank" rel="noopener" className="btn btn-light"><Icon.wa className="h-4 w-4" />WhatsApp enquiry</a>
        </div>
      </PageHero>

      <section className="mx-auto grid max-w-[1240px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-3">
        {[
          ["One-on-one", "Your training is individual: the whole session is about you, your pace and your questions."],
          ["Hands-on practice", "Every module is practical. You learn by doing, guided step by step until it feels natural."],
          ["Real techniques", "The same products, tools and techniques used for our clients' simple, extra and special-occasion glam."],
        ].map(([t, d], i) => (
          <Reveal key={t} delay={i * 120}>
            <span className="font-[family-name:var(--font-script)] text-5xl text-gold">{["i", "ii", "iii"][i]}.</span>
            <h3 className="mt-2 text-3xl">{t}</h3>
            <p className="mt-2 text-cocoa/75">{d}</p>
          </Reveal>
        ))}
      </section>

      <section className="bg-ivory py-20">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <SectionTitle kicker="Curriculum" title="Eight modules from products to practical assessment" />
            <Reveal delay={200}>
              <dl className="mt-8 grid gap-4 text-sm">
                <div className="flex justify-between gap-4 border-b border-brown/10 pb-3"><dt className="text-cocoa/60">Format</dt><dd className="font-medium">Individual, one-on-one</dd></div>
                <div className="flex justify-between gap-4 border-b border-brown/10 pb-3"><dt className="text-cocoa/60">Course fee</dt><dd className="font-medium">{ugx(price)}</dd></div>
                {course?.duration && <div className="flex justify-between gap-4 border-b border-brown/10 pb-3"><dt className="text-cocoa/60">Duration</dt><dd className="font-medium">{course.duration}</dd></div>}
                {course?.certification && <div className="flex justify-between gap-4 border-b border-brown/10 pb-3"><dt className="text-cocoa/60">Certification</dt><dd className="font-medium">{course.certification}</dd></div>}
                <div className="border-b border-brown/10 pb-3"><dt className="text-cocoa/60">Training availability</dt><dd className="mt-1">{course?.availability}</dd></div>
              </dl>
            </Reveal>
          </div>
          <div className="grid gap-3">
            {(course?.modules || []).map((m, i) => (
              <Reveal key={m.title} delay={i * 50}>
                <div className={`overflow-hidden rounded-3xl border transition-colors duration-500 ${open === i ? "border-gold/50 bg-cream" : "border-brown/10 bg-cream/60"}`}>
                  <button className="flex w-full items-center gap-4 p-5 text-left" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-[family-name:var(--font-display)] text-lg transition ${open === i ? "bg-espresso text-gold-light" : "bg-champagne"}`}>{i + 1}</span>
                    <span className="flex-1"><span className="block text-[11px] uppercase tracking-[.2em] text-brown/60">Module {i + 1}</span><span className="font-[family-name:var(--font-display)] text-2xl">{m.title}</span></span>
                    <span className={`text-2xl text-gold transition-transform duration-500 ${open === i ? "rotate-45" : ""}`}>+</span>
                  </button>
                  <div className={`grid transition-[grid-template-rows] duration-700 ease-[var(--ease-lux)] ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <ul className="overflow-hidden px-5 sm:pl-20">
                      {m.topics.map((t) => <li key={t} className="flex gap-2 pb-2 text-cocoa/80 last:pb-5"><Icon.check className="mt-1 h-4 w-4 shrink-0 text-gold" />{t}</li>)}
                    </ul>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="enrol" className="mx-auto grid max-w-[1240px] items-start gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.2fr]">
        <Reveal img className="arch sticky top-28 mx-auto hidden aspect-[4/5] w-full max-w-md lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG.editorialPink} alt="" className="h-full w-full object-cover" loading="lazy" />
        </Reveal>
        <Tilt max={3}>
          <div className="card p-6 sm:p-9">
            {done ? (
              <div className="pop text-center">
                <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-gold-light to-gold"><Icon.check className="h-10 w-10" /></div>
                <h2 className="mt-5 text-4xl">Enrolment received</h2>
                <p className="mt-2 text-cocoa/75">Reference <b>{done.ref}</b>. We&apos;ll contact you to agree your training schedule.</p>
                {paymentsEnabled && !payMsg && (
                  <div className="mt-6">
                    <p className="text-sm text-cocoa/70">Pay the course fee now (optional):</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {(["mtn", "airtel", "card"] as const).map((m) => (
                        <button key={m} className="btn btn-ghost btn-sm" onClick={async () => setPayMsg((await startPayment({ kind: "enrolment", ref: done.ref, amount: price, method: m, customer: { name: done.name, phone: done.phone, email: done.email }, title: "Full Makeup Course" })).message)}>
                          {m === "mtn" ? "MTN MoMo" : m === "airtel" ? "Airtel Money" : "Visa / Mastercard"}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {payMsg && <p className="mt-4 rounded-2xl bg-blush/50 p-3 text-sm">{payMsg}</p>}
                <a href={wa.lessons(price)} target="_blank" rel="noopener" className="btn btn-wa mt-6"><Icon.wa className="h-4 w-4" />Continue on WhatsApp</a>
              </div>
            ) : (
              <SignInGate why="Sign in or create an account to enrol.">
              <form onSubmit={submit} className="grid gap-4" noValidate>
                <h2 className="text-4xl">Enrol for training</h2>
                <p className="-mt-2 text-sm text-cocoa/70">Send your details and preferred dates. Course fee: {ugx(price)}.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="field"><span>Full name *</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
                  <label className="field"><span>Phone number *</span><input className="input" type="tel" placeholder="07XX XXX XXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></label>
                </div>
                <p className="text-xs text-cocoa/60">Signed in as {user?.email}.</p>
                <label className="field"><span>Preferred training dates *</span><input className="input" placeholder="e.g. Weekdays from 15 January, mornings" value={f.preferredDates} onChange={(e) => setF({ ...f, preferredDates: e.target.value })} /></label>
                <fieldset>
                  <legend className="mb-2 text-[.78rem] font-medium tracking-wide text-brown">Your makeup experience</legend>
                  <div className="flex flex-wrap gap-2">
                    {["Beginner", "Some experience", "Working artist"].map((x) => <button type="button" key={x} className="chip" aria-pressed={f.experience === x} onClick={() => setF({ ...f, experience: x })}>{x}</button>)}
                  </div>
                </fieldset>
                <label className="field"><span>Anything we should know?</span><textarea className="input" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
                <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : "Enrol now"}</button>
              </form>
              </SignInGate>
            )}
          </div>
        </Tilt>
      </section>
    </>
  );
}
