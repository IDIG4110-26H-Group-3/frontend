/**
 * Kotlin-style Result used by all repositories, like IHost's
 * `Result.success(...)` / `Result.failure(...)`.
 */
export type Result<T> = { ok: true; value: T } | { ok: false; error: AppError };

export const Result = {
  success<T>(value: T): Result<T> {
    return { ok: true, value };
  },
  failure<T = never>(error: AppError): Result<T> {
    return { ok: false, error };
  },
};

export type AppErrorKind = "NETWORK" | "UNAUTHORIZED" | "NOT_FOUND" | "SERVER" | "VALIDATION" | "UNKNOWN";

export class AppError extends Error {
  constructor(
    public readonly kind: AppErrorKind,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "AppError";
  }

  /** Short message that is safe to show in the UI. */
  get userMessage(): string {
    switch (this.kind) {
      case "NETWORK":
        return "Can't reach the house right now. Check your connection and try again.";
      case "UNAUTHORIZED":
        return "Your session has ended. Sign in again.";
      case "NOT_FOUND":
        return "That item no longer exists. It may have been removed.";
      case "VALIDATION":
        return this.message;
      default:
        return "Something went wrong on the server. Try again in a moment.";
    }
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof Error) return new AppError("UNKNOWN", error.message);
  return new AppError("UNKNOWN", String(error));
}

/** Wraps a call so exceptions become Result.failure – used in repositories. */
export async function runCatching<T>(block: () => Promise<T>): Promise<Result<T>> {
  try {
    return Result.success(await block());
  } catch (error) {
    return Result.failure(toAppError(error));
  }
}
