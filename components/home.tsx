"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { getCourse, listGallery, listProducts, listServices, listTestimonials, listPromotions, submitReview } from "@/lib/db";
import { IMG } from "@/lib/seed";
import { useData, useStore } from "@/lib/store";
import { ugx, clean } from "@/lib/format";
import { wa } from "@/lib/whatsapp";
import type { Service } from "@/lib/types";
import { BookingModal, Lightbox, Marquee, ProductCard, ServiceCard } from "./business";
import { Icon, Magnetic, Reveal, Seal, SectionTitle, Skeleton, Sparkles, SplitWords, Stars, Tilt, Spinner } from "./ui";

function Hero() {
  const { settings } = useStore();
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const set = (mx: number, my: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.querySelectorAll<HTMLElement>("[data-depth]").forEach((n) => {
          const d = Number(n.dataset.depth);
          n.style.translate = `${mx * d}px ${my * d + window.scrollY * d * 0.08}px`;
        });
      });
    };
    let mx = 0, my = 0;
    const move = (e: PointerEvent) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2; set(mx, my); };
    const scroll = () => set(mx, my);
    addEventListener("pointermove", move); addEventListener("scroll", scroll, { passive: true });
    return () => { removeEventListener("pointermove", move); removeEventListener("scroll", scroll); cancelAnimationFrame(raf); };
  }, []);
  const words = settings.heroTitle.split(" ");
  return (
    <section ref={wrap} className="grain relative min-h-[100svh] overflow-hidden bg-espresso text-cream">
      <div className="absolute -left-40 top-20 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(201,139,139,.35),transparent_65%)] blur-2xl" data-depth="-14" />
      <div className="absolute -right-20 bottom-0 h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(182,141,64,.3),transparent_65%)] blur-2xl" data-depth="10" />
      <Sparkles density={60} />
      <div className="relative mx-auto grid min-h-[100svh] max-w-[1320px] items-center gap-10 px-5 pb-16 pt-36 sm:px-8 lg:grid-cols-[1.2fr_1fr] lg:pt-28">
        <div className="relative z-10">
          <p className="fade-in font-[family-name:var(--font-script)] text-[clamp(1.5rem,2.4vw,2.1rem)] leading-tight text-gold-light" style={{ "--d": ".2s" } as CSSProperties}>Your destination for beauty, style & confidence</p>
          <h1 className="mt-3 text-[clamp(3rem,6.4vw,6.4rem)] font-medium leading-[.95]">
            {words.map((w, i) => (
              <span key={i} className="word"><span className={i === words.length - 1 ? "text-gilt italic" : ""} style={{ "--d": `${300 + i * 120}ms` } as CSSProperties}>{w}&nbsp;</span></span>
            ))}
          </h1>
          <p className="fade-in mt-7 max-w-xl text-[1.08rem] text-cream/75" style={{ "--d": ".9s" } as CSSProperties}>{settings.heroText}</p>
          <div className="fade-in mt-9 flex flex-wrap gap-4" style={{ "--d": "1.1s" } as CSSProperties}>
            <Magnetic><Link href="/services#book" className="btn btn-gold px-8">Book your makeup <Icon.arrow className="h-4 w-4" /></Link></Magnetic>
            <Magnetic><Link href="/shop" className="btn btn-light px-8">Shop now</Link></Magnetic>
          </div>
          <div className="fade-in mt-12 flex flex-wrap items-center gap-x-8 gap-y-4 text-sm text-cream/60" style={{ "--d": "1.3s" } as CSSProperties}>
            <span className="flex items-center gap-2"><Icon.pin className="h-4 w-4 text-gold" />Kooki Towers, Kampala</span>
            <span className="flex items-center gap-2"><Icon.check className="h-4 w-4 text-gold" />From UGX 50,000</span>
            <span className="flex items-center gap-2"><Icon.check className="h-4 w-4 text-gold" />One-on-one training</span>
          </div>
        </div>

        <div className="relative mx-auto h-[min(118vw,640px)] w-full max-w-[560px]">
          <div className="fade-in absolute left-[12%] top-0 h-[88%] w-[66%]" style={{ "--d": ".4s" } as CSSProperties} data-depth="6">
            <div className="arch shimmer-sweep relative h-full w-full border border-gold/40 p-2">
              <div className="arch h-full w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={settings.heroImage} alt="Professional glam makeup by The Makeup Plug 256" className="kenburns h-full w-full object-cover object-top" fetchPriority="high" />
              </div>
            </div>
          </div>
          <div className="fade-in absolute bottom-[4%] left-0 h-[42%] w-[34%]" style={{ "--d": ".8s" } as CSSProperties} data-depth="-12">
            <div className="arch float h-full w-full border-4 border-cream shadow-2xl" style={{ "--r": "-4deg" } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={IMG.editorialRose} alt="" className="h-full w-full object-cover" />
            </div>
          </div>
          <div className="fade-in absolute right-0 top-[18%] h-[34%] w-[30%]" style={{ "--d": "1s" } as CSSProperties} data-depth="16">
            <div className="float-2 h-full w-full overflow-hidden rounded-full border-4 border-cream shadow-2xl" style={{ "--r": "5deg" } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={IMG.bridalPortrait} alt="" className="h-full w-full object-cover object-top" />
            </div>
          </div>
          <div className="fade-in absolute bottom-[10%] right-[4%]" style={{ "--d": "1.2s" } as CSSProperties} data-depth="-8"><Seal /></div>
        </div>
      </div>
      <a href="#discover" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[.3em] text-cream/50 md:flex" aria-label="Scroll down">
        Scroll
        <span className="relative h-12 w-px overflow-hidden bg-cream/15"><span className="absolute inset-x-0 top-0 h-1/2 animate-[marquee_1.8s_ease-in-out_infinite] bg-gold-light [animation-name:drip]" /></span>
      </a>
      <style>{`@keyframes drip{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}`}</style>
    </section>
  );
}

function Categories() {
  const cats = [
    { title: "Makeup Services", text: "Simple to extra glam, mobile & photoshoot", href: "/services", img: IMG.editorialPink },
    { title: "Makeup Lessons", text: "Personal one-on-one full course", href: "/lessons", img: IMG.editorialGems },
    { title: "Handbags", text: "UGX 50,000 – 250,000", href: "/shop?dept=handbags", img: IMG.bridalSeated },
    { title: "Cosmetics", text: "Lips, face, eyes, brushes & skincare", href: "/shop?dept=cosmetics", img: IMG.editorialRose },
  ];
  return (
    <section id="discover" className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8">
      <SectionTitle kicker="Discover" title="Everything beauty, in one place." text="Book an artist, learn the craft, or shop the pieces that finish your look." />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cats.map((c, i) => (
          <Reveal key={c.title} delay={i * 100}>
            <Link href={c.href} className="group relative block aspect-[3/4] overflow-hidden rounded-[30px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt="" loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-[1.8s] ease-[var(--ease-lux)] group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/10 to-transparent transition-opacity duration-700 group-hover:from-espresso/95" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-cream">
                <span className="text-xs text-gold-light">0{i + 1}</span>
                <h3 className="mt-1 text-[2rem]">{c.title}</h3>
                <p className="mt-1 max-h-0 overflow-hidden text-sm text-cream/75 opacity-0 transition-all duration-700 group-hover:max-h-12 group-hover:opacity-100">{c.text}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[.2em] text-gold-light">Explore <Icon.arrow className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-2" /></span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Services() {
  const { data: services, loading } = useData(() => listServices());
  const [book, setBook] = useState<Service | null>(null);
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-cream via-champagne/50 to-cream py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionTitle kicker="The glam menu" title="Makeup services & prices" text="Every look starts with proper skin preparation and ends with long-lasting setting." />
          <Reveal><Link href="/services" className="btn btn-ghost">All services <Icon.arrow className="h-4 w-4" /></Link></Reveal>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {loading && !services ? [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[560px]" />) : services?.map((s, i) => <ServiceCard key={s.id} s={s} i={i} onBook={setBook} />)}
        </div>
      </div>
      <BookingModal service={book} onClose={() => setBook(null)} />
    </section>
  );
}

function Training() {
  const { data: course } = useData(getCourse);
  const price = course?.price ?? 800000;
  return (
    <section className="grain relative overflow-hidden bg-espresso py-24 text-cream sm:py-32">
      <Sparkles density={30} />
      <div className="relative mx-auto grid max-w-[1320px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-2">
        <Reveal img className="relative mx-auto w-full max-w-md">
          <div className="arch aspect-[4/5]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG.editorialGems} alt="Makeup artistry training" loading="lazy" className="h-full w-full object-cover" />
          </div>
        </Reveal>
        <div>
          <p className="font-[family-name:var(--font-script)] text-4xl text-gold-light">Makeup training</p>
          <h2 className="mt-2 text-[clamp(2.6rem,6vw,5rem)]"><SplitWords text="LEARN THE ART OF MAKEUP." /></h2>
          <Reveal delay={200}><p className="mt-6 max-w-lg text-lg text-cream/75">Develop your makeup skills through personalised one-on-one training with practical, hands-on lessons.</p></Reveal>
          <Reveal delay={300}>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {(course?.modules || []).slice(0, 8).map((m, i) => (
                <li key={m.title} className="flex items-center gap-3 text-cream/85"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold/50 text-xs text-gold-light">{i + 1}</span>{m.title}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={400}>
            <div className="mt-10 flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs uppercase tracking-[.25em] text-cream/50">Full course fee</p>
                <p className="text-gilt font-[family-name:var(--font-display)] text-5xl">{ugx(price)}</p>
              </div>
              <Magnetic><Link href="/lessons#enrol" className="btn btn-gold px-8">Enrol for training</Link></Magnetic>
              <a href={wa.lessons(price)} target="_blank" rel="noopener" className="btn btn-light"><Icon.wa className="h-4 w-4" />Ask on WhatsApp</a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function NewArrivals() {
  const { data } = useData(() => listProducts());
  const items = (data || []).filter((p) => p.isNew).slice(0, 8);
  const list = items.length ? items : (data || []).slice(0, 8);
  if (data && list.length === 0) return null;
  return (
    <section className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionTitle kicker="Just landed" title="New arrivals" text="Fresh handbags and beauty essentials, ready for delivery in Kampala or collection at Kooki Towers." />
        <Reveal><Link href="/shop" className="btn btn-ghost">Shop all <Icon.arrow className="h-4 w-4" /></Link></Reveal>
      </div>
      <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {!data ? [1, 2, 3, 4].map((i) => <Skeleton key={i} className="aspect-[4/5]" />) : list.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
      </div>
    </section>
  );
}

function Portfolio() {
  const { data } = useData(listGallery);
  const [idx, setIdx] = useState<number | null>(null);
  const imgs = (data || []).slice(0, 8);
  const spans = ["row-span-2", "", "", "row-span-2", "", "row-span-2", "", ""];
  return (
    <section className="bg-gradient-to-b from-cream to-blush/40 py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionTitle kicker="Portfolio" title="Real clients. Real glam." text="A glimpse of looks created in our chair and on location." />
          <Reveal><Link href="/gallery" className="btn btn-ghost">Full gallery <Icon.arrow className="h-4 w-4" /></Link></Reveal>
        </div>
        <div className="mt-12 grid auto-rows-[180px] grid-cols-2 gap-4 sm:auto-rows-[220px] md:grid-cols-4">
          {imgs.map((g, i) => (
            <Reveal key={g.id} delay={(i % 4) * 90} img className={`${spans[i] || ""} overflow-hidden rounded-[26px]`}>
              <button onClick={() => setIdx(i)} className="group relative block h-full w-full" aria-label={`View ${g.caption}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.src} alt={g.caption} loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-[1.6s] ease-[var(--ease-lux)] group-hover:scale-110" />
                <span className="absolute inset-0 flex items-end bg-gradient-to-t from-espresso/75 to-transparent p-4 text-left text-cream opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <span><span className="block text-[11px] uppercase tracking-widest text-gold-light">{g.category}</span>{g.caption}</span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
      <Lightbox images={imgs} index={idx} onClose={() => setIdx(null)} onIndex={setIdx} />
    </section>
  );
}

function Testimonials() {
  const { data } = useData(() => listTestimonials());
  const { toast } = useStore();
  const [f, setF] = useState({ name: "", text: "", rating: 5 });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [i, setI] = useState(0);
  const list = data || [];
  useEffect(() => {
    if (list.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 6000);
    return () => clearInterval(t);
  }, [list.length]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2 || f.text.trim().length < 10) return toast("Please add your name and a few words about your experience.", "err");
    setBusy(true);
    try { await submitReview({ name: clean(f.name, 60), text: clean(f.text, 600), rating: f.rating }); setSent(true); }
    catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  };
  const avg = list.length ? list.reduce((s, t) => s + t.rating, 0) / list.length : 0;
  return (
    <section className="relative overflow-hidden py-24">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <SectionTitle kicker="Kind words" title="What our clients say" />
          {list.length > 0 ? (
            <Reveal className="mt-10">
              <div className="flex items-center gap-3"><Stars n={Math.round(avg)} size={20} /><span className="text-sm text-cocoa/70">{avg.toFixed(1)} from {list.length} review{list.length > 1 ? "s" : ""}</span></div>
              <div className="relative mt-6 min-h-[220px]">
                {list.map((t, k) => (
                  <figure key={t.id} className={`absolute inset-0 transition-all duration-1000 ease-[var(--ease-lux)] ${k === i ? "opacity-100" : "pointer-events-none translate-y-6 opacity-0"}`}>
                    <blockquote className="font-[family-name:var(--font-display)] text-[clamp(1.6rem,3vw,2.3rem)] italic leading-snug">“{t.text}”</blockquote>
                    <figcaption className="mt-5 text-sm"><span className="font-medium">{t.name}</span>{t.service && <span className="text-cocoa/60"> · {t.service}</span>} <Stars n={t.rating} size={13} /></figcaption>
                  </figure>
                ))}
              </div>
              {list.length > 1 && (
                <div className="mt-4 flex gap-2">{list.map((t, k) => <button key={t.id} onClick={() => setI(k)} aria-label={`Review ${k + 1}`} className={`h-1.5 rounded-full transition-all duration-500 ${k === i ? "w-10 bg-gold" : "w-4 bg-brown/20"}`} />)}</div>
              )}
            </Reveal>
          ) : (
            <Reveal className="mt-8"><p className="max-w-md text-cocoa/75">Reviews from our clients will appear here. Had your makeup done with us? We would love to hear from you.</p></Reveal>
          )}
        </div>
        <Reveal delay={150}>
          <Tilt max={4}>
            <form onSubmit={send} className="card grid gap-4 p-7">
              <h3 className="text-3xl">Leave a review</h3>
              {sent ? <p className="pop rounded-2xl bg-blush/50 p-4">Thank you! Your review will appear once it&apos;s approved.</p> : (
                <>
                  <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button type="button" key={n} onClick={() => setF({ ...f, rating: n })} role="radio" aria-checked={f.rating === n} aria-label={`${n} stars`} className={`text-3xl transition hover:scale-125 ${n <= f.rating ? "text-gold" : "text-brown/20"}`}>★</button>
                    ))}
                  </div>
                  <label className="field"><span>Your name</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
                  <label className="field"><span>Your experience</span><textarea className="input" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></label>
                  <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : "Submit review"}</button>
                </>
              )}
            </form>
          </Tilt>
        </Reveal>
      </div>
    </section>
  );
}

function Social() {
  const { settings } = useStore();
  const tiles = [IMG.glamSmoky, IMG.editorialPink, IMG.bridalStanding, IMG.naturalFloral, IMG.editorialGems, IMG.bridalSeated];
  return (
    <section className="overflow-hidden bg-champagne/60 py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <SectionTitle center kicker="Follow the glam" title="Join us on TikTok & Instagram" text="Tutorials, transformations, new arrivals and behind-the-scenes from the studio." />
        <Reveal delay={200} className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={`https://www.tiktok.com/@${settings.tiktok}`} target="_blank" rel="noopener" className="btn btn-primary"><Icon.tiktok className="h-4 w-4" />@{settings.tiktok}</a>
          <a href={`https://www.instagram.com/${settings.instagram}`} target="_blank" rel="noopener" className="btn btn-ghost"><Icon.ig className="h-4 w-4" />@{settings.instagram}</a>
        </Reveal>
      </div>
      <div className="mt-14 flex gap-4 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        <div className="flex shrink-0 animate-[marquee_45s_linear_infinite] gap-4 pr-4">
          {[...tiles, ...tiles].map((t, i) => (
            <a key={i} href={`https://www.instagram.com/${settings.instagram}`} target="_blank" rel="noopener" className={`group relative block h-72 w-56 shrink-0 overflow-hidden rounded-[26px] ${i % 2 ? "mt-10" : ""}`} aria-label="Open Instagram">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t} alt="" loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-1000 group-hover:scale-110" />
              <span className="absolute inset-0 grid place-items-center bg-espresso/40 text-cream opacity-0 transition-opacity group-hover:opacity-100"><Icon.ig className="h-8 w-8" /></span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function PromoBar() {
  const { data } = useData(() => listPromotions());
  if (!data?.length) return null;
  return (
    <div className="bg-gold text-espresso">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-center gap-x-8 gap-y-1 px-5 py-3 text-center text-sm font-medium">
        {data.map((p) => p.link ? <Link key={p.id} href={p.link} className="underline-offset-4 hover:underline">✦ {p.text}</Link> : <span key={p.id}>✦ {p.text}</span>)}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <PromoBar />
      <div className="border-y border-brown/10 bg-ivory text-cocoa">
        <Marquee items={["Simple Glam", "Extra Glam", "We Come to You", "Photoshoot Makeup", "Bridal Glam", "Makeup Lessons", "Handbags", "Cosmetics"]} />
      </div>
      <Categories />
      <Services />
      <NewArrivals />
      <Training />
      <Portfolio />
      <Testimonials />
      <Social />
    </>
  );
}
