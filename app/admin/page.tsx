import type { Metadata } from "next";
import AdminPage from "@/components/pages/admin";
export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Manage The Makeup Plug 256.",
  alternates: { canonical: "/admin" },
  robots: { index: false },
};
export default function Page() { return <AdminPage />; }
