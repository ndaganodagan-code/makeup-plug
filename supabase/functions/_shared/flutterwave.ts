// Shared helpers for Flutterwave verification (Deno, Supabase Edge Functions).
import { createClient } from "jsr:@supabase/supabase-js@2";

export const admin = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const TABLE: Record<string, { table: string; amount: string }> = {
  order: { table: "orders", amount: "total" },
  booking: { table: "bookings", amount: "price" },
  enrolment: { table: "lesson_enrolments", amount: "amount_paid" },
};

/** Ask Flutterwave for the truth about a tx_ref and record the result. Never trusts the browser. */
export async function verifyAndApply(kind: string, ref: string) {
  if (!TABLE[kind]) throw new Error("bad kind");
  const secret = Deno.env.get("FLW_SECRET_KEY");
  if (!secret) throw new Error("FLW_SECRET_KEY not set");
  const res = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(ref)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const body = await res.json();
  const tx = body?.data;
  const db = admin();

  // expected amount from our own database
  let expected = 0;
  if (kind === "order") {
    const { data } = await db.from("orders").select("total").eq("ref", ref).single(); expected = data?.total ?? 0;
  } else if (kind === "booking") {
    const { data } = await db.from("bookings").select("price").eq("ref", ref).single(); expected = data?.price ?? 0;
  } else {
    const { data } = await db.from("site_settings").select("value").eq("key", "course").maybeSingle();
    expected = Number(data?.value?.price ?? 800000);
  }

  let status: "paid" | "failed" | "pending" = "pending";
  if (body?.status === "success" && tx) {
    if (tx.status === "successful" && tx.currency === "UGX" && Number(tx.amount) >= expected && tx.tx_ref === ref) status = "paid";
    else if (tx.status === "failed") status = "failed";
  }
  if (tx?.id) {
    await db.from("payments").upsert({
      kind, ref, amount: Math.round(Number(tx.amount || 0)), currency: "UGX", method: tx.payment_type, provider: "flutterwave",
      transaction_id: String(tx.id), status, raw: tx,
    }, { onConflict: "provider,transaction_id" });
  }
  if (status !== "pending") await db.rpc("apply_payment", { p_kind: kind, p_ref: ref, p_status: status, p_amount: Math.round(Number(tx?.amount || 0)) });
  return status;
}

export const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("SITE_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
