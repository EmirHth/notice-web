import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, ensureCsrf, API_BASE } from "../api/client";
import type { AppUser } from "../types";

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AppUser>;
  register: (email: string, password: string) => Promise<AppUser>;
  logout: () => Promise<void>;
  loginWithGoogle: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      await ensureCsrf();
      try {
        const { data } = await api.get<AppUser>("/api/auth/me");
        setUser(data);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (email: string, password: string): Promise<AppUser> => {
    await ensureCsrf();
    const { data } = await api.post<AppUser>("/api/auth/login", { email, password });
    setUser(data);
    return data;
  };

  const register = async (email: string, password: string): Promise<AppUser> => {
    await ensureCsrf();
    // The register endpoint only creates the account (no session); log in right
    // after so the JSESSIONID cookie is established and the user lands signed in.
    await api.post("/api/auth/register", { email, password });
    const { data } = await api.post<AppUser>("/api/auth/login", { email, password });
    setUser(data);
    return data;
  };

  const logout = async () => {
    await api.post("/api/auth/logout");
    setUser(null);
  };

  const loginWithGoogle = () => {
    window.location.href = `${API_BASE}/oauth2/authorization/google`;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, loginWithGoogle }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
