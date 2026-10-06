import type { AnalyticsSummary } from "../model/domain/Analytics";
import { toAnalyticsSummary } from "../model/dto/AnalyticsDto";
import type { AnalyticsApi } from "../remote/api/AnalyticsApi";
import { runCatching, type Result } from "@/util/Result";

export class AnalyticsRepository {
  constructor(private readonly api: AnalyticsApi) {}

  getSummary(): Promise<Result<AnalyticsSummary>> {
    return runCatching(async () => toAnalyticsSummary(await this.api.getSummary()));
  }
}
