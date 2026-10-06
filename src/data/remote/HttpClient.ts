import { AppError } from "@/util/Result";
import type { ConnectionManager } from "./ConnectionManager";
import type { TokenStore } from "./TokenStore";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * Thin wrapper around fetch – the React counterpart of IHost's RetrofitClient.
 * Adds the base URL from ConnectionManager, the auth header, a timeout,
 * and turns failures into AppError.
 */
export class HttpClient {
  constructor(
    private readonly connection: ConnectionManager,
    private readonly tokens: TokenStore,
    private readonly timeoutMs: number,
  ) {}

  get<T>(path: string): Promise<T> {
    return this.request<T>("GET", path);
  }
  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, body);
  }
  put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PUT", path, body);
  }
  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PATCH", path, body);
  }
  delete<T = void>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }

  private async request<T>(method: Method, path: string, body?: unknown): Promise<T> {
    let baseUrl = this.connection.baseUrl;
    if (!baseUrl) {
      baseUrl = (await this.connection.resolve()).baseUrl;
    }
    if (!baseUrl) {
      throw new AppError("NETWORK", "No backend is reachable (local or cloud).");
    }

    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const token = this.tokens.get();
    if (token) headers.Authorization = `Bearer ${token}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let response: Response;
    try {
      response = await fetch(baseUrl + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (cause) {
      // Network error or timeout: the active backend may have gone away
      // (e.g. user left home). Ask ConnectionManager to re-evaluate.
      this.connection.reportNetworkFailure();
      throw new AppError("NETWORK", cause instanceof Error ? cause.message : "Network error");
    } finally {
      clearTimeout(timeout);
    }

    if (response.status === 401) {
      this.tokens.notifyUnauthorized();
      throw new AppError("UNAUTHORIZED", "Unauthorized", 401);
    }
    if (!response.ok) {
      const message = await readErrorMessage(response);
      const kind = response.status === 404 ? "NOT_FOUND" : response.status === 400 || response.status === 422 ? "VALIDATION" : "SERVER";
      throw new AppError(kind, message, response.status);
    }
    if (response.status === 204) return undefined as T;

    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string };
    return data.message ?? `Request failed with status ${response.status}`;
  } catch {
    return `Request failed with status ${response.status}`;
  }
}
