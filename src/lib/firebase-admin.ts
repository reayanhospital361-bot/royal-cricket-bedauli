import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getMessaging, type Messaging } from "firebase-admin/messaging";

export function getAdminApp() {
  const existing = getApps()[0];
  if (existing) return existing;

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY is not configured");

  const serviceAccount = JSON.parse(raw);
  return initializeApp({
    credential: cert(serviceAccount),
  });
}

function getAdminDb() {
  return getFirestore(getAdminApp());
}

function getAdminMessaging() {
  return getMessaging(getAdminApp());
}

export const adminDb = new Proxy({} as Firestore, {
  get(_target, property) {
    const db = getAdminDb();
    const value = (db as any)[property];
    return typeof value === "function" ? value.bind(db) : value;
  },
});

export const adminMessaging = new Proxy({} as Messaging, {
  get(_target, property) {
    const messaging = getAdminMessaging();
    const value = (messaging as any)[property];
    return typeof value === "function" ? value.bind(messaging) : value;
  },
});
