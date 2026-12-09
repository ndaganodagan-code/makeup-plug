export const ugx = (n: number) => "UGX " + Math.round(n).toLocaleString("en-UG");
/** "UGX 120,000 – 150,000" when a service has a price range, otherwise "UGX 50,000". */
export const priceRange = (s: { price: number; priceMax?: number }) =>
  s.priceMax && s.priceMax > s.price ? `${ugx(s.price)} – ${Math.round(s.priceMax).toLocaleString("en-UG")}` : ugx(s.price);
export const fmtDate = (iso: string) => {
  const d = iso.length === 10 ? new Date(iso + "T00:00:00") : new Date(iso);
  return d.toLocaleDateString("en-UG", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
};
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-UG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const localISODate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Ugandan phone numbers: 07XXXXXXXX or +2567XXXXXXXX */
export const validPhone = (p: string) => /^(\+?256|0)7\d{8}$/.test(p.replace(/[\s-]/g, ""));
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const clean = (s: string, max = 1000) => s.replace(/[<>]/g, "").trim().slice(0, max);
