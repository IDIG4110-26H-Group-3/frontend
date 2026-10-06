import { LOW_BATTERY_THRESHOLD, DEVICE_TYPE_SHORT, type Device } from "@/data/model/domain/Device";
import type { Room } from "@/data/model/domain/Room";
import type { Alert } from "@/data/model/domain/Alert";
import type { ActivityEntry } from "@/data/model/domain/House";
import type { DeviceRepository } from "@/data/repository/DeviceRepository";
import type { AlertRepository } from "@/data/repository/AlertRepository";
import type { HouseRepository } from "@/data/repository/HouseRepository";
import { ViewModel } from "./base/ViewModel";

export type RoomHealth = "normal" | "check" | "alert";

export interface RoomOverview {
  room: Room;
  summary: string;
  health: RoomHealth;
  healthText: string;
}

export interface DeviceSummary {
  total: number;
  online: number;
  offline: number;
}

export interface DashboardUiState {
  rooms: Room[];
  devices: Device[];
  alerts: Alert[];
  activity: ActivityEntry[];
  isLoading: boolean;
  errorMessage: string | null;
}

const ACTIVITY_LIMIT = 6;

export class DashboardViewModel extends ViewModel<DashboardUiState> {
  constructor(
    private readonly deviceRepo: DeviceRepository,
    private readonly alertRepo: AlertRepository,
    private readonly houseRepo: HouseRepository,
  ) {
    super({ rooms: [], devices: [], alerts: [], activity: [], isLoading: true, errorMessage: null });
  }

  protected onStart(): void {
    this.addCloseable(
      this.deviceRepo.observeChanges((change) =>
        this.update((s) => ({
          ...s,
          devices:
            change.kind === "removed"
              ? s.devices.filter((d) => d.id !== change.id)
              : upsert(s.devices, change.device),
        })),
      ),
    );
    this.addCloseable(this.alertRepo.observeAlerts((alert) => this.update((s) => ({ ...s, alerts: upsert(s.alerts, alert) }))));
    this.addCloseable(
      this.houseRepo.observeActivity((entry) =>
        this.update((s) => ({ ...s, activity: [entry, ...s.activity].slice(0, ACTIVITY_LIMIT) })),
      ),
    );
    void this.load();
  }

  async load(): Promise<void> {
    this.update((s) => ({ ...s, isLoading: true, errorMessage: null }));
    const [rooms, devices, alerts, activity] = await Promise.all([
      this.deviceRepo.getRooms(),
      this.deviceRepo.getDevices(),
      this.alertRepo.getAlerts(),
      this.houseRepo.getActivity(ACTIVITY_LIMIT),
    ]);
    const failure = [rooms, devices, alerts, activity].find((r) => !r.ok);
    if (failure && !failure.ok) {
      this.update((s) => ({ ...s, isLoading: false, errorMessage: failure.error.userMessage }));
      return;
    }
    this.update(() => ({
      rooms: rooms.ok ? rooms.value : [],
      devices: devices.ok ? devices.value : [],
      alerts: alerts.ok ? alerts.value : [],
      activity: activity.ok ? activity.value : [],
      isLoading: false,
      errorMessage: null,
    }));
  }
}

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const index = list.findIndex((x) => x.id === item.id);
  if (index < 0) return [...list, item];
  const copy = list.slice();
  copy[index] = item;
  return copy;
}

/* ---------- Pure helpers (unit-tested) ---------- */

export function summarizeDevices(devices: Device[]): DeviceSummary {
  const online = devices.filter((d) => d.online).length;
  return { total: devices.length, online, offline: devices.length - online };
}

export function buildRoomOverviews(rooms: Room[], devices: Device[], alerts: Alert[]): RoomOverview[] {
  return rooms.map((room) => {
    const inRoom = devices.filter((d) => d.roomId === room.id);
    const ids = new Set(inRoom.map((d) => d.id));
    const hasCritical = alerts.some((a) => a.status === "OPEN" && a.severity === "CRITICAL" && a.deviceId && ids.has(a.deviceId));
    const needsCheck = inRoom.some(
      (d) => !d.online || (d.batteryLevel !== null && d.batteryLevel <= LOW_BATTERY_THRESHOLD),
    );
    const typeNames = Array.from(new Set(inRoom.map((d) => DEVICE_TYPE_SHORT[d.type])));
    return {
      room,
      summary: inRoom.length === 0 ? "No devices yet" : `${inRoom.length} ${inRoom.length === 1 ? "device" : "devices"} · ${typeNames.join(", ")}`,
      health: hasCritical ? "alert" : needsCheck ? "check" : "normal",
      healthText: hasCritical ? "Alert" : needsCheck ? "Check devices" : "Normal",
    };
  });
}
