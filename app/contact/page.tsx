import type { Metadata } from "next";
import ContactPage from "@/components/pages/contact";
export const metadata: Metadata = {
  title: "Contact & Location – Kooki Towers, Kampala",
  description: "Call or WhatsApp 0706547110. Visit The Makeup Plug 256 at Kooki Towers, Level 4, Shop No. 472, Kampala, Uganda.",
  alternates: { canonical: "/contact" },

};
export default function Page() { return <ContactPage />; }
