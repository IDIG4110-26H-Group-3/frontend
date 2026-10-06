import type { Device, NewDevice } from "../model/domain/Device";
import type { Room } from "../model/domain/Room";
import { toCreateDeviceRequest, toDevice, toRoom } from "../model/dto/DeviceDto";
import type { DeviceApi } from "../remote/api/DeviceApi";
import type { RealtimeSource } from "../remote/RealtimeClient";
import { runCatching, type Result } from "@/util/Result";

export type DeviceChange = { kind: "updated"; device: Device } | { kind: "removed"; id: string };

/**
 * Device and room data. Callers don't know whether the answer came
 * from the local backend, the cloud backend or the emulator.
 */
export class DeviceRepository {
  constructor(
    private readonly api: DeviceApi,
    private readonly realtime: RealtimeSource,
  ) {}

  getRooms(): Promise<Result<Room[]>> {
    return runCatching(async () => (await this.api.getRooms()).map(toRoom));
  }

  getDevices(): Promise<Result<Device[]>> {
    return runCatching(async () => (await this.api.getDevices()).map(toDevice));
  }

  addDevice(input: NewDevice): Promise<Result<Device>> {
    return runCatching(async () => toDevice(await this.api.createDevice(toCreateDeviceRequest(input))));
  }

  setEnabled(id: string, enabled: boolean): Promise<Result<Device>> {
    return runCatching(async () => toDevice(await this.api.updateDevice(id, { enabled })));
  }

  removeDevice(id: string): Promise<Result<void>> {
    return runCatching(() => this.api.deleteDevice(id));
  }

  /** Live device changes pushed by the backend. Returns an unsubscribe function. */
  observeChanges(listener: (change: DeviceChange) => void): () => void {
    return this.realtime.subscribe((message) => {
      if (message.type === "DEVICE_UPDATED") listener({ kind: "updated", device: toDevice(message.payload) });
      if (message.type === "DEVICE_REMOVED") listener({ kind: "removed", id: message.payload.id });
    });
  }
}
