import { AppError } from "@/util/Result";
import type { ConnectionManager } from "./ConnectionManager";
import type { TokenStore } from "./TokenStore";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * Thin wrapper around fetch – the React counterpart of IHost's RetrofitClient.
 * Adds the base URL from ConnectionManager, the auth header, a timeout,
 * and turns failures into AppError.
 *
 * @remarks
 * Every method below can reject with an {@link AppError}:
 *
 * - `NETWORK` – no backend reachable, network failure or timeout
 * - `UNAUTHORIZED` – 401; the token is cleared and session listeners are notified
 * - `NOT_FOUND` – 404
 * - `VALIDATION` – 400 or 422, with the backend's `message` text
 * - `SERVER` – any other non-2xx status
 */
export class HttpClient {
  /**
   * @param connection - Supplies the active base URL (local or cloud).
   * @param tokens - Supplies the bearer token for the `Authorization` header.
   * @param timeoutMs - How long to wait before a request is aborted.
   */
  constructor(
    private readonly connection: ConnectionManager,
    private readonly tokens: TokenStore,
    private readonly timeoutMs: number,
  ) {}

  /**
   * Sends a `GET` request.
   *
   * @typeParam T - Expected shape of the JSON response.
   * @param path - Path relative to the base URL, e.g. `/devices`.
   * @returns The parsed JSON body, or `undefined` for an empty or 204 response.
   * @throws {@link AppError} when the request fails (see the class remarks).
   */
  get<T>(path: string): Promise<T> {
    return this.request<T>("GET", path);
  }

  /**
   * Sends a `POST` request.
   *
   * @typeParam T - Expected shape of the JSON response.
   * @param path - Path relative to the base URL.
   * @param body - Sent as JSON. Leave out to send no body.
   * @returns The parsed JSON body, or `undefined` for an empty or 204 response.
   * @throws {@link AppError} when the request fails (see the class remarks).
   */
  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, body);
  }

  /**
   * Sends a `PUT` request.
   *
   * @typeParam T - Expected shape of the JSON response.
   * @param path - Path relative to the base URL.
   * @param body - Sent as JSON. Leave out to send no body.
   * @returns The parsed JSON body, or `undefined` for an empty or 204 response.
   * @throws {@link AppError} when the request fails (see the class remarks).
   */
  put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PUT", path, body);
  }

  /**
   * Sends a `PATCH` request.
   *
   * @typeParam T - Expected shape of the JSON response.
   * @param path - Path relative to the base URL.
   * @param body - Sent as JSON. Leave out to send no body.
   * @returns The parsed JSON body, or `undefined` for an empty or 204 response.
   * @throws {@link AppError} when the request fails (see the class remarks).
   */
  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PATCH", path, body);
  }

  /**
   * Sends a `DELETE` request.
   *
   * @typeParam T - Expected shape of the JSON response. Defaults to `void`.
   * @param path - Path relative to the base URL.
   * @returns The parsed JSON body, or `undefined` for an empty or 204 response.
   * @throws {@link AppError} when the request fails (see the class remarks).
   */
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
