import React, { createContext, useContext, useMemo, useState } from "react";
import { clearAuth, getUser, setAuth } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getUser());

  const value = useMemo(() => ({
    user,
    isAuthed: !!user,
    login: (token, u) => { setAuth(token, u); setUser(u); },
    logout: () => { clearAuth(); setUser(null); },
    refreshUser: () => setUser(getUser()),
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
