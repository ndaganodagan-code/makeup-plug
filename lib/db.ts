"use client";
/**
 * Data layer. Two interchangeable backends:
 *  - Supabase (production) when NEXT_PUBLIC_SUPABASE_URL + ANON_KEY are set.
 *  - Local demo store (browser localStorage) otherwise, so the whole site and
 *    admin can be tried before the database is connected.
 * Pages only talk to the functions exported at the bottom of this file.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  defaultAvailability, defaultCategories, defaultCourse, defaultGallery, defaultPromotions,
  defaultServices, defaultSettings, defaultTestimonials, sampleProducts,
} from "./seed";
import type {
  Availability, Booking, Category, ContactMessage, CourseSettings, Enrolment, GalleryImage, Order,
  OrderItem, LedgerEntry, Payment, PaymentStatus, Product, Promotion, Service, SiteSettings, Subscriber, Testimonial,
} from "./types";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
export const isDemo = !(SB_URL && SB_KEY);

let _sb: SupabaseClient | null = null;
export function sb(): SupabaseClient {
  if (!_sb) _sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: true } });
  return _sb;
}

/* ---------------- helpers ---------------- */
export const uid = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto)
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export function makeRef(prefix: string) {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rnd = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${ymd}-${rnd}`;
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 80) || uid().slice(0, 8);
}

const snake = (k: string) => k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
const camel = (k: string) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
function toRow(o: object): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) r[snake(k)] = v;
  return r;
}
function fromRow<T>(o: Record<string, unknown>): T {
  const r: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) r[camel(k)] = v;
  return r as T;
}

/* ---------------- local demo store ---------------- */
const LS = "mp256:";
type Tables = {
  services: Service[]; categories: Category[]; products: Product[]; bookings: Booking[];
  enrolments: Enrolment[]; orders: Order[]; payments: Payment[]; gallery: GalleryImage[];
  testimonials: Testimonial[]; promotions: Promotion[]; subscribers: Subscriber[]; messages: ContactMessage[];
  ledger: LedgerEntry[];
};
const seeds: { [K in keyof Tables]: Tables[K] } = {
  services: defaultServices, categories: defaultCategories, products: sampleProducts, bookings: [],
  enrolments: [], orders: [], payments: [], gallery: defaultGallery, testimonials: defaultTestimonials,
  promotions: defaultPromotions, subscribers: [], messages: [], ledger: [],
};
function lsGet<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(LS + key);
    return v ? (JSON.parse(v) as T) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}
function lsSet(key: string, v: unknown) {
  try {
    localStorage.setItem(LS + key, JSON.stringify(v));
  } catch (e) {
    throw new Error("Browser storage is full. Use smaller images or connect the Supabase database.");
  }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("mp-data", { detail: key }));
}
/** Browsers that saved products before the real handbags were added get them merged in once. */
const SEED_VERSION = "2";
function upgradeLocalProducts() {
  try {
    if (localStorage.getItem(LS + "seed") === SEED_VERSION) return;
    const raw = localStorage.getItem(LS + "products");
    if (raw) {
      const rows = (JSON.parse(raw) as Product[]).filter((p) => !(p.id.startsWith("sample-") && p.group === "handbags"));
      const have = new Set(rows.map((p) => p.id));
      const add = sampleProducts.filter((p) => p.group === "handbags" && !have.has(p.id));
      localStorage.setItem(LS + "products", JSON.stringify([...add, ...rows]));
    }
    localStorage.setItem(LS + "seed", SEED_VERSION);
  } catch { /* storage unavailable */ }
}
const local = {
  all<K extends keyof Tables>(t: K): Tables[K] { if (t === "products") upgradeLocalProducts(); return lsGet(t, seeds[t]); },
  save<K extends keyof Tables>(t: K, rows: Tables[K]) { lsSet(t, rows); },
  upsert<K extends keyof Tables>(t: K, row: Tables[K][number] & { id: string }) {
    const rows = local.all(t) as (Tables[K][number] & { id: string })[];
    const i = rows.findIndex((r) => r.id === row.id);
    if (i >= 0) rows[i] = row; else rows.unshift(row);
    local.save(t, rows as Tables[K]);
    return row;
  },
  remove<K extends keyof Tables>(t: K, id: string) {
    local.save(t, (local.all(t) as { id: string }[]).filter((r) => r.id !== id) as Tables[K]);
  },
};
const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120));

/* generic Supabase helpers */
async function sbList<T>(table: string, order = "created_at", asc = false): Promise<T[]> {
  const { data, error } = await sb().from(table).select("*").order(order, { ascending: asc });
  if (error) throw new Error(error.message);
  return (data || []).map((r) => fromRow<T>(r));
}
async function sbUpsert<T extends object>(table: string, row: T): Promise<T> {
  const { data, error } = await sb().from(table).upsert(toRow(row)).select().single();
  if (error) throw new Error(error.message);
  return fromRow<T>(data);
}
async function sbDelete(table: string, id: string) {
  const { error } = await sb().from(table).delete().eq("id", id);
  if (error) throw new Error(error.message);
}
async function sbSetting<T>(key: string, fallback: T): Promise<T> {
  const { data } = await sb().from("site_settings").select("value").eq("key", key).maybeSingle();
  return data?.value ? { ...fallback, ...(data.value as T) } : fallback;
}
async function sbSaveSetting(key: string, value: unknown) {
  const { error } = await sb().from("site_settings").upsert({ key, value });
  if (error) throw new Error(error.message);
}

/* ---------------- settings ---------------- */
export async function getSettings(): Promise<SiteSettings> {
  if (isDemo) return delay({ ...defaultSettings, ...lsGet<Partial<SiteSettings>>("settings", {}) });
  return sbSetting("site", defaultSettings);
}
export async function saveSettings(s: SiteSettings) {
  if (isDemo) return lsSet("settings", s);
  return sbSaveSetting("site", s);
}
export async function getCourse(): Promise<CourseSettings> {
  if (isDemo) return delay({ ...defaultCourse, ...lsGet<Partial<CourseSettings>>("course", {}) });
  return sbSetting("course", defaultCourse);
}
export async function saveCourse(c: CourseSettings) {
  if (isDemo) return lsSet("course", c);
  return sbSaveSetting("course", c);
}
export async function getAvailability(): Promise<Availability> {
  if (isDemo) return delay(lsGet("availability", defaultAvailability));
  return sbSetting("availability", defaultAvailability);
}
export async function saveAvailability(a: Availability) {
  if (isDemo) return lsSet("availability", a);
  return sbSaveSetting("availability", a);
}

/* ---------------- services ---------------- */
export async function listServices(includeInactive = false): Promise<Service[]> {
  const rows = isDemo ? await delay(local.all("services")) : await sbList<Service>("services", "sort", true);
  return rows.filter((s) => includeInactive || s.active).sort((a, b) => a.sort - b.sort);
}
export async function saveService(s: Service) {
  return isDemo ? local.upsert("services", s) : sbUpsert("services", s);
}
export async function deleteService(id: string) {
  return isDemo ? local.remove("services", id) : sbDelete("services", id);
}

/* ---------------- categories & products ---------------- */
export async function listCategories(): Promise<Category[]> {
  return isDemo ? delay(local.all("categories")) : sbList<Category>("categories", "name", true);
}
export async function saveCategory(c: Category) {
  return isDemo ? local.upsert("categories", c) : sbUpsert("categories", c);
}
export async function deleteCategory(id: string) {
  return isDemo ? local.remove("categories", id) : sbDelete("categories", id);
}
export async function listProducts(opts: { group?: Product["group"]; includeInactive?: boolean } = {}): Promise<Product[]> {
  const rows = isDemo ? await delay(local.all("products")) : await sbList<Product>("products");
  return rows.filter((p) => (opts.includeInactive || p.active) && (!opts.group || p.group === opts.group));
}
export async function getProduct(slug: string): Promise<Product | null> {
  if (isDemo) return delay(local.all("products").find((p) => p.slug === slug || p.id === slug) || null);
  const { data } = await sb().from("products").select("*").eq("slug", slug).maybeSingle();
  return data ? fromRow<Product>(data) : null;
}
export async function saveProduct(p: Product) {
  return isDemo ? local.upsert("products", p) : sbUpsert("products", p);
}
export async function deleteProduct(id: string) {
  return isDemo ? local.remove("products", id) : sbDelete("products", id);
}

/* ---------------- bookings ---------------- */
export async function createBooking(b: Omit<Booking, "id" | "ref" | "status" | "paymentStatus" | "createdAt">): Promise<Booking> {
  if (isDemo) {
    const booking: Booking = { ...b, id: uid(), ref: makeRef("BK"), status: "pending", paymentStatus: "unpaid", createdAt: new Date().toISOString() };
    local.upsert("bookings", booking);
    return delay(booking);
  }
  const { data, error } = await sb().rpc("create_booking", { payload: toRow(b) });
  if (error) throw new Error(error.message);
  return fromRow<Booking>(data);
}
export async function listBookings(): Promise<Booking[]> {
  return isDemo ? delay(local.all("bookings")) : sbList<Booking>("bookings");
}
export async function updateBooking(b: Booking) {
  return isDemo ? local.upsert("bookings", b) : sbUpsert("bookings", b);
}
/** Slots already taken on a date (pending or confirmed), to hide them from customers. */
export async function takenSlots(date: string): Promise<string[]> {
  if (isDemo) {
    return local.all("bookings")
      .filter((b) => b.date === date && ["pending", "confirmed", "rescheduled"].includes(b.status))
      .map((b) => b.time);
  }
  const { data } = await sb().rpc("taken_slots", { d: date });
  return (data || []) as string[];
}

/* ---------------- enrolments ---------------- */
export async function createEnrolment(e: Pick<Enrolment, "name" | "phone" | "email" | "preferredDates" | "experience" | "message">): Promise<Enrolment> {
  if (isDemo) {
    const en: Enrolment = { ...e, id: uid(), ref: makeRef("MC"), status: "enquiry", paymentStatus: "unpaid", amountPaid: 0, createdAt: new Date().toISOString() };
    local.upsert("enrolments", en);
    return delay(en);
  }
  const { data, error } = await sb().rpc("create_enrolment", { payload: toRow(e) });
  if (error) throw new Error(error.message);
  return fromRow<Enrolment>(data);
}
export async function listEnrolments(): Promise<Enrolment[]> {
  return isDemo ? delay(local.all("enrolments")) : sbList<Enrolment>("lesson_enrolments");
}
export async function updateEnrolment(e: Enrolment) {
  return isDemo ? local.upsert("enrolments", e) : sbUpsert("lesson_enrolments", e);
}

/* ---------------- orders ---------------- */
export interface PlaceOrderInput {
  items: { productId: string; variant?: string; qty: number }[];
  fulfilment: Order["fulfilment"];
  customer: Order["customer"];
  paymentMethod: Order["paymentMethod"];
}
/**
 * Totals are always recomputed from the product catalogue (never trusted from the cart).
 * In production this happens inside the `place_order` Postgres function.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<Order> {
  if (!input.items.length) throw new Error("Your cart is empty.");
  if (isDemo) {
    const settings = await getSettings();
    const products = local.all("products");
    const items: OrderItem[] = input.items.map((i) => {
      const p = products.find((x) => x.id === i.productId && x.active);
      if (!p) throw new Error("A product in your cart is no longer available.");
      const qty = Math.max(1, Math.min(99, Math.floor(i.qty)));
      const stock = i.variant ? (p.variants.find((v) => v.name === i.variant)?.stock ?? 0) : p.stock;
      if (stock < qty) throw new Error(`Only ${stock} left of ${p.name}${i.variant ? ` (${i.variant})` : ""}.`);
      return { productId: p.id, name: p.name, variant: i.variant, price: p.price, qty };
    });
    // decrement stock
    for (const it of items) {
      const p = products.find((x) => x.id === it.productId)!;
      if (it.variant) {
        const v = p.variants.find((v) => v.name === it.variant);
        if (v) v.stock -= it.qty;
        p.stock = p.variants.reduce((s, v) => s + v.stock, 0);
      } else p.stock -= it.qty;
    }
    local.save("products", products);
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const deliveryFee = input.fulfilment === "delivery" ? settings.deliveryFee : 0;
    const order: Order = {
      id: uid(), ref: makeRef("MP"), items, subtotal, deliveryFee, total: subtotal + deliveryFee,
      fulfilment: input.fulfilment, customer: input.customer, paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === "on_delivery" ? "unpaid" : "pending",
      status: "pending", createdAt: new Date().toISOString(),
    };
    local.upsert("orders", order);
    return delay(order);
  }
  const { data, error } = await sb().rpc("place_order", {
    items: input.items.map((i) => ({ product_id: i.productId, variant: i.variant ?? null, qty: i.qty })),
    customer: input.customer,
    fulfilment: input.fulfilment,
    payment_method: input.paymentMethod,
  });
  if (error) throw new Error(error.message);
  return fromRow<Order>(data);
}
/** Public lookup needs the reference AND the phone number used, so orders can't be enumerated. */
export async function getOrder(ref: string, phone?: string): Promise<Order | null> {
  if (isDemo) return delay(local.all("orders").find((o) => o.ref === ref) || null);
  const { data, error } = await sb().rpc("get_order", { order_ref: ref, phone: phone || "" });
  if (error || !data || !data.ref) return null;
  return fromRow<Order>(data);
}
export async function listOrders(): Promise<Order[]> {
  return isDemo ? delay(local.all("orders")) : sbList<Order>("orders");
}
export async function updateOrder(o: Order) {
  return isDemo ? local.upsert("orders", o) : sbUpsert("orders", o);
}

/* ---------------- payments ---------------- */
export async function listPayments(): Promise<Payment[]> {
  return isDemo ? delay(local.all("payments")) : sbList<Payment>("payments");
}
/** Admin manual verification (e.g. Mobile Money paid to the business line, checked on the statement). */
export async function recordManualPayment(p: { kind: Payment["kind"]; ref: string; amount: number; method: string; transactionId: string; status: PaymentStatus }) {
  if (!p.transactionId.trim()) throw new Error("Enter the transaction ID from the Mobile Money / bank statement.");
  const row: Payment = { id: uid(), currency: "UGX", provider: "manual", createdAt: new Date().toISOString(), ...p };
  if (isDemo) {
    local.upsert("payments", row);
    if (p.kind === "order") {
      const o = local.all("orders").find((x) => x.ref === p.ref); if (o) local.upsert("orders", { ...o, paymentStatus: p.status });
    } else if (p.kind === "booking") {
      const b = local.all("bookings").find((x) => x.ref === p.ref); if (b) local.upsert("bookings", { ...b, paymentStatus: p.status });
    } else {
      const e = local.all("enrolments").find((x) => x.ref === p.ref);
      if (e) local.upsert("enrolments", { ...e, paymentStatus: p.status, amountPaid: e.amountPaid + (p.status === "paid" ? p.amount : 0) });
    }
    return row;
  }
  const { error } = await sb().rpc("admin_record_payment", { payload: toRow(row) });
  if (error) throw new Error(error.message);
  return row;
}

/* ---------------- bookkeeping ---------------- */
export async function listLedger(): Promise<LedgerEntry[]> {
  return isDemo ? delay(local.all("ledger")) : sbList<LedgerEntry>("ledger_entries", "date");
}
export const saveLedger = (e: LedgerEntry) => (isDemo ? local.upsert("ledger", e) : sbUpsert("ledger_entries", e));
export const deleteLedger = (id: string) => (isDemo ? local.remove("ledger", id) : sbDelete("ledger_entries", id));

/* ---------------- gallery, testimonials, promotions ---------------- */
export async function listGallery(): Promise<GalleryImage[]> {
  const rows = isDemo ? await delay(local.all("gallery")) : await sbList<GalleryImage>("gallery_images", "sort", true);
  return rows.sort((a, b) => a.sort - b.sort);
}
export const saveGalleryImage = (g: GalleryImage) => (isDemo ? local.upsert("gallery", g) : sbUpsert("gallery_images", g));
export const deleteGalleryImage = (id: string) => (isDemo ? local.remove("gallery", id) : sbDelete("gallery_images", id));

export async function listTestimonials(all = false): Promise<Testimonial[]> {
  const rows = isDemo ? await delay(local.all("testimonials")) : await sbList<Testimonial>("testimonials");
  return rows.filter((t) => all || t.approved);
}
export const saveTestimonial = (t: Testimonial) => (isDemo ? local.upsert("testimonials", t) : sbUpsert("testimonials", t));
export const deleteTestimonial = (id: string) => (isDemo ? local.remove("testimonials", id) : sbDelete("testimonials", id));
/** Customers can submit a review; it shows only after the admin approves it. */
export async function submitReview(t: Pick<Testimonial, "name" | "text" | "rating" | "service">) {
  const row: Testimonial = { ...t, id: uid(), approved: false };
  if (isDemo) return local.upsert("testimonials", row);
  const { error } = await sb().from("testimonials").insert(toRow({ ...t, approved: false }));
  if (error) throw new Error(error.message);
}

export async function listPromotions(all = false): Promise<Promotion[]> {
  const rows = isDemo ? await delay(local.all("promotions")) : await sbList<Promotion>("promotions");
  return rows.filter((p) => all || p.active);
}
export const savePromotion = (p: Promotion) => (isDemo ? local.upsert("promotions", p) : sbUpsert("promotions", p));
export const deletePromotion = (id: string) => (isDemo ? local.remove("promotions", id) : sbDelete("promotions", id));

/* ---------------- newsletter & contact ---------------- */
export async function subscribe(email: string) {
  if (isDemo) {
    const all = local.all("subscribers");
    if (!all.some((s) => s.email === email)) local.upsert("subscribers", { id: uid(), email, createdAt: new Date().toISOString() });
    return;
  }
  const { error } = await sb().from("newsletter_subscribers").insert({ email });
  if (error && !error.message.includes("duplicate")) throw new Error(error.message);
}
export const listSubscribers = (): Promise<Subscriber[]> => (isDemo ? delay(local.all("subscribers")) : sbList<Subscriber>("newsletter_subscribers"));

export async function sendContact(m: Pick<ContactMessage, "name" | "phone" | "email" | "message">) {
  if (isDemo) return local.upsert("messages", { ...m, id: uid(), createdAt: new Date().toISOString(), handled: false });
  const { error } = await sb().from("contact_messages").insert(toRow(m));
  if (error) throw new Error(error.message);
}
export const listMessages = (): Promise<ContactMessage[]> => (isDemo ? delay(local.all("messages")) : sbList<ContactMessage>("contact_messages"));
export const updateMessage = (m: ContactMessage) => (isDemo ? local.upsert("messages", m) : sbUpsert("contact_messages", m));

/* ---------------- image uploads ---------------- */
/** Resize in the browser, then store (Supabase Storage in production, data URL in demo). */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please upload a JPG, PNG or WebP image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Image is larger than 15 MB.");
  const blob = await resizeImage(file, isDemo ? 900 : 1600, isDemo ? 0.72 : 0.85);
  if (isDemo) {
    return await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(blob); });
  }
  const path = `${folder}/${Date.now()}-${uid().slice(0, 8)}.webp`;
  const { error } = await sb().storage.from("media").upload(path, blob, { contentType: "image/webp", upsert: false });
  if (error) throw new Error(error.message);
  return sb().storage.from("media").getPublicUrl(path).data.publicUrl;
}
async function resizeImage(file: File, max: number, quality: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not process image"))), "image/webp", quality));
}

/* ---------------- auth ---------------- */
const DEMO_ADMIN = { email: "admin@demo.local", password: "plug256" };
export interface SessionUser { id: string; email: string; name?: string; phone?: string; avatar?: string; role: "admin" | "customer" }

export async function currentUser(): Promise<SessionUser | null> {
  if (isDemo) return lsGet<SessionUser | null>("session", null);
  const { data } = await sb().auth.getUser();
  if (!data.user) return null;
  const { data: prof } = await sb().from("profiles").select("role, full_name, phone").eq("id", data.user.id).maybeSingle();
  const meta = data.user.user_metadata || {};
  return { id: data.user.id, email: data.user.email || "", name: prof?.full_name || meta.full_name || meta.name || undefined, phone: prof?.phone || undefined, avatar: meta.avatar_url, role: prof?.role === "admin" ? "admin" : "customer" };
}
export async function signIn(email: string, password: string): Promise<SessionUser> {
  if (isDemo) {
    const role = email === DEMO_ADMIN.email && password === DEMO_ADMIN.password ? "admin" : "customer";
    if (role === "customer") {
      const users = lsGet<Record<string, { password: string; name: string }>>("users", {});
      if (!users[email] || users[email].password !== password) throw new Error("Email or password is incorrect.");
      const u: SessionUser = { id: email, email, name: users[email].name, role };
      lsSet("session", u); return u;
    }
    const u: SessionUser = { id: "admin", email, name: "Admin", role };
    lsSet("session", u); return u;
  }
  const { error } = await sb().auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  const u = await currentUser();
  if (!u) throw new Error("Could not sign in.");
  return u;
}
export async function signUp(name: string, email: string, password: string): Promise<SessionUser> {
  if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
  if (isDemo) {
    const users = lsGet<Record<string, { password: string; name: string }>>("users", {});
    if (users[email]) throw new Error("An account with this email already exists.");
    users[email] = { password, name }; lsSet("users", users);
    const u: SessionUser = { id: email, email, name, role: "customer" };
    lsSet("session", u); return u;
  }
  const { error } = await sb().auth.signUp({ email, password, options: { data: { full_name: name } } });
  if (error) throw new Error(error.message);
  return (await currentUser()) || { id: "", email, name, role: "customer" };
}
/** Google sign-in. Production: real Google OAuth via Supabase. Preview mode: simulated with the name/email given. */
export async function signInWithGoogle(demo?: { name: string; email: string }): Promise<SessionUser | null> {
  if (isDemo) {
    if (!demo) return null;
    const prev = lsGet<SessionUser | null>("session", null);
    const u: SessionUser = { id: demo.email, email: demo.email, name: demo.name, phone: prev?.email === demo.email ? prev.phone : lsGet<Record<string, string>>("phones", {})[demo.email], role: "customer" };
    lsSet("session", u); return u;
  }
  const { error } = await sb().auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.href } });
  if (error) throw new Error(error.message);
  return null; // browser is redirected to Google
}
/** Remember the customer's phone so they never type it again. */
export async function saveMyPhone(phone: string) {
  if (isDemo) {
    const u = lsGet<SessionUser | null>("session", null);
    if (!u) return;
    lsSet("session", { ...u, phone });
    const phones = lsGet<Record<string, string>>("phones", {}); phones[u.email] = phone; lsSet("phones", phones);
    return;
  }
  const { data } = await sb().auth.getUser();
  if (data.user) await sb().from("profiles").update({ phone }).eq("id", data.user.id);
}
export async function signOut() {
  if (isDemo) return lsSet("session", null);
  await sb().auth.signOut();
}
export const demoAdminHint = DEMO_ADMIN;

/** Customer's own orders (matched by email). */
export async function myOrders(email: string): Promise<Order[]> {
  if (isDemo) return local.all("orders").filter((o) => o.customer.email?.toLowerCase() === email.toLowerCase());
  const { data } = await sb().from("orders").select("*").order("created_at", { ascending: false });
  return (data || []).map((r) => fromRow<Order>(r));
}

export function resetDemo() {
  if (!isDemo) return;
  Object.keys(localStorage).filter((k) => k.startsWith(LS) && k !== LS + "session" && k !== LS + "cart").forEach((k) => localStorage.removeItem(k));
  window.dispatchEvent(new CustomEvent("mp-data", { detail: "*" }));
}
