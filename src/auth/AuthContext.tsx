import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { logoutUser, type MobileAuthResponse } from "@/api/auth";
import { getCurrentUser } from "@/api/users";
import type { User } from "@/types/user";
import {
  clearTokens,
  hydrateTokensFromStorage,
  isSessionRejected,
  setTokens,
  setUnauthorizedHandler,
} from "@/api/client";

type AuthStatus = "bootstrapping" | "authenticated" | "unauthenticated";

type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  sessionExpired: boolean;
  login: (response: MobileAuthResponse) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const ME_QUERY_KEY = ["me"] as const;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [bootstrapped, setBootstrapped] = useState(false);
  const [hasStoredSession, setHasStoredSession] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    let active = true;
    void hydrateTokensFromStorage().then((tokens) => {
      if (!active) return;
      setHasStoredSession(tokens != null);
      setBootstrapped(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((reason) => {
      if (reason === "expired") {
        setSessionExpired(true);
        setHasStoredSession(false);
        queryClient.setQueryData(ME_QUERY_KEY, null);
      }
    });
    return () => setUnauthorizedHandler(null);
  }, [queryClient]);

  const meQuery = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: getCurrentUser,
    enabled: bootstrapped && hasStoredSession,
    retry: (failureCount, error) => !isSessionRejected(error) && failureCount < 4,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
  });

  const login = useCallback(
    async (response: MobileAuthResponse) => {
      setSessionExpired(false);
      await setTokens({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
      setHasStoredSession(true);
      queryClient.setQueryData(ME_QUERY_KEY, response.user);
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
    } finally {
      await clearTokens();
      setHasStoredSession(false);
      queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
    }
  }, [queryClient]);

  const status: AuthStatus = !bootstrapped
    ? "bootstrapping"
    : !hasStoredSession
      ? "unauthenticated"
      : meQuery.isPending
        ? "bootstrapping"
        : meQuery.data
          ? "authenticated"
          : "unauthenticated";

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: meQuery.data ?? null,
      sessionExpired,
      login,
      logout,
    }),
    [status, meQuery.data, sessionExpired, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
