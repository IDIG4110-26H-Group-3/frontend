import type { User } from "@/data/model/domain/User";
import type { AuthRepository } from "@/data/repository/AuthRepository";
import { ViewModel } from "./base/ViewModel";

export type SessionStatus = "RESTORING" | "SIGNED_OUT" | "SIGNED_IN";

export interface SessionUiState {
  status: SessionStatus;
  user: User | null;
  isLoading: boolean;
  errorMessage: string | null;
}

/**
 * App-wide ViewModel for who is signed in. Lives in the AppContainer
 * (like an Activity-scoped ViewModel in IHost's AuthViewModel).
 */
export class SessionViewModel extends ViewModel<SessionUiState> {
  constructor(private readonly auth: AuthRepository) {
    super({ status: "RESTORING", user: null, isLoading: false, errorMessage: null });
  }

  protected onStart(): void {
    this.addCloseable(
      this.auth.onSessionExpired(() => {
        this.update(() => ({
          status: "SIGNED_OUT",
          user: null,
          isLoading: false,
          errorMessage: "Your session has ended. Sign in again.",
        }));
      }),
    );
    void this.restore();
  }

  private async restore(): Promise<void> {
    if (!this.auth.hasStoredSession()) {
      this.update((s) => ({ ...s, status: "SIGNED_OUT" }));
      return;
    }
    const result = await this.auth.currentUser();
    this.update((s) =>
      result.ok
        ? { ...s, status: "SIGNED_IN", user: result.value }
        : { ...s, status: "SIGNED_OUT", user: null },
    );
  }

  async login(email: string, password: string): Promise<void> {
    if (!email.trim() || !password) {
      this.update((s) => ({ ...s, errorMessage: "Enter both email and password." }));
      return;
    }
    this.update((s) => ({ ...s, isLoading: true, errorMessage: null }));
    const result = await this.auth.login(email, password);
    this.update((s) =>
      result.ok
        ? { status: "SIGNED_IN", user: result.value, isLoading: false, errorMessage: null }
        : {
            ...s,
            isLoading: false,
            errorMessage: result.error.kind === "UNAUTHORIZED" ? "Wrong email or password." : result.error.userMessage,
          },
    );
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    this.update(() => ({ status: "SIGNED_OUT", user: null, isLoading: false, errorMessage: null }));
  }

  clearError(): void {
    this.update((s) => ({ ...s, errorMessage: null }));
  }
}
