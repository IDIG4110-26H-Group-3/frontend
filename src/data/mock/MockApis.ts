import type { AuthApi } from "../remote/api/AuthApi";
import type { DeviceApi } from "../remote/api/DeviceApi";
import type { AlertApi } from "../remote/api/AlertApi";
import type { RuleApi } from "../remote/api/RuleApi";
import type { HouseApi } from "../remote/api/HouseApi";
import type { AnalyticsApi } from "../remote/api/AnalyticsApi";
import type { RealtimeListener, RealtimeSource } from "../remote/RealtimeClient";
import type { RealtimeMessageDto } from "../model/dto/RealtimeMessageDto";
import type { CreateDeviceRequest, UpdateDeviceRequest } from "../model/dto/DeviceDto";
import type { CreateRuleRequest } from "../model/dto/RuleDto";
import type { LoginRequest } from "../model/dto/UserDto";
import type { UpdateAlertStatusRequest } from "../model/dto/AlertDto";
import type { UpdateHouseModeRequest } from "../model/dto/HouseDto";
import type { TokenStore } from "../remote/TokenStore";
import { AppError } from "@/util/Result";
import type { MockDatabase } from "./MockDatabase";

/** Password accepted by the emulated backend. Shown on the login screen. */
export const MOCK_PASSWORD = "demo1234";

const LATENCY_MS = 250;
const delay = (ms = LATENCY_MS) => new Promise((resolve) => setTimeout(resolve, ms));
const copy = <T>(value: T): T => structuredClone(value);

