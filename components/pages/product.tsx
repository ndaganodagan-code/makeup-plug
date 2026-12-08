"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useNav } from "@/lib/nav";
import { useEffect, useState } from "react";
import { getProduct, isDemo, listProducts } from "@/lib/db";
import { ugx } from "@/lib/format";
import { LOW_STOCK } from "@/lib/seed";
import { SITE_URL } from "@/lib/site";
import { useData, useStore } from "@/lib/store";
import { wa } from "@/lib/whatsapp";
import { ProductCard } from "../business";
import { Icon, PhotoPlaceholder, Reveal, Skeleton } from "../ui";

export default function ProductPage() {
  const slug = useSearchParams().get("slug") || "";
  const router = useNav();
  const { addToCart } = useStore();
  const { data: p, loading } = useData(() => getProduct(slug), [slug]);
  const { data: all } = useData(() => listProducts());
  const [img, setImg] = useState(0);
  const [variant, setVariant] = useState("");
  const [qty, setQty] = useState(1);

  useEffect(() => { setImg(0); setQty(1); setVariant(p?.variants.find((v) => v.stock > 0)?.name || ""); }, [p]);
  useEffect(() => {
    if (!p) return;
    document.title = `${p.name} – ${ugx(p.price)} | The Makeup Plug 256`;
    const m = document.querySelector('meta[name="description"]'); if (m) m.setAttribute("content", `${p.name}: ${p.description} ${ugx(p.price)}. Shop online in Uganda.`);
  }, [p]);

  if (loading && !p) return <div className="mx-auto grid max-w-[1240px] gap-10 px-5 pt-36 md:grid-cols-2"><Skeleton className="aspect-[4/5]" /><Skeleton className="h-96" /></div>;
  if (!p) return (
    <div className="mx-auto max-w-xl px-5 pb-24 pt-44 text-center">
      <h1 className="text-5xl">Product not found</h1>
      <Link href="/shop" className="btn btn-primary mt-8">Back to shop</Link>
    </div>
  );

  const v = p.variants.find((x) => x.name === variant);
  const stock = v ? v.stock : p.stock;
  const out = stock <= 0;
  const related = (all || []).filter((x) => x.id !== p.id && (x.category === p.category || x.group === p.group)).slice(0, 4);
  const vImg = variantImage(p.images, variant);
  const item = { productId: p.id, slug: p.slug, name: p.name, price: p.price, image: vImg >= 0 ? p.images[vImg] : p.images[0], variant: variant || undefined };
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, category: p.category,
    image: p.images.filter((s) => s.startsWith("http")), brand: { "@type": "Brand", name: "The Makeup Plug 256" },
    offers: { "@type": "Offer", price: p.price, priceCurrency: "UGX", url: `${SITE_URL}/product?slug=${p.slug}`, availability: out ? "https://schema.org/OutOfStock" : "https://schema.org/InStock" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="mx-auto max-w-[1240px] px-5 pb-16 pt-32 sm:px-8">
        <nav className="text-sm text-cocoa/60" aria-label="Breadcrumb">
          <Link href="/shop" className="hover:text-gold-deep">Shop</Link> / <Link href={`/shop?dept=${p.group}`} className="hover:text-gold-deep capitalize">{p.group}</Link> / <span className="text-espresso">{p.name}</span>
        </nav>
        <div className="mt-6 grid gap-10 md:grid-cols-2">
          <div>
            <div className="pop relative aspect-[4/5] overflow-hidden rounded-[30px] bg-champagne">
              {p.images.length ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={img} src={p.images[img]} alt={p.name} className="pop h-full w-full object-cover" />
              ) : <PhotoPlaceholder group={p.group} name={p.name} />}
            </div>
            {p.images.length > 1 && (
              <div className="mt-3 flex gap-3">
                {p.images.map((s, i) => (
                  <button key={i} onClick={() => setImg(i)} className={`h-20 w-16 overflow-hidden rounded-2xl border-2 transition ${img === i ? "border-gold" : "border-transparent opacity-70"}`} aria-label={`Photo ${i + 1}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            {isDemo && !p.images.length && <p className="mt-3 text-xs text-cocoa/60">Sample listing. Real product photos are uploaded in the admin dashboard.</p>}
          </div>
          <div className="md:pt-6">
            <p className="text-xs uppercase tracking-[.2em] text-brown/60">{p.category}</p>
            <h1 className="mt-2 text-[clamp(2.4rem,4.5vw,3.6rem)]">{p.name}</h1>
            <p className="mt-3 font-[family-name:var(--font-display)] text-4xl text-gold-deep">{ugx(p.price)}</p>
            <p className="mt-5 text-cocoa/80">{p.description}</p>
            {p.variants.length > 0 && (
              <fieldset className="mt-7">
                <legend className="mb-2 text-sm font-medium">{p.group === "cosmetics" ? "Shade" : "Colour"}: <span className="text-cocoa/70">{variant}</span></legend>
                <div className="flex flex-wrap gap-2">
                  {p.variants.map((x) => <button key={x.name} disabled={x.stock <= 0} className="chip disabled:line-through disabled:opacity-40" aria-pressed={variant === x.name} onClick={() => { setVariant(x.name); const i = variantImage(p.images, x.name); if (i >= 0) setImg(i); }}>{x.name}</button>)}
                </div>
              </fieldset>
            )}
            <p className={`mt-5 flex items-center gap-2 text-sm ${out ? "text-rose" : stock <= LOW_STOCK ? "text-gold-deep" : "text-[#2f7a4b]"}`}>
              <span className="h-2 w-2 rounded-full bg-current" />{out ? "Out of stock" : stock <= LOW_STOCK ? `Only ${stock} left` : "In stock"}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-brown/20">
                <button className="h-12 w-12" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease">−</button>
                <span className="w-8 text-center">{qty}</span>
                <button className="h-12 w-12" onClick={() => setQty(Math.min(stock, qty + 1))} aria-label="Increase">+</button>
              </div>
              <button disabled={out} className="btn btn-primary flex-1" onClick={() => addToCart(item, qty)}><Icon.bag className="h-4 w-4" />Add to bag</button>
              <button disabled={out} className="btn btn-gold flex-1" onClick={() => { addToCart(item, qty); router.push("/checkout"); }}>Buy now</button>
            </div>
            <a href={wa.product(p.name, p.price, variant || undefined)} target="_blank" rel="noopener" className="btn btn-wa mt-3 w-full"><Icon.wa className="h-4 w-4" />Ask about this product</a>
            <ul className="mt-8 grid gap-3 border-t border-brown/10 pt-6 text-sm text-cocoa/75">
              <li className="flex gap-3"><Icon.check className="h-4 w-4 text-gold" />Pay with MTN Mobile Money, Airtel Money, Visa or Mastercard</li>
              <li className="flex gap-3"><Icon.check className="h-4 w-4 text-gold" />Delivery in Kampala or free collection at Kooki Towers</li>
            </ul>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="bg-ivory py-16">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <Reveal><h2 className="text-4xl">You may also love</h2></Reveal>
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">{related.map((r, i) => <ProductCard key={r.id} p={r} i={i} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}

/** Photo that shows a colour: file names carry the colour, e.g. ".../woven-tote-camel.webp". */
function variantImage(images: string[], colour: string) {
  if (!colour) return -1;
  const slug = colour.toLowerCase().replace(/ & /g, "-").replace(/[^a-z0-9]+/g, "-");
  return images.findIndex((u) => u.toLowerCase().includes(`-${slug}.`) || u.toLowerCase().includes(`-${slug}-`));
}
