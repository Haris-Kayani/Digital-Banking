import type { ApiErrorResponse, AuthSessionResponse } from "@ubank/shared";
import { tokenStorage } from "./storage";

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (!refreshToken) return null;

    const res = await fetch(`${API_BASE_URL}/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      await tokenStorage.clearTokens();
      return null;
    }

    const data = (await res.json()) as AuthSessionResponse;
    await tokenStorage.setTokens(data.tokens.accessToken, data.tokens.refreshToken);
    return data.tokens.accessToken;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers = {}, auth = true } = options;

  const buildHeaders = async (overrideToken?: string): Promise<Record<string, string>> => {
    const result: Record<string, string> = {
      Accept: "application/json",
      ...headers,
    };
    if (body !== undefined) {
      result["Content-Type"] = "application/json";
    }
    if (auth) {
      const token = overrideToken ?? (await tokenStorage.getAccessToken());
      if (token) {
        result.Authorization = `Bearer ${token}`;
      }
    }
    return result;
  };

  let response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: await buildHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && auth) {
    const newAccessToken = await attemptTokenRefresh();
    if (newAccessToken) {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers: await buildHeaders(newAccessToken),
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const parsed = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const errPayload = parsed as ApiErrorResponse | null;
    throw new ApiClientError(
      response.status,
      errPayload?.error?.code ?? "REQUEST_FAILED",
      errPayload?.error?.message ?? "Request failed. Please try again.",
    );
  }

  return parsed as T;
}
