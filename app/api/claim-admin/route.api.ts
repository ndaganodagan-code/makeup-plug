import { adb, fail, json, requestUser } from "@/lib/server/admin";
export const runtime = "nodejs";
/**
 * First-time setup: the FIRST person to sign in at /admin and press "Make me the owner"
 * becomes admin. As soon as one admin exists this route refuses everyone for good;
 * more admins are added in Firebase (users/{uid}.role = "admin").
 */
export async function POST(req: Request) {
  const u = await requestUser(req);
  if (!u) return fail("Please sign in first.", 401);
  const db = adb();
  try {
    await db.runTransaction(async (tx) => {
      const existing = await tx.get(db.collection("users").where("role", "==", "admin").limit(1));
      if (!existing.empty) throw new Error("This shop already has an owner. Ask them to give you admin access.");
      tx.set(db.collection("users").doc(u.uid), { role: "admin", email: u.email || "", becameOwnerAt: new Date().toISOString() }, { merge: true });
    });
    return json({ ok: true });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not complete setup.", 403);
  }
}
