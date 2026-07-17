import { createContext, useContext, useEffect, useState } from "react";

const AuthCtx = createContext(null);
const KEY = "syncspace.auth";

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
  });

  useEffect(() => {
    if (state) localStorage.setItem(KEY, JSON.stringify(state));
    else localStorage.removeItem(KEY);
  }, [state]);

  const value = {
    user: state?.user ?? null,
    token: state?.token ?? null,
    login: (token, user) => setState({ token, user }),
    logout: () => setState(null),
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
