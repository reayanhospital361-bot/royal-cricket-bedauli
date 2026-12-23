
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAnz49aedLVsC9sB3E20vXSVNMoWDG-szw",
    authDomain: "royal-cricket-bedauli-298c7.firebaseapp.com",
      projectId: "royal-cricket-bedauli-298c7",
        storageBucket: "royal-cricket-bedauli-298c7.firebasestorage.app",
          messagingSenderId: "265791423236",
            appId: "1:265791423236:web:1fd1139a5a7a5dc5af0651",
              measurementId: "G-L34C11HV43",
              };

              const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

              export const db = getFirestore(app);
              export const auth = getAuth(app);

              export default app;
              