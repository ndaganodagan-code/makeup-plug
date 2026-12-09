import type { Metadata } from "next";
import ServicesPage from "@/components/pages/services";
export const metadata: Metadata = {
  title: "Makeup Services & Prices in Kampala",
  description: "Professional makeup services in Kampala: Simple Glam UGX 50,000, Extra Glam UGX 70,000, Photoshoot Makeup UGX 100,000 and the Outdoor Plan at your location UGX 120,000–150,000. Book online.",
  alternates: { canonical: "/services" },
};
export default function Page() { return <ServicesPage />; }
