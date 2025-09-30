import { getApps, getApp, initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const app = getApps().length
  ? getApp()
  : initializeApp({
      credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY!)),
      databaseURL: process.env.FIREBASE_DATABASE_URL, // optional
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET, // optional
    });

export const adminDb = getFirestore(app);
