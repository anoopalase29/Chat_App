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

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        setUser(mapFirebaseUser(firebaseUser));
        setLoading(false);
      },
      () => {
        setUser(null);
        setLoading(false);
      },
    );

    return unsubscribe;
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
    refreshUser: () => setUser(mapFirebaseUser(auth?.currentUser)),
    signOut: async () => {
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
