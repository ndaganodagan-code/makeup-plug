"use client";
import { useEffect, useMemo, useState } from "react";
import * as db from "@/lib/db";
import { fmtDate, fmtDateTime, ugx, priceRange, localISODate } from "@/lib/format";
import { GALLERY_CATEGORIES, LOW_STOCK } from "@/lib/seed";
import { useData, useStore } from "@/lib/store";
import type {
  Availability, Booking, BookingStatus, Category, CourseSettings, Enrolment, EnrolmentStatus, Order, OrderStatus,
  PaymentStatus, Product, Service, SiteSettings,
} from "@/lib/types";
import { waLink } from "@/lib/whatsapp";
import { Modal, Spinner, PhotoPlaceholder } from "../ui";
import { Badge, Empty, ImageUpload, Panel, PhotoDropZone, Search, download, toCSV, useConfirm } from "./kit";

const intl = (p: string) => p.replace(/\D/g, "").replace(/^0/, "256");

/* ======================= OVERVIEW ======================= */
/** Shown once on a brand-new Firebase database: loads the services, course, handbags and gallery. */
function StarterContent() {
  const [need, setNeed] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast } = useStore();
  useEffect(() => { db.needsStarterContent().then(setNeed).catch(() => {}); }, []);
  if (!need) return null;
  return (
    <div className="rounded-[22px] border border-gold/40 bg-gold/10 p-5">
      <p className="font-medium">Your database is empty.</p>
      <p className="mt-1 text-sm text-cocoa/80">Load the 4 makeup services, the course, the 19 handbags with photos, the gallery and the opening times. You can edit everything afterwards.</p>
      <button className="btn btn-primary btn-sm mt-3" disabled={busy} onClick={async () => {
        setBusy(true);
        try { await db.importStarterContent(); setNeed(false); toast("Starter content loaded."); window.dispatchEvent(new CustomEvent("mp-data", { detail: "*" })); }
        catch (e) { toast((e as Error).message, "err"); }
        setBusy(false);
      }}>{busy ? "Loading…" : "Load starter content"}</button>
    </div>
  );
}

