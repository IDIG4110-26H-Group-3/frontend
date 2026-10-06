import type { AnalyticsSummary } from "../domain/Analytics";

/** Analytics JSON already matches the domain shape (no dates to convert). */
export type AnalyticsSummaryDto = AnalyticsSummary;

export function toAnalyticsSummary(dto: AnalyticsSummaryDto): AnalyticsSummary {
  return {
    anomalyDays: dto.anomalyDays ?? [],
    anomalyNote: dto.anomalyNote ?? "",
    maintenance: dto.maintenance ?? [],
    energyTips: dto.energyTips ?? [],
    wellness: dto.wellness ?? null,
  };
}
