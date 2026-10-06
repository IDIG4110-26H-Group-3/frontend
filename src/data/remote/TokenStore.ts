/**
 * Holds the auth token. Kept in sessionStorage so it survives a page
 * reload but not closing the browser tab (safer for a security system).
 */
const KEY = "smarthouse.token";

export class TokenStore {
  private token: string | null = null;
  private onUnauthorized = new Set<() => void>();

  constructor(private readonly storage: Storage | null = safeSessionStorage()) {
    this.token = this.storage?.getItem(KEY) ?? null;
  }

  get(): string | null {
    return this.token;
  }

  set(token: string): void {
    this.token = token;
    this.storage?.setItem(KEY, token);
  }

  clear(): void {
    this.token = null;
    this.storage?.removeItem(KEY);
  }

  /** Called by HttpClient when the backend answers 401. */
  notifyUnauthorized(): void {
    this.clear();
    this.onUnauthorized.forEach((listener) => listener());
  }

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
