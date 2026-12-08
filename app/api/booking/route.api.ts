import { fail, json, requestUser } from "@/lib/server/admin";
import { createBooking } from "@/lib/server/ops";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try { const u = await requestUser(req); return json(await createBooking(await req.json(), u?.uid)); }
  catch (e) { return fail(e instanceof Error ? e.message : "Could not save the booking."); }
}
