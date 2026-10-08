import type { AvailableDevice, Device, DeviceType, NewDevice } from "../domain/Device";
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

/** Body of `POST /rooms`. */
export interface CreateRoomRequest {
  name: string;
}

/** Unregistered device found on the network, from `GET /devices/available`. */
export interface AvailableDeviceDto {
  networkId: string;
  name: string;
  type: string;
  address: string | null;
}

/**
 * Body of `POST /devices`. The backend looks up the device type from
 * `networkId`, so the frontend doesn't send it.
 */
export interface CreateDeviceRequest {
  networkId: string;
  name: string;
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
 * Converts a device found on the network into the domain model.
 *
 * @param dto - Available device JSON from the backend.
 * @returns The device, or `null` if its type isn't one the app supports.
 * Unlike {@link toDevice} this doesn't throw, because the network can contain
 * devices the app doesn't support, and they shouldn't hide the rest of the list.
 */
export function toAvailableDevice(dto: AvailableDeviceDto): AvailableDevice | null {
  if (!KNOWN_TYPES.includes(dto.type as DeviceType)) return null;
  return { networkId: dto.networkId, name: dto.name, type: dto.type as DeviceType, address: dto.address };
}

/**
 * Builds the request body for registering a device.
 *
 * @param input - The picked network device, plus the name and room entered in the "Add device" form.
 * @returns Body for `POST /devices`, with the name trimmed.
 */
export function toCreateDeviceRequest(input: NewDevice): CreateDeviceRequest {
  return { networkId: input.networkId, name: input.name.trim(), roomId: input.roomId };
}
