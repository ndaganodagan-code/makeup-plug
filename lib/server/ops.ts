/** Server-side business rules (prices, stock, slots, payments). The browser can never set a price or mark anything paid. */
import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adb, clean, makeRef } from "./admin";
import type { Availability, Booking, Enrolment, Order, OrderItem, Product, Service } from "../types";

const ACTIVE = ["pending", "confirmed", "rescheduled"];
export const validPhone = (p: unknown) => /^(\+?256|0)7\d{8}$/.test(String(p ?? "").replace(/[\s-]/g, ""));
const last9 = (p: unknown) => String(p ?? "").replace(/\D/g, "").slice(-9);
const todayKampala = () => new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);

async function setting<T>(key: string): Promise<Partial<T>> {
  const s = await adb().collection("settings").doc(key).get();
  return (s.exists ? s.data() : {}) as Partial<T>;
}

export async function takenSlots(date: string): Promise<string[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const q = await adb().collection("bookings").where("date", "==", date).get();
  return q.docs.map((d) => d.data() as Booking).filter((b) => ACTIVE.includes(b.status)).map((b) => b.time);
}

export async function createBooking(body: Record<string, unknown>, userId?: string): Promise<Booking> {
  const db = adb();
  const sSnap = await db.collection("services").doc(clean(body.serviceId, 100)).get();
  const s = sSnap.data() as Service | undefined;
  if (!s || !s.active) throw new Error("This service is not available.");
  const date = clean(body.date, 10), time = clean(body.time, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) throw new Error("Please choose a date and time.");
  if (date < todayKampala()) throw new Error("Please choose a future date.");
  if (!validPhone(body.phone)) throw new Error("Invalid phone number.");
  const name = clean(body.name, 80);
  if (name.length < 2) throw new Error("Name is required.");
  const location = s.isMobile ? clean(body.location, 300) : "";
  if (s.isMobile && location.length < 4) throw new Error("Please give your address or venue.");
  const avail = await setting<Availability>("availability");
  if (avail.weekly) {
    if (avail.blockedDates?.includes(date)) throw new Error("That date is not available.");
    const dow = String(new Date(date + "T12:00:00Z").getUTCDay());
    if (!avail.weekly[dow]?.includes(time)) throw new Error("That time is not available.");
  }
  const ref = makeRef("BK");
  const booking: Booking & { userId?: string } = {
    id: ref, ref, serviceId: sSnap.id, serviceName: s.name, price: s.price, date, time, name, phone: clean(body.phone, 20),
    email: clean(body.email, 120) || undefined, location: location || undefined, notes: clean(body.notes, 800) || undefined,
    status: "pending", paymentStatus: "unpaid", createdAt: new Date().toISOString(), userId,
  };
  await db.runTransaction(async (tx) => {
    const same = await tx.get(db.collection("bookings").where("date", "==", date).where("time", "==", time));
    if (same.docs.some((d) => ACTIVE.includes(d.get("status")))) throw new Error("Sorry, that slot was just taken. Please pick another time.");
    tx.create(db.collection("bookings").doc(ref), strip(booking));
  });
  return booking;
}

export async function createEnrolment(body: Record<string, unknown>, userId?: string): Promise<Enrolment> {
  if (!validPhone(body.phone)) throw new Error("Invalid phone number.");
  const name = clean(body.name, 80);
  if (name.length < 2) throw new Error("Name is required.");
  const ref = makeRef("MC");
  const e: Enrolment & { userId?: string } = {
    id: ref, ref, name, phone: clean(body.phone, 20), email: clean(body.email, 120) || undefined,
    preferredDates: clean(body.preferredDates, 300), experience: clean(body.experience, 40), message: clean(body.message, 800) || undefined,
    status: "enquiry", paymentStatus: "unpaid", amountPaid: 0, createdAt: new Date().toISOString(), userId,
  };
  await adb().collection("enrolments").doc(ref).create(strip(e));
  return e;
}

