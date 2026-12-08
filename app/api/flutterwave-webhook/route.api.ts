import { verifyAndApply, kindOfRef } from "@/lib/server/ops";
export const runtime = "nodejs";
// Flutterwave Dashboard → Settings → Webhooks: URL https://<your-site>/api/flutterwave-webhook, secret hash = FLW_SECRET_HASH.
export async function POST(req: Request) {
  const hash = req.headers.get("verif-hash");
  if (!hash || !process.env.FLW_SECRET_HASH || hash !== process.env.FLW_SECRET_HASH) return new Response("unauthorised", { status: 401 });
  const body = await req.json().catch(() => null);
  const ref: string = body?.data?.tx_ref || "";
  if (kindOfRef(ref)) { try { await verifyAndApply(ref); } catch { /* re-verified on next webhook retry */ } }
  return new Response("ok");
}
