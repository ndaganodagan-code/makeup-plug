"use client";
/**
 * Data layer. Two interchangeable backends:
 *  - Firebase (production) when the NEXT_PUBLIC_FIREBASE_* web config is set:
 *    Firestore for data, Firebase Auth (Google + staff email), Storage for photos,
 *    and the /api/* server routes for anything involving prices, stock or payments.
 *  - Local demo store (browser localStorage) otherwise, so the whole site and
 *    admin can be tried before the database is connected.
 * Pages only talk to the functions exported from this file.
 */
import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where, writeBatch, increment,
} from "firebase/firestore";
import { ref as sref, uploadBytes, getDownloadURL } from "firebase/storage";
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup,
  signOut as fbSignOut, updateProfile, sendPasswordResetEmail, type User,
} from "firebase/auth";
import { fbAuth, fdb, firebaseConfigured, fstorage } from "./firebase";
import {
  defaultAvailability, defaultCategories, defaultCourse, defaultGallery, defaultPromotions,
  defaultServices, defaultSettings, defaultTestimonials, sampleProducts,
} from "./seed";
import type {
  Availability, Booking, Category, ContactMessage, CourseSettings, Enrolment, GalleryImage, Order,
  OrderItem, LedgerEntry, Payment, PaymentStatus, Product, Promotion, Service, SiteSettings, Subscriber, Testimonial,
} from "./types";

export const isDemo = !firebaseConfigured;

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

