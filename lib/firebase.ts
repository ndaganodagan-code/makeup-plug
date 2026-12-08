"use client";
/** Firebase web app (Auth, Firestore, Storage). The web config is public by design; security is enforced by firestore.rules / storage.rules. */
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";

// The Makeup Plug 256's Firebase project (public web config). Env vars override it.
// Static preview builds (STATIC_EXPORT / FILE_MODE) stay in preview mode, so the double-click copy never touches live data.
const PREVIEW = process.env.NEXT_PUBLIC_FILE_MODE === "1" || process.env.NEXT_PUBLIC_PREVIEW === "1";
const env = (v: string | undefined, d: string) => (PREVIEW ? v || "" : v || d);
export const firebaseConfig = {
  apiKey: env(process.env.NEXT_PUBLIC_FIREBASE_API_KEY, "AIzaSyBnyIUUOVEd2wdGjIs6QyuztsaGBgpRP2g"),
  authDomain: env(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, "makeup-plug-256.firebaseapp.com"),
  projectId: env(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, "makeup-plug-256"),
  storageBucket: env(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, "makeup-plug-256.firebasestorage.app"),
  messagingSenderId: env(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID, "407845017245"),
  appId: env(process.env.NEXT_PUBLIC_FIREBASE_APP_ID, "1:407845017245:web:c9424b24c2d80f8e292674"),
};
export const firebaseConfigured = !!(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

// Local testing only: NEXT_PUBLIC_FIREBASE_EMULATOR=1 talks to the Firebase emulators on this computer.
const EMU = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
let app: FirebaseApp | null = null;
function fbApp() {
  if (!app) {
    app = getApps()[0] || initializeApp(firebaseConfig);
    if (EMU) {
      connectAuthEmulator(getAuth(app), "http://127.0.0.1:9099", { disableWarnings: true });
      connectFirestoreEmulator(getFirestore(app), "127.0.0.1", 8080);
      connectStorageEmulator(getStorage(app), "127.0.0.1", 9199);
    }
  }
  return app;
}
export const fbAuth = (): Auth => getAuth(fbApp());
export const fdb = (): Firestore => getFirestore(fbApp());
export const fstorage = (): FirebaseStorage => getStorage(fbApp());
