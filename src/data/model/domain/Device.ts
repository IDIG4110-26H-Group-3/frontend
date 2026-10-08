/**
 * Sensor/device types from the report (section 4).
 * CCTV and water leak are listed for completeness even though the
 * prototype does not emulate them yet (section 4.1).
 */
export type DeviceType =
  | "SMOKE_GAS_DETECTOR"
  | "WATER_LEAK_SENSOR"
  | "SMART_LOCK"
  | "MOTION_LIGHT"
  | "CLIMATE_SENSOR"
  | "CAMERA";

/** Purpose categories from report section 4.2. */
export type DevicePurpose = "MAINTENANCE" | "SECURITY" | "COMFORT";

export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  roomId: string;
  /** Is the device currently reachable by the backend? */
  online: boolean;
  /** Is the device switched on / armed by the user? */
  enabled: boolean;
  /** 0–100, or null for mains-powered devices. */
  batteryLevel: number | null;
  /** Short human-readable current state, e.g. "Locked", "21.4 °C". */
  stateText: string;
  lastSeen: Date;
}

/** A device the backend found on the network that isn't registered yet. */
export interface AvailableDevice {
  /** The backend's id for the physical device, e.g. its MAC address or emulator id. */
  networkId: string;
  /** Name the device reports. Suggested as the default name. */
  name: string;
  type: DeviceType;
  /** Network address, to tell identical devices apart. `null` if unknown. */
  address: string | null;
}

/** Input when the user registers a device picked from the network list. */
export interface NewDevice {
  /** Which {@link AvailableDevice} to register. */
  networkId: string;
  name: string;
  roomId: string;
}

export const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  SMOKE_GAS_DETECTOR: "Smoke & gas detector",
  WATER_LEAK_SENSOR: "Water leak sensor",
  SMART_LOCK: "Smart lock with doorbell camera",
  MOTION_LIGHT: "Motion sensing light",
  CLIMATE_SENSOR: "Climate sensor",
  CAMERA: "Camera",
};

/** Short names for compact summaries, e.g. "3 devices · Lock, Motion". */
export const DEVICE_TYPE_SHORT: Record<DeviceType, string> = {
  SMOKE_GAS_DETECTOR: "Smoke",
  WATER_LEAK_SENSOR: "Leak",
  SMART_LOCK: "Lock",
  MOTION_LIGHT: "Motion",
  CLIMATE_SENSOR: "Climate",
  CAMERA: "Camera",
};

export const DEVICE_PURPOSE: Record<DeviceType, DevicePurpose> = {
  SMOKE_GAS_DETECTOR: "MAINTENANCE",
  WATER_LEAK_SENSOR: "MAINTENANCE",
  SMART_LOCK: "SECURITY",
  MOTION_LIGHT: "MAINTENANCE",
  CLIMATE_SENSOR: "COMFORT",
  CAMERA: "SECURITY",
};

export const LOW_BATTERY_THRESHOLD = 20;
