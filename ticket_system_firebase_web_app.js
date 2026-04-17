// FULL STACK: Firebase Ticket System (Frontend + Backend)
// Stack: React + Firebase (Auth, Firestore, Storage) + Cloud Functions

// ==========================
// 1. FIREBASE CONFIG
// ==========================

// firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "YOUR_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_PROJECT.appspot.com",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// ==========================
// 2. DATA MODEL (Firestore)
// ==========================

/*
collections:

users/{userId}
  - email
  - role

tickets/{ticketId}
  - title
  - description
  - status (open, in_progress, resolved, closed)
  - assignedTo
  - createdBy
  - createdAt

messages/{messageId}
  - ticketId
  - text
  - senderId
  - createdAt
  - attachments: [url]
*/

// ==========================
// 3. CREATE TICKET
// ==========================

import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export async function createTicket(data) {
  return await addDoc(collection(db, "tickets"), {
    ...data,
    status: "open",
    createdAt: serverTimestamp(),
  });
}

// ==========================
// 4. LIST TICKETS (REALTIME)
// ==========================

import { onSnapshot, query, collection } from "firebase/firestore";

export function subscribeTickets(callback) {
  const q = query(collection(db, "tickets"));
  return onSnapshot(q, (snapshot) => {
    const tickets = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    callback(tickets);
  });
}

// ==========================
// 5. ADD MESSAGE
// ==========================

import { addDoc } from "firebase/firestore";

export async function sendMessage(ticketId, text, attachments = []) {
  return await addDoc(collection(db, "messages"), {
    ticketId,
    text,
    attachments,
    createdAt: serverTimestamp(),
  });
}

// ==========================
// 6. FILE UPLOAD
// ==========================

import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export async function uploadFile(file) {
  const storageRef = ref(storage, `attachments/${file.name}`);
  await uploadBytes(storageRef, file);
  return await getDownloadURL(storageRef);
}

// ==========================
// 7. SIMPLE UI (React)
// ==========================

import React, { useEffect, useState } from "react";

export default function App() {
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    const unsub = subscribeTickets(setTickets);
    return () => unsub();
  }, []);

  return (
    <div>
      <h1>Tickets</h1>
      {tickets.map(t => (
        <div key={t.id}>
          <h3>{t.title}</h3>
          <p>Status: {t.status}</p>
        </div>
      ))}
    </div>
  );
}

// ==========================
// 8. CLOUD FUNCTIONS
// ==========================

// functions/index.js
const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();

// Notify on new message
exports.onNewMessage = functions.firestore
  .document("messages/{id}")
  .onCreate(async (snap, context) => {
    const message = snap.data();
    console.log("New message:", message.text);
  });

// Auto assign ticket
exports.onTicketCreate = functions.firestore
  .document("tickets/{id}")
  .onCreate(async (snap) => {
    const ticketRef = snap.ref;
    await ticketRef.update({ assignedTo: "default_team" });
  });

// ==========================
// 9. AUTH (EMAIL LOGIN)
// ==========================

import { signInWithEmailAndPassword } from "firebase/auth";

export function login(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}

// This is a working base system:
// - realtime tickets
// - chat messages
// - file upload
// - serverless backend
