import type { Metadata } from "next";
import TrackPage from "@/components/pages/track";
export const metadata: Metadata = {
  title: "Track Your Order",
  description: "Check the status of your The Makeup Plug 256 order.",
  alternates: { canonical: "/track" },
  robots: { index: false },
};
export default function Page() { return <TrackPage />; }
