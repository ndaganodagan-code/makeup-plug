import type { Metadata } from "next";
import { Suspense } from "react";
import ProductPage from "@/components/pages/product";
export const metadata: Metadata = { title: "Shop", description: "Handbags and cosmetics from The Makeup Plug 256, Kampala." };
export default function Page() { return <Suspense><ProductPage /></Suspense>; }
