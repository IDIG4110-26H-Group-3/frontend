import type { AvailableDevice, Device, NewDevice } from "@/data/model/domain/Device";
import type { Room } from "@/data/model/domain/Room";
import type { DeviceRepository } from "@/data/repository/DeviceRepository";
import { ViewModel } from "./base/ViewModel";

export interface DevicesUiState {
  rooms: Room[];
  devices: Device[];
  /** null = all rooms */
  selectedRoomId: string | null;
  offlineOnly: boolean;
  /** Devices with a request in flight – their controls are disabled. */
  pendingIds: string[];
  isLoading: boolean;
  errorMessage: string | null;
  actionError: string | null;
  isAddDialogOpen: boolean;
  isSaving: boolean;
  /** Unregistered devices found on the network, shown in the add dialog. */
  availableDevices: AvailableDevice[];
  isLoadingAvailable: boolean;
  availableError: string | null;
}

export interface DeviceGroup {
  room: Room;
  devices: Device[];
}

export class DevicesViewModel extends ViewModel<DevicesUiState> {
  constructor(private readonly repo: DeviceRepository) {
    super({
      rooms: [],
      devices: [],
      selectedRoomId: null,
      offlineOnly: false,
      pendingIds: [],
      isLoading: true,
      errorMessage: null,
      actionError: null,
      isAddDialogOpen: false,
      isSaving: false,
      availableDevices: [],
      isLoadingAvailable: false,
      availableError: null,
    });
  }

  protected onStart(): void {
    this.addCloseable(
      this.repo.observeChanges((change) => {
        this.update((s) => {
          if (change.kind === "removed") return { ...s, devices: s.devices.filter((d) => d.id !== change.id) };
          // Don't overwrite an optimistic toggle that is still waiting for the server.
          if (s.pendingIds.includes(change.device.id)) return s;
          const exists = s.devices.some((d) => d.id === change.device.id);
          return {
            ...s,
            devices: exists ? s.devices.map((d) => (d.id === change.device.id ? change.device : d)) : [...s.devices, change.device],
          };
        });
      }),
    );
    void this.load();
  }

  async load(): Promise<void> {
    this.update((s) => ({ ...s, isLoading: true, errorMessage: null }));
    const [rooms, devices] = await Promise.all([this.repo.getRooms(), this.repo.getDevices()]);
    if (!rooms.ok || !devices.ok) {
      const error = !rooms.ok ? rooms.error : !devices.ok ? devices.error : null;
      this.update((s) => ({ ...s, isLoading: false, errorMessage: error?.userMessage ?? "Couldn't load devices." }));
      return;
    }
    this.update((s) => ({ ...s, rooms: rooms.value, devices: devices.value, isLoading: false }));
  }

  selectRoom(roomId: string | null): void {
    this.update((s) => ({ ...s, selectedRoomId: roomId }));
  }

  toggleOfflineOnly(): void {
    this.update((s) => ({ ...s, offlineOnly: !s.offlineOnly }));
  }

  /** Optimistic toggle with rollback, as the switch should feel instant. */
  async toggleDevice(id: string): Promise<void> {
    const device = this.state.devices.find((d) => d.id === id);
    if (!device || this.state.pendingIds.includes(id)) return;
    if (!device.online) {
      this.update((s) => ({ ...s, actionError: `${device.name} is offline and can't be controlled right now.` }));
      return;
    }
    const enabled = !device.enabled;
    this.update((s) => ({
      ...s,
      actionError: null,
      pendingIds: [...s.pendingIds, id],
      devices: s.devices.map((d) => (d.id === id ? { ...d, enabled } : d)),
    }));

    const result = await this.repo.setEnabled(id, enabled);
    this.update((s) => ({
      ...s,
      pendingIds: s.pendingIds.filter((p) => p !== id),
      devices: s.devices.map((d) => (d.id === id ? (result.ok ? result.value : device) : d)),
      actionError: result.ok ? null : `Couldn't switch ${device.name} ${enabled ? "on" : "off"}. ${result.error.userMessage}`,
    }));
  }

  async removeDevice(id: string): Promise<void> {
    const device = this.state.devices.find((d) => d.id === id);
    if (!device) return;
    this.update((s) => ({ ...s, pendingIds: [...s.pendingIds, id], actionError: null }));
    const result = await this.repo.removeDevice(id);
    this.update((s) => ({
      ...s,
      pendingIds: s.pendingIds.filter((p) => p !== id),
      devices: result.ok ? s.devices.filter((d) => d.id !== id) : s.devices,
      actionError: result.ok ? null : `Couldn't remove ${device.name}. ${result.error.userMessage}`,
    }));
  }

  /** Opens the add dialog and scans the network for devices to add. */
  openAddDialog(): void {
    this.update((s) => ({ ...s, isAddDialogOpen: true, actionError: null }));
    void this.loadAvailableDevices();
  }

  closeAddDialog(): void {
    this.update((s) => ({ ...s, isAddDialogOpen: false }));
  }

  /** Fetches the unregistered devices on the network. Also used by the dialog's refresh button. */
  async loadAvailableDevices(): Promise<void> {
    this.update((s) => ({ ...s, isLoadingAvailable: true, availableError: null }));
    const result = await this.repo.getAvailableDevices();
    this.update((s) =>
      result.ok
        ? { ...s, isLoadingAvailable: false, availableDevices: result.value }
        : { ...s, isLoadingAvailable: false, availableError: `Couldn't search the network. ${result.error.userMessage}` },
    );
  }

  async addDevice(input: NewDevice): Promise<void> {
    if (!input.networkId) {
      this.update((s) => ({ ...s, actionError: "Pick a device from the list." }));
      return;
    }
    if (!input.name.trim()) {
      this.update((s) => ({ ...s, actionError: "Give the device a name." }));
      return;
    }
    this.update((s) => ({ ...s, isSaving: true, actionError: null }));
    const result = await this.repo.addDevice(input);
    this.update((s) =>
      result.ok
        ? {
            ...s,
            isSaving: false,
            isAddDialogOpen: false,
            devices: s.devices.some((d) => d.id === result.value.id) ? s.devices : [...s.devices, result.value],
            availableDevices: s.availableDevices.filter((d) => d.networkId !== input.networkId),
          }
        : { ...s, isSaving: false, actionError: `Couldn't add the device. ${result.error.userMessage}` },
    );
  }

  clearActionError(): void {
    this.update((s) => ({ ...s, actionError: null }));
  }
}

/** Pure selector: which devices to show, grouped by room. */
export function visibleDeviceGroups(state: DevicesUiState): DeviceGroup[] {
  return state.rooms
    .filter((room) => state.selectedRoomId === null || room.id === state.selectedRoomId)
    .map((room) => ({
      room,
      devices: state.devices.filter((d) => d.roomId === room.id && (!state.offlineOnly || !d.online)),
    }))
    .filter((group) => group.devices.length > 0);
}
