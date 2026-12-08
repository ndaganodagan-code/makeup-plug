import { fail, json, requestUser } from "@/lib/server/admin";
import { placeOrder } from "@/lib/server/ops";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try { const u = await requestUser(req); return json(await placeOrder(await req.json(), u?.uid)); }
  catch (e) { return fail(e instanceof Error ? e.message : "Could not place the order."); }
}
