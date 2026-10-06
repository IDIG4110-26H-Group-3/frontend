import type { AnalyticsSummary } from "@/data/model/domain/Analytics";
import type { AnalyticsRepository } from "@/data/repository/AnalyticsRepository";
import { ViewModel } from "./base/ViewModel";

export interface AnalyticsUiState {
  summary: AnalyticsSummary | null;
  isLoading: boolean;
  errorMessage: string | null;
}

export class AnalyticsViewModel extends ViewModel<AnalyticsUiState> {
  constructor(private readonly repo: AnalyticsRepository) {
    super({ summary: null, isLoading: true, errorMessage: null });
  }

  protected onStart(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.update((s) => ({ ...s, isLoading: true, errorMessage: null }));
    const result = await this.repo.getSummary();
    this.update((s) =>
      result.ok
        ? { summary: result.value, isLoading: false, errorMessage: null }
        : { ...s, isLoading: false, errorMessage: result.error.userMessage },
    );
  }
}
