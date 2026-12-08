// Called by the website after the Flutterwave checkout closes.
import { cors, verifyAndApply } from "../_shared/flutterwave.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { kind, ref } = await req.json();
    if (typeof ref !== "string" || !/^(MP|BK|MC)-\d{6}-[A-Z0-9]{5}$/.test(ref)) throw new Error("bad ref");
    const status = await verifyAndApply(kind, ref);
    return Response.json({ status }, { headers: cors });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 400, headers: cors });
  }
});
