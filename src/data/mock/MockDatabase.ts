import type { AlertDto, NotificationChannelDto } from "../model/dto/AlertDto";
import type { AvailableDeviceDto, DeviceDto, RoomDto } from "../model/dto/DeviceDto";
import type { ActivityEntryDto, HouseStatusDto } from "../model/dto/HouseDto";
import type { RuleDto } from "../model/dto/RuleDto";
import type { UserDto } from "../model/dto/UserDto";
import type { AnalyticsSummaryDto } from "../model/dto/AnalyticsDto";

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

/**
 * In-memory data for the emulated backend. The values mirror the UI mockup
 * so the prototype looks like the report figures out of the box.
 * Everything here is stored in backend (DTO) format.
 */
export interface MockDatabase {
  user: UserDto;
  house: HouseStatusDto;
  rooms: RoomDto[];
  devices: DeviceDto[];
  /**
   * Devices on the emulated network. `deviceId` points to the registered
   * device, or is `null` while the device is still available to add.
   */
  networkDevices: Array<AvailableDeviceDto & { deviceId: string | null }>;
  rules: RuleDto[];
  alerts: AlertDto[];
  channels: NotificationChannelDto[];
  activity: ActivityEntryDto[];
  analytics: AnalyticsSummaryDto;
  nextId: number;
}

/**
 * Creates a fresh copy of the sample data.
 *
 * @returns A new database. Timestamps are relative to now, e.g. "2 minutes ago".
 */
