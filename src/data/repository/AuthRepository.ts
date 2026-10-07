import type { User } from "../model/domain/User";
import { toUser } from "../model/dto/UserDto";
import type { AuthApi } from "../remote/api/AuthApi";
import type { TokenStore } from "../remote/TokenStore";
import { runCatching, type Result } from "@/util/Result";

/**
 * Handles sign-in/out and keeps the token in TokenStore.
 *
 * @remarks
 * Methods that return a `Result` never reject. Failures come back as
 * `{ ok: false, error }` with an `AppError`.
 */
export class AuthRepository {
  /**
   * @param api - Backend calls for auth (HTTP or mock).
   * @param tokens - Where the token is kept.
   */
  constructor(
    private readonly api: AuthApi,
    private readonly tokens: TokenStore,
  ) {}

  /**
   * Checks for a saved token, without contacting the backend.
   *
   * @returns `true` if a token is stored. It may still have expired.
   */
  hasStoredSession(): boolean {
    return this.tokens.get() !== null;
  }

  /**
   * Signs in and stores the token on success.
   *
   * @param email - The user's email. Surrounding spaces are removed.
   * @param password - The user's password.
   * @returns The signed-in user.
   */
  login(email: string, password: string): Promise<Result<User>> {
    return runCatching(async () => {
      const response = await this.api.login({ email: email.trim(), password });
      this.tokens.set(response.token);
      return toUser(response.user);
    });
  }

  /**
   * Restores the session after a page reload, using the stored token.
   *
   * @returns The signed-in user, or a failure if the token is missing or expired.
   */
  currentUser(): Promise<Result<User>> {
    return runCatching(async () => toUser(await this.api.me()));
  }

  /**
   * Signs out. The local token is always cleared, even when the backend
   * can't be reached.
   */
  async logout(): Promise<void> {
    // Always clear locally, even if the server call fails (e.g. offline).
    await runCatching(() => this.api.logout());
    this.tokens.clear();
  }

  /**
   * Listens for an expired session.
   *
   * @param listener - Called when any request gets a 401 response.
   * @returns A function that stops listening.
   */
  onSessionExpired(listener: () => void): () => void {
    return this.tokens.addUnauthorizedListener(listener);
  }
}
