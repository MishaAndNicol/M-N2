// One-time migration: upload diary entries to Firestore collection "memories".
// The JSON with the entries is kept OUT of this repository on purpose.
// Usage (from repo root, with the site's node_modules installed):
//   MIGRATE_EMAIL=you@example.com MIGRATE_PASSWORD=... \
//   NEXT_PUBLIC_FIREBASE_API_KEY=... NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=... \
//   NEXT_PUBLIC_FIREBASE_PROJECT_ID=... NEXT_PUBLIC_FIREBASE_APP_ID=... \
//   node scripts/migrate-memories.mjs /path/to/memories-migration.json
// Safe to re-run: documents are written by id, existing ones overwritten.
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const file = process.argv[2];
if (!file) { console.error("Pass the memories JSON path"); process.exit(1); }
const entries = JSON.parse(readFileSync(file, "utf8"));

const app = initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});
await signInWithEmailAndPassword(getAuth(app), process.env.MIGRATE_EMAIL, process.env.MIGRATE_PASSWORD);
const db = getFirestore(app);
for (const e of entries) {
  const { id, ...data } = e;
  await setDoc(doc(db, "memories", id), data);
  console.log("wrote", id);
}
console.log(`Done: ${entries.length} entries`);
process.exit(0);
