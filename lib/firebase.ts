"use client";
/** Firebase web app (Auth, Firestore, Storage). The web config is public by design; security is enforced by firestore.rules / storage.rules. */
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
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
