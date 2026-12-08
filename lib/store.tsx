"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CartItem, SiteSettings } from "./types";
import { currentUser, getSettings, onUserChange, type SessionUser } from "./db";
import { defaultSettings } from "./seed";

type Toast = { id: number; text: string; tone: "ok" | "err" | "info" };

interface Ctx {
  cart: CartItem[];
  cartCount: number;
  cartTotal: number;
  addToCart: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (productId: string, variant: string | undefined, qty: number) => void;
  removeItem: (productId: string, variant: string | undefined) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  toast: (text: string, tone?: Toast["tone"]) => void;
  settings: SiteSettings;
  reloadSettings: () => void;
  user: SessionUser | null;
  refreshUser: () => Promise<void>;
  bump: number;
}

const StoreCtx = createContext<Ctx | null>(null);
const CART_KEY = "mp256:cart";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [bump, setBump] = useState(0);
  const loaded = useRef(false);

  useEffect(() => {
    try { const c = localStorage.getItem(CART_KEY); if (c) setCart(JSON.parse(c)); } catch {}
    loaded.current = true;
    getSettings().then(setSettings).catch(() => {});
    currentUser().then(setUser).catch(() => {});
    const off = onUserChange(() => { currentUser().then(setUser).catch(() => {}); });
    return off;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
  }, [cart]);

  const toast = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const addToCart = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    setCart((c) => {
      const i = c.findIndex((x) => x.productId === item.productId && x.variant === item.variant);
      if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: Math.min(99, n[i].qty + qty) }; return n; }
      return [...c, { ...item, qty }];
    });
    setBump((b) => b + 1);
    toast(`${item.name}${item.variant ? ` · ${item.variant}` : ""} added to your bag`);
  }, [toast]);

  const setQty = useCallback((productId: string, variant: string | undefined, qty: number) => {
    setCart((c) => c.map((x) => (x.productId === productId && x.variant === variant ? { ...x, qty: Math.max(1, Math.min(99, qty)) } : x)));
  }, []);
  const removeItem = useCallback((productId: string, variant: string | undefined) => {
    setCart((c) => c.filter((x) => !(x.productId === productId && x.variant === variant)));
  }, []);
  const clearCart = useCallback(() => setCart([]), []);
  const reloadSettings = useCallback(() => { getSettings().then(setSettings).catch(() => {}); }, []);
  const refreshUser = useCallback(async () => { setUser(await currentUser()); }, []);

  const value = useMemo<Ctx>(() => ({
    cart, cartCount: cart.reduce((s, i) => s + i.qty, 0), cartTotal: cart.reduce((s, i) => s + i.qty * i.price, 0),
    addToCart, setQty, removeItem, clearCart, cartOpen, setCartOpen, searchOpen, setSearchOpen, toast,
    settings, reloadSettings, user, refreshUser, bump,
  }), [cart, addToCart, setQty, removeItem, clearCart, cartOpen, searchOpen, toast, settings, reloadSettings, user, refreshUser, bump]);

  return (
    <StoreCtx.Provider value={value}>
      {children}
      <div aria-live="polite" className="fixed bottom-24 left-1/2 z-[90] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`pop rounded-2xl px-5 py-3.5 text-sm shadow-2xl backdrop-blur ${t.tone === "err" ? "bg-[#7a2e2e] text-white" : t.tone === "info" ? "bg-ivory text-espresso" : "bg-espresso/95 text-cream"}`}>
            <span className="mr-2 text-gold-light">{t.tone === "err" ? "!" : "✦"}</span>{t.text}
          </div>
        ))}
      </div>
    </StoreCtx.Provider>
  );
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}

/** Re-run a loader whenever demo data changes (admin edits in another tab, etc.). */
export function useData<T>(loader: () => Promise<T>, deps: unknown[] = []): { data: T | undefined; loading: boolean; error: string; reload: () => void } {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    loader().then((d) => { if (alive) { setData(d); setError(""); } }).catch((e) => alive && setError(String(e?.message || e))).finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  useEffect(() => {
    const h = () => setN((x) => x + 1);
    window.addEventListener("mp-data", h);
    return () => window.removeEventListener("mp-data", h);
  }, []);
  return { data, loading, error, reload: () => setN((x) => x + 1) };
}
