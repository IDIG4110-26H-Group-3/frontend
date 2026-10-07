import type { AnalyticsSummaryDto } from "../../model/dto/AnalyticsDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

/**
 * Backend calls for analytics.
 * Implemented by {@link HttpAnalyticsApi} and the mock backend.
 */
export interface AnalyticsApi {
  /**
   * Fetches the analytics summary: anomalies, maintenance, energy tips and wellness.
   *
   * @returns The summary computed by the backend.
   */
  getSummary(): Promise<AnalyticsSummaryDto>;
}

/** {@link AnalyticsApi} over HTTP. All methods reject with `AppError` on failure. */
export class HttpAnalyticsApi implements AnalyticsApi {
  /** @param http - Client used for the requests. */
  constructor(private readonly http: HttpClient) {}

  /** Sends `GET /analytics/summary`. See {@link AnalyticsApi.getSummary}. */
  getSummary() {
    return this.http.get<AnalyticsSummaryDto>(ApiEndpoints.ANALYTICS);
  }
}
