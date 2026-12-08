export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://themakeupplug256.com").replace(/\/$/, "");
export const SITE_NAME = "The Makeup Plug 256";

/** FILE_MODE builds a copy you can open by double-clicking index.html (no server). */
export const FILE_MODE = process.env.NEXT_PUBLIC_FILE_MODE === "1";
export const asset = (p: string) => (FILE_MODE && p.startsWith("/") ? "." + p : p);
export const serviceHref = (slug: string) => (FILE_MODE ? `/service?slug=${slug}` : `/services/${slug}`);
/** "/shop?q=x#y" -> "./shop.html?q=x#y" */
export function toFileHref(href: string) {
  const m = href.match(/^\/([^?#]*)([?#].*)?$/);
  if (!m) return href;
  const path = m[1].replace(/\/$/, "");
  return `./${path || "index"}.html${m[2] || ""}`;
}
/** Normalise the current path so "/C:/…/website/admin.html" (double-click copy) reads as "/admin". */
export function routeOf(path: string | null) {
  if (!path) return "/";
  if (!FILE_MODE) return path;
  const last = path.split("/").pop() || "";
  const name = last.replace(/\.html$/, "");
  return name === "index" || name === "" ? "/" : "/" + name;
}
