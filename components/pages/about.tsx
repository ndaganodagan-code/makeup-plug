"use client";
import Link from "next/link";
import { IMG } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { Icon, PageHero, Reveal, SectionTitle } from "../ui";

export default function AboutPage() {
  const { settings } = useStore();
  return (
    <>
      <PageHero kicker="Our story" title="Beauty, style and confidence." image={IMG.whiteRoses} />
      <section className="mx-auto grid max-w-[1240px] items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2">
        <div className="relative mx-auto h-[560px] w-full max-w-md">
          <Reveal img className="arch absolute left-0 top-0 h-[85%] w-[72%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG.traditionalBride2} alt="" className="h-full w-full object-cover" />
          </Reveal>
          <Reveal img delay={250} className="absolute bottom-0 right-0 h-[48%] w-[48%] overflow-hidden rounded-full border-8 border-cream">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG.curlsGlam2} alt="" className="h-full w-full object-cover object-top" />
          </Reveal>
        </div>
        <div>
          <SectionTitle kicker="The Makeup Plug 256" title="A studio, a classroom and a boutique." text={settings.aboutText} />
          <Reveal delay={250}>
            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {[["Makeup", "Simple, extra, mobile & photoshoot glam"], ["Training", "Personal one-on-one full makeup course"], ["Boutique", "Handbags and cosmetics, delivered"]].map(([t, d]) => (
                <div key={t}><p className="font-[family-name:var(--font-display)] text-3xl text-gold-deep">{t}</p><p className="mt-1 text-sm text-cocoa/70">{d}</p></div>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/services" className="btn btn-primary">Book makeup</Link>
              <Link href="/contact" className="btn btn-ghost"><Icon.pin className="h-4 w-4" />Visit us</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
