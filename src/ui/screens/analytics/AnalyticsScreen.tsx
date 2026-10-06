import { useAppContainer } from "@/di/AppContainerProvider";
import { useUiState, useViewModel } from "@/viewmodel/base/useViewModel";
import { AnalyticsViewModel } from "@/viewmodel/AnalyticsViewModel";
import { TopBar } from "../../components/layout/TopBar";
import { LoadingState } from "../../components/states/LoadingState";
import { ErrorStateWithRetry } from "../../components/states/ErrorStateWithRetry";
import { AnomalyChart } from "./components/AnomalyChart";
import { MaintenanceList } from "./components/MaintenanceList";
import { EnergyTips } from "./components/EnergyTips";
import { WellnessCard } from "./components/WellnessCard";
import "./AnalyticsScreen.css";

export function AnalyticsScreen() {
  const { repositories } = useAppContainer();
  const viewModel = useViewModel(() => new AnalyticsViewModel(repositories.analytics));
  const state = useUiState(viewModel);
  const summary = state.summary;

  return (
    <>
      <TopBar title="Analytics & insights" subtitle="Last 7 days across all sensors" />
      <div className="screen-body">
        {state.isLoading && !summary ? (
          <LoadingState label="Crunching sensor data…" />
        ) : state.errorMessage || !summary ? (
          <ErrorStateWithRetry message={state.errorMessage ?? "No data."} onRetry={() => void viewModel.load()} />
        ) : (
          <div className="an-grid">
            <div className="an-col">
              <AnomalyChart days={summary.anomalyDays} note={summary.anomalyNote} />
              <EnergyTips tips={summary.energyTips} />
            </div>
            <div className="an-col">
              <MaintenanceList items={summary.maintenance} />
              {summary.wellness && <WellnessCard wellness={summary.wellness} />}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
