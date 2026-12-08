"use client";
/**
 * Payments via Flutterwave (supports MTN Mobile Money, Airtel Money, Visa and Mastercard in UGX).
 * The browser only OPENS the checkout. A payment is marked paid ONLY by the server:
 * the `verify-payment` Supabase Edge Function (and the `flutterwave-webhook`) call
 * Flutterwave's verify API with the secret key and check amount, currency and reference.
 */
import { isDemo, sb } from "./db";

const FLW_KEY = process.env.NEXT_PUBLIC_FLW_PUBLIC_KEY || "";
export const paymentsEnabled = !!FLW_KEY && !isDemo;

declare global {
  interface Window {
    FlutterwaveCheckout?: (cfg: Record<string, unknown>) => { close: () => void };
  }
}

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.FlutterwaveCheckout) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.flutterwave.com/v3.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection."));
    document.body.appendChild(s);
  });
}

export type PayResult = { status: "paid" | "pending" | "failed" | "cancelled"; message: string };

export async function startPayment(opts: {
  kind: "order" | "booking" | "enrolment";
  ref: string;
  amount: number;
  method: "mtn" | "airtel" | "card";
  customer: { name: string; phone: string; email?: string };
  title: string;
}): Promise<PayResult> {
  if (!paymentsEnabled) {
    return { status: "pending", message: "Online payment is not connected yet. We will confirm payment with you on WhatsApp." };
  }
  await loadScript();
  return new Promise<PayResult>((resolve) => {
    let settled = false;
    const modal = window.FlutterwaveCheckout!({
      public_key: FLW_KEY,
      tx_ref: opts.ref,
      amount: opts.amount,
      currency: "UGX",
      payment_options: opts.method === "card" ? "card" : "mobilemoneyuganda",
      customer: {
        email: opts.customer.email || `${opts.customer.phone.replace(/\D/g, "")}@customers.themakeupplug256.com`,
        phone_number: opts.customer.phone,
        name: opts.customer.name,
      },
      meta: { kind: opts.kind },
      customizations: { title: "The Makeup Plug 256", description: opts.title, logo: `${location.origin}/images/logo-mark.png` },
      callback: async (res: { transaction_id?: number; status?: string }) => {
        settled = true;
        try { modal.close(); } catch {}
        // Never trust the browser callback: ask the server to verify with Flutterwave.
        const { data, error } = await sb().functions.invoke("verify-payment", {
          body: { kind: opts.kind, ref: opts.ref, transaction_id: res.transaction_id },
        });
        if (error) return resolve({ status: "pending", message: "We received your payment attempt and are verifying it. You'll be notified shortly." });
        const st = (data as { status?: string })?.status;
        if (st === "paid") resolve({ status: "paid", message: "Payment confirmed. Thank you!" });
        else if (st === "failed") resolve({ status: "failed", message: "Payment was not successful. You can try again or pay on WhatsApp." });
        else resolve({ status: "pending", message: "Payment is being verified. We'll confirm shortly." });
      },
      onclose: () => {
        if (!settled) resolve({ status: "cancelled", message: "Payment window closed. Your reservation is saved and unpaid." });
      },
    });
  });
}
