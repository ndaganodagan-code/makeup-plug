import { fail, json } from "@/lib/server/admin";
import { verifyAndApply } from "@/lib/server/ops";
export const runtime = "nodejs";
// Called by the website after the Flutterwave checkout closes.
export async function POST(req: Request) {
  try { const { ref } = await req.json(); return json({ status: await verifyAndApply(String(ref || "")) }); }
  catch (e) { return fail(e instanceof Error ? e.message : "Could not verify."); }
}
