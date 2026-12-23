import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCscXhPmdiU3tHfqDif_pieaZrnRt06kl4",
  authDomain: "curso-pumitas-unam.firebaseapp.com",
  projectId: "curso-pumitas-unam",
  storageBucket: "curso-pumitas-unam.firebasestorage.app",
  messagingSenderId: "256800539178",
  appId: "1:256800539178:web:7be19d31f0b8dfa206b953",
  measurementId: "G-25HFN4BRDX"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);