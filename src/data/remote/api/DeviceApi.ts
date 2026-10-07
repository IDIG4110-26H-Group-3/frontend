import type { CreateDeviceRequest, DeviceDto, RoomDto, UpdateDeviceRequest } from "../../model/dto/DeviceDto";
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
   * Fetches all registered devices.
   *
   * @returns All devices, with their latest state.
   */
  getDevices(): Promise<DeviceDto[]>;

  /**
   * Registers a new device.
   *
   * @param request - Name, type and room of the device.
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

  /** Sends `GET /devices`. See {@link DeviceApi.getDevices}. */
  getDevices() {
    return this.http.get<DeviceDto[]>(ApiEndpoints.DEVICES);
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
