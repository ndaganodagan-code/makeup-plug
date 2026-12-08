import type { Metadata } from "next";
import CheckoutPage from "@/components/pages/checkout";
export const metadata: Metadata = {
  title: "Checkout",
  description: "Secure checkout with MTN Mobile Money, Airtel Money, Visa and Mastercard in UGX.",
  alternates: { canonical: "/checkout" },
  robots: { index: false },
};
export default function Page() { return <CheckoutPage />; }
