import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { defaultServices } from "@/lib/seed";
import { SITE_URL } from "@/lib/site";
import ServiceDetail from "@/components/pages/service-detail";

export function generateStaticParams() { return defaultServices.map((s) => ({ slug: s.slug })); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = defaultServices.find((x) => x.slug === slug);
  if (!s) return {};
  return {
    title: `${s.name} Makeup in Kampala – UGX ${s.price.toLocaleString()}`,
    description: `${s.description} Book ${s.name} with The Makeup Plug 256, Kooki Towers, Kampala.`,
    alternates: { canonical: `/services/${s.slug}` },
    openGraph: { images: [{ url: s.image }], title: `${s.name} · The Makeup Plug 256` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = defaultServices.find((x) => x.slug === slug);
  if (!s) notFound();
  const ld = {
    "@context": "https://schema.org", "@type": "Service", name: s.name, description: s.description, serviceType: "Makeup",
    areaServed: "Kampala, Uganda", image: `${SITE_URL}${s.image}`,
    provider: { "@type": "BeautySalon", name: "The Makeup Plug 256", telephone: "+256706547110" },
    offers: { "@type": "Offer", price: s.price, priceCurrency: "UGX", availability: "https://schema.org/InStock" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ServiceDetail slug={slug} />
    </>
  );
}
