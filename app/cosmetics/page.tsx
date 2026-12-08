"use client";
import { useEffect } from "react";
import { FILE_MODE, toFileHref } from "@/lib/site";
// Old address: forwards to the single Shop page.
export default function Page() {
  useEffect(() => { const t = "/shop?dept=cosmetics"; window.location.replace(FILE_MODE ? toFileHref(t) : t); }, []);
  return null;
}
