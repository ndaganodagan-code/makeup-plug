import type { Metadata } from "next";
import GalleryPage from "@/components/pages/gallery";
export const metadata: Metadata = {
  title: "Makeup Portfolio Gallery",
  description: "Bridal, graduation, photoshoot, simple and extra glam makeup by The Makeup Plug 256, a makeup artist in Kampala, Uganda.",
  alternates: { canonical: "/gallery" },

};
export default function Page() { return <GalleryPage />; }
