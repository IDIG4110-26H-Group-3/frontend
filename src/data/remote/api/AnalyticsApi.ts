import type { AnalyticsSummaryDto } from "../../model/dto/AnalyticsDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

export interface AnalyticsApi {
  getSummary(): Promise<AnalyticsSummaryDto>;
}

export class HttpAnalyticsApi implements AnalyticsApi {
  constructor(private readonly http: HttpClient) {}
  getSummary() {
    return this.http.get<AnalyticsSummaryDto>(ApiEndpoints.ANALYTICS);
  }
}