/* generic Firestore helpers (documents keep the same camelCase fields as the TypeScript types) */
const clean = <T extends object>(o: T): T => JSON.parse(JSON.stringify(o)); // Firestore rejects undefined
async function fsList<T>(coll: string, order = "createdAt", asc = false): Promise<T[]> {
  const c = collection(fdb(), coll);
  const snap = await getDocs(order ? query(c, orderBy(order, asc ? "asc" : "desc")) : c);
  return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
}
/** Until the owner clicks "Load starter content" in admin, show the built-in catalogue instead of an empty site. */
const orDefault = <T,>(rows: T[], fallback: T[]) => (rows.length ? rows : fallback);
const starterProducts = () => sampleProducts.filter((p) => p.group === "handbags");
async function fsUpsert<T extends { id: string }>(coll: string, row: T): Promise<T> {
  await setDoc(doc(fdb(), coll, row.id), clean(row));
  return row;
}
async function fsDelete(coll: string, id: string) {
  await deleteDoc(doc(fdb(), coll, id));
}
async function fsSetting<T>(key: string, fallback: T): Promise<T> {
  const d = await getDoc(doc(fdb(), "settings", key));
  return d.exists() ? { ...fallback, ...(d.data() as T) } : fallback;
}
async function fsSaveSetting(key: string, value: object) {
  await setDoc(doc(fdb(), "settings", key), clean(value));
}
/** Calls a server route (Vercel) with the signed-in user's ID token. */
async function api<T>(path: string, body?: unknown): Promise<T> {
  const token = await fbAuth().currentUser?.getIdToken().catch(() => undefined);
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Something went wrong (server error ${res.status}). Please try again.`);
  return data as T;
}

/* ---------------- settings ---------------- */
export async function getSettings(): Promise<SiteSettings> {
  if (isDemo) return delay({ ...defaultSettings, ...lsGet<Partial<SiteSettings>>("settings", {}) });
  return fsSetting("site", defaultSettings);
}
export async function saveSettings(s: SiteSettings) {
  if (isDemo) return lsSet("settings", s);
  return fsSaveSetting("site", s);
}
export async function getCourse(): Promise<CourseSettings> {
  if (isDemo) return delay({ ...defaultCourse, ...lsGet<Partial<CourseSettings>>("course", {}) });
  return fsSetting("course", defaultCourse);
}
export async function saveCourse(c: CourseSettings) {
  if (isDemo) return lsSet("course", c);
  return fsSaveSetting("course", c);
}
export async function getAvailability(): Promise<Availability> {
  if (isDemo) return delay(lsGet("availability", defaultAvailability));
  return fsSetting("availability", defaultAvailability);
}
export async function saveAvailability(a: Availability) {
  if (isDemo) return lsSet("availability", a);
  return fsSaveSetting("availability", a);
}

/* ---------------- services ---------------- */
export async function listServices(includeInactive = false): Promise<Service[]> {
  const rows = isDemo ? await delay(local.all("services")) : orDefault(await fsList<Service>("services", "sort", true), defaultServices);
  return rows.filter((s) => includeInactive || s.active).sort((a, b) => a.sort - b.sort);
}
export async function saveService(s: Service) {
  return isDemo ? local.upsert("services", s) : fsUpsert("services", s);
}
export async function deleteService(id: string) {
  return isDemo ? local.remove("services", id) : fsDelete("services", id);
}

/* ---------------- categories & products ---------------- */
export async function listCategories(): Promise<Category[]> {
  return isDemo ? delay(local.all("categories")) : fsList<Category>("categories", "name", true).then((r) => orDefault(r, defaultCategories));
}
export async function saveCategory(c: Category) {
  return isDemo ? local.upsert("categories", c) : fsUpsert("categories", c);
}
export async function deleteCategory(id: string) {
  return isDemo ? local.remove("categories", id) : fsDelete("categories", id);
}
export async function listProducts(opts: { group?: Product["group"]; includeInactive?: boolean } = {}): Promise<Product[]> {
  const rows = isDemo ? await delay(local.all("products")) : orDefault(await fsList<Product>("products"), starterProducts());
  return rows.filter((p) => (opts.includeInactive || p.active) && (!opts.group || p.group === opts.group));
}
export async function getProduct(slug: string): Promise<Product | null> {
  if (isDemo) return delay(local.all("products").find((p) => p.slug === slug || p.id === slug) || null);
  const snap = await getDocs(query(collection(fdb(), "products"), where("slug", "==", slug), limit(1)));
  const data = snap.docs[0] ? { ...(snap.docs[0].data() as Product), id: snap.docs[0].id } : null;
  if (!data && (await getDocs(query(collection(fdb(), "products"), limit(1)))).empty) return starterProducts().find((p) => p.slug === slug || p.id === slug) || null;
  return data;
}
export async function saveProduct(p: Product) {
  return isDemo ? local.upsert("products", p) : fsUpsert("products", p);
}
export async function deleteProduct(id: string) {
  return isDemo ? local.remove("products", id) : fsDelete("products", id);
}

/* ---------------- bookings ---------------- */
export async function createBooking(b: Omit<Booking, "id" | "ref" | "status" | "paymentStatus" | "createdAt">): Promise<Booking> {
  if (isDemo) {
    const booking: Booking = { ...b, id: uid(), ref: makeRef("BK"), status: "pending", paymentStatus: "unpaid", createdAt: new Date().toISOString() };
    local.upsert("bookings", booking);
    return delay(booking);
  }
  return api<Booking>("/api/booking", b);
}
export async function listBookings(): Promise<Booking[]> {
  return isDemo ? delay(local.all("bookings")) : fsList<Booking>("bookings");
}
export async function updateBooking(b: Booking) {
  return isDemo ? local.upsert("bookings", b) : fsUpsert("bookings", b);
}
/** Slots already taken on a date (pending or confirmed), to hide them from customers. */
export async function takenSlots(date: string): Promise<string[]> {
  if (isDemo) {
    return local.all("bookings")
      .filter((b) => b.date === date && ["pending", "confirmed", "rescheduled"].includes(b.status))
      .map((b) => b.time);
  }
  return api<string[]>(`/api/slots?date=${encodeURIComponent(date)}`).catch(() => []);
}

/* ---------------- enrolments ---------------- */
export async function createEnrolment(e: Pick<Enrolment, "name" | "phone" | "email" | "preferredDates" | "experience" | "message">): Promise<Enrolment> {
  if (isDemo) {
    const en: Enrolment = { ...e, id: uid(), ref: makeRef("MC"), status: "enquiry", paymentStatus: "unpaid", amountPaid: 0, createdAt: new Date().toISOString() };
    local.upsert("enrolments", en);
    return delay(en);
  }
  return api<Enrolment>("/api/enrol", e);
}
export async function listEnrolments(): Promise<Enrolment[]> {
  return isDemo ? delay(local.all("enrolments")) : fsList<Enrolment>("enrolments");
}
export async function updateEnrolment(e: Enrolment) {
  return isDemo ? local.upsert("enrolments", e) : fsUpsert("enrolments", e);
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
  return api<Order>("/api/order", input);
}
/** Public lookup needs the reference AND the phone number used, so orders can't be enumerated. */
export async function getOrder(ref: string, phone?: string): Promise<Order | null> {
  if (isDemo) return delay(local.all("orders").find((o) => o.ref === ref) || null);
  const o = await api<Order | null>("/api/order-lookup", { ref, phone: phone || "" }).catch(() => null);
  return o && o.ref ? o : null;
}
export async function listOrders(): Promise<Order[]> {
  return isDemo ? delay(local.all("orders")) : fsList<Order>("orders");
}
export async function updateOrder(o: Order) {
  return isDemo ? local.upsert("orders", o) : fsUpsert("orders", o);
}

/* ---------------- payments ---------------- */
export async function listPayments(): Promise<Payment[]> {
  return isDemo ? delay(local.all("payments")) : fsList<Payment>("payments");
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
  // Admin only (enforced by firestore.rules): store the payment and update what it pays for, together.
  const coll = p.kind === "order" ? "orders" : p.kind === "booking" ? "bookings" : "enrolments";
  const target = await getDocs(query(collection(fdb(), coll), where("ref", "==", p.ref), limit(1)));
  if (!target.docs[0]) throw new Error(`No ${p.kind} found with reference ${p.ref}.`);
  const b = writeBatch(fdb());
  b.set(doc(fdb(), "payments", row.id), clean({ ...row, verifiedBy: fbAuth().currentUser?.uid }));
  b.update(target.docs[0].ref, p.kind === "enrolment"
    ? { paymentStatus: p.status, amountPaid: increment(p.status === "paid" ? p.amount : 0) }
    : { paymentStatus: p.status });
  await b.commit();
  return row;
}

/** Ask the server to check a Flutterwave payment (the server talks to Flutterwave with the secret key). */
export async function verifyPayment(ref: string): Promise<"paid" | "failed" | "pending"> {
  const r = await api<{ status: "paid" | "failed" | "pending" }>("/api/verify-payment", { ref });
  return r.status;
}

/* ---------------- bookkeeping ---------------- */
export async function listLedger(): Promise<LedgerEntry[]> {
  return isDemo ? delay(local.all("ledger")) : fsList<LedgerEntry>("ledger", "date");
}
export const saveLedger = (e: LedgerEntry) => (isDemo ? local.upsert("ledger", e) : fsUpsert("ledger", e));
export const deleteLedger = (id: string) => (isDemo ? local.remove("ledger", id) : fsDelete("ledger", id));

/* ---------------- gallery, testimonials, promotions ---------------- */
export async function listGallery(): Promise<GalleryImage[]> {
  const rows = isDemo ? await delay(local.all("gallery")) : orDefault(await fsList<GalleryImage>("gallery", "sort", true), defaultGallery);
  return rows.sort((a, b) => a.sort - b.sort);
}
export const saveGalleryImage = (g: GalleryImage) => (isDemo ? local.upsert("gallery", g) : fsUpsert("gallery", g));
export const deleteGalleryImage = (id: string) => (isDemo ? local.remove("gallery", id) : fsDelete("gallery", id));

export async function listTestimonials(all = false): Promise<Testimonial[]> {
  const rows = isDemo ? await delay(local.all("testimonials")) : (all ? await fsList<Testimonial>("testimonials", "") : (await getDocs(query(collection(fdb(), "testimonials"), where("approved", "==", true)))).docs.map((d) => ({ ...(d.data() as Testimonial), id: d.id })));
  return rows.filter((t) => all || t.approved);
}
export const saveTestimonial = (t: Testimonial) => (isDemo ? local.upsert("testimonials", t) : fsUpsert("testimonials", t));
export const deleteTestimonial = (id: string) => (isDemo ? local.remove("testimonials", id) : fsDelete("testimonials", id));
/** Customers can submit a review; it shows only after the admin approves it. */
export async function submitReview(t: Pick<Testimonial, "name" | "text" | "rating" | "service">) {
  const row: Testimonial = { ...t, id: uid(), approved: false };
  if (isDemo) return local.upsert("testimonials", row);
  await setDoc(doc(fdb(), "testimonials", row.id), clean({ ...row, approved: false, createdAt: new Date().toISOString() }));
}

export async function listPromotions(all = false): Promise<Promotion[]> {
  const rows = isDemo ? await delay(local.all("promotions")) : await fsList<Promotion>("promotions", "");
  return rows.filter((p) => all || p.active);
}
export const savePromotion = (p: Promotion) => (isDemo ? local.upsert("promotions", p) : fsUpsert("promotions", p));
export const deletePromotion = (id: string) => (isDemo ? local.remove("promotions", id) : fsDelete("promotions", id));

/* ---------------- newsletter & contact ---------------- */
export async function subscribe(email: string) {
  if (isDemo) {
    const all = local.all("subscribers");
    if (!all.some((s) => s.email === email)) local.upsert("subscribers", { id: uid(), email, createdAt: new Date().toISOString() });
    return;
  }
  const id = email.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, "");
  // Already subscribed => the rules refuse the overwrite; that's fine.
  await setDoc(doc(fdb(), "subscribers", id), { id, email: email.trim().toLowerCase(), createdAt: new Date().toISOString() }).catch(() => undefined);
}
export async function deleteSubscriber(id: string) {
  if (isDemo) return local.remove("subscribers", id);
  await deleteDoc(doc(fdb(), "subscribers", id));
}
/** Sends a "reset your password" email (email + password accounts). */
export async function resetPassword(email: string) {
  if (isDemo) return;
  try { await sendPasswordResetEmail(fbAuth(), email.trim()); } catch (e) {
    const code = (e as { code?: string })?.code || "";
    if (!code.includes("user-not-found")) throw authError(e);
  }
}
export const listSubscribers = (): Promise<Subscriber[]> => (isDemo ? delay(local.all("subscribers")) : fsList<Subscriber>("subscribers"));

export async function sendContact(m: Pick<ContactMessage, "name" | "phone" | "email" | "message">) {
  if (isDemo) return local.upsert("messages", { ...m, id: uid(), createdAt: new Date().toISOString(), handled: false });
  const id = uid();
  await setDoc(doc(fdb(), "messages", id), clean({ ...m, id, createdAt: new Date().toISOString(), handled: false }));
}
export const listMessages = (): Promise<ContactMessage[]> => (isDemo ? delay(local.all("messages")) : fsList<ContactMessage>("messages"));
export const updateMessage = (m: ContactMessage) => (isDemo ? local.upsert("messages", m) : fsUpsert("messages", m));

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
  const r = sref(fstorage(), `media/${path}`);
  await uploadBytes(r, blob, { contentType: "image/webp", cacheControl: "public,max-age=31536000" });
  return getDownloadURL(r);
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
  const auth = fbAuth();
  await auth.authStateReady();
  return auth.currentUser ? sessionFrom(auth.currentUser) : null;
}
/** Profile lives in users/{uid}. `role` can only be set to "admin" in the Firebase console (rules forbid it here). */
async function sessionFrom(u: User): Promise<SessionUser> {
  const ref = doc(fdb(), "users", u.uid);
  const snap = await getDoc(ref).catch(() => null);
  const prof = (snap?.exists() ? snap.data() : null) as { role?: string; name?: string; phone?: string } | null;
  if (!snap?.exists()) {
    await setDoc(ref, { email: u.email || "", name: u.displayName || "", createdAt: new Date().toISOString() }).catch(() => undefined);
  }
  return { id: u.uid, email: u.email || "", name: prof?.name || u.displayName || undefined, phone: prof?.phone || undefined, avatar: u.photoURL || undefined, role: prof?.role === "admin" ? "admin" : "customer" };
}
/** Fires whenever someone signs in or out (used to refresh the header and admin). */
export function onUserChange(cb: () => void): () => void {
  if (isDemo) return () => {};
  return onAuthStateChanged(fbAuth(), () => cb());
}
const authError = (e: unknown) => {
  const code = (e as { code?: string })?.code || "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) return new Error("Email or password is incorrect.");
  if (code.includes("email-already-in-use")) return new Error("An account with this email already exists.");
  if (code.includes("popup-closed")) return new Error("Sign-in was cancelled.");
  if (code.includes("unauthorized-domain")) return new Error("Google sign-in isn't allowed on this web address yet. Add it in Firebase → Authentication → Settings → Authorized domains.");
  if (code.includes("operation-not-allowed")) return new Error("Google sign-in is switched off. Turn it on in Firebase → Authentication → Sign-in method.");
  if (code.includes("popup-blocked")) return new Error("Your browser blocked the Google window. Allow pop-ups for this site and try again.");
  if (code.includes("weak-password")) return new Error("Use at least 8 characters for your password.");
  if (code.includes("invalid-email")) return new Error("That email address doesn't look right.");
  if (code.includes("too-many-requests")) return new Error("Too many attempts. Please wait a minute and try again.");
  return new Error(`Could not sign in. Please try again.${code ? ` (${code})` : ""}`);
};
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
  try {
    const c = await signInWithEmailAndPassword(fbAuth(), email, password);
    return sessionFrom(c.user);
  } catch (e) { throw authError(e); }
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
  try {
    const c = await createUserWithEmailAndPassword(fbAuth(), email, password);
    await updateProfile(c.user, { displayName: name });
    return sessionFrom(c.user);
  } catch (e) { throw authError(e); }
}
/** Google sign-in. Production: real Google popup via Firebase Auth. Preview mode: simulated with the name/email given. */
export async function signInWithGoogle(demo?: { name: string; email: string }): Promise<SessionUser | null> {
  if (isDemo) {
    if (!demo) return null;
    const prev = lsGet<SessionUser | null>("session", null);
    const u: SessionUser = { id: demo.email, email: demo.email, name: demo.name, phone: prev?.email === demo.email ? prev.phone : lsGet<Record<string, string>>("phones", {})[demo.email], role: "customer" };
    lsSet("session", u); return u;
  }
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const c = await signInWithPopup(fbAuth(), provider);
    return sessionFrom(c.user);
  } catch (e) { throw authError(e); }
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
  const u = fbAuth().currentUser;
  if (u) await updateDoc(doc(fdb(), "users", u.uid), { phone }).catch(() => undefined);
}
export async function signOut() {
  if (isDemo) return lsSet("session", null);
  await fbSignOut(fbAuth());
}
export const demoAdminHint = DEMO_ADMIN;

/** Customer's own orders (matched by email). */
export async function myOrders(email: string): Promise<Order[]> {
  if (isDemo) return local.all("orders").filter((o) => o.customer.email?.toLowerCase() === email.toLowerCase());
  const u = fbAuth().currentUser;
  if (!u) return [];
  const snap = await getDocs(query(collection(fdb(), "orders"), where("userId", "==", u.uid)));
  return snap.docs.map((d) => d.data() as Order).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** First-time setup: makes the signed-in person the owner (only works while the shop has no admin). */
export async function claimOwner() {
  await api<{ ok: boolean }>("/api/claim-admin", {});
}
/** First run on Firebase: copy the built-in services, course, handbags, gallery and settings into Firestore (admin only). */
export async function needsStarterContent(): Promise<boolean> {
  if (isDemo) return false;
  const snap = await getDocs(query(collection(fdb(), "services"), limit(1)));
  return snap.empty;
}
export async function importStarterContent() {
  if (isDemo) return;
  const db = fdb();
  const rows: [string, { id: string }][] = [
    ...defaultServices.map((r) => ["services", r] as [string, { id: string }]),
    ...defaultCategories.map((r) => ["categories", r] as [string, { id: string }]),
    ...sampleProducts.filter((p) => p.group === "handbags").map((r) => ["products", r] as [string, { id: string }]),
    ...defaultGallery.map((r) => ["gallery", r] as [string, { id: string }]),
  ];
  for (let i = 0; i < rows.length; i += 400) {
    const b = writeBatch(db);
    for (const [c, r] of rows.slice(i, i + 400)) b.set(doc(db, c, r.id), clean(r));
    await b.commit();
  }
  const b = writeBatch(db);
  b.set(doc(db, "settings", "site"), clean(defaultSettings));
  b.set(doc(db, "settings", "course"), clean(defaultCourse));
  b.set(doc(db, "settings", "availability"), clean(defaultAvailability));
  await b.commit();
}

export function resetDemo() {
  if (!isDemo) return;
  Object.keys(localStorage).filter((k) => k.startsWith(LS) && k !== LS + "session" && k !== LS + "cart").forEach((k) => localStorage.removeItem(k));
  window.dispatchEvent(new CustomEvent("mp-data", { detail: "*" }));
}
