import { useMemo } from "react";
import { useAppContainer } from "@/di/AppContainerProvider";
import { useUiState, useViewModel } from "@/viewmodel/base/useViewModel";
import { DevicesViewModel, visibleDeviceGroups } from "@/viewmodel/DevicesViewModel";
import { TopBar } from "../../components/layout/TopBar";
import { Icon } from "../../components/common/Icon";
import { ActionErrorBanner } from "../../components/common/ActionErrorBanner";
import { LoadingState } from "../../components/states/LoadingState";
import { ErrorStateWithRetry } from "../../components/states/ErrorStateWithRetry";
import { EmptyState } from "../../components/states/EmptyState";
import { RoomFilter } from "./components/RoomFilter";
import { DeviceCard } from "./components/DeviceCard";
import { AddDeviceDialog } from "./components/AddDeviceDialog";
import "./DevicesScreen.css";

export function DevicesScreen() {
  const { repositories } = useAppContainer();
  const viewModel = useViewModel(() => new DevicesViewModel(repositories.devices));
  const state = useUiState(viewModel);
  const groups = useMemo(() => visibleDeviceGroups(state), [state]);

  const online = state.devices.filter((d) => d.online).length;
  const offline = state.devices.length - online;

  return (
    <>
      <TopBar
        title="Devices & sensors"
        subtitle={`${state.devices.length} registered · ${online} online · ${offline} offline`}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => viewModel.openAddDialog()}>
            <Icon name="plus" size={14} /> Add device
          </button>
        }
      />
      <div className="screen-body">
        <ActionErrorBanner message={state.isAddDialogOpen ? null : state.actionError} onDismiss={() => viewModel.clearActionError()} />

        {state.isLoading && state.devices.length === 0 ? (
          <LoadingState />
        ) : state.errorMessage ? (
          <ErrorStateWithRetry message={state.errorMessage} onRetry={() => void viewModel.load()} />
        ) : (
          <>
            <RoomFilter
              rooms={state.rooms}
              selectedRoomId={state.selectedRoomId}
              offlineOnly={state.offlineOnly}
              offlineCount={offline}
              onSelectRoom={(id) => viewModel.selectRoom(id)}
              onToggleOffline={() => viewModel.toggleOfflineOnly()}
            />
            {groups.length === 0 ? (
              <EmptyState
                title={state.offlineOnly ? "Every device is online" : "No devices here yet"}
                message={state.offlineOnly ? "Nothing needs attention right now." : "Add a sensor to start monitoring this room."}
              />
            ) : (
              groups.map((group) => (
                <section className="room-block" key={group.room.id} aria-labelledby={`room-${group.room.id}`}>
                  <h2 id={`room-${group.room.id}`}>{group.room.name}</h2>
                  <div className="device-grid">
                    {group.devices.map((device) => (
                      <DeviceCard
                        key={device.id}
                        device={device}
                        pending={state.pendingIds.includes(device.id)}
                        onToggle={() => void viewModel.toggleDevice(device.id)}
                        onRemove={() => void viewModel.removeDevice(device.id)}
                      />
                    ))}
                  </div>
                </section>
              ))
            )}
          </>
        )}
      </div>

      {state.isAddDialogOpen && (
        <AddDeviceDialog
          rooms={state.rooms}
          availableDevices={state.availableDevices}
          isLoadingAvailable={state.isLoadingAvailable}
          availableError={state.availableError}
          isSaving={state.isSaving}
          errorMessage={state.actionError}
          onRefresh={() => void viewModel.loadAvailableDevices()}
          onCancel={() => viewModel.closeAddDialog()}
          onSubmit={(input) => void viewModel.addDevice(input)}
        />
      )}
    </>
  );
}
