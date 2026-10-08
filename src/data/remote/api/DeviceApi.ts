import type {
  AvailableDeviceDto,
  CreateDeviceRequest,
  CreateRoomRequest,
  DeviceDto,
  RoomDto,
  UpdateDeviceRequest,
} from "../../model/dto/DeviceDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

/**
 * Backend calls for rooms and devices.
 * Implemented by {@link HttpDeviceApi} and the mock backend.
 */
export interface DeviceApi {
  /**
   * Fetches all rooms in the house.
   *
   * @returns All rooms.
   */
  getRooms(): Promise<RoomDto[]>;

  /**
   * Creates a room.
   *
   * @param request - Name of the new room.
   * @returns The created room, with the id the backend gave it.
   */
  createRoom(request: CreateRoomRequest): Promise<RoomDto>;

  /**
   * Fetches all registered devices.
   *
   * @returns All devices, with their latest state.
   */
  getDevices(): Promise<DeviceDto[]>;

  /**
   * Fetches the devices found on the network that aren't registered yet.
   *
   * @returns Unregistered devices. Registered ones must not be included.
   */
  getAvailableDevices(): Promise<AvailableDeviceDto[]>;

  /**
   * Registers a device found on the network.
   *
   * @param request - Which network device, plus its name and room.
   * @returns The created device, with the id the backend gave it.
   */
  createDevice(request: CreateDeviceRequest): Promise<DeviceDto>;

  /**
   * Changes a device's settings.
   *
   * @param id - Device id.
   * @param request - The fields to change.
   * @returns The updated device.
   */
  updateDevice(id: string, request: UpdateDeviceRequest): Promise<DeviceDto>;

  /**
   * Removes a device.
   *
   * @param id - Device id.
   */
  deleteDevice(id: string): Promise<void>;
}

/** {@link DeviceApi} over HTTP. All methods reject with `AppError` on failure. */
export class HttpDeviceApi implements DeviceApi {
  /** @param http - Client used for the requests. */
  constructor(private readonly http: HttpClient) {}

  /** Sends `GET /rooms`. See {@link DeviceApi.getRooms}. */
  getRooms() {
    return this.http.get<RoomDto[]>(ApiEndpoints.ROOMS);
  }

  /** Sends `POST /rooms`. See {@link DeviceApi.createRoom}. */
  createRoom(request: CreateRoomRequest) {
    return this.http.post<RoomDto>(ApiEndpoints.ROOMS, request);
  }

  /** Sends `GET /devices`. See {@link DeviceApi.getDevices}. */
  getDevices() {
    return this.http.get<DeviceDto[]>(ApiEndpoints.DEVICES);
  }

  /** Sends `GET /devices/available`. See {@link DeviceApi.getAvailableDevices}. */
  getAvailableDevices() {
    return this.http.get<AvailableDeviceDto[]>(ApiEndpoints.DEVICES_AVAILABLE);
  }

  /** Sends `POST /devices`. See {@link DeviceApi.createDevice}. */
  createDevice(request: CreateDeviceRequest) {
    return this.http.post<DeviceDto>(ApiEndpoints.DEVICES, request);
  }

  /** Sends `PATCH /devices/{id}`. See {@link DeviceApi.updateDevice}. */
  updateDevice(id: string, request: UpdateDeviceRequest) {
    return this.http.patch<DeviceDto>(ApiEndpoints.device(id), request);
  }

  /** Sends `DELETE /devices/{id}`. See {@link DeviceApi.deleteDevice}. */
  deleteDevice(id: string) {
    return this.http.delete<void>(ApiEndpoints.device(id));
  }
}
