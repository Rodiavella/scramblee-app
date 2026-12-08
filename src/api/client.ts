import {
  clearStoredTokens,
  readStoredTokens,
  writeStoredTokens,
  type SessionTokens,
} from "@/auth/tokenStorage";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "";
const MOBILE_CLIENT_HEADER = "x-scramblee-client";
const MOBILE_CLIENT_HEADER_VALUE = "mobile";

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
let refreshPromise: Promise<SessionTokens> | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export async function hydrateTokensFromStorage(): Promise<SessionTokens | null> {
  currentTokens = await readStoredTokens();
  return currentTokens;
}

export function getAccessToken(): string | null {
  return currentTokens?.accessToken ?? null;
}

export function getRefreshToken(): string | null {
  return currentTokens?.refreshToken ?? null;
}

export async function setTokens(tokens: SessionTokens): Promise<void> {
  currentTokens = tokens;
  await writeStoredTokens(tokens);
}

export async function clearTokens(): Promise<void> {
  currentTokens = null;
  await clearStoredTokens();
}

async function performRefresh(): Promise<SessionTokens> {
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
  return tokens;
}

export function isSessionRejected(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

function attemptRefresh(): Promise<SessionTokens> {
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
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    [MOBILE_CLIENT_HEADER]: MOBILE_CLIENT_HEADER_VALUE,
  };
  const accessToken = getAccessToken();
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetch(url, { ...options, headers });

  if (response.status === 401 && !isRetry && !path.startsWith("/auth/")) {
    try {
      await attemptRefresh();
    } catch (refreshError) {
      if (isSessionRejected(refreshError)) {
        await clearTokens();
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
