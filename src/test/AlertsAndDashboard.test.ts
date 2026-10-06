import { describe, expect, it } from "vitest";
import type { Alert } from "@/data/model/domain/Alert";
import type { Device } from "@/data/model/domain/Device";
import { sortAlerts } from "@/viewmodel/AlertsViewModel";
import { buildRoomOverviews, summarizeDevices } from "@/viewmodel/DashboardViewModel";

const alert = (id: string, severity: Alert["severity"], status: Alert["status"], minutes: number, deviceId: string | null = null): Alert => ({
  id,
  title: id,
  description: "",
  severity,
  status,
  createdAt: new Date(Date.now() - minutes * 60_000),
  deviceId,
  correlatedSensorCount: 1,
});

const device = (id: string, roomId: string, extra: Partial<Device> = {}): Device => ({
  id,
  name: id,
  type: "MOTION_LIGHT",
  roomId,
  online: true,
  enabled: true,
  batteryLevel: 90,
  stateText: "",
  lastSeen: new Date(),
  ...extra,
});

describe("sortAlerts", () => {
  it("puts open alerts first, then by severity, then newest", () => {
    const sorted = sortAlerts([
      alert("info-open", "INFO", "OPEN", 1),
      alert("critical-ack", "CRITICAL", "ACKNOWLEDGED", 1),
      alert("warning-old", "WARNING", "OPEN", 60),
      alert("critical-open", "CRITICAL", "OPEN", 5),
      alert("warning-new", "WARNING", "OPEN", 2),
    ]);
    expect(sorted.map((a) => a.id)).toEqual(["critical-open", "warning-new", "warning-old", "info-open", "critical-ack"]);
  });
});

describe("dashboard helpers", () => {
  const rooms = [
    { id: "kitchen", name: "Kitchen" },
    { id: "garage", name: "Garage" },
    { id: "living", name: "Living room" },
  ];

  it("marks rooms with critical alerts, weak devices, or all normal", () => {
    const devices = [device("smoke", "kitchen"), device("light", "garage", { batteryLevel: 10 }), device("climate", "living")];
    const alerts = [alert("fire", "CRITICAL", "OPEN", 1, "smoke")];
    const health = buildRoomOverviews(rooms, devices, alerts).map((r) => r.health);
    expect(health).toEqual(["alert", "check", "normal"]);
  });

  it("counts online and offline devices", () => {
    expect(summarizeDevices([device("a", "x"), device("b", "x", { online: false })])).toEqual({ total: 2, online: 1, offline: 1 });
  });
});
