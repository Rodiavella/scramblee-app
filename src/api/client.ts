import { Platform } from "react-native";
import {
  clearStoredTokens,
  readStoredTokens,
  writeStoredTokens,
  type SessionTokens,
} from "@/auth/tokenStorage";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "";
const MOBILE_CLIENT_HEADER = "x-scramblee-client";
const MOBILE_CLIENT_HEADER_VALUE = "mobile";
const USES_COOKIE_SESSION = Platform.OS === "web";
const WEB_SESSION_MARKER_KEY = "scramblee_web_session";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type NestErrorBody = {
  message?: string | string[];
  error?: string;
};

type UnauthorizedReason = "expired";
type UnauthorizedHandler = (reason: UnauthorizedReason) => void;

let currentTokens: SessionTokens | null = null;
let unauthorizedHandler: UnauthorizedHandler | null = null;
let refreshPromise: Promise<void> | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export async function hydrateSession(): Promise<boolean> {
  if (USES_COOKIE_SESSION) {
    return localStorage.getItem(WEB_SESSION_MARKER_KEY) != null;
  }
  currentTokens = await readStoredTokens();
  return currentTokens != null;
}

export async function startSession(tokens: Partial<SessionTokens>): Promise<void> {
  if (USES_COOKIE_SESSION) {
    localStorage.setItem(WEB_SESSION_MARKER_KEY, "1");
    return;
  }
  if (!tokens.accessToken || !tokens.refreshToken) {
    throw new ApiError("Session tokens are missing.", 500);
  }
  await setTokens({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
}

export async function clearSession(): Promise<void> {
  if (USES_COOKIE_SESSION) {
    localStorage.removeItem(WEB_SESSION_MARKER_KEY);
    return;
  }
  await clearTokens();
}

export function getAccessToken(): string | null {
  return currentTokens?.accessToken ?? null;
}

export function getRefreshToken(): string | null {
  return currentTokens?.refreshToken ?? null;
}

async function setTokens(tokens: SessionTokens): Promise<void> {
  currentTokens = tokens;
  await writeStoredTokens(tokens);
}

async function clearTokens(): Promise<void> {
  currentTokens = null;
  await clearStoredTokens();
}

async function performCookieRefresh(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({}),
  });
  const body = (await response.json().catch(() => null)) as { ok?: boolean } | null;
  if (!response.ok || body?.ok !== true) {
    throw new ApiError("Session refresh failed.", response.ok ? 401 : response.status);
  }
}

async function performRefresh(): Promise<void> {
  if (USES_COOKIE_SESSION) {
    await performCookieRefresh();
    return;
  }

  const refreshToken = currentTokens?.refreshToken;
  if (!refreshToken) {
    throw new ApiError("No session to refresh.", 401);
  }

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      [MOBILE_CLIENT_HEADER]: MOBILE_CLIENT_HEADER_VALUE,
    },
    body: JSON.stringify({ refreshToken }),
  });
  const body = (await response.json().catch(() => null)) as
    | (SessionTokens & { ok?: boolean })
    | null;

  if (!response.ok || !body?.accessToken || !body?.refreshToken) {
    throw new ApiError("Session refresh failed.", response.status);
  }

  const tokens: SessionTokens = {
    accessToken: body.accessToken,
    refreshToken: body.refreshToken,
  };
  await setTokens(tokens);
}

export function isSessionRejected(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

function attemptRefresh(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  isRetry = false,
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (!USES_COOKIE_SESSION) {
    headers[MOBILE_CLIENT_HEADER] = MOBILE_CLIENT_HEADER_VALUE;
    const accessToken = getAccessToken();
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: USES_COOKIE_SESSION ? "include" : options.credentials,
  });

  if (response.status === 401 && !isRetry && !path.startsWith("/auth/")) {
    try {
      await attemptRefresh();
    } catch (refreshError) {
      if (isSessionRejected(refreshError)) {
        await clearSession();
        unauthorizedHandler?.("expired");
      }
      throw refreshError;
    }
    return request<T>(path, options, true);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const errorBody = body as NestErrorBody | null;
    const message = Array.isArray(errorBody?.message)
      ? errorBody.message.join(", ")
      : (errorBody?.message ?? "An unexpected error occurred.");
    throw new ApiError(message, response.status);
  }

  return body as T;
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, {
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    }),
  patch: <T>(path: string, data?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: data ? JSON.stringify(data) : undefined,
    }),
  put: <T>(path: string, data?: unknown) =>
    request<T>(path, {
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
