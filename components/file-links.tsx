"use client";
import { useEffect } from "react";
import { FILE_MODE, toFileHref } from "@/lib/site";

/** In the double-click (file://) build, turn site links like "/shop" into "./shop.html". */
export function FileLinks() {
  useEffect(() => {
    if (!FILE_MODE) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a");
      const href = a?.getAttribute("href");
      if (!a || !href || !href.startsWith("/") || a.target === "_blank") return;
      e.preventDefault(); e.stopPropagation();
      window.location.href = toFileHref(href);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
