/**
 * Server-only Firebase Admin (runs in Vercel API routes, never in the browser).
 * On Firebase App Hosting it uses the built-in Google credentials. On Vercel it needs
 * FIREBASE_SERVICE_ACCOUNT = the whole service-account JSON (Firebase console →
 * Project settings → Service accounts → Generate new private key), pasted into Vercel env vars.
 */
import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";
import { getFirestore } from "firebase-admin/firestore";

let app: App | null = null;
function adminApp(): App {
  if (app) return app;
  if (getApps()[0]) return (app = getApps()[0]!);
  if (process.env.FIRESTORE_EMULATOR_HOST) return (app = initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID }));
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  // On Firebase App Hosting (Google Cloud) the server already has credentials: no key needed.
  if (!raw) return (app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "makeup-plug-256" }));
  const sa = JSON.parse(raw);
  const want = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "makeup-plug-256";
  if (sa.project_id && sa.project_id !== want)
    throw new Error(`The server key is for Firebase project "${sa.project_id}", but the site uses "${want}". Generate a new key in the ${want} project and replace FIREBASE_SERVICE_ACCOUNT.`);
  if (sa.private_key) sa.private_key = String(sa.private_key).replace(/\\n/g, "\n");
  return (app = initializeApp({ credential: cert(sa) }));
}
export const adb = () => getFirestore(adminApp());

// Firebase ID tokens are checked with Google's public keys directly (jose), instead of
// firebase-admin/auth, whose dependency chain fails to load on Netlify's function runtime.
const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "makeup-plug-256";
let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
async function verifyIdToken(token: string): Promise<{ uid: string; email?: string }> {
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST) {
    const d = decodeJwt(token); // emulator tokens are unsigned
    if (!d.sub) throw new Error("bad token");
    return { uid: d.sub, email: d.email as string | undefined };
  }
  jwks ??= createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
  const { payload } = await jwtVerify(token, jwks, {
    issuer: `https://securetoken.google.com/${PROJECT_ID}`,
    audience: PROJECT_ID,
    algorithms: ["RS256"],
  });
  if (!payload.sub) throw new Error("bad token");
  return { uid: payload.sub, email: payload.email as string | undefined };
}

/** Signed-in user from the "Authorization: Bearer <Firebase ID token>" header, or null. */
export async function requestUser(req: Request): Promise<{ uid: string; email?: string } | null> {
  const h = req.headers.get("authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token) return null;
  try {
    const d = await verifyIdToken(token);
    return { uid: d.uid, email: d.email };
  } catch {
    return null;
  }
}
export async function isAdmin(uid: string) {
  const s = await adb().collection("users").doc(uid).get();
  return s.exists && s.get("role") === "admin";
}

export function makeRef(prefix: string) {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rnd = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${ymd}-${rnd}`;
}
export const json = (data: unknown, status = 200) => Response.json(data, { status });
export const fail = (message: string, status = 400) => Response.json({ error: message }, { status });
export const clean = (s: unknown, max = 500) => String(s ?? "").trim().slice(0, max);
export const digits = (s: unknown) => String(s ?? "").replace(/\D/g, "");