/** Emulated realtime stream, shared by all mock APIs and the sensor emulator. */
export class MockRealtime implements RealtimeSource {
  private listeners = new Set<RealtimeListener>();
  subscribe(listener: RealtimeListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  emit(message: RealtimeMessageDto) {
    const snapshot = copy(message);
    this.listeners.forEach((listener) => listener(snapshot));
  }
}

function notFound(what: string): never {
  throw new AppError("NOT_FOUND", `${what} not found`, 404);
}

export class MockAuthApi implements AuthApi {
  constructor(private readonly db: MockDatabase, private readonly tokens: TokenStore) {}
  async login(request: LoginRequest) {
    await delay();
    if (request.password !== MOCK_PASSWORD) {
      throw new AppError("UNAUTHORIZED", "Wrong email or password", 401);
    }
    return { token: `mock-${Date.now()}`, user: copy({ ...this.db.user, email: request.email }) };
  }
  async logout() {
    await delay(100);
  }
  async me() {
    await delay(100);
    if (!this.tokens.get()) throw new AppError("UNAUTHORIZED", "Not signed in", 401);
    return copy(this.db.user);
  }
}

export class MockDeviceApi implements DeviceApi {
  constructor(private readonly db: MockDatabase, private readonly realtime: MockRealtime) {}
  async getRooms() {
    await delay();
    return copy(this.db.rooms);
  }
  async getDevices() {
    await delay();
    return copy(this.db.devices);
  }
  async createDevice(request: CreateDeviceRequest) {
    await delay();
    if (!request.name) throw new AppError("VALIDATION", "Give the device a name.", 400);
    const device = {
      id: `d${this.db.nextId++}`,
      name: request.name,
      type: request.type,
      roomId: request.roomId,
      online: true,
      enabled: true,
      batteryLevel: 100,
      stateText: "Just added",
      lastSeen: new Date().toISOString(),
    };
    this.db.devices.push(device);
    this.realtime.emit({ type: "DEVICE_UPDATED", payload: device });
    return copy(device);
  }
  async updateDevice(id: string, request: UpdateDeviceRequest) {
    await delay();
    const device = this.db.devices.find((d) => d.id === id) ?? notFound("Device");
    if (!device.online) throw new AppError("SERVER", "Device is offline", 503);
    Object.assign(device, request);
    if (request.enabled !== undefined && device.type === "MOTION_LIGHT") {
      device.stateText = request.enabled ? "No motion" : "Off";
    }
    device.lastSeen = new Date().toISOString();
    this.realtime.emit({ type: "DEVICE_UPDATED", payload: device });
    return copy(device);
  }
  async deleteDevice(id: string) {
    await delay();
    const index = this.db.devices.findIndex((d) => d.id === id);
    if (index < 0) notFound("Device");
    this.db.devices.splice(index, 1);
    this.realtime.emit({ type: "DEVICE_REMOVED", payload: { id } });
  }
}

export class MockAlertApi implements AlertApi {
  constructor(private readonly db: MockDatabase, private readonly realtime: MockRealtime) {}
  async getAlerts() {
    await delay();
    return copy(this.db.alerts.filter((a) => a.status !== "DISMISSED"));
  }
  async updateStatus(id: string, request: UpdateAlertStatusRequest) {
    await delay();
    const alert = this.db.alerts.find((a) => a.id === id) ?? notFound("Alert");
    alert.status = request.status;
    this.realtime.emit({ type: "ALERT_UPDATED", payload: alert });
    return copy(alert);
  }
  async acknowledgeAll() {
    await delay();
    this.db.alerts
      .filter((a) => a.status === "OPEN")
      .forEach((alert) => {
        alert.status = "ACKNOWLEDGED";
        this.realtime.emit({ type: "ALERT_UPDATED", payload: alert });
      });
    return copy(this.db.alerts.filter((a) => a.status !== "DISMISSED"));
  }
  async getChannels() {
    await delay();
    return copy(this.db.channels);
  }
  async setChannelEnabled(type: string, enabled: boolean) {
    await delay();
    const channel = this.db.channels.find((c) => c.type === type) ?? notFound("Channel");
    channel.enabled = enabled;
    return copy(channel);
  }
}

export class MockRuleApi implements RuleApi {
  constructor(private readonly db: MockDatabase) {}
  async getRules() {
    await delay();
    return copy(this.db.rules);
  }
  async createRule(request: CreateRuleRequest) {
    await delay();
    if (request.actions.length === 0) throw new AppError("VALIDATION", "Pick at least one action.", 400);
    const rule = {
      id: `r${this.db.nextId++}`,
      trigger: request.trigger,
      actions: request.actions,
      enabled: true,
      kind: "CUSTOM",
      priority: request.priority,
    };
    this.db.rules.push(rule);
    return copy(rule);
  }
  async setEnabled(id: string, enabled: boolean) {
    await delay();
    const rule = this.db.rules.find((r) => r.id === id) ?? notFound("Rule");
    rule.enabled = enabled;
    return copy(rule);
  }
  async deleteRule(id: string) {
    await delay();
    const index = this.db.rules.findIndex((r) => r.id === id);
    if (index < 0) notFound("Rule");
    if (this.db.rules[index]!.kind === "PREDEFINED") {
      throw new AppError("VALIDATION", "Predefined safety rules can be turned off but not deleted.", 400);
    }
    this.db.rules.splice(index, 1);
  }
}

export class MockHouseApi implements HouseApi {
  constructor(private readonly db: MockDatabase, private readonly realtime: MockRealtime) {}
  async getStatus() {
    await delay();
    return copy(this.db.house);
  }
  async setMode(request: UpdateHouseModeRequest) {
    await delay();
    this.db.house.mode = request.mode;
    this.db.house.armed = request.mode !== "HOME";
    const entry = {
      id: `e${this.db.nextId++}`,
      text: `House set to ${request.mode.charAt(0)}${request.mode.slice(1).toLowerCase()} by ${this.db.user.name.split(" ")[0]}`,
      tone: "success",
      timestamp: new Date().toISOString(),
    };
    this.db.activity.unshift(entry);
    this.realtime.emit({ type: "HOUSE_UPDATED", payload: this.db.house });
    this.realtime.emit({ type: "ACTIVITY", payload: entry });
    return copy(this.db.house);
  }
  async getActivity(limit: number) {
    await delay();
    return copy(this.db.activity.slice(0, limit));
  }
}

export class MockAnalyticsApi implements AnalyticsApi {
  constructor(private readonly db: MockDatabase) {}
  async getSummary() {
    await delay(400);
    return copy(this.db.analytics);
  }
}
