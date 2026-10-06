import type { DeviceType } from "@/data/model/domain/Device";
import type { IconName } from "./Icon";

export const DEVICE_ICON: Record<DeviceType, IconName> = {
  SMOKE_GAS_DETECTOR: "flame",
  WATER_LEAK_SENSOR: "drop",
  SMART_LOCK: "lock",
  MOTION_LIGHT: "bulb",
  CLIMATE_SENSOR: "thermo",
  CAMERA: "camera",
};
