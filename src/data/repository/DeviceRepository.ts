import type { AvailableDevice, Device, NewDevice } from "../model/domain/Device";
import type { Room } from "../model/domain/Room";
import { toAvailableDevice, toCreateDeviceRequest, toDevice, toRoom } from "../model/dto/DeviceDto";
import type { DeviceApi } from "../remote/api/DeviceApi";
import type { RealtimeSource } from "../remote/RealtimeClient";
import { runCatching, type Result } from "@/util/Result";

/** A pushed device change: a device was added or updated, or one was removed. */
export type DeviceChange = { kind: "updated"; device: Device } | { kind: "removed"; id: string };

/**
 * Device and room data. Callers don't know whether the answer came
 * from the local backend, the cloud backend or the emulator.
 *
 * @remarks
 * Methods that return a `Result` never reject. Failures come back as
 * `{ ok: false, error }` with an `AppError`.
 */
export class DeviceRepository {
  /**
   * @param api - Backend calls for devices (HTTP or mock).
   * @param realtime - Source of pushed device updates.
   */
  constructor(
    private readonly api: DeviceApi,
    private readonly realtime: RealtimeSource,
  ) {}

  /**
   * Loads all rooms.
   *
   * @returns All rooms in the house.
   */
  getRooms(): Promise<Result<Room[]>> {
    return runCatching(async () => (await this.api.getRooms()).map(toRoom));
  }

  /**
   * Creates a room.
   *
   * @param name - Room name. Surrounding spaces are removed.
   * @returns The created room.
   */
  createRoom(name: string): Promise<Result<Room>> {
    return runCatching(async () => toRoom(await this.api.createRoom({ name: name.trim() })));
  }

  /**
   * Loads all devices.
   *
   * @returns All devices. Fails if any device has an unknown type.
   */
  getDevices(): Promise<Result<Device[]>> {
    return runCatching(async () => (await this.api.getDevices()).map(toDevice));
  }

  /**
   * Loads the devices found on the network that aren't registered yet.
   *
   * @returns Devices the user can add. Devices of a type the app doesn't
   * support are left out.
   */
  getAvailableDevices(): Promise<Result<AvailableDevice[]>> {
    return runCatching(async () =>
      (await this.api.getAvailableDevices()).map(toAvailableDevice).filter((d): d is AvailableDevice => d !== null),
    );
  }

  /**
   * Registers a device found on the network.
   *
   * @param input - The picked network device, plus the name and room from the "Add device" form.
   * @returns The created device.
   */
  addDevice(input: NewDevice): Promise<Result<Device>> {
    return runCatching(async () => toDevice(await this.api.createDevice(toCreateDeviceRequest(input))));
  }

  /**
   * Switches a device on or off.
   *
   * @param id - Device id.
   * @param enabled - `true` to switch it on.
   * @returns The updated device.
   */
  setEnabled(id: string, enabled: boolean): Promise<Result<Device>> {
    return runCatching(async () => toDevice(await this.api.updateDevice(id, { enabled })));
  }

  /**
   * Removes a device.
   *
   * @param id - Device id.
   * @returns An empty success when the device was removed.
   */
  removeDevice(id: string): Promise<Result<void>> {
    return runCatching(() => this.api.deleteDevice(id));
  }

  /**
   * Listens for device changes pushed by the backend.
   *
   * @param listener - Called on every `DEVICE_UPDATED` or `DEVICE_REMOVED` message.
   * @returns A function that stops listening.
   */
  observeChanges(listener: (change: DeviceChange) => void): () => void {
    return this.realtime.subscribe((message) => {
      if (message.type === "DEVICE_UPDATED") listener({ kind: "updated", device: toDevice(message.payload) });
      if (message.type === "DEVICE_REMOVED") listener({ kind: "removed", id: message.payload.id });
    });
  }
}
