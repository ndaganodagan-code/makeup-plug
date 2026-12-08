import type { Metadata } from "next";
import LessonsPage from "@/components/pages/lessons";
export const metadata: Metadata = {
  title: "Makeup Lessons in Uganda – Full One-on-One Makeup Course",
  description: "Learn makeup in Kampala with The Makeup Plug 256. Individual one-on-one Full Makeup Course, UGX 800,000, with an 8-module practical curriculum. Enrol online or on WhatsApp.",
  alternates: { canonical: "/lessons" },

};
export default function Page() { return <LessonsPage />; }
