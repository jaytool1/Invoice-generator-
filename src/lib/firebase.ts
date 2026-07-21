/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  updatePassword,
  onAuthStateChanged,
  User as FirebaseUser
} from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot,
  getDocs,
  addDoc,
  Timestamp,
  writeBatch
} from "firebase/firestore";
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";

// Load configuration from firebase-applet-config.json or use hardcoded fallback
const firebaseConfig = {
  apiKey: "AIzaSyBjOpHC6ywzQ_BTWXNhqpMIc5K2bU9AQdg",
  authDomain: "gen-lang-client-0658677015.firebaseapp.com",
  projectId: "gen-lang-client-0658677015",
  storageBucket: "gen-lang-client-0658677015.firebasestorage.app",
  messagingSenderId: "1081213381575",
  appId: "1:1081213381575:web:0cf2669a9c7bc5a22107e2"
};

// Initialize App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  updatePassword,
  onAuthStateChanged,
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot,
  getDocs,
  addDoc,
  Timestamp,
  writeBatch
};
export type { FirebaseUser };
