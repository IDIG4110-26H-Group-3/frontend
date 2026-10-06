import type { CreateDeviceRequest, DeviceDto, RoomDto, UpdateDeviceRequest } from "../../model/dto/DeviceDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

export interface DeviceApi {
  getRooms(): Promise<RoomDto[]>;
  getDevices(): Promise<DeviceDto[]>;
  createDevice(request: CreateDeviceRequest): Promise<DeviceDto>;
  updateDevice(id: string, request: UpdateDeviceRequest): Promise<DeviceDto>;
  deleteDevice(id: string): Promise<void>;
}

export class HttpDeviceApi implements DeviceApi {
  constructor(private readonly http: HttpClient) {}
  getRooms() {
    return this.http.get<RoomDto[]>(ApiEndpoints.ROOMS);
  }
  getDevices() {
    return this.http.get<DeviceDto[]>(ApiEndpoints.DEVICES);
  }
  createDevice(request: CreateDeviceRequest) {
    return this.http.post<DeviceDto>(ApiEndpoints.DEVICES, request);
  }
  updateDevice(id: string, request: UpdateDeviceRequest) {
    return this.http.patch<DeviceDto>(ApiEndpoints.device(id), request);
  }
  deleteDevice(id: string) {
    return this.http.delete<void>(ApiEndpoints.device(id));
  }
}
