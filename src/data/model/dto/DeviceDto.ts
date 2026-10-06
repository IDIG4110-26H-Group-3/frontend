import type { Device, DeviceType, NewDevice } from "../domain/Device";
import type { Room } from "../domain/Room";

/** JSON shape sent by the backend. Dates are ISO-8601 strings. */
export interface DeviceDto {
  id: string;
  name: string;
  type: string;
  roomId: string;
  online: boolean;
  enabled: boolean;
  batteryLevel: number | null;
  stateText: string;
  lastSeen: string;
}

export interface RoomDto {
  id: string;
  name: string;
}

export interface CreateDeviceRequest {
  name: string;
  type: DeviceType;
  roomId: string;
}

export interface UpdateDeviceRequest {
  enabled?: boolean;
  name?: string;
  roomId?: string;
}

const KNOWN_TYPES: DeviceType[] = [
  "SMOKE_GAS_DETECTOR",
  "WATER_LEAK_SENSOR",
  "SMART_LOCK",
  "MOTION_LIGHT",
  "CLIMATE_SENSOR",
  "CAMERA",
];

export function toDevice(dto: DeviceDto): Device {
  if (!KNOWN_TYPES.includes(dto.type as DeviceType)) {
    throw new Error(`Unknown device type from backend: ${dto.type}`);
  }
  return {
    id: dto.id,
    name: dto.name,
    type: dto.type as DeviceType,
    roomId: dto.roomId,
    online: dto.online,
    enabled: dto.enabled,
    batteryLevel: dto.batteryLevel,
    stateText: dto.stateText,
    lastSeen: new Date(dto.lastSeen),
  };
}

export function toRoom(dto: RoomDto): Room {
  return { id: dto.id, name: dto.name };
}

export function toCreateDeviceRequest(input: NewDevice): CreateDeviceRequest {
  return { name: input.name.trim(), type: input.type, roomId: input.roomId };
}