export function createMockDatabase(): MockDatabase {
  return {
    nextId: 100,
    user: { id: "u1", name: "Navn Navnsen", email: "owner@house.no", role: "OWNER" },
    house: {
      address: "Gatenavn 33",
      mode: "AWAY",
      armed: true,
      entrySensorsClosed: 4,
      entrySensorsTotal: 4,
    },
    rooms: [
      { id: "front", name: "Front entrance" },
      { id: "kitchen", name: "Kitchen" },
      { id: "garage", name: "Garage" },
      { id: "living", name: "Living room" },
      { id: "hallway", name: "Hallway" },
    ],
    devices: [
      { id: "d1", name: "Front door lock", type: "SMART_LOCK", roomId: "front", online: true, enabled: true, batteryLevel: 64, stateText: "Locked", lastSeen: minutesAgo(2) },
      { id: "d2", name: "Entry motion light", type: "MOTION_LIGHT", roomId: "front", online: true, enabled: true, batteryLevel: 54, stateText: "No motion", lastSeen: minutesAgo(1) },
      { id: "d3", name: "Porch motion light", type: "MOTION_LIGHT", roomId: "front", online: false, enabled: true, batteryLevel: 0, stateText: "Offline", lastSeen: minutesAgo(190) },
      { id: "d4", name: "Smoke & gas detector", type: "SMOKE_GAS_DETECTOR", roomId: "kitchen", online: true, enabled: true, batteryLevel: 12, stateText: "Normal", lastSeen: minutesAgo(1) },
      { id: "d5", name: "Climate sensor", type: "CLIMATE_SENSOR", roomId: "kitchen", online: true, enabled: true, batteryLevel: 81, stateText: "21.4 °C · 41 %", lastSeen: minutesAgo(1) },
      { id: "d6", name: "Back door lock", type: "SMART_LOCK", roomId: "garage", online: true, enabled: true, batteryLevel: 77, stateText: "Unlocked", lastSeen: minutesAgo(4) },
      { id: "d7", name: "Garage motion light", type: "MOTION_LIGHT", roomId: "garage", online: true, enabled: false, batteryLevel: 90, stateText: "Off", lastSeen: minutesAgo(3) },
      { id: "d8", name: "Living room climate", type: "CLIMATE_SENSOR", roomId: "living", online: true, enabled: true, batteryLevel: null, stateText: "22.1 °C · 38 %", lastSeen: minutesAgo(1) },
      { id: "d9", name: "Hallway motion light", type: "MOTION_LIGHT", roomId: "hallway", online: true, enabled: true, batteryLevel: 18, stateText: "Motion 12 min ago", lastSeen: minutesAgo(12) },
      { id: "d10", name: "Hallway smoke & gas", type: "SMOKE_GAS_DETECTOR", roomId: "hallway", online: true, enabled: true, batteryLevel: 88, stateText: "Normal", lastSeen: minutesAgo(1) },
    ],
    networkDevices: [
      { networkId: "a4:c1:38:2f:01:9e", name: "Aqara water leak sensor", type: "WATER_LEAK_SENSOR", address: "192.168.1.41", deviceId: null },
      { networkId: "a4:c1:38:2f:07:3b", name: "Aqara motion light", type: "MOTION_LIGHT", address: "192.168.1.42", deviceId: null },
      { networkId: "b8:27:eb:10:44:c2", name: "Reolink indoor camera", type: "CAMERA", address: "192.168.1.57", deviceId: null },
      { networkId: "00:17:88:6a:2d:f0", name: "Netatmo climate sensor", type: "CLIMATE_SENSOR", address: null, deviceId: null },
    ],
    rules: [
      { id: "r1", trigger: "Smoke detected", actions: ["Unlock all exits", "Notify fire department"], enabled: true, kind: "PREDEFINED", priority: "CRITICAL" },
      { id: "r2", trigger: "Security event confirmed", actions: ["Turn on all lights", "Start camera recording"], enabled: true, kind: "PREDEFINED", priority: "NORMAL" },
      { id: "r3", trigger: "Front + porch motion agree", actions: ["Send push alert to owner"], enabled: true, kind: "CUSTOM", priority: "NORMAL" },
      { id: "r4", trigger: "Front door opened while Away", actions: ["Send push alert to owner"], enabled: true, kind: "CUSTOM", priority: "NORMAL" },
      { id: "r5", trigger: "No motion in hallway for 8 hrs", actions: ["Notify wellness contact"], enabled: false, kind: "CUSTOM", priority: "NORMAL" },
    ],
    alerts: [
      { id: "a1", title: "Smoke detected in the kitchen", description: "Exits were unlocked and the fire department was notified.", severity: "CRITICAL", status: "OPEN", createdAt: minutesAgo(6), deviceId: "d4", correlatedSensorCount: 2 },
      { id: "a2", title: "Smoke detector battery low", description: "Kitchen smoke & gas detector is at 12 % battery. Replace within 3 days.", severity: "WARNING", status: "OPEN", createdAt: minutesAgo(45), deviceId: "d4", correlatedSensorCount: 1 },
      { id: "a3", title: "Back door unlocked while Away", description: "Unlocked for 15 minutes while the house is set to Away.", severity: "WARNING", status: "OPEN", createdAt: minutesAgo(15), deviceId: "d6", correlatedSensorCount: 1 },
      { id: "a4", title: "Porch motion light went offline", description: "No signal for over 3 hours. Check the battery.", severity: "INFO", status: "ACKNOWLEDGED", createdAt: minutesAgo(190), deviceId: "d3", correlatedSensorCount: 1 },
    ],
    channels: [
      { type: "PUSH", enabled: true },
      { type: "EMAIL", enabled: true },
      { type: "SMS", enabled: true },
      { type: "EMERGENCY_CALL", enabled: false },
    ],
    activity: [
      { id: "e1", text: "Back door left unlocked for 15 min", tone: "warning", timestamp: minutesAgo(15) },
      { id: "e2", text: "House armed to Away by Navn", tone: "success", timestamp: minutesAgo(40) },
      { id: "e3", text: "Smoke sensor low battery (12 %)", tone: "danger", timestamp: minutesAgo(45) },
      { id: "e4", text: "Hallway motion cleared, 2 sensors agree", tone: "info", timestamp: minutesAgo(70) },
    ],
    analytics: {
      anomalyDays: [
        { label: "Mon", eventCount: 12, flagged: false },
        { label: "Tue", eventCount: 18, flagged: false },
        { label: "Wed", eventCount: 34, flagged: true },
        { label: "Thu", eventCount: 11, flagged: false },
        { label: "Fri", eventCount: 15, flagged: false },
        { label: "Sat", eventCount: 9, flagged: false },
        { label: "Sun", eventCount: 13, flagged: false },
      ],
      anomalyNote: "Wednesday's spike matched the confirmed kitchen smoke event and was flagged for review.",
      maintenance: [
        { deviceId: "d4", deviceName: "Kitchen smoke detector", detail: "About 3 days of battery left", batteryLevel: 12 },
        { deviceId: "d9", deviceName: "Hallway motion light", detail: "About 9 days of battery left", batteryLevel: 18 },
        { deviceId: "d3", deviceName: "Porch motion light", detail: "Offline for 3 hours. Replace battery", batteryLevel: 0 },
      ],
      energyTips: [
        "Lower the thermostat by 2 °C after 10 PM. Estimated saving: 6 % on heating.",
        "Living room lights stay on with no motion for 40 min on average. Add an auto-off rule.",
        "Garage heater runs while the house is Away. Schedule it to follow house mode.",
      ],
      wellness: { activityScore: 84, detail: "Daily activity is within the normal range. Last movement 12 min ago in the hallway." },
    },
  };
}
