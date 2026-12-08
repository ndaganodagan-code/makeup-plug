import type { Metadata } from "next";
import AboutPage from "@/components/pages/about";
export const metadata: Metadata = {
  title: "About The Makeup Plug 256",
  description: "Kampala beauty studio and boutique at Kooki Towers offering makeup services, makeup training, handbags and cosmetics.",
  alternates: { canonical: "/about" },

};
export default function Page() { return <AboutPage />; }