export function Overview({ go }: { go: (tab: string) => void }) {
  const { data: orders } = useData(db.listOrders);
  const { data: bookings } = useData(db.listBookings);
  const { data: enrol } = useData(db.listEnrolments);
  const { data: products } = useData(() => db.listProducts({ includeInactive: true }));
  const { data: payments } = useData(db.listPayments);
  const today = localISODate();
  const paidOrders = (orders || []).filter((o) => o.paymentStatus === "paid");
  const revenue = (payments || []).filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0) || paidOrders.reduce((s, o) => s + o.total, 0);
  const upcoming = (bookings || []).filter((b) => b.date >= today && ["confirmed", "rescheduled"].includes(b.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const lowStock = (products || []).filter((p) => p.active && p.stock <= LOW_STOCK);
  const stats = [
    { l: "Total sales", v: String((orders || []).filter((o) => o.status !== "cancelled").length), t: "orders" },
    { l: "Verified revenue", v: ugx(revenue), t: "payments" },
    { l: "Pending orders", v: String((orders || []).filter((o) => ["pending", "processing", "ready", "out_for_delivery"].includes(o.status)).length), t: "orders" },
    { l: "Completed orders", v: String((orders || []).filter((o) => ["delivered", "collected"].includes(o.status)).length), t: "orders" },
    { l: "Pending bookings", v: String((bookings || []).filter((b) => b.status === "pending").length), t: "bookings" },
    { l: "Confirmed appointments", v: String((bookings || []).filter((b) => b.status === "confirmed").length), t: "bookings" },
    { l: "Course enrolments", v: String((enrol || []).length), t: "lessons" },
    { l: "Total products", v: String((products || []).length), t: "products" },
  ];
  return (
    <div className="grid gap-6">
      <StarterContent />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <button key={s.l} onClick={() => go(s.t)} className="pop rounded-[22px] bg-ivory p-5 text-left shadow-[0_20px_50px_-40px_rgba(43,27,21,.5)] transition hover:-translate-y-0.5">
            <p className="text-xs uppercase tracking-wider text-brown/70">{s.l}</p>
            <p className="mt-2 font-[family-name:var(--font-display)] text-[clamp(1.6rem,3vw,2.3rem)] leading-none">{s.v}</p>
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Upcoming appointments">
          {upcoming.length === 0 ? <Empty text="No confirmed upcoming appointments." /> : (
            <ul className="divide-y divide-brown/10">{upcoming.slice(0, 8).map((b) => (
              <li key={b.id} className="flex justify-between gap-3 py-3 text-sm"><span><b>{b.name}</b> · {b.serviceName}{b.location && <span className="block text-xs text-cocoa/60">📍 {b.location}</span>}</span><span className="whitespace-nowrap text-right">{fmtDate(b.date)}<br />{b.time}</span></li>
            ))}</ul>
          )}
        </Panel>
        <Panel title="Low-stock alerts">
          {lowStock.length === 0 ? <Empty text="All products are well stocked." /> : (
            <ul className="divide-y divide-brown/10">{lowStock.map((p) => (
              <li key={p.id} className="flex justify-between py-3 text-sm"><span>{p.name}</span><span className={p.stock <= 0 ? "text-rose" : "text-gold-deep"}>{p.stock <= 0 ? "Out of stock" : `${p.stock} left`}</span></li>
            ))}</ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ======================= BOOKINGS ======================= */
export function Bookings() {
  const { data, reload } = useData(db.listBookings);
  const { toast } = useStore();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<BookingStatus | "all">("all");
  const [edit, setEdit] = useState<Booking | null>(null);
  const rows = (data || []).filter((b) => (filter === "all" || b.status === filter) && `${b.name} ${b.phone} ${b.ref} ${b.serviceName}`.toLowerCase().includes(q.toLowerCase()));
  const set = async (b: Booking, patch: Partial<Booking>) => {
    try { await db.updateBooking({ ...b, ...patch }); toast("Booking updated"); reload(); } catch (e) { toast((e as Error).message, "err"); }
  };
  return (
    <Panel title="Bookings" actions={<div className="flex flex-wrap gap-2"><Search value={q} onChange={setQ} placeholder="Search name, phone, ref" />
      <select className="input h-11 min-h-0 w-auto rounded-full py-2" value={filter} onChange={(e) => setFilter(e.target.value as BookingStatus | "all")} aria-label="Filter status">
        {["all", "pending", "confirmed", "rescheduled", "rejected", "completed", "cancelled"].map((s) => <option key={s}>{s}</option>)}
      </select>
      <button className="btn btn-ghost btn-sm" onClick={() => download("bookings.csv", toCSV(rows as unknown as Record<string, unknown>[]))}>Export CSV</button></div>}>
      {rows.length === 0 ? <Empty text="No bookings yet. They appear here as soon as customers book online." /> : (
        <div className="overflow-x-auto">
          <table className="table-admin w-full">
            <thead><tr><th>When</th><th>Client</th><th>Service</th><th>Status</th><th>Payment</th><th /></tr></thead>
            <tbody>{rows.map((b) => (
              <tr key={b.id}>
                <td className="whitespace-nowrap">{fmtDate(b.date)}<br /><b>{b.time}</b></td>
                <td><b>{b.name}</b><br /><a className="text-xs underline" href={`tel:${b.phone}`}>{b.phone}</a>{b.email && <span className="block text-xs">{b.email}</span>}<span className="block text-[11px] text-cocoa/50">{b.ref}</span></td>
                <td>{b.serviceName}<br /><span className="text-xs text-gold-deep">{ugx(b.price)}</span>{b.location && <span className="block max-w-[200px] text-xs">📍 {b.location}</span>}{b.notes && <span className="block max-w-[220px] text-xs text-cocoa/60">“{b.notes}”</span>}</td>
                <td><Badge s={b.status} /></td>
                <td><Badge s={b.paymentStatus} /></td>
                <td>
                  <div className="flex flex-wrap gap-1.5">
                    {b.status === "pending" && <button className="btn btn-primary btn-sm !min-h-9 !px-3" onClick={() => set(b, { status: "confirmed" })}>Confirm</button>}
                    {["pending", "confirmed", "rescheduled"].includes(b.status) && <button className="btn btn-ghost btn-sm !min-h-9 !px-3" onClick={() => setEdit(b)}>Reschedule</button>}
                    {b.status === "pending" && <button className="btn btn-ghost btn-sm !min-h-9 !px-3" onClick={() => set(b, { status: "rejected" })}>Reject</button>}
                    {["confirmed", "rescheduled"].includes(b.status) && <button className="btn btn-ghost btn-sm !min-h-9 !px-3" onClick={() => set(b, { status: "completed" })}>Done</button>}
                    <a className="btn btn-wa btn-sm !min-h-9 !px-3" target="_blank" rel="noopener" href={waLink(`Hello ${b.name}, this is The Makeup Plug 256 about your ${b.serviceName} booking (${b.ref}) on ${fmtDate(b.date)} at ${b.time}.`, intl(b.phone))}>WA</a>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Reschedule booking">
        {edit && <Reschedule b={edit} onSave={async (date, time, note) => { await set(edit, { date, time, status: "rescheduled", adminNote: note }); setEdit(null); }} />}
      </Modal>
    </Panel>
  );
}
function Reschedule({ b, onSave }: { b: Booking; onSave: (d: string, t: string, n: string) => void }) {
  const [d, setD] = useState(b.date); const [t, setT] = useState(b.time); const [n, setN] = useState(b.adminNote || "");
  return (
    <div className="grid gap-4">
      <p className="text-sm">{b.name} · {b.serviceName}</p>
      <div className="grid grid-cols-2 gap-3">
        <label className="field"><span>New date</span><input type="date" className="input" value={d} min={localISODate()} onChange={(e) => setD(e.target.value)} /></label>
        <label className="field"><span>New time</span><input type="time" className="input" value={t} onChange={(e) => setT(e.target.value)} /></label>
      </div>
      <label className="field"><span>Note</span><input className="input" value={n} onChange={(e) => setN(e.target.value)} /></label>
      <button className="btn btn-primary" onClick={() => onSave(d, t, n)}>Save new time</button>
      <p className="text-xs text-cocoa/60">Tip: use the WA button afterwards to notify the client.</p>
    </div>
  );
}

/* ======================= AVAILABILITY ======================= */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export function AvailabilityEditor() {
  const { data } = useData(db.getAvailability);
  const { toast } = useStore();
  const [a, setA] = useState<Availability | null>(null);
  const v = a || data;
  const [blk, setBlk] = useState("");
  if (!v) return <Spinner />;
  const upd = (x: Availability) => setA({ ...x });
  return (
    <Panel title="Booking time slots" actions={<button className="btn btn-primary btn-sm" onClick={async () => { await db.saveAvailability(v); toast("Availability saved"); }}>Save</button>}>
      <div className="grid gap-3">
        {DAYS.map((d, i) => (
          <div key={d} className="flex flex-wrap items-center gap-2 border-b border-brown/10 pb-3">
            <span className="w-28 font-medium">{d}</span>
            {(v.weekly[i] || []).map((t) => (
              <button key={t} className="chip !min-h-9" onClick={() => upd({ ...v, weekly: { ...v.weekly, [i]: v.weekly[i].filter((x) => x !== t) } })} aria-label={`Remove ${t}`}>{t} ✕</button>
            ))}
            <input type="time" className="input !min-h-9 w-32 py-1" aria-label={`Add slot on ${d}`} onKeyDown={(e) => {
              if (e.key === "Enter") { const t = (e.target as HTMLInputElement).value; if (t) upd({ ...v, weekly: { ...v.weekly, [i]: [...new Set([...(v.weekly[i] || []), t])].sort() } }); }
            }} onBlur={(e) => { const t = e.target.value; if (t) { upd({ ...v, weekly: { ...v.weekly, [i]: [...new Set([...(v.weekly[i] || []), t])].sort() } }); e.target.value = ""; } }} />
          </div>
        ))}
        <div className="pt-2">
          <p className="font-medium">Blocked dates (holidays, fully booked days)</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {v.blockedDates.map((d) => <button key={d} className="chip !min-h-9" onClick={() => upd({ ...v, blockedDates: v.blockedDates.filter((x) => x !== d) })}>{fmtDate(d)} ✕</button>)}
            <input type="date" className="input !min-h-9 w-44 py-1" value={blk} onChange={(e) => setBlk(e.target.value)} />
            <button className="btn btn-ghost btn-sm" onClick={() => { if (blk) { upd({ ...v, blockedDates: [...new Set([...v.blockedDates, blk])].sort() }); setBlk(""); } }}>Block date</button>
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ======================= SERVICES ======================= */
export function Services() {
  const { data, reload } = useData(() => db.listServices(true));
  const { toast } = useStore();
  const [edit, setEdit] = useState<Service | null>(null);
  const save = async (s: Service) => { try { await db.saveService(s); toast("Service saved"); setEdit(null); reload(); } catch (e) { toast((e as Error).message, "err"); } };
  return (
    <Panel title="Makeup services" actions={<button className="btn btn-primary btn-sm" onClick={() => setEdit({ id: db.uid(), slug: "", name: "", price: 0, tagline: "", description: "", inclusions: [], image: "", isMobile: false, active: true, sort: (data?.length || 0) + 1 })}>Add service</button>}>
      <div className="grid gap-3 md:grid-cols-2">
        {(data || []).map((s) => (
          <div key={s.id} className="flex gap-4 rounded-2xl border border-brown/10 bg-cream p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.image ? <img src={s.image} alt="" className="h-24 w-20 rounded-xl object-cover object-top" /> : <div className="placeholder-art h-24 w-20 rounded-xl" />}
            <div className="flex-1">
              <p className="font-medium">{s.name} {!s.active && <Badge s="cancelled" />}</p>
              <p className="text-sm text-gold-deep">{priceRange(s)}</p>
              <p className="line-clamp-2 text-xs text-cocoa/60">{s.description}</p>
              <div className="mt-2 flex gap-2">
                <button className="btn btn-ghost btn-sm !min-h-9" onClick={() => setEdit(s)}>Edit</button>
                <button className="btn btn-ghost btn-sm !min-h-9" onClick={() => save({ ...s, active: !s.active })}>{s.active ? "Disable" : "Enable"}</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.name || "New service"}>
        {edit && <ServiceForm s={edit} onSave={save} />}
      </Modal>
    </Panel>
  );
}
function ServiceForm({ s, onSave }: { s: Service; onSave: (s: Service) => void }) {
  const [v, setV] = useState(s);
  return (
    <div className="grid gap-4">
      <label className="field"><span>Name</span><input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="field"><span>Price (UGX)</span><input type="number" min={0} className="input" value={v.price} onChange={(e) => setV({ ...v, price: Number(e.target.value) })} /></label>
        <label className="field"><span>Up to (UGX, optional for a price range)</span><input type="number" min={0} className="input" value={v.priceMax || ""} onChange={(e) => setV({ ...v, priceMax: Number(e.target.value) || undefined })} /></label>
        <label className="field"><span>Display order</span><input type="number" className="input" value={v.sort} onChange={(e) => setV({ ...v, sort: Number(e.target.value) })} /></label>
      </div>
      <label className="field"><span>Tagline</span><input className="input" value={v.tagline} onChange={(e) => setV({ ...v, tagline: e.target.value })} /></label>
      <label className="field"><span>Description</span><textarea className="input" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></label>
      <label className="field"><span>Inclusions (one per line)</span><textarea className="input" value={v.inclusions.join("\n")} onChange={(e) => setV({ ...v, inclusions: e.target.value.split("\n") })} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.isMobile} onChange={(e) => setV({ ...v, isMobile: e.target.checked })} />Mobile service (customer gives an address/venue)</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} />Available for booking</label>
      <ImageUpload folder="services" value={v.image} onChange={(u) => setV({ ...v, image: u[0] })} label="Change photo" />
      <button className="btn btn-primary" disabled={!v.name || v.price <= 0} onClick={() => onSave({ ...v, slug: v.slug || db.slugify(v.name), inclusions: v.inclusions.map((x) => x.trim()).filter(Boolean) })}>Save service</button>
    </div>
  );
}

/* ======================= LESSONS ======================= */
export function Lessons() {
  const { data, reload } = useData(db.listEnrolments);
  const { data: course } = useData(db.getCourse);
  const { toast } = useStore();
  const [c, setC] = useState<CourseSettings | null>(null);
  const [edit, setEdit] = useState<Enrolment | null>(null);
  const cv = c || course;
  const upd = async (e: Enrolment) => { try { await db.updateEnrolment(e); toast("Student record updated"); setEdit(null); reload(); } catch (er) { toast((er as Error).message, "err"); } };
  return (
    <div className="grid gap-6">
      <Panel title="Students & enrolments" actions={<button className="btn btn-ghost btn-sm" onClick={() => download("enrolments.csv", toCSV((data || []) as unknown as Record<string, unknown>[]))}>Export CSV</button>}>
        {!data?.length ? <Empty text="No enrolments yet." /> : (
          <div className="overflow-x-auto"><table className="table-admin w-full">
            <thead><tr><th>Student</th><th>Preferred dates</th><th>Status</th><th>Payment</th><th>Schedule</th><th /></tr></thead>
            <tbody>{data.map((e) => (
              <tr key={e.id}>
                <td><b>{e.name}</b><br /><span className="text-xs">{e.phone}{e.email ? ` · ${e.email}` : ""}</span><br /><span className="text-xs text-cocoa/60">{e.experience} · {e.ref}</span>{e.message && <span className="block max-w-[220px] text-xs text-cocoa/60">“{e.message}”</span>}</td>
                <td className="max-w-[180px] text-sm">{e.preferredDates}</td>
                <td><Badge s={e.status} /></td>
                <td><Badge s={e.paymentStatus} /><br /><span className="text-xs">{ugx(e.amountPaid)} paid</span></td>
                <td className="max-w-[180px] text-sm">{e.schedule || "—"}</td>
                <td><div className="flex gap-1.5"><button className="btn btn-ghost btn-sm !min-h-9" onClick={() => setEdit(e)}>Manage</button><a className="btn btn-wa btn-sm !min-h-9" target="_blank" rel="noopener" href={waLink(`Hello ${e.name}, this is The Makeup Plug 256 about your Full Makeup Course enrolment (${e.ref}).`, intl(e.phone))}>WA</a></div></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <Modal open={!!edit} onClose={() => setEdit(null)} title={`Student: ${edit?.name}`}>
          {edit && <EnrolForm e={edit} onSave={upd} />}
        </Modal>
      </Panel>
      {cv && (
        <Panel title="Course details & curriculum" actions={<button className="btn btn-primary btn-sm" onClick={async () => { await db.saveCourse(cv); toast("Course saved"); }}>Save course</button>}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="field"><span>Course name</span><input className="input" value={cv.name} onChange={(e) => setC({ ...cv, name: e.target.value })} /></label>
            <label className="field"><span>Fee (UGX)</span><input type="number" className="input" value={cv.price} onChange={(e) => setC({ ...cv, price: Number(e.target.value) })} /></label>
            <label className="field md:col-span-2"><span>Description</span><textarea className="input" value={cv.description} onChange={(e) => setC({ ...cv, description: e.target.value })} /></label>
            <label className="field"><span>Duration (leave empty until confirmed)</span><input className="input" value={cv.duration} onChange={(e) => setC({ ...cv, duration: e.target.value })} /></label>
            <label className="field"><span>Certification (leave empty until confirmed)</span><input className="input" value={cv.certification} onChange={(e) => setC({ ...cv, certification: e.target.value })} /></label>
            <label className="field md:col-span-2"><span>Training availability</span><textarea className="input" value={cv.availability} onChange={(e) => setC({ ...cv, availability: e.target.value })} /></label>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {cv.modules.map((m, i) => (
              <div key={i} className="rounded-2xl border border-brown/10 bg-cream p-4">
                <div className="flex gap-2">
                  <input className="input font-medium" value={m.title} onChange={(e) => { const ms = [...cv.modules]; ms[i] = { ...m, title: e.target.value }; setC({ ...cv, modules: ms }); }} aria-label={`Module ${i + 1} title`} />
                  <button className="btn btn-ghost btn-sm" onClick={() => setC({ ...cv, modules: cv.modules.filter((_, k) => k !== i) })} aria-label="Remove module">✕</button>
                </div>
                <textarea className="input mt-2 text-sm" value={m.topics.join("\n")} onChange={(e) => { const ms = [...cv.modules]; ms[i] = { ...m, topics: e.target.value.split("\n") }; setC({ ...cv, modules: ms }); }} aria-label={`Module ${i + 1} topics`} />
              </div>
            ))}
            <button className="rounded-2xl border border-dashed border-brown/25 p-4 text-sm" onClick={() => setC({ ...cv, modules: [...cv.modules, { title: "New module", topics: [] }] })}>+ Add module</button>
          </div>
        </Panel>
      )}
    </div>
  );
}
function EnrolForm({ e, onSave }: { e: Enrolment; onSave: (e: Enrolment) => void }) {
  const [v, setV] = useState(e);
  return (
    <div className="grid gap-4">
      <label className="field"><span>Status</span><select className="input" value={v.status} onChange={(x) => setV({ ...v, status: x.target.value as EnrolmentStatus })}>{["enquiry", "enrolled", "in_training", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></label>
      <label className="field"><span>Training schedule</span><textarea className="input" placeholder="e.g. Mon/Wed/Fri 9am–1pm from 15 Jan" value={v.schedule || ""} onChange={(x) => setV({ ...v, schedule: x.target.value })} /></label>
      <p className="rounded-2xl bg-champagne/50 p-3 text-xs">Record course payments under <b>Payments → Verify a payment</b> so every payment has a transaction reference.</p>
      <button className="btn btn-primary" onClick={() => onSave(v)}>Save</button>
    </div>
  );
}

/* ======================= ORDERS ======================= */
export function Orders() {
  const { data, reload } = useData(db.listOrders);
  const { toast } = useStore();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Order | null>(null);
  const rows = (data || []).filter((o) => `${o.ref} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(q.toLowerCase()));
  const setStatus = async (o: Order, status: OrderStatus) => { try { await db.updateOrder({ ...o, status }); toast("Order updated"); reload(); setOpen(null); } catch (e) { toast((e as Error).message, "err"); } };
  return (
    <Panel title="Orders" actions={<div className="flex gap-2"><Search value={q} onChange={setQ} placeholder="Search ref, name, phone" /><button className="btn btn-ghost btn-sm" onClick={() => download("orders.csv", toCSV(rows.map((o) => ({ ref: o.ref, date: o.createdAt, name: o.customer.name, phone: o.customer.phone, total: o.total, status: o.status, payment: o.paymentStatus, method: o.paymentMethod, fulfilment: o.fulfilment }))))}>Export CSV</button></div>}>
      {rows.length === 0 ? <Empty text="No orders yet." /> : (
        <div className="overflow-x-auto"><table className="table-admin w-full">
          <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th /></tr></thead>
          <tbody>{rows.map((o) => (
            <tr key={o.id}>
              <td><b>{o.ref}</b><br /><span className="text-xs text-cocoa/60">{fmtDateTime(o.createdAt)}</span></td>
              <td>{o.customer.name}<br /><span className="text-xs">{o.customer.phone}</span></td>
              <td className="text-xs">{o.items.map((i) => <span key={i.productId + (i.variant || "")} className="block">{i.qty}× {i.name}{i.variant ? ` (${i.variant})` : ""}</span>)}</td>
              <td className="whitespace-nowrap">{ugx(o.total)}</td>
              <td><Badge s={o.status} /><span className="block text-[11px] capitalize text-cocoa/60">{o.fulfilment}</span></td>
              <td><Badge s={o.paymentStatus} /><span className="block text-[11px] uppercase text-cocoa/60">{o.paymentMethod.replace("_", " ")}</span></td>
              <td><button className="btn btn-ghost btn-sm !min-h-9" onClick={() => setOpen(o)}>Open</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} title={`Order ${open?.ref}`}>
        {open && (
          <div className="grid gap-4 text-sm">
            <div className="rounded-2xl bg-ivory p-4">
              <p><b>{open.customer.name}</b> · {open.customer.phone}{open.customer.email && ` · ${open.customer.email}`}</p>
              <p className="mt-1 capitalize">{open.fulfilment}{open.customer.address && `: ${open.customer.address}`}{open.customer.area && `, ${open.customer.area}`}</p>
              {open.customer.notes && <p className="mt-1 text-cocoa/60">“{open.customer.notes}”</p>}
            </div>
            <ul>{open.items.map((i) => <li key={i.productId + (i.variant || "")} className="flex justify-between border-b border-brown/10 py-1.5"><span>{i.qty}× {i.name}{i.variant ? ` (${i.variant})` : ""}</span><span>{ugx(i.price * i.qty)}</span></li>)}</ul>
            <p className="flex justify-between text-base"><b>Total</b><b>{ugx(open.total)}</b></p>
            <p>Payment: <Badge s={open.paymentStatus} /> {open.paymentStatus !== "paid" && <span className="text-xs text-cocoa/60">Verify it under Payments once you see the money.</span>}</p>
            <div>
              <p className="mb-2 font-medium">Update fulfilment status</p>
              <div className="flex flex-wrap gap-2">
                {(open.fulfilment === "delivery" ? ["pending", "processing", "ready", "out_for_delivery", "delivered", "cancelled"] : ["pending", "processing", "ready", "collected", "cancelled"]).map((s) => (
                  <button key={s} className="chip !min-h-9 capitalize" aria-pressed={open.status === s} onClick={() => setStatus(open, s as OrderStatus)}>{s.replace(/_/g, " ")}</button>
                ))}
              </div>
            </div>
            <a className="btn btn-wa" target="_blank" rel="noopener" href={waLink(`Hello ${open.customer.name}, this is The Makeup Plug 256 about your order ${open.ref} (${ugx(open.total)}).`, intl(open.customer.phone))}>Message customer on WhatsApp</a>
          </div>
        )}
      </Modal>
    </Panel>
  );
}

/* ======================= PAYMENTS ======================= */
export function Payments() {
  const { data, reload } = useData(db.listPayments);
  const { data: orders } = useData(db.listOrders);
  const { data: bookings } = useData(db.listBookings);
  const { data: enrol } = useData(db.listEnrolments);
  const { toast } = useStore();
  const [f, setF] = useState({ kind: "order" as "order" | "booking" | "enrolment", ref: "", amount: 0, method: "MTN Mobile Money", transactionId: "", status: "paid" as PaymentStatus });
  const unpaid = useMemo(() => ({
    order: (orders || []).filter((o) => o.paymentStatus !== "paid" && o.status !== "cancelled").map((o) => ({ ref: o.ref, label: `${o.ref} · ${o.customer.name} · ${ugx(o.total)}`, amount: o.total })),
    booking: (bookings || []).filter((b) => b.paymentStatus !== "paid" && !["rejected", "cancelled"].includes(b.status)).map((b) => ({ ref: b.ref, label: `${b.ref} · ${b.name} · ${b.serviceName}`, amount: b.price })),
    enrolment: (enrol || []).filter((e) => e.paymentStatus !== "paid" && e.status !== "cancelled").map((e) => ({ ref: e.ref, label: `${e.ref} · ${e.name}`, amount: 800000 - e.amountPaid })),
  }), [orders, bookings, enrol]);
  const submit = async () => {
    try { await db.recordManualPayment(f); toast("Payment verified and recorded"); setF({ ...f, ref: "", amount: 0, transactionId: "" }); reload(); }
    catch (e) { toast((e as Error).message, "err"); }
  };
  return (
    <div className="grid gap-6">
      <Panel title="Verify a payment">
        <p className="mb-4 text-sm text-cocoa/70">Online card and Mobile Money payments are verified automatically with the payment gateway. Use this form for payments you receive directly (e.g. MoMo to the business line, cash on delivery). Only record a payment after you have checked it on your statement.</p>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="field"><span>For</span><select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as typeof f.kind, ref: "" })}><option value="order">Shop order</option><option value="booking">Makeup booking</option><option value="enrolment">Course enrolment</option></select></label>
          <label className="field md:col-span-2"><span>Reference</span><select className="input" value={f.ref} onChange={(e) => { const it = unpaid[f.kind].find((x) => x.ref === e.target.value); setF({ ...f, ref: e.target.value, amount: it?.amount || 0 }); }}><option value="">Choose unpaid item…</option>{unpaid[f.kind].map((x) => <option key={x.ref} value={x.ref}>{x.label}</option>)}</select></label>
          <label className="field"><span>Amount (UGX)</span><input type="number" className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} /></label>
          <label className="field"><span>Method</span><select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{["MTN Mobile Money", "Airtel Money", "Visa / Mastercard", "Cash", "Bank transfer"].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="field"><span>Transaction ID *</span><input className="input" value={f.transactionId} onChange={(e) => setF({ ...f, transactionId: e.target.value })} /></label>
          <label className="field"><span>Result</span><select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as PaymentStatus })}><option value="paid">Paid (verified)</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select></label>
        </div>
        <button className="btn btn-primary mt-4" disabled={!f.ref || f.amount <= 0} onClick={submit}>Record payment</button>
      </Panel>
      <Panel title="Payment history">
        {!data?.length ? <Empty text="No payments recorded yet." /> : (
          <div className="overflow-x-auto"><table className="table-admin w-full">
            <thead><tr><th>Date</th><th>For</th><th>Amount</th><th>Method</th><th>Transaction</th><th>Status</th></tr></thead>
            <tbody>{data.map((p) => <tr key={p.id}><td className="whitespace-nowrap">{fmtDateTime(p.createdAt)}</td><td className="capitalize">{p.kind}<br /><span className="text-xs">{p.ref}</span></td><td className="whitespace-nowrap">{ugx(p.amount)}</td><td>{p.method}<br /><span className="text-xs text-cocoa/60">{p.provider}</span></td><td className="text-xs">{p.transactionId}</td><td><Badge s={p.status} /></td></tr>)}</tbody>
          </table></div>
        )}
      </Panel>
    </div>
  );
}

/* ======================= PRODUCTS ======================= */
export function Products() {
  const { data, reload } = useData(() => db.listProducts({ includeInactive: true }));
  const { data: cats, reload: reloadCats } = useData(db.listCategories);
  const { toast } = useStore();
  const { confirm, node } = useConfirm();
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Product | null>(null);
  const [newCat, setNewCat] = useState({ name: "", group: "handbags" as Category["group"] });
  const rows = (data || []).filter((p) => `${p.name} ${p.category}`.toLowerCase().includes(q.toLowerCase()));
  const save = async (p: Product) => {
    try {
      const total = p.variants.length ? p.variants.reduce((s, v) => s + v.stock, 0) : p.stock;
      await db.saveProduct({ ...p, slug: p.slug || db.slugify(p.name), stock: total, variants: p.variants.filter((v) => v.name.trim()) });
      toast("Product saved"); setEdit(null); reload();
    } catch (e) { toast((e as Error).message, "err"); }
  };
  const blank = (): Product => ({ id: db.uid(), slug: "", name: "", group: "handbags", category: "Ladies' handbags", price: 0, description: "", images: [], variants: [], stock: 1, isNew: true, bestSeller: false, active: true, createdAt: new Date().toISOString() });
  return (
    <div className="grid gap-6">
      <Panel title="Products" actions={<div className="flex gap-2"><Search value={q} onChange={setQ} placeholder="Search products" /><button className="btn btn-primary btn-sm" onClick={() => setEdit(blank())}>Add product</button></div>}>
        {rows.length === 0 ? <Empty text="No products yet. Add your first handbag or cosmetic with real photos." /> : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((p) => (
              <div key={p.id} className="flex gap-3 rounded-2xl border border-brown/10 bg-cream p-3">
                <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.images[0] ? <img src={p.images[0]} alt="" className="h-full w-full object-cover" /> : <div className="scale-[.6]"><PhotoPlaceholder group={p.group} name="" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="text-xs text-cocoa/60">{p.category}</p>
                  <p className="text-sm text-gold-deep">{ugx(p.price)}</p>
                  <p className={`text-xs ${p.stock <= LOW_STOCK ? "text-rose" : "text-cocoa/60"}`}>Stock: {p.stock}{!p.active && " · hidden"}{!p.images.length && " · needs photo"}</p>
                  <div className="mt-1.5 flex gap-1.5">
                    <button className="btn btn-ghost btn-sm !min-h-8 !px-3" onClick={() => setEdit(p)}>Edit</button>
                    <button className="btn btn-ghost btn-sm !min-h-8 !px-3" onClick={() => confirm(`Delete “${p.name}”? This cannot be undone.`, async () => { await db.deleteProduct(p.id); toast("Product deleted"); reload(); })}>Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Categories">
        <div className="grid gap-4 md:grid-cols-2">
          {(["handbags", "cosmetics"] as const).map((g) => (
            <div key={g}>
              <p className="mb-2 font-medium capitalize">{g}</p>
              <div className="flex flex-wrap gap-2">{(cats || []).filter((c) => c.group === g).map((c) => <button key={c.id} className="chip !min-h-9" onClick={() => confirm(`Remove the category “${c.name}”?`, async () => { await db.deleteCategory(c.id); reloadCats(); })}>{c.name} ✕</button>)}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <input className="input w-56" placeholder="New category" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} />
          <select className="input w-40" value={newCat.group} onChange={(e) => setNewCat({ ...newCat, group: e.target.value as Category["group"] })}><option value="handbags">Handbags</option><option value="cosmetics">Cosmetics</option></select>
          <button className="btn btn-ghost btn-sm" disabled={!newCat.name.trim()} onClick={async () => { await db.saveCategory({ id: db.uid(), name: newCat.name.trim(), group: newCat.group }); setNewCat({ ...newCat, name: "" }); reloadCats(); }}>Add category</button>
        </div>
      </Panel>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.name || "New product"} wide>
        {edit && <ProductForm p={edit} cats={cats || []} onSave={save} />}
      </Modal>
      {node}
    </div>
  );
}
function ProductForm({ p, cats, onSave }: { p: Product; cats: Category[]; onSave: (p: Product) => void }) {
  const [v, setV] = useState(p);
  const groupCats = cats.filter((c) => c.group === v.group);
  const warn = v.group === "handbags" && v.price > 0 && (v.price < 50000 || v.price > 250000);
  const missing = [!v.images.length && "at least one photo", !v.name.trim() && "a name", v.price <= 0 && "a price"].filter(Boolean);
  return (
    <div className="grid gap-5">
      <section>
        <p className="mb-2 text-sm font-medium">1. Product photos *</p>
        <PhotoDropZone folder="products" images={v.images} onChange={(images) => setV((cur) => ({ ...cur, images }))} />
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        <p className="text-sm font-medium sm:col-span-2">2. Details</p>
        <label className="field sm:col-span-2"><span>Product name *</span><input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
        <label className="field"><span>Department</span><select className="input" value={v.group} onChange={(e) => { const g = e.target.value as Product["group"]; setV({ ...v, group: g, category: cats.find((c) => c.group === g)?.name || "" }); }}><option value="handbags">Handbags</option><option value="cosmetics">Cosmetics</option></select></label>
        <label className="field"><span>Category</span><select className="input" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })}>{groupCats.map((c) => <option key={c.id}>{c.name}</option>)}</select></label>
        <label className="field"><span>Price (UGX) *</span><input type="number" inputMode="numeric" min={0} className="input" value={v.price || ""} onChange={(e) => setV({ ...v, price: Number(e.target.value) })} />{warn && <small className="text-xs text-gold-deep">Handbag prices are usually UGX 50,000–250,000.</small>}</label>
        <label className="field"><span>Stock {v.variants.length ? "(sum of colours/shades)" : ""}</span><input type="number" inputMode="numeric" min={0} className="input" disabled={v.variants.length > 0} value={v.variants.length ? v.variants.reduce((s, x) => s + x.stock, 0) : v.stock} onChange={(e) => setV({ ...v, stock: Number(e.target.value) })} /></label>
        <label className="field sm:col-span-2"><span>Description</span><textarea className="input" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></label>
      </section>
      <section>
        <p className="mb-2 text-sm font-medium">3. {v.group === "cosmetics" ? "Shades / variations" : "Colour options"} (optional)</p>
        <div className="grid gap-2">
          {v.variants.map((x, i) => (
            <div key={i} className="flex gap-2">
              <input className="input" placeholder="Name" value={x.name} onChange={(e) => { const vs = [...v.variants]; vs[i] = { ...x, name: e.target.value }; setV({ ...v, variants: vs }); }} />
              <input type="number" min={0} className="input !w-24 shrink-0" value={x.stock} onChange={(e) => { const vs = [...v.variants]; vs[i] = { ...x, stock: Number(e.target.value) }; setV({ ...v, variants: vs }); }} aria-label="Stock" />
              <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={() => setV({ ...v, variants: v.variants.filter((_, k) => k !== i) })} aria-label="Remove">✕</button>
            </div>
          ))}
          <button type="button" className="w-fit text-sm underline" onClick={() => setV({ ...v, variants: [...v.variants, { name: "", stock: 1 }] })}>+ Add {v.group === "cosmetics" ? "shade" : "colour"}</button>
        </div>
      </section>
      <div className="flex flex-wrap gap-5 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={v.isNew} onChange={(e) => setV({ ...v, isNew: e.target.checked })} />New arrival</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={v.bestSeller} onChange={(e) => setV({ ...v, bestSeller: e.target.checked })} />Best seller</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} />Visible in shop</label>
      </div>
      <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-brown/10 bg-cream/95 p-4 backdrop-blur sm:-mx-6 sm:-mb-6">
        {missing.length > 0 && <p className="mb-2 text-xs text-rose">Still needed: {missing.join(", ")}.</p>}
        <button className="btn btn-primary w-full" disabled={missing.length > 0} onClick={() => onSave(v)}>Save product</button>
      </div>
    </div>
  );
}

/* ======================= CONTENT ======================= */
export function Gallery() {
  const { data, reload } = useData(db.listGallery);
  const { toast } = useStore();
  const { confirm, node } = useConfirm();
  const [cat, setCat] = useState(GALLERY_CATEGORIES[0]);
  const [cap, setCap] = useState("");
  return (
    <Panel title="Gallery" actions={
      <div className="flex flex-wrap items-center gap-2">
        <select className="input h-11 min-h-0 w-auto py-2" value={cat} onChange={(e) => setCat(e.target.value)}>{GALLERY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <input className="input h-11 min-h-0 w-48 py-2" placeholder="Caption" value={cap} onChange={(e) => setCap(e.target.value)} />
        <ImageUpload folder="gallery" multiple label="Upload images" onChange={async (urls) => { for (const src of urls) await db.saveGalleryImage({ id: db.uid(), src, category: cat, caption: cap || cat, sort: (data?.length || 0) + 1 }); setCap(""); toast(`${urls.length} image(s) added`); reload(); }} />
      </div>}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {(data || []).map((g) => (
          <div key={g.id} className="group relative overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.src} alt={g.caption} className="aspect-[3/4] w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-espresso/80 p-2 text-[11px] text-cream">
              <select className="w-full bg-transparent" value={g.category} onChange={async (e) => { await db.saveGalleryImage({ ...g, category: e.target.value }); reload(); }} aria-label="Category">{GALLERY_CATEGORIES.map((c) => <option key={c} className="text-espresso">{c}</option>)}</select>
            </div>
            <button className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-cream/90 text-xs" onClick={() => confirm("Remove this image from the gallery?", async () => { await db.deleteGalleryImage(g.id); reload(); })} aria-label="Delete">✕</button>
          </div>
        ))}
      </div>
      {node}
    </Panel>
  );
}

export function Testimonials() {
  const { data, reload } = useData(() => db.listTestimonials(true));
  const { toast } = useStore();
  const [f, setF] = useState({ name: "", text: "", rating: 5, service: "" });
  return (
    <Panel title="Testimonials">
      <div className="grid gap-3">
        {(data || []).map((t) => (
          <div key={t.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-brown/10 bg-cream p-4">
            <div className="max-w-xl"><p className="text-sm">“{t.text}”</p><p className="mt-1 text-xs text-cocoa/60">{t.name} · {"★".repeat(t.rating)}{t.service ? ` · ${t.service}` : ""}</p></div>
            <div className="flex gap-2">
              <button className="btn btn-ghost btn-sm !min-h-9" onClick={async () => { await db.saveTestimonial({ ...t, approved: !t.approved }); reload(); }}>{t.approved ? "Hide" : "Approve"}</button>
              <button className="btn btn-ghost btn-sm !min-h-9" onClick={async () => { await db.deleteTestimonial(t.id); reload(); }}>Delete</button>
            </div>
          </div>
        ))}
        {!data?.length && <Empty text="No reviews yet. Customer reviews submitted on the homepage appear here for approval." />}
      </div>
      <div className="mt-5 grid gap-2 rounded-2xl bg-champagne/40 p-4 md:grid-cols-[1fr_2fr_auto_auto]">
        <input className="input" placeholder="Client name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="input" placeholder="What they said (real client feedback)" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
        <select className="input" value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
        <button className="btn btn-primary btn-sm" disabled={!f.name || !f.text} onClick={async () => { await db.saveTestimonial({ id: db.uid(), ...f, approved: true }); setF({ name: "", text: "", rating: 5, service: "" }); toast("Testimonial added"); reload(); }}>Add</button>
      </div>
    </Panel>
  );
}

export function Promotions() {
  const { data, reload } = useData(() => db.listPromotions(true));
  const [f, setF] = useState({ text: "", link: "" });
  return (
    <Panel title="Promotions banner">
      <p className="mb-3 text-sm text-cocoa/70">Active promotions show in a gold ribbon under the homepage hero.</p>
      <div className="grid gap-2">
        {(data || []).map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brown/10 bg-cream p-3">
            <span>{p.text} {p.link && <span className="text-xs text-cocoa/60">→ {p.link}</span>}</span>
            <div className="flex gap-2">
              <button className="btn btn-ghost btn-sm !min-h-9" onClick={async () => { await db.savePromotion({ ...p, active: !p.active }); reload(); }}>{p.active ? "Pause" : "Activate"}</button>
              <button className="btn btn-ghost btn-sm !min-h-9" onClick={async () => { await db.deletePromotion(p.id); reload(); }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input className="input flex-1" placeholder="e.g. 10% off all lip gloss this weekend" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
        <input className="input w-48" placeholder="Link (optional), e.g. /cosmetics" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
        <button className="btn btn-primary btn-sm" disabled={!f.text} onClick={async () => { await db.savePromotion({ id: db.uid(), text: f.text, link: f.link || undefined, active: true }); setF({ text: "", link: "" }); reload(); }}>Add promotion</button>
      </div>
    </Panel>
  );
}

export function SettingsEditor() {
  const { settings, reloadSettings, toast } = useStore();
  const [v, setV] = useState<SiteSettings>(settings);
  const save = async () => { try { await db.saveSettings(v); reloadSettings(); toast("Website content saved"); } catch (e) { toast((e as Error).message, "err"); } };
  const field = (k: keyof SiteSettings, label: string, area = false) => (
    <label className="field"><span>{label}</span>{area ? <textarea className="input" value={String(v[k])} onChange={(e) => setV({ ...v, [k]: e.target.value })} /> : <input className="input" value={String(v[k])} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}</label>
  );
  return (
    <Panel title="Website content & contact info" actions={<button className="btn btn-primary btn-sm" onClick={save}>Save changes</button>}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-4 rounded-2xl bg-cream p-4 md:col-span-2">
          <p className="font-medium">Homepage banner</p>
          {field("heroTitle", "Headline")}
          {field("heroText", "Supporting text", true)}
          <ImageUpload folder="banners" value={v.heroImage} onChange={(u) => setV({ ...v, heroImage: u[0] })} label="Change banner photo" />
        </div>
        {field("businessName", "Business name")}
        {field("phone", "Phone")}
        {field("whatsapp", "WhatsApp number (international, e.g. 256706547110)")}
        {field("email", "Email")}
        {field("address", "Physical address")}
        {field("mapQuery", "Google Maps search text")}
        {field("tiktok", "TikTok handle (without @)")}
        {field("instagram", "Instagram handle (without @)")}
        <label className="field"><span>Delivery fee in UGX (0 = confirm with customer)</span><input type="number" min={0} className="input" value={v.deliveryFee} onChange={(e) => setV({ ...v, deliveryFee: Number(e.target.value) })} /></label>
        {field("deliveryNote", "Delivery note shown at checkout", true)}
        <div className="md:col-span-2">{field("aboutText", "About text", true)}</div>
        <div className="md:col-span-2">
          <p className="mb-2 text-sm font-medium">Business hours</p>
          {v.hours.map((h, i) => (
            <div key={i} className="mb-2 flex gap-2">
              <input className="input" value={h.day} onChange={(e) => { const hs = [...v.hours]; hs[i] = { ...h, day: e.target.value }; setV({ ...v, hours: hs }); }} aria-label="Day" />
              <input className="input" value={h.time} onChange={(e) => { const hs = [...v.hours]; hs[i] = { ...h, time: e.target.value }; setV({ ...v, hours: hs }); }} aria-label="Hours" />
              <button className="btn btn-ghost btn-sm" onClick={() => setV({ ...v, hours: v.hours.filter((_, k) => k !== i) })} aria-label="Remove">✕</button>
            </div>
          ))}
          <button className="text-sm underline" onClick={() => setV({ ...v, hours: [...v.hours, { day: "", time: "" }] })}>+ Add row</button>
        </div>
      </div>
    </Panel>
  );
}

export function Inbox() {
  const { data: msgs, reload } = useData(db.listMessages);
  return (
    <div className="grid gap-6">
      <Panel title="Contact messages">
        {!msgs?.length ? <Empty text="No messages yet." /> : (
          <ul className="grid gap-3">{msgs.map((m) => (
            <li key={m.id} className={`rounded-2xl border p-4 ${m.handled ? "border-brown/10 opacity-60" : "border-gold/40 bg-cream"}`}>
              <div className="flex flex-wrap justify-between gap-2 text-sm"><b>{m.name}</b><span className="text-xs text-cocoa/60">{fmtDateTime(m.createdAt)}</span></div>
              <p className="text-xs">{m.phone}{m.email ? ` · ${m.email}` : ""}</p>
              <p className="mt-2 text-sm">{m.message}</p>
              <div className="mt-2 flex gap-2">
                <a className="btn btn-wa btn-sm !min-h-8" target="_blank" rel="noopener" href={waLink(`Hello ${m.name}, thank you for contacting The Makeup Plug 256.`, intl(m.phone))}>Reply on WA</a>
                <button className="btn btn-ghost btn-sm !min-h-8" onClick={async () => { await db.updateMessage({ ...m, handled: !m.handled }); reload(); }}>{m.handled ? "Mark unread" : "Mark handled"}</button>
              </div>
            </li>
          ))}</ul>
        )}
      </Panel>
    </div>
  );
}

/* ======================= MAILING LIST ======================= */
export function MailingList() {
  const { data: subs, reload } = useData(db.listSubscribers);
  const { toast } = useStore();
  const [q, setQ] = useState("");
  const list = (subs || []).filter((s) => s.email.includes(q.trim().toLowerCase()));
  const copyAll = async () => {
    const text = (subs || []).map((s) => s.email).join(", ");
    try { await navigator.clipboard.writeText(text); toast(`Copied ${subs?.length || 0} emails.`); } catch { toast("Couldn't copy. Use Export instead.", "err"); }
  };
  return (
    <div className="grid gap-6">
      <Panel title={`${subs?.length || 0} ${subs?.length === 1 ? "person" : "people"} on your mailing list`} actions={<div className="flex flex-wrap gap-2">
        <button className="btn btn-ghost btn-sm" onClick={copyAll} disabled={!subs?.length}>Copy all emails</button>
        <button className="btn btn-primary btn-sm" disabled={!subs?.length} onClick={() => download(`mailing-list-${new Date().toISOString().slice(0, 10)}.csv`, toCSV((subs || []).map((s) => ({ email: s.email, joined: s.createdAt.slice(0, 10) }))))}>Export CSV</button>
      </div>}>
        <p className="mb-4 text-sm text-cocoa/70">Everyone here said yes to offers and news: through the newsletter box, the tick box when creating an account, at checkout, or on their account page.</p>
        <input className="input mb-3" placeholder="Search emails" value={q} onChange={(e) => setQ(e.target.value)} />
        {!list.length ? <Empty text={subs?.length ? "No match." : "No one yet. People join from the newsletter box, sign-up and checkout."} /> : (
          <ul className="grid gap-1 text-sm">{list.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 border-b border-brown/10 py-2">
              <span className="min-w-0 truncate">{s.email}</span>
              <span className="flex shrink-0 items-center gap-3"><span className="text-xs text-cocoa/50">{fmtDate(s.createdAt)}</span>
                <button className="text-xs text-rose-700 underline" onClick={async () => { if (window.confirm?.(`Remove ${s.email} from the list?`) === false) return; await db.deleteSubscriber(s.id); reload(); }}>Remove</button></span>
            </li>
          ))}</ul>
        )}
      </Panel>
      <Panel title="How to send a campaign">
        <ol className="list-decimal space-y-2 pl-5 text-sm text-cocoa/80">
          <li>Click <b>Export CSV</b> above.</li>
          <li>Open a free account at <a className="underline" href="https://www.brevo.com" target="_blank" rel="noopener">brevo.com</a> (or Mailchimp). Go to Contacts, then Import contacts, and upload the file.</li>
          <li>Create a campaign, design your email with photos and prices, and send. Brevo adds the unsubscribe link for you.</li>
          <li>If someone unsubscribes in Brevo, also click <b>Remove</b> next to their email here.</li>
        </ol>
        <p className="mt-3 text-xs text-cocoa/60">Send from Brevo, not your Gmail. Gmail limits mass emails and they often land in spam.</p>
      </Panel>
    </div>
  );
}

/* ======================= BOOKKEEPING ======================= */
const EXPENSE_CATS = ["Stock purchases (handbags)", "Stock purchases (cosmetics)", "Makeup kit & products", "Rent", "Salaries & wages", "Transport & delivery", "Utilities & airtime", "Marketing & adverts", "Equipment", "Other"];
const INCOME_CATS = ["Makeup service (cash)", "Shop sale (cash)", "Course fee (cash)", "Other income"];

export function Bookkeeping() {
  const { data: entries, reload } = useData(db.listLedger);
  const { data: payments } = useData(db.listPayments);
  const { toast } = useStore();
  const { confirm, node } = useConfirm();
  const [month, setMonth] = useState(localISODate().slice(0, 7));
  const blank = () => ({ date: localISODate(), type: "expense" as "income" | "expense", category: EXPENSE_CATS[0], description: "", amount: 0, method: "Cash" });
  const [f, setF] = useState(blank());

  type Row = { id: string; date: string; type: "income" | "expense"; category: string; description: string; amount: number; method: string; auto: boolean };
  const rows: Row[] = useMemo(() => {
    const fromPayments: Row[] = (payments || []).filter((p) => p.status === "paid").map((p) => ({
      id: "pay-" + p.id, date: p.createdAt.slice(0, 10), type: "income", auto: true,
      category: p.kind === "order" ? "Shop sales" : p.kind === "booking" ? "Makeup services" : "Course fees",
      description: `${p.ref}${p.transactionId ? " · " + p.transactionId : ""}`, amount: p.amount, method: p.method,
    }));
    const manual: Row[] = (entries || []).map((e) => ({ ...e, auto: false }));
    return [...fromPayments, ...manual].sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, payments]);

  const inMonth = rows.filter((r) => month === "all" || r.date.startsWith(month));
  const income = inMonth.filter((r) => r.type === "income").reduce((s, r) => s + r.amount, 0);
  const expenses = inMonth.filter((r) => r.type === "expense").reduce((s, r) => s + r.amount, 0);
  const byCat = Object.entries(inMonth.filter((r) => r.type === "expense").reduce<Record<string, number>>((m, r) => ((m[r.category] = (m[r.category] || 0) + r.amount), m), {})).sort((a, b) => b[1] - a[1]);
  const byIncome = Object.entries(inMonth.filter((r) => r.type === "income").reduce<Record<string, number>>((m, r) => ((m[r.category] = (m[r.category] || 0) + r.amount), m), {})).sort((a, b) => b[1] - a[1]);
  const months = [...new Set([localISODate().slice(0, 7), ...rows.map((r) => r.date.slice(0, 7))])].sort().reverse();
  const monthName = (m: string) => m === "all" ? "All time" : new Date(m + "-01T00:00:00").toLocaleDateString("en-UG", { month: "long", year: "numeric" });

  const add = async () => {
    if (f.amount <= 0) return toast("Enter an amount.", "err");
    try { await db.saveLedger({ id: db.uid(), ...f, description: f.description.trim(), createdAt: new Date().toISOString() }); toast(f.type === "expense" ? "Expense recorded" : "Income recorded"); setF({ ...blank(), type: f.type, category: f.category }); reload(); }
    catch (e) { toast((e as Error).message, "err"); }
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <select className="input !w-auto" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Period">
          {months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
          <option value="all">All time</option>
        </select>
        <button className="btn btn-ghost btn-sm" onClick={() => download(`books-${month}.csv`, toCSV(inMonth.map((r) => ({ date: r.date, type: r.type, category: r.category, description: r.description, amount_ugx: r.amount, method: r.method, source: r.auto ? "verified payment" : "manual" }))))}>Export CSV</button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[["Money in", income, "text-emerald-800"], ["Money out", expenses, "text-rose"], [income - expenses >= 0 ? "Profit" : "Loss", income - expenses, income - expenses >= 0 ? "text-espresso" : "text-rose"]].map(([l, v, c]) => (
          <div key={String(l)} className="rounded-[22px] bg-ivory p-5 shadow-[0_20px_50px_-40px_rgba(43,27,21,.5)]">
            <p className="text-xs uppercase tracking-wider text-brown/70">{l} · {monthName(month)}</p>
            <p className={`mt-2 font-[family-name:var(--font-display)] text-[clamp(1.7rem,3vw,2.4rem)] leading-none ${c}`}>{ugx(Math.abs(Number(v)))}</p>
          </div>
        ))}
      </div>

      <Panel title="Record income or expense">
        <div className="mb-3 flex gap-2">
          {(["expense", "income"] as const).map((t) => <button key={t} className="chip" aria-pressed={f.type === t} onClick={() => setF({ ...f, type: t, category: (t === "expense" ? EXPENSE_CATS : INCOME_CATS)[0] })}>{t === "expense" ? "Expense (money out)" : "Income (money in)"}</button>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="field"><span>Date</span><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label className="field"><span>Category</span><select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{(f.type === "expense" ? EXPENSE_CATS : INCOME_CATS).map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field"><span>Amount (UGX)</span><input type="number" inputMode="numeric" min={0} className="input" value={f.amount || ""} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} /></label>
          <label className="field sm:col-span-2"><span>Description</span><input className="input" placeholder={f.type === "expense" ? "e.g. 6 tote bags from supplier" : "e.g. Walk-in Simple Glam"} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
          <label className="field"><span>Paid by</span><select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{["Cash", "MTN Mobile Money", "Airtel Money", "Bank", "Card"].map((m) => <option key={m}>{m}</option>)}</select></label>
        </div>
        <button className="btn btn-primary mt-4" onClick={add}>Save {f.type}</button>
        <p className="mt-3 text-xs text-cocoa/60">Verified online and Mobile Money payments (Payments tab) are added to income automatically. Only record cash and other money here, so nothing is counted twice.</p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        {[["Where the money came from", byIncome, income, "bg-emerald-600/70"], ["Where the money went", byCat, expenses, "bg-rose/80"]].map(([t, list, total, bar]) => (
          <Panel key={String(t)} title={String(t)}>
            {(list as [string, number][]).length === 0 ? <Empty text="Nothing recorded for this period." /> : (
              <ul className="grid gap-3">
                {(list as [string, number][]).map(([c, v]) => (
                  <li key={c}>
                    <div className="flex justify-between gap-3 text-sm"><span>{c}</span><span className="whitespace-nowrap">{ugx(v)}</span></div>
                    <div className="mt-1 h-2 rounded-full bg-champagne"><div className={`h-2 rounded-full ${bar}`} style={{ width: `${Math.max(3, (v / Number(total)) * 100)}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ))}
      </div>

      <Panel title={`Transactions · ${monthName(month)}`}>
        {inMonth.length === 0 ? <Empty text="No transactions for this period." /> : (
          <div className="overflow-x-auto"><table className="table-admin w-full">
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Method</th><th className="!text-right">Amount</th><th /></tr></thead>
            <tbody>{inMonth.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{fmtDate(r.date)}</td>
                <td>{r.category}{r.auto && <span className="block text-[11px] text-emerald-800">auto · verified payment</span>}</td>
                <td className="max-w-[260px] text-sm">{r.description || "—"}</td>
                <td className="text-sm">{r.method}</td>
                <td className={`whitespace-nowrap text-right font-medium ${r.type === "income" ? "text-emerald-800" : "text-rose"}`}>{r.type === "income" ? "+" : "−"}{ugx(r.amount)}</td>
                <td>{!r.auto && <button className="text-xs underline" onClick={() => confirm("Delete this entry?", async () => { await db.deleteLedger(r.id); reload(); })}>Delete</button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Panel>
      {node}
    </div>
  );
}
