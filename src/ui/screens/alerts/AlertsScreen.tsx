import { useAppContainer } from "@/di/AppContainerProvider";
import { useUiState, useViewModel } from "@/viewmodel/base/useViewModel";
import { AlertsViewModel } from "@/viewmodel/AlertsViewModel";
import { TopBar } from "../../components/layout/TopBar";
import { ActionErrorBanner } from "../../components/common/ActionErrorBanner";
import { LoadingState } from "../../components/states/LoadingState";
import { ErrorStateWithRetry } from "../../components/states/ErrorStateWithRetry";
import { EmptyState } from "../../components/states/EmptyState";
import { AlertItem } from "./components/AlertItem";
import { NotificationChannels } from "./components/NotificationChannels";
import "./AlertsScreen.css";

export function AlertsScreen() {
  const { repositories } = useAppContainer();
  const viewModel = useViewModel(() => new AlertsViewModel(repositories.alerts));
  const state = useUiState(viewModel);
  const openCount = state.alerts.filter((a) => a.status === "OPEN").length;

  return (
    <>
      <TopBar
        title="Alerts"
        subtitle={`${openCount} open · Sorted by severity`}
        actions={
          <button type="button" className="btn btn-ghost" onClick={() => void viewModel.acknowledgeAll()} disabled={openCount === 0}>
            Mark all as read
          </button>
        }
      />
      <div className="screen-body">
        <ActionErrorBanner message={state.actionError} onDismiss={() => viewModel.clearActionError()} />
        {state.isLoading && state.alerts.length === 0 ? (
          <LoadingState />
        ) : state.errorMessage ? (
          <ErrorStateWithRetry message={state.errorMessage} onRetry={() => void viewModel.load()} />
        ) : (
          <div className="alerts-layout">
            <div aria-live="polite">
              {state.alerts.length === 0 ? (
                <EmptyState title="No alerts" message="Everything in the house looks normal." />
              ) : (
                state.alerts.map((alert) => (
                  <AlertItem
                    key={alert.id}
                    alert={alert}
                    pending={state.pendingIds.includes(alert.id)}
                    onAcknowledge={() => void viewModel.acknowledge(alert.id)}
                    onDismiss={() => void viewModel.dismiss(alert.id)}
                  />
                ))
              )}
            </div>
            <NotificationChannels channels={state.channels} onToggle={(type) => void viewModel.toggleChannel(type)} />
          </div>
        )}
      </div>
    </>
  );
}