export async function placeOrder(body: Record<string, unknown>, userId?: string): Promise<Order> {
  const db = adb();
  const items = Array.isArray(body.items) ? (body.items as { productId?: string; variant?: string; qty?: number }[]) : [];
  const fulfilment = body.fulfilment === "delivery" ? "delivery" : body.fulfilment === "collection" ? "collection" : null;
  const method = ["mtn", "airtel", "card", "on_delivery"].includes(String(body.paymentMethod)) ? (body.paymentMethod as Order["paymentMethod"]) : null;
  const c = (body.customer || {}) as Record<string, unknown>;
  if (!items.length || items.length > 50) throw new Error("Invalid cart.");
  if (!fulfilment) throw new Error("Invalid fulfilment.");
  if (!method) throw new Error("Invalid payment method.");
  if (!validPhone(c.phone)) throw new Error("Invalid phone number.");
  if (fulfilment === "delivery" && clean(c.address, 300).length < 5) throw new Error("Delivery address is required.");
  const site = await setting<{ deliveryFee: number }>("site");
  const ref = makeRef("MP");
  let order!: Order & { userId?: string };
  await db.runTransaction(async (tx) => {
    const ids = [...new Set(items.map((i) => clean(i.productId, 100)))];
    const snaps = await Promise.all(ids.map((id) => tx.get(db.collection("products").doc(id))));
    const prods = new Map(snaps.filter((s) => s.exists).map((s) => [s.id, { ...(s.data() as Product), id: s.id }]));
    const out: OrderItem[] = [];
    for (const i of items) {
      const p = prods.get(clean(i.productId, 100));
      if (!p || !p.active) throw new Error("A product in your cart is no longer available.");
      const qty = Math.max(1, Math.min(99, Math.floor(Number(i.qty) || 1)));
      const variant = clean(i.variant, 60) || undefined;
      if (variant) {
        const v = p.variants.find((x) => x.name === variant);
        if (!v || v.stock < qty) throw new Error(`Only ${v?.stock ?? 0} left of ${p.name} (${variant}).`);
        v.stock -= qty;
        p.stock = Math.max(0, p.stock - qty);
      } else {
        if (p.stock < qty) throw new Error(`Only ${p.stock} left of ${p.name}.`);
        p.stock -= qty;
      }
      out.push(strip({ productId: p.id, name: p.name, variant, price: p.price, qty }));
    }
    for (const p of prods.values()) tx.update(db.collection("products").doc(p.id), { stock: p.stock, variants: p.variants });
    const subtotal = out.reduce((s, i) => s + i.price * i.qty, 0);
    const deliveryFee = fulfilment === "delivery" ? Number(site.deliveryFee || 0) : 0;
    order = {
      id: ref, ref, items: out, subtotal, deliveryFee, total: subtotal + deliveryFee, fulfilment,
      customer: strip({ name: clean(c.name, 80), phone: clean(c.phone, 20), email: clean(c.email, 120) || undefined, address: clean(c.address, 300) || undefined, area: clean(c.area, 80) || undefined, notes: clean(c.notes, 500) || undefined }),
      paymentMethod: method, paymentStatus: method === "on_delivery" ? "unpaid" : "pending", status: "pending",
      createdAt: new Date().toISOString(), userId,
    };
    tx.create(db.collection("orders").doc(ref), strip(order));
  });
  return order;
}

/** Order lookup needs the reference AND the phone number used, or the signed-in owner. */
export async function lookupOrder(ref: string, phone: string, userId?: string): Promise<Order | null> {
  const s = await adb().collection("orders").doc(clean(ref, 40).toUpperCase()).get();
  if (!s.exists) return null;
  const o = s.data() as Order & { userId?: string };
  if ((userId && o.userId === userId) || (last9(phone).length === 9 && last9(o.customer.phone) === last9(phone))) return o;
  return null;
}

/* ---------------- payments (Flutterwave) ---------------- */
const COLL = { order: "orders", booking: "bookings", enrolment: "enrolments" } as const;
type Kind = keyof typeof COLL;
export const kindOfRef = (ref: string): Kind | null => (ref.startsWith("MP-") ? "order" : ref.startsWith("BK-") ? "booking" : ref.startsWith("MC-") ? "enrolment" : null);

/** Ask Flutterwave for the truth about a tx_ref and record it. Never trusts the browser or the webhook body. */
export async function verifyAndApply(ref: string): Promise<"paid" | "failed" | "pending"> {
  const kind = kindOfRef(ref);
  if (!kind || !/^(MP|BK|MC)-\d{6}-[A-Z0-9]{5}$/.test(ref)) throw new Error("Bad reference.");
  const secret = process.env.FLW_SECRET_KEY;
  if (!secret) throw new Error("Payments are not configured.");
  const res = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(ref)}`, { headers: { Authorization: `Bearer ${secret}` } });
  const body = await res.json().catch(() => null);
  const tx = body?.data;
  const db = adb();
  const docRef = db.collection(COLL[kind]).doc(ref);
  const doc = await docRef.get();
  if (!doc.exists) throw new Error("Unknown reference.");
  let expected = kind === "order" ? Number(doc.get("total")) : kind === "booking" ? Number(doc.get("price")) : Number((await setting<{ price: number }>("course")).price ?? 800000);
  if (!expected) expected = Number.MAX_SAFE_INTEGER;
  let status: "paid" | "failed" | "pending" = "pending";
  if (body?.status === "success" && tx) {
    if (tx.status === "successful" && tx.currency === "UGX" && Number(tx.amount) >= expected && tx.tx_ref === ref) status = "paid";
    else if (tx.status === "failed") status = "failed";
  }
  if (tx?.id) {
    const amount = Math.round(Number(tx.amount || 0));
    const payId = `flw-${tx.id}`;
    await db.runTransaction(async (t) => {
      const prev = await t.get(db.collection("payments").doc(payId));
      if (prev.exists && prev.get("status") === status) return; // already applied (webhook + browser both call this)
      t.set(db.collection("payments").doc(payId), { id: payId, kind, ref, amount, currency: "UGX", method: String(tx.payment_type || ""), provider: "flutterwave", transactionId: String(tx.id), status, createdAt: new Date().toISOString() });
      if (status !== "pending") {
        const upd: Record<string, unknown> = { paymentStatus: status };
        if (kind === "enrolment" && status === "paid") upd.amountPaid = FieldValue.increment(amount);
        t.update(docRef, upd);
      }
    });
  }
  return status;
}

/** Firestore rejects `undefined`; drop those keys. */
function strip<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}
