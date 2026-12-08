"use client";
import { useMemo, useState } from "react";
import { listGallery } from "@/lib/db";
import { GALLERY_CATEGORIES, IMG } from "@/lib/seed";
import { useData } from "@/lib/store";
import { Lightbox } from "../business";
import { PageHero, Reveal, Skeleton } from "../ui";

export default function GalleryPage() {
  const { data } = useData(listGallery);
  const [cat, setCat] = useState("All");
  const [idx, setIdx] = useState<number | null>(null);
  const shown = useMemo(() => (data || []).filter((g) => cat === "All" || g.category === cat), [data, cat]);
  return (
    <>
      <PageHero kicker="Beauty gallery" title="Every face tells a story" text="Bridal, graduation, photoshoot and everyday glam created by The Makeup Plug 256." image={IMG.traditionalBride1} />
      <section className="mx-auto max-w-[1320px] px-5 py-14 sm:px-8">
        <div className="scroll-x justify-start gap-2 sm:flex-wrap sm:justify-center">
          {["All", ...GALLERY_CATEGORIES].map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <div className="mt-10 columns-2 gap-4 md:columns-3 lg:columns-4 [&>*]:mb-4">
          {!data ? [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-72" />) : shown.map((g, i) => (
            <Reveal key={g.id + cat} delay={(i % 4) * 80} className="break-inside-avoid">
              <button onClick={() => setIdx(i)} className="group relative block w-full overflow-hidden rounded-[24px]" aria-label={`Open ${g.caption}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.src} alt={g.caption} loading="lazy" className="w-full transition-transform duration-[1.4s] ease-[var(--ease-lux)] group-hover:scale-105" />
                <span className="absolute inset-0 flex items-end bg-gradient-to-t from-espresso/80 via-transparent p-4 text-left text-cream opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <span><span className="block text-[11px] uppercase tracking-widest text-gold-light">{g.category}</span>{g.caption}</span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>
        {data && shown.length === 0 && <p className="py-16 text-center text-cocoa/70">New {cat.toLowerCase()} looks are coming soon.</p>}
      </section>
      <Lightbox images={shown} index={idx} onClose={() => setIdx(null)} onIndex={setIdx} />
    </>
  );
}
