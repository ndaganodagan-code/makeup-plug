"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { listCategories, listProducts } from "@/lib/db";
import { IMG } from "@/lib/seed";
import { useData } from "@/lib/store";
import { ugx } from "@/lib/format";
import { ProductCard } from "../business";
import { Icon, PageHero, Skeleton } from "../ui";

type Sort = "new" | "price-asc" | "price-desc" | "best";

type Dept = "all" | "handbags" | "cosmetics";
export default function ShopPage() {
  const params = useSearchParams();
  const [dept, setDeptState] = useState<Dept>("all");
  const group = dept === "all" ? undefined : dept;
  const { data: products } = useData(() => listProducts({ group }), [group]);
  const { data: cats } = useData(listCategories);
  const [q, setQ] = useState(params.get("q") || "");
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState<Sort>("new");
  const [maxPrice, setMaxPrice] = useState(0);
  const [only, setOnly] = useState<"" | "new" | "best">("");
  useEffect(() => {
    setQ(params.get("q") || "");
    const d = params.get("dept");
    setDeptState(d === "handbags" || d === "cosmetics" ? d : "all");
  }, [params]);
  const setDept = (d: Dept) => {
    setDeptState(d); setCat("All"); setMaxPrice(0);
    const u = new URL(window.location.href);
    if (d === "all") u.searchParams.delete("dept"); else u.searchParams.set("dept", d);
    try { window.history.replaceState(null, "", u.toString()); } catch {}
  };

  const priceCap = useMemo(() => Math.max(50000, ...(products || []).map((p) => p.price)), [products]);
  const limit = maxPrice || priceCap;
  const categories = (cats || []).filter((c) => !group || c.group === group);

  const shown = useMemo(() => {
    let r = (products || []).filter((p) =>
      (cat === "All" || p.category === cat) && p.price <= limit &&
      (!only || (only === "new" ? p.isNew : p.bestSeller)) &&
      (!q || `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(q.toLowerCase())));
    r = [...r].sort((a, b) =>
      sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price :
      sort === "best" ? Number(b.bestSeller) - Number(a.bestSeller) : b.createdAt.localeCompare(a.createdAt));
    return r;
  }, [products, cat, limit, only, q, sort]);

  const hero = group === "handbags"
    ? { k: "Handbags", t: "Carry your confidence", x: "Ladies', shoulder, tote, crossbody and fashion handbags from UGX 50,000 to UGX 250,000.", img: IMG.editorialGems }
    : group === "cosmetics"
      ? { k: "Cosmetics", t: "Beauty essentials, artist approved", x: "Foundation, lips, eyes, brushes, powders, skincare and accessories we love to use.", img: IMG.naturalFloral }
      : { k: "The boutique", t: "Shop handbags & cosmetics", x: "Mix handbags and beauty in one order. Delivery in Kampala or collect from Kooki Towers.", img: IMG.redDressSeated };

  return (
    <>
      <PageHero kicker={hero.k} title={hero.t} text={hero.x} image={hero.img} />
      <section className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8">
        <div className="relative z-20 -mx-2 rounded-[28px] lg:sticky lg:top-20 bg-cream/90 p-3 shadow-[0_10px_40px_-30px_rgba(43,27,21,.5)] backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative w-full flex-1 sm:w-auto sm:min-w-[200px]">
              <span className="sr-only">Search products</span>
              <Icon.search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="input rounded-full pl-11" />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <span className="whitespace-nowrap text-cocoa/70">Up to {ugx(limit)}</span>
              <input type="range" min={10000} max={priceCap} step={5000} value={limit} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-24 accent-[#b68d40] sm:w-32" aria-label="Maximum price" />
            </label>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="input w-auto rounded-full" aria-label="Sort by">
              <option value="new">Newest</option>
              <option value="best">Best sellers</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </div>
          <div className="mt-3 flex gap-1 rounded-full bg-champagne/60 p-1" role="tablist" aria-label="Department">
            {([["all", "Everything"], ["handbags", "Handbags"], ["cosmetics", "Cosmetics"]] as const).map(([d, l]) => (
              <button key={d} role="tab" aria-selected={dept === d} onClick={() => setDept(d)}
                className={`min-h-11 flex-1 rounded-full px-4 text-sm font-medium tracking-wide transition-all duration-500 ${dept === d ? "bg-espresso text-cream shadow-lg" : "text-cocoa hover:bg-cream/70"}`}>{l}</button>
            ))}
          </div>
          <div className="scroll-x mt-3 gap-2">
            <button className="chip" aria-pressed={cat === "All" && !only} onClick={() => { setCat("All"); setOnly(""); }}>All</button>
            <button className="chip" aria-pressed={only === "new"} onClick={() => setOnly(only === "new" ? "" : "new")}>New arrivals</button>
            <button className="chip" aria-pressed={only === "best"} onClick={() => setOnly(only === "best" ? "" : "best")}>Best sellers</button>
            {categories.map((c) => <button key={c.id} className="chip" aria-pressed={cat === c.name} onClick={() => setCat(cat === c.name ? "All" : c.name)}>{c.name}</button>)}
          </div>
        </div>
        <p className="mt-6 text-sm text-cocoa/60">{products ? `${shown.length} product${shown.length === 1 ? "" : "s"}` : "Loading…"}</p>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {!products ? [1, 2, 3, 4, 5, 6, 7, 8].map((i) => <Skeleton key={i} className="aspect-[4/5]" />) : shown.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
        </div>
        {products && shown.length === 0 && (
          <div className="py-20 text-center">
            <p className="font-[family-name:var(--font-display)] text-3xl">Nothing matches those filters</p>
            <button className="btn btn-ghost mt-6" onClick={() => { setQ(""); setCat("All"); setOnly(""); setMaxPrice(0); }}>Clear filters</button>
          </div>
        )}
      </section>
    </>
  );
}
