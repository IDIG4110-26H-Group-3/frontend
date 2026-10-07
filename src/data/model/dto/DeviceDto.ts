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

/** Room as sent by the backend. */
export interface RoomDto {
  id: string;
  name: string;
}

/** Body of `POST /devices`. */
export interface CreateDeviceRequest {
  name: string;
  type: DeviceType;
  roomId: string;
}

/** Body of `PATCH /devices/{id}`. Only the fields that are set are changed. */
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

/**
 * Converts a device from the backend into the domain model.
 *
 * @param dto - Device JSON from the backend.
 * @returns The device with `lastSeen` parsed to a `Date`.
 * @throws `Error` if `dto.type` is not a known {@link DeviceType}. When this
 * happens inside a repository, the whole call fails (for example the full
 * device list), so add new types here before the backend sends them.
 */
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

/**
 * Converts a room from the backend into the domain model.
 *
 * @param dto - Room JSON from the backend.
 * @returns The room.
 */
export function toRoom(dto: RoomDto): Room {
  return { id: dto.id, name: dto.name };
}

/**
 * Builds the request body for registering a new device.
 *
 * @param input - What the user entered in the "Add device" form.
 * @returns Body for `POST /devices`, with the name trimmed.
 */
export function toCreateDeviceRequest(input: NewDevice): CreateDeviceRequest {
  return { name: input.name.trim(), type: input.type, roomId: input.roomId };
}
