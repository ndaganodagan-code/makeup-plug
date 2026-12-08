import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { defaultServices } from "@/lib/seed";
export const dynamic = "force-static";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages = ["", "/services", "/lessons", "/shop", "/gallery", "/about", "/contact"];
  const entries: MetadataRoute.Sitemap = [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 })),
    ...defaultServices.map((s) => ({ url: `${SITE_URL}/services/${s.slug}`, lastModified: now, priority: 0.9 })),
  ];
  // Product pages from the live catalogue (production only).
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const r = await fetch(`${url}/rest/v1/products?select=slug,created_at&active=eq.true`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
      const rows = (await r.json()) as { slug: string; created_at: string }[];
      for (const p of rows) entries.push({ url: `${SITE_URL}/product?slug=${encodeURIComponent(p.slug)}`, lastModified: new Date(p.created_at), priority: 0.7 });
    } catch {}
  }
  return entries;
}
