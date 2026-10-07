const KEY = "smarthouse.token";

/**
 * Holds the auth token. Kept in sessionStorage so it survives a page
 * reload but not closing the browser tab (safer for a security system).
 */
export class TokenStore {
  private token: string | null = null;
  private onUnauthorized = new Set<() => void>();

  /**
   * Loads a token saved earlier in this tab, if there is one.
   *
   * @param storage - Where the token is saved. Defaults to `sessionStorage`;
   * `null` keeps it in memory only (used in tests, or when storage is blocked).
   */
  constructor(private readonly storage: Storage | null = safeSessionStorage()) {
    this.token = this.storage?.getItem(KEY) ?? null;
  }

  /**
   * @returns The current bearer token, or `null` when signed out.
   */
  get(): string | null {
    return this.token;
  }

  /**
   * Saves a new token in memory and in storage.
   *
   * @param token - Token from `POST /auth/login`.
   */
  set(token: string): void {
    this.token = token;
    this.storage?.setItem(KEY, token);
  }

  /** Removes the token from memory and storage. Doesn't notify listeners. */
  clear(): void {
    this.token = null;
    this.storage?.removeItem(KEY);
  }

  /**
   * Clears the token and notifies every unauthorized listener.
   * Called by `HttpClient` when the backend answers 401.
   */
  notifyUnauthorized(): void {
    this.clear();
    this.onUnauthorized.forEach((listener) => listener());
  }

  /**
   * Registers a callback for when the session expires (any 401 response).
   *
   * @param listener - Called after the token has been cleared.
   * @returns A function that removes the listener.
   */
  addUnauthorizedListener(listener: () => void): () => void {
    this.onUnauthorized.add(listener);
    return () => this.onUnauthorized.delete(listener);
  }
}

function safeSessionStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}
