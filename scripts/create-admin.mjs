// Creates the FIRST admin account (run once).
// Usage: node --env-file=.env.local scripts/create-admin.mjs "Full Name" email@example.com "StrongPassword"
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password) {
  console.error('Usage: node --env-file=.env.local scripts/create-admin.mjs "Full Name" email password');
  process.exit(1);
}

initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  }),
});

const user = await getAuth().createUser({ email, password, displayName: name });
await getFirestore().doc(`users/${user.uid}`).set({
  name,
  phone: "",
  email,
  role: "admin",
  created_at: FieldValue.serverTimestamp(),
});
console.log(`Admin created: ${email} (uid ${user.uid})`);
