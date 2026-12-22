// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GithubAuthProvider, GoogleAuthProvider } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_KEY,
  authDomain: "cortexai-5e8fc.firebaseapp.com",
  projectId: "cortexai-5e8fc",
  storageBucket: "cortexai-5e8fc.firebasestorage.app",
  messagingSenderId: "719999342388",
  appId: "1:719999342388:web:0f749e5931fdd9a2b2b761",
  measurementId: "G-QSFZELL50R"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth=getAuth(app)
export const googleProvider =
  new GoogleAuthProvider();

export const githubProvider =
  new GithubAuthProvider();