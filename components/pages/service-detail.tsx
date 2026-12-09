"use client";
import { serviceHref } from "@/lib/site";
import Link from "next/link";
import { listServices } from "@/lib/db";
import { useData } from "@/lib/store";
import { ugx, priceRange } from "@/lib/format";
import { wa } from "@/lib/whatsapp";
import { BookingForm } from "../business";
import { Icon, Reveal, Skeleton, Sparkles, SplitWords } from "../ui";

export default function ServiceDetail({ slug }: { slug: string }) {
  const { data } = useData(() => listServices(true));
  const s = data?.find((x) => x.slug === slug);
  if (!data) return <div className="mx-auto max-w-5xl px-5 pt-40"><Skeleton className="h-[500px]" /></div>;
  if (!s || !s.active) return (
    <div className="mx-auto max-w-xl px-5 pb-24 pt-44 text-center">
      <h1 className="text-5xl">This service is currently unavailable</h1>
      <p className="mt-4 text-cocoa/70">Please choose another service or chat with us on WhatsApp.</p>
      <Link href="/services" className="btn btn-primary mt-8">View all services</Link>
    </div>
  );
  const others = data.filter((x) => x.active && x.id !== s.id);
  return (
    <>
      <section className="grain relative overflow-hidden bg-espresso pb-20 pt-36 text-cream">
        <Sparkles />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <Link href="/services" className="text-sm text-cream/60 hover:text-gold-light">← All services</Link>
            <p className="mt-6 font-[family-name:var(--font-script)] text-4xl text-gold-light">{s.isMobile ? "We come to you" : "Signature service"}</p>
            <h1 className="mt-2 text-[clamp(2.8rem,6vw,5rem)]"><SplitWords text={s.name} /></h1>
            <p className="text-gilt mt-4 font-[family-name:var(--font-display)] text-5xl">{priceRange(s)}</p>
            <p className="mt-6 max-w-lg text-lg text-cream/75">{s.description}</p>
            <ul className="mt-8 grid gap-2 sm:grid-cols-2">
              {s.inclusions.map((x, i) => <li key={x} className="fade-in flex gap-2 text-cream/85" style={{ ["--d" as string]: `${0.4 + i * 0.08}s` }}><Icon.check className="mt-1 h-4 w-4 shrink-0 text-gold" />{x}</li>)}
            </ul>
            <a href={wa.service(s.name, priceRange(s))} target="_blank" rel="noopener" className="btn btn-wa mt-8"><Icon.wa className="h-4 w-4" />Enquire about this look</a>
          </div>
          <Reveal img className="arch mx-auto aspect-[4/5] w-full max-w-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt={`${s.name} by The Makeup Plug 256`} className="h-full w-full object-cover object-top" />
          </Reveal>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
        <h2 className="text-center text-5xl">Book {s.name}</h2>
        <div className="card mt-10 p-6 sm:p-8"><BookingForm service={s} /></div>
      </section>
      <section className="bg-ivory py-16">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <h2 className="text-4xl">Other services</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {others.map((o) => (
              <Link key={o.id} href={serviceHref(o.slug)} className="group flex items-center gap-4 rounded-3xl bg-cream p-3 transition hover:shadow-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.image} alt="" className="h-20 w-20 rounded-2xl object-cover object-top" />
                <span className="flex-1"><span className="block font-[family-name:var(--font-display)] text-xl">{o.name}</span><span className="text-sm text-gold-deep">{priceRange(o)}</span></span>
                <Icon.arrow className="h-5 w-5 text-gold transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
