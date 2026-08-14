import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createAdmin, fetchMe, fetchSetupStatus, login as loginRequest, logout as logoutRequest, type User } from "./api";

type AuthState = {
  loading: boolean;
  needsSetup: boolean;
  user: User | null;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  setupAdmin: (input: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const setup = await fetchSetupStatus();
        setNeedsSetup(setup.needsSetup);
        if (!setup.needsSetup) {
          try {
            const me = await fetchMe();
            setUser(me.user);
          } catch {
            setUser(null);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to reach Frappe-Connect");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      loading,
      needsSetup,
      user,
      error,
      login: async (email, password) => {
        const result = await loginRequest({ email, password });
        setUser(result.user);
        setNeedsSetup(false);
        setError(null);
      },
      setupAdmin: async (input) => {
        const result = await createAdmin(input);
        setUser(result.user);
        setNeedsSetup(false);
        setError(null);
      },
      logout: async () => {
        await logoutRequest();
        setUser(null);
      },
    }),
    [loading, needsSetup, user, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
