import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

// Public Firebase web config for project `pawdaily2`. Not a secret: it's client config,
// restricted by Firebase Auth authorized-domains + Firestore/Storage security rules.
const firebaseConfig = {
  apiKey: "AIzaSyB05d6yvQl0Ma3yYstIml7UcS3NP9Il2So",
  authDomain: "pawdaily2.firebaseapp.com",
  projectId: "pawdaily2",
  storageBucket: "pawdaily2.firebasestorage.app",
  messagingSenderId: "621830450438",
  appId: "1:621830450438:web:8bb49554d18166aeb58287",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
// Cloud Functions live in us-central1 (matches the deployed admin/redeem callables).
export const functions = getFunctions(app, "us-central1");
export { app };
