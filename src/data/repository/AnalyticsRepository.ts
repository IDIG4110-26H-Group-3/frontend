import type { AnalyticsSummary } from "../model/domain/Analytics";
import { toAnalyticsSummary } from "../model/dto/AnalyticsDto";
import type { AnalyticsApi } from "../remote/api/AnalyticsApi";
import { runCatching, type Result } from "@/util/Result";

/**
 * Analytics data for the UI.
 *
 * @remarks
 * Methods never reject. Failures come back as `{ ok: false, error }` with an `AppError`.
 */
export class AnalyticsRepository {
  /** @param api - Backend calls for analytics (HTTP or mock). */
  constructor(private readonly api: AnalyticsApi) {}

  /**
   * Loads the analytics summary.
   *
   * @returns The summary, with defaults for any missing parts.
   */
  getSummary(): Promise<Result<AnalyticsSummary>> {
    return runCatching(async () => toAnalyticsSummary(await this.api.getSummary()));
  }
}
