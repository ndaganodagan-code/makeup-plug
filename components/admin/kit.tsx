"use client";
import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { uploadImage } from "@/lib/db";
import { useStore } from "@/lib/store";
import { Spinner } from "../ui";

export const STATUS_TONE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900", confirmed: "bg-emerald-100 text-emerald-900", rejected: "bg-rose-100 text-rose-900",
  rescheduled: "bg-sky-100 text-sky-900", completed: "bg-stone-200 text-stone-800", cancelled: "bg-stone-200 text-stone-600",
  unpaid: "bg-stone-100 text-stone-700", paid: "bg-emerald-100 text-emerald-900", failed: "bg-rose-100 text-rose-900", refunded: "bg-violet-100 text-violet-900",
  processing: "bg-sky-100 text-sky-900", ready: "bg-indigo-100 text-indigo-900", out_for_delivery: "bg-cyan-100 text-cyan-900", delivered: "bg-emerald-100 text-emerald-900", collected: "bg-emerald-100 text-emerald-900",
  enquiry: "bg-amber-100 text-amber-900", enrolled: "bg-emerald-100 text-emerald-900", in_training: "bg-sky-100 text-sky-900",
};
export const Badge = ({ s }: { s: string }) => <span className={`badge capitalize ${STATUS_TONE[s] || "bg-stone-100"}`}>{s.replace(/_/g, " ")}</span>;

export function Panel({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[24px] bg-ivory p-5 shadow-[0_20px_50px_-40px_rgba(43,27,21,.5)] sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-brown/20 p-8 text-center text-sm text-cocoa/60">{text}</p>;
}

export function ImageUpload({ value, onChange, folder, label = "Upload photo", multiple = false }: { value?: string; onChange: (urls: string[]) => void; folder: string; label?: string; multiple?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useStore();
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push(await uploadImage(f, folder));
      onChange(urls);
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  };
  return (
    <div className="flex items-center gap-3"
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value && <img src={value} alt="" className="h-16 w-14 rounded-xl object-cover" />}
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => ref.current?.click()} disabled={busy}>{busy ? <Spinner /> : label}</button>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} hidden onChange={(e) => pick(e.target.files)} />
    </div>
  );
}

export function Search({ value, onChange, placeholder = "Search" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input className="input h-11 min-h-0 w-full max-w-xs rounded-full py-2" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} aria-label={placeholder} />;
}

export function useConfirm() {
  const [ask, setAsk] = useState<{ text: string; ok: () => void } | null>(null);
  const node = ask && typeof document !== "undefined" && createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-center bg-espresso/50 p-4" role="alertdialog" aria-modal="true">
      <div className="pop w-full max-w-sm rounded-3xl bg-cream p-6 shadow-2xl">
        <p className="text-lg">{ask.text}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => setAsk(null)}>Cancel</button>
          <button className="btn btn-primary btn-sm" onClick={() => { ask.ok(); setAsk(null); }}>Yes, continue</button>
        </div>
      </div>
    </div>,
    document.body
  );
  return { confirm: (text: string, ok: () => void) => setAsk({ text, ok }), node };
}

export function toCSV(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
}
export function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function PhotoDropZone({ images, onChange, folder }: { images: string[]; onChange: (imgs: string[]) => void; folder: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const { toast } = useStore();
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, 8)) urls.push(await uploadImage(f, folder));
      onChange([...images, ...urls]);
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  };
  return (
    <div>
      <button type="button" onClick={() => ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); }}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed p-6 text-center transition ${over ? "border-gold bg-gold/10" : "border-brown/25 bg-cream hover:border-gold"}`}>
        {busy ? <Spinner /> : <svg viewBox="0 0 24 24" className="h-9 w-9 text-gold" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 8" /></svg>}
        <span className="font-medium">{busy ? "Uploading…" : images.length ? "Add more photos" : "Add product photos"}</span>
        <span className="text-xs text-cocoa/60">Tap to choose from your phone or computer, or drag photos here. JPG, PNG or WebP.</span>
      </button>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => pick(e.target.files)} />
      {images.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {images.map((src, i) => (
            <div key={i} className="relative aspect-[3/4] overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
              {i === 0 ? <span className="absolute bottom-1 left-1 rounded bg-espresso/80 px-1.5 text-[10px] text-cream">Main</span>
                : <button type="button" className="absolute bottom-1 left-1 rounded bg-cream/90 px-1.5 text-[10px]" onClick={() => { const im = [...images]; [im[0], im[i]] = [im[i], im[0]]; onChange(im); }}>Make main</button>}
              <button type="button" className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-espresso text-xs text-cream" onClick={() => onChange(images.filter((_, k) => k !== i))} aria-label="Remove photo">✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
