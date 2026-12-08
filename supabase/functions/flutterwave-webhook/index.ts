// Flutterwave webhook: set the URL in Flutterwave Dashboard → Settings → Webhooks
// and the same secret hash as FLW_SECRET_HASH. Ensures payments are recorded even if the customer closes the browser.
import { verifyAndApply } from "../_shared/flutterwave.ts";

Deno.serve(async (req) => {
  const hash = req.headers.get("verif-hash");
  if (!hash || hash !== Deno.env.get("FLW_SECRET_HASH")) return new Response("unauthorised", { status: 401 });
  const body = await req.json();
  const ref: string = body?.data?.tx_ref || "";
  const kind = ref.startsWith("MP-") ? "order" : ref.startsWith("BK-") ? "booking" : ref.startsWith("MC-") ? "enrolment" : "";
  if (kind) await verifyAndApply(kind, ref); // re-verify with the API; never trust the webhook body alone
  return new Response("ok");
});
