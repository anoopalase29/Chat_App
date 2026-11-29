import AsyncStorage from '@react-native-async-storage/async-storage';
import { decode } from 'base-64';
import { Platform } from 'react-native';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';

if (typeof global.atob === 'undefined') global.atob = decode;
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};

const requiredConfigKeys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
export const isFirebaseConfigured = requiredConfigKeys.every((key) => Boolean(firebaseConfig[key]));
export const missingFirebaseConfig = requiredConfigKeys
  .filter((key) => !firebaseConfig[key])
  .map((key) => `EXPO_PUBLIC_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`);

let firebaseApp = null;
let auth = null;

if (isFirebaseConfigured) {
  firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

  if (Platform.OS === 'web') {
    try {
      auth = getAuth(firebaseApp);
    } catch {
      auth = initializeAuth(firebaseApp);
    }
  } else {
    try {
      auth = initializeAuth(firebaseApp, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } catch (error) {
      if (error?.code === 'auth/already-initialized') {
        auth = getAuth(firebaseApp);
      } else {
        throw error;
      }
    }
  }
}

const db = firebaseApp ? getFirestore(firebaseApp) : null;
const storage = firebaseApp ? getStorage(firebaseApp) : null;

export { auth, db, firebaseApp, storage };

export function requireFirebaseAuth() {
  if (!isFirebaseConfigured || !auth) {
    const missing = missingFirebaseConfig.length ? ` Missing: ${missingFirebaseConfig.join(', ')}.` : '';
    const error = new Error(`Firebase is not configured. Add the values from .env.example to your local .env file.${missing}`);
    error.code = 'app/firebase-not-configured';
    throw error;
  }
  return auth;
}
