"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Fades/slides children in once they scroll into view. */
export function Reveal({ children, delay = 0, className = "", as = "div", img = false }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "section" | "li" | "article"; img?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const Tag = as as "div";
  return <Tag ref={ref as React.RefObject<HTMLDivElement>} className={`${img ? "reveal-img" : "reveal"} ${className}`} style={{ "--d": `${delay}ms` } as CSSProperties}>{children}</Tag>;
}

/** Headline whose words rise one after another. */
export function SplitWords({ text, className = "", delay = 0, step = 90 }: { text: string; className?: string; delay?: number; step?: number }) {
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="word" aria-hidden>
          <span style={{ "--d": `${delay + i * step}ms` } as CSSProperties}>{w}&nbsp;</span>
        </span>
      ))}
    </span>
  );
}

/** Subtle 3D tilt that follows the pointer (desktop only). */
export function Tilt({ children, className = "", max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateZ(0)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ""; };
  return <div ref={ref} className={`tilt ${className}`} onPointerMove={onMove} onPointerLeave={reset}>{children}</div>;
}

/** Button/link that leans toward the cursor. */
export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span
      ref={ref}
      className={`inline-block transition-transform duration-500 ease-[var(--ease-lux)] ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        ref.current.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
      }}
      onPointerLeave={() => { if (ref.current) ref.current.style.transform = ""; }}
    >
      {children}
    </span>
  );
}

export function SectionTitle({ kicker, title, text, center = false, light = false }: { kicker?: string; title: ReactNode; text?: ReactNode; center?: boolean; light?: boolean }) {
  return (
    <div className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      {kicker && (
        <Reveal>
          <p className={`font-[family-name:var(--font-script)] text-3xl ${light ? "text-gold-light" : "text-gold"}`}>{kicker}</p>
        </Reveal>
      )}
      <Reveal delay={80}>
        <h2 className={`mt-1 text-[clamp(2.1rem,4.4vw,3.4rem)] ${light ? "text-cream" : "text-espresso"}`}>{title}</h2>
      </Reveal>
      {text && (
        <Reveal delay={160}>
          <p className={`mt-4 text-[1.05rem] ${light ? "text-cream/75" : "text-cocoa/80"}`}>{text}</p>
        </Reveal>
      )}
    </div>
  );
}

export function PageHero({ kicker, title, text, image, children }: { kicker: string; title: string; text?: string; image?: string; children?: ReactNode }) {
  return (
    <section className="grain relative overflow-hidden bg-espresso pb-16 pt-36 text-cream sm:pb-24 sm:pt-44">
      {image && (
        <div className="absolute inset-0 opacity-35">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" className="kenburns h-full w-full object-cover object-top" />
          <div className="absolute inset-0 bg-gradient-to-b from-espresso/70 via-espresso/60 to-espresso" />
        </div>
      )}
      <Sparkles />
      <div className="relative mx-auto max-w-[1240px] px-5 sm:px-8">
        <p className="fade-in font-[family-name:var(--font-script)] text-3xl text-gold-light sm:text-4xl">{kicker}</p>
        <h1 className="mt-2 max-w-4xl text-[clamp(2.6rem,7vw,5.6rem)]"><SplitWords text={title} delay={150} /></h1>
        {text && <p className="fade-in mt-6 max-w-2xl text-lg text-cream/80" style={{ "--d": ".6s" } as CSSProperties}>{text}</p>}
        {children && <div className="fade-in mt-8" style={{ "--d": ".8s" } as CSSProperties}>{children}</div>}
      </div>
    </section>
  );
}

/** Drifting gold dust (canvas), pauses off-screen and under reduced motion. */
export function Sparkles({ density = 46, className = "" }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d")!;
    let w = 0, h = 0, raf = 0, visible = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize();
    const ps = Array.from({ length: density }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + 0.4, s: Math.random() * 0.35 + 0.08, t: Math.random() * Math.PI * 2, dx: (Math.random() - 0.5) * 0.2 }));
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y -= p.s; p.x += p.dx; p.t += 0.03;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        const a = 0.35 + Math.sin(p.t) * 0.3;
        ctx.beginPath();
        ctx.fillStyle = `rgba(236, 211, 140, ${a})`;
        ctx.shadowColor = "rgba(236,211,140,.8)"; ctx.shadowBlur = 8;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      if (visible) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) raf = requestAnimationFrame(tick); });
    io.observe(c);
    const ro = new ResizeObserver(resize); ro.observe(c);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, [density]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

/** Rotating circular text seal. */
export function Seal({ text = "BOOK YOUR GLAM • THE MAKEUP PLUG 256 • ", href = "/services", size = 132 }: { text?: string; href?: string; size?: number }) {
  return (
    <Link href={href} aria-label="Book your makeup" className="group relative grid place-items-center rounded-full bg-espresso/90 text-cream shadow-2xl backdrop-blur" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="spin-slow absolute inset-0 h-full w-full" aria-hidden>
        <defs><path id="circ" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
        <text fontSize="8.2" letterSpacing="2.2" fill="#e8d08a" fontFamily="Jost, sans-serif"><textPath href="#circ">{text}</textPath></text>
      </svg>
      <span className="font-[family-name:var(--font-display)] text-2xl transition-transform duration-500 group-hover:scale-125">✦</span>
    </Link>
  );
}

export function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5 text-gold" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4"><path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.1 6.1 20.5l1.4-6.6-5-4.5 6.6-.7z" /></svg>
      ))}
    </span>
  );
}

export function Modal({ open, onClose, children, title, wide = false }: { open: boolean; onClose: () => void; children: ReactNode; title?: string; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-espresso/60 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`pop max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[28px] bg-cream shadow-2xl sm:rounded-[28px] ${wide ? "max-w-4xl" : "max-w-xl"}`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-brown/10 bg-cream/95 px-6 py-4 backdrop-blur">
          <h3 className="text-2xl">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full hover:bg-champagne">✕</button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>,
    document.body
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} aria-label="Loading" />;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-3xl bg-champagne/60 ${className}`} />;
}

