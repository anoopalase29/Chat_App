import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebase';
import {
  createAccount,
  mapFirebaseUser,
  requestPasswordReset,
  signInWithEmail,
  signOutCurrentUser,
} from '../services/authService';
import { ensureUserProfile, getUserProfile } from '../services/userService';
import { clearPresence } from '../services/chatService';
import { disableMessageNotifications } from '../services/notificationService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        if (!firebaseUser) {
          setUser(null);
          setLoading(false);
          return;
        }
        const mappedUser = mapFirebaseUser(firebaseUser);
        ensureUserProfile(mappedUser)
          .then(() => getUserProfile(mappedUser.uid))
          .then((profile) => {
            if (active) {
              setUser(profile ? { ...mappedUser, name: profile.name || mappedUser.name, photoURL: profile.photoURL || null } : mappedUser);
            }
          })
          .catch(() => {
            if (active) setUser(mappedUser);
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      },
      () => {
        if (active) {
          setUser(null);
          setLoading(false);
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    signIn: async (email, password) => {
      const nextUser = await signInWithEmail(email, password);
      setUser(nextUser);
      return nextUser;
    },
    createAccount: async (account) => {
      const nextUser = await createAccount(account);
      setUser(nextUser);
      return nextUser;
    },
    sendPasswordReset: requestPasswordReset,
    refreshUser: async () => {
      const mappedUser = mapFirebaseUser(auth?.currentUser);
      if (!mappedUser) {
        setUser(null);
        return;
      }
      try {
        const profile = await getUserProfile(mappedUser.uid);
        setUser(profile ? { ...mappedUser, name: profile.name || mappedUser.name, photoURL: profile.photoURL || null } : mappedUser);
      } catch {
        setUser(mappedUser);
      }
    },
    signOut: async () => {
      if (user?.uid) {
        await Promise.all([
          disableMessageNotifications(user.uid).catch(() => {}),
          clearPresence(user.uid).catch(() => {}),
        ]);
      }
      await signOutCurrentUser();
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
