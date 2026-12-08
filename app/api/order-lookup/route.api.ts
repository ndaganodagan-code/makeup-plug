import { fail, json, requestUser } from "@/lib/server/admin";
import { lookupOrder } from "@/lib/server/ops";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try { const u = await requestUser(req); const b = await req.json(); return json(await lookupOrder(String(b.ref || ""), String(b.phone || ""), u?.uid)); }
  catch { return fail("Could not look up the order."); }
}
