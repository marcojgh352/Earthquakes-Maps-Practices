import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYSjlnDjTWIFijmRtGWXqCF0nNN4HZmdc",
  authDomain: "fir-web-34009.firebaseapp.com",
  projectId: "fir-web-34009",
  storageBucket: "fir-web-34009.firebasestorage.app",
  messagingSenderId: "431564335215",
  appId: "1:431564335215:web:83fd507d8db28bcf5b059a",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
