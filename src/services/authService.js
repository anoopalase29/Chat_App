import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { requireFirebaseAuth } from './firebase';
import { createUserProfile } from './userService';

const authErrorMessages = {
  'auth/email-already-in-use': 'An account already exists with this email.',
  'auth/operation-not-allowed': 'Email and password sign-in is disabled. Enable it in Firebase Authentication settings.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/weak-password': 'Choose a stronger password.',
  'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
  'auth/network-request-failed': 'Network error. Check your connection and try again.',
  'auth/unauthorized-domain': 'This app domain is not authorized in Firebase Authentication settings.',
  'auth/invalid-api-key': 'The Firebase API key is invalid. Check your local Firebase configuration.',
  'auth/user-disabled': 'This account has been disabled. Contact support.',
};

function normalizeAuthError(error) {
  const normalized = new Error(authErrorMessages[error?.code] || error?.message || 'Authentication failed. Please try again.');
  normalized.code = error?.code || 'auth/unknown';
  return normalized;
}

export function mapFirebaseUser(firebaseUser) {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Chat App member',
    email: firebaseUser.email || '',
    photoURL: firebaseUser.photoURL || null,
  };
}

export async function signInWithEmail(email, password) {
  try {
    const auth = requireFirebaseAuth();
    const result = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    return mapFirebaseUser(result.user);
  } catch (error) {
    throw normalizeAuthError(error);
  }
}

export async function createAccount({ name, email, password }) {
  try {
    const auth = requireFirebaseAuth();
    const result = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    await updateProfile(result.user, { displayName: name.trim() });
    const user = mapFirebaseUser(result.user);
    try {
      await createUserProfile(user);
    } catch (profileError) {
      try {
        await deleteUser(result.user);
      } catch {
        const rollbackError = new Error('Your account was created, but its profile could not be saved. Try signing in again.');
        rollbackError.code = 'profile/create-failed';
        throw rollbackError;
      }
      const setupError = new Error('Could not save your profile. Check Firestore setup and security rules, then try again.');
      setupError.code = profileError?.code || 'profile/create-failed';
      throw setupError;
    }
    return user;
  } catch (error) {
    throw normalizeAuthError(error);
  }
}

export async function requestPasswordReset(email) {
  try {
    const auth = requireFirebaseAuth();
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  } catch (error) {
    throw normalizeAuthError(error);
  }
}

export async function signOutCurrentUser() {
  try {
    await signOut(requireFirebaseAuth());
  } catch (error) {
    throw normalizeAuthError(error);
  }
}