/** Elegant stand-in shown until the owner uploads a real product photo. Never a fake product photo. */
export function PhotoPlaceholder({ group, name }: { group: "handbags" | "cosmetics"; name: string }) {
  return (
    <div className="placeholder-art relative flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
      <svg viewBox="0 0 64 64" className="h-16 w-16 text-gold/70" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
        {group === "handbags" ? (
          <><path d="M14 24h36l-3 30H17z" /><path d="M23 24c0-8 4-13 9-13s9 5 9 13" /><path d="M14 32h36" /></>
        ) : (
          <><rect x="24" y="26" width="16" height="28" rx="2" /><path d="M27 26v-8l5-7 5 7v8" /><path d="M24 36h16" /></>
        )}
      </svg>
      <p className="font-[family-name:var(--font-display)] text-lg text-cocoa/80">{name}</p>
      <p className="text-[11px] uppercase tracking-[.18em] text-brown/60">Photo coming soon</p>
    </div>
  );
}

export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

export const Icon = {
  bag: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>),
  search: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>),
  user: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>),
  wa: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="currentColor" className={p.className} aria-hidden><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91A9.9 9.9 0 0 0 12.04 2zm5.8 14.03c-.24.68-1.43 1.32-1.97 1.37-.5.05-1.13.07-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.8-4.18-4.94-4.37-.15-.2-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.78-.36h.56c.18 0 .42-.07.65.5.24.58.82 2.01.89 2.15.07.15.12.32.02.51-.1.2-.15.32-.29.5l-.44.51c-.15.15-.3.3-.13.6.17.29.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.38 1.47.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.37z" /></svg>),
  ig: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" /></svg>),
  tiktok: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="currentColor" className={p.className} aria-hidden><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" /></svg>),
  arrow: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>),
  check: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={p.className} aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>),
  pin: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>),
  phone: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>),
  mail: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>),
  clock: (p: { className?: string }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={p.className} aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>),
};
