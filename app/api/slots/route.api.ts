import { json } from "@/lib/server/admin";
import { takenSlots } from "@/lib/server/ops";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date") || "";
  try { return json(await takenSlots(date)); } catch { return json([]); }
}
