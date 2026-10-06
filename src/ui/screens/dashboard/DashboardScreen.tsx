import { useMemo } from "react";
import { useAppContainer } from "@/di/AppContainerProvider";
import { useUiState, useViewModel } from "@/viewmodel/base/useViewModel";
import { DashboardViewModel, buildRoomOverviews, summarizeDevices } from "@/viewmodel/DashboardViewModel";
import { HOUSE_MODE_LABELS } from "@/data/model/domain/House";
import { formatDayAndTime, greetingFor } from "@/util/format";
import { TopBar } from "../../components/layout/TopBar";
import { useHouseViewModel } from "../../components/layout/HouseViewModelContext";
import { LoadingState } from "../../components/states/LoadingState";
import { ErrorStateWithRetry } from "../../components/states/ErrorStateWithRetry";
import { StatCards } from "./components/StatCards";
import { RoomList } from "./components/RoomList";
import { ActivityFeed } from "./components/ActivityFeed";
import "./DashboardScreen.css";

export function DashboardScreen() {
  const { repositories, sessionViewModel } = useAppContainer();
  const viewModel = useViewModel(
    () => new DashboardViewModel(repositories.devices, repositories.alerts, repositories.house),
  );
  const state = useUiState(viewModel);
  const house = useUiState(useHouseViewModel());
  const user = useUiState(sessionViewModel).user;

  const summary = useMemo(() => summarizeDevices(state.devices), [state.devices]);
  const rooms = useMemo(
    () => buildRoomOverviews(state.rooms, state.devices, state.alerts),
    [state.rooms, state.devices, state.alerts],
  );
  const openAlerts = state.alerts.filter((a) => a.status === "OPEN");

  const now = new Date();
  const firstName = user?.name.split(" ")[0] ?? "";
  const subtitle = house.status
    ? `${formatDayAndTime(now)} · House is set to ${HOUSE_MODE_LABELS[house.status.mode]}`
    : formatDayAndTime(now);

  return (
    <>
      <TopBar title={`${greetingFor(now)}, ${firstName}`} subtitle={subtitle} />
      <div className="screen-body">
        {state.isLoading && state.devices.length === 0 ? (
          <LoadingState />
        ) : state.errorMessage ? (
          <ErrorStateWithRetry message={state.errorMessage} onRetry={() => void viewModel.load()} />
        ) : (
          <>
            <StatCards status={house.status} summary={summary} openAlerts={openAlerts} />
            <div className="dash-grid">
              <RoomList rooms={rooms} />
              <ActivityFeed entries={state.activity} />
            </div>
          </>
        )}
      </div>
    </>
  );
}
