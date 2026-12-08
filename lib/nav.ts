"use client";
import { useRouter } from "next/navigation";
import { FILE_MODE, toFileHref } from "./site";

export function useNav() {
  const router = useRouter();
  return { push: (href: string) => (FILE_MODE ? (window.location.href = toFileHref(href)) : router.push(href)) };
}
