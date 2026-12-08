import type { Metadata } from "next";
import AccountPage from "@/components/pages/account";
export const metadata: Metadata = {
  title: "My Account",
  description: "Sign in to view your orders and bookings.",
  alternates: { canonical: "/account" },
  robots: { index: false },
};
export default function Page() { return <AccountPage />; }
