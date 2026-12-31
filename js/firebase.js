
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";

import {
    getAuth,
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

import {
    getDatabase
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyBRK6VGNdje4ZdLnwbJVoTI3xSnxNelXj8",
    authDomain: "biriisu.firebaseapp.com",
    databaseURL: "https://biriisu-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "biriisu",
    storageBucket: "biriisu.firebasestorage.app",
    messagingSenderId: "98132823577",
    appId: "1:98132823577:web:6b9698b0e27d6283772488"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getDatabase(app);

export async function login() {
    const result = await signInAnonymously(auth);
    return result.user;
}
