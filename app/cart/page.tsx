import type { Metadata } from "next";
import CartPage from "@/components/pages/cart";
export const metadata: Metadata = {
  title: "Your Shopping Bag",
  description: "Review the handbags and cosmetics in your bag.",
  alternates: { canonical: "/cart" },
  robots: { index: false },
};
export default function Page() { return <CartPage />; }
