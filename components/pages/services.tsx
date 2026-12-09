"use client";
import { useState } from "react";
import { listServices } from "@/lib/db";
import { IMG } from "@/lib/seed";
import { useData } from "@/lib/store";
import { ugx, priceRange } from "@/lib/format";
import { wa } from "@/lib/whatsapp";
import type { Service } from "@/lib/types";
import { BookingModal, ServiceCard } from "../business";
import { Icon, PageHero, Reveal, SectionTitle, Skeleton } from "../ui";

export default function ServicesPage() {
  const { data: services } = useData(() => listServices());
  const [book, setBook] = useState<Service | null>(null);
  return (
    <>
      <PageHero kicker="Makeup services" title="Look flawless. Feel unstoppable." text="Four signature services, priced clearly in UGX. Book online in under a minute; we confirm every appointment personally." image={IMG.redStunning}>
        <a href="#book" className="btn btn-gold">See prices & book</a>
      </PageHero>
      <section id="book" className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8">
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {!services ? [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[560px]" />) : services.map((s, i) => <ServiceCard key={s.id} s={s} i={i} onBook={setBook} />)}
        </div>
      </section>
      <section className="bg-ivory py-20">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <SectionTitle kicker="What's included" title="Compare the services" />
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {(services || []).map((s, i) => (
              <Reveal key={s.id} delay={i * 80} className="card p-7">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-3xl">{s.name}</h3>
                  <span className="whitespace-nowrap font-[family-name:var(--font-display)] text-2xl text-gold-deep">{priceRange(s)}</span>
                </div>
                {s.isMobile && <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-blush/60 px-3 py-1 text-xs"><Icon.pin className="h-3.5 w-3.5" />Mobile service: we come to your home, hotel or venue</p>}
                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {s.inclusions.map((x) => <li key={x} className="flex gap-2 text-sm"><Icon.check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{x}</li>)}
                </ul>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button className="btn btn-primary btn-sm" onClick={() => setBook(s)}>Book {s.name.split(" –")[0]}</button>
                  <a className="btn btn-ghost btn-sm" href={wa.service(s.name, priceRange(s))} target="_blank" rel="noopener"><Icon.wa className="h-4 w-4" />Enquire</a>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8">
        <SectionTitle center kicker="How booking works" title="Three easy steps" />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            ["Pick your look", "Choose a service, date and time that suits you. For mobile makeup, tell us where to find you."],
            ["We confirm", "We review your request and confirm, or suggest a new time, by phone or WhatsApp."],
            ["Get glammed", "Arrive with a clean face (or let us come to you) and leave camera-ready."],
          ].map(([t, d], i) => (
            <Reveal as="li" key={t} delay={i * 120} className="card relative overflow-hidden p-8">
              <span className="absolute -right-2 -top-6 font-[family-name:var(--font-display)] text-[8rem] leading-none text-gold/15">{i + 1}</span>
              <h3 className="relative text-3xl">{t}</h3>
              <p className="relative mt-3 text-cocoa/75">{d}</p>
            </Reveal>
          ))}
        </ol>
      </section>
      <BookingModal service={book} onClose={() => setBook(null)} />
    </>
  );
}
