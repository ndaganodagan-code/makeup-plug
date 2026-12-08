import type { Metadata } from "next";
import { Suspense } from "react";
import ShopPage from "@/components/pages/shop";
export const metadata: Metadata = {
  title: "Shop Handbags & Cosmetics in Uganda",
  description: "Shop handbags (UGX 50,000–250,000) and cosmetics online in Uganda. Pay with MTN Mobile Money, Airtel Money, Visa or Mastercard. Delivery in Kampala or collect at Kooki Towers.",
  alternates: { canonical: "/shop" },
};
export default function Page() { return <Suspense><ShopPage /></Suspense>; }
