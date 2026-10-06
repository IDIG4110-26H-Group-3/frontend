import type { User } from "../model/domain/User";
import { toUser } from "../model/dto/UserDto";
import type { AuthApi } from "../remote/api/AuthApi";
import type { TokenStore } from "../remote/TokenStore";
import { runCatching, type Result } from "@/util/Result";

/** Handles sign-in/out and keeps the token in TokenStore. */
export class AuthRepository {
  constructor(
    private readonly api: AuthApi,
    private readonly tokens: TokenStore,
  ) {}

  hasStoredSession(): boolean {
    return this.tokens.get() !== null;
  }

  login(email: string, password: string): Promise<Result<User>> {
    return runCatching(async () => {
      const response = await this.api.login({ email: email.trim(), password });
      this.tokens.set(response.token);
      return toUser(response.user);
    });
  }

  /** Restores the session after a page reload, using the stored token. */
  currentUser(): Promise<Result<User>> {
    return runCatching(async () => toUser(await this.api.me()));
  }

  async logout(): Promise<void> {
    // Always clear locally, even if the server call fails (e.g. offline).
    await runCatching(() => this.api.logout());
    this.tokens.clear();
  }

  /** Fires when any request gets 401 – the session expired. */
  onSessionExpired(listener: () => void): () => void {
    return this.tokens.addUnauthorizedListener(listener);
  }
}
