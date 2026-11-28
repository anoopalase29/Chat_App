import React, { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

function unavailableAction() {
  return Promise.reject(new Error('Firebase authentication is not configured yet.'));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading] = useState(false);
  const value = useMemo(() => ({
    user,
    loading,
    setUser,
    signIn: unavailableAction,
    createAccount: unavailableAction,
    sendPasswordReset: unavailableAction,
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
