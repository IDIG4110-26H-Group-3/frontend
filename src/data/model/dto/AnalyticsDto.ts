import type { AnalyticsSummary } from "../domain/Analytics";

/** Analytics JSON already matches the domain shape (no dates to convert). */
export type AnalyticsSummaryDto = AnalyticsSummary;

/**
 * Converts the analytics summary from the backend into the domain model.
 *
 * @param dto - Summary JSON from `GET /analytics/summary`.
 * @returns The summary with defaults filled in: missing lists become `[]`,
 * a missing note becomes `""` and a missing `wellness` becomes `null`.
 */
export function toAnalyticsSummary(dto: AnalyticsSummaryDto): AnalyticsSummary {
  return {
    anomalyDays: dto.anomalyDays ?? [],
    anomalyNote: dto.anomalyNote ?? "",
    maintenance: dto.maintenance ?? [],
    energyTips: dto.energyTips ?? [],
    wellness: dto.wellness ?? null,
  };
}
