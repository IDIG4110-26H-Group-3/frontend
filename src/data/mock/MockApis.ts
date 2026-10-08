import type { AuthApi } from "../remote/api/AuthApi";
import type { DeviceApi } from "../remote/api/DeviceApi";
import type { AlertApi } from "../remote/api/AlertApi";
import type { RuleApi } from "../remote/api/RuleApi";
import type { HouseApi } from "../remote/api/HouseApi";
import type { AnalyticsApi } from "../remote/api/AnalyticsApi";
import type { RealtimeListener, RealtimeSource } from "../remote/RealtimeClient";
import type { RealtimeMessageDto } from "../model/dto/RealtimeMessageDto";
import type { CreateDeviceRequest, CreateRoomRequest, UpdateDeviceRequest } from "../model/dto/DeviceDto";
import type { CreateRuleRequest } from "../model/dto/RuleDto";
import type { LoginRequest } from "../model/dto/UserDto";
import type { UpdateAlertStatusRequest } from "../model/dto/AlertDto";
import type { UpdateHouseModeRequest } from "../model/dto/HouseDto";
import type { TokenStore } from "../remote/TokenStore";
import { AppError } from "@/util/Result";
import type { MockDatabase } from "./MockDatabase";

/*
 * Emulated backend used when VITE_USE_MOCK=true. Each class implements the
 * same interface as its Http* counterpart (see that interface for the full
 * contract) on top of an in-memory MockDatabase. Every call waits about
 * 250 ms to imitate network latency and returns a copy, so callers can't
 * change the stored data by accident.
 */

/** Password accepted by the emulated backend. Shown on the login screen. */
export const MOCK_PASSWORD = "demo1234";

const LATENCY_MS = 250;
const delay = (ms = LATENCY_MS) => new Promise((resolve) => setTimeout(resolve, ms));
const copy = <T>(value: T): T => structuredClone(value);

/** Emulated realtime stream, shared by all mock APIs and the sensor emulator. */
export class MockRealtime implements RealtimeSource {
  private listeners = new Set<RealtimeListener>();

  /**
   * Starts receiving emulated messages.
   *
   * @param listener - Called once for every emitted message.
   * @returns A function that stops the subscription.
   */
  subscribe(listener: RealtimeListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Sends a message to every subscriber, like the backend pushing an SSE event.
   *
   * @param message - The message. Listeners get a copy.
   */
  emit(message: RealtimeMessageDto) {
    const snapshot = copy(message);
    this.listeners.forEach((listener) => listener(snapshot));
  }
}

function notFound(what: string): never {
  throw new AppError("NOT_FOUND", `${what} not found`, 404);
}

/** Emulated {@link AuthApi}. Any email works with {@link MOCK_PASSWORD}. */
export class MockAuthApi implements AuthApi {
  /**
   * @param db - The emulated data.
   * @param tokens - Checked by {@link MockAuthApi.me} to see whether the user is signed in.
   */
  constructor(private readonly db: MockDatabase, private readonly tokens: TokenStore) {}

  /**
   * Signs in the mock user with the given email.
   *
   * @param request - Any email, plus the password {@link MOCK_PASSWORD}.
   * @returns A fake token and the mock user.
   * @throws {@link AppError} `UNAUTHORIZED` when the password is wrong.
   */
  async login(request: LoginRequest) {
    await delay();
    if (request.password !== MOCK_PASSWORD) {
      throw new AppError("UNAUTHORIZED", "Wrong email or password", 401);
    }
    return { token: `mock-${Date.now()}`, user: copy({ ...this.db.user, email: request.email }) };
  }

  /** Does nothing apart from the fake latency. */
  async logout() {
    await delay(100);
  }

  /**
   * @returns The mock user.
   * @throws {@link AppError} `UNAUTHORIZED` when no token is stored.
   */
  async me() {
    await delay(100);
    if (!this.tokens.get()) throw new AppError("UNAUTHORIZED", "Not signed in", 401);
    return copy(this.db.user);
  }
}

/** Emulated {@link DeviceApi}. Changes are pushed through {@link MockRealtime}. */
export class MockDeviceApi implements DeviceApi {
  /**
   * @param db - The emulated data.
   * @param realtime - Where device changes are pushed.
   */
  constructor(private readonly db: MockDatabase, private readonly realtime: MockRealtime) {}

  /** @returns All rooms in the mock database. */
  async getRooms() {
    await delay();
    return copy(this.db.rooms);
  }

  /**
   * Adds a room.
   *
   * @param request - Name of the new room.
   * @returns The created room.
   * @throws {@link AppError} `VALIDATION` when the name is empty or a room
   * with that name already exists.
   */
  async createRoom(request: CreateRoomRequest) {
    await delay();
    const name = request.name.trim();
    if (!name) throw new AppError("VALIDATION", "Give the room a name.", 422);
    if (this.db.rooms.some((r) => r.name.toLowerCase() === name.toLowerCase())) {
      throw new AppError("VALIDATION", `A room called "${name}" already exists.`, 422);
    }
    const room = { id: `room${this.db.nextId++}`, name };
    this.db.rooms.push(room);
    return copy(room);
  }

  /** @returns All devices in the mock database. */
  async getDevices() {
    await delay();
    return copy(this.db.devices);
  }

  /** @returns Network devices that aren't registered yet. */
  async getAvailableDevices() {
    await delay(600); // A network scan takes a moment.
    return copy(this.db.networkDevices.filter((n) => n.deviceId === null).map(({ deviceId: _, ...dto }) => dto));
  }

  /**
   * Registers a network device as online, switched on and at 100 % battery,
   * and pushes `DEVICE_UPDATED`. The type comes from the network device.
   *
   * @param request - Network id, name and room.
   * @returns The created device.
   * @throws {@link AppError} `VALIDATION` when the name is empty or the
   * network device is unknown or already registered.
   */
  async createDevice(request: CreateDeviceRequest) {
    await delay();
    if (!request.name) throw new AppError("VALIDATION", "Give the device a name.", 400);
    const networkDevice = this.db.networkDevices.find((n) => n.networkId === request.networkId);
    if (!networkDevice || networkDevice.deviceId !== null) {
      throw new AppError("VALIDATION", "That device is no longer available on the network.", 400);
    }
    const device = {
      id: `d${this.db.nextId++}`,
      name: request.name,
      type: networkDevice.type,
      roomId: request.roomId,
      online: true,
      enabled: true,
      batteryLevel: 100,
      stateText: "Just added",
      lastSeen: new Date().toISOString(),
    };
    this.db.devices.push(device);
    networkDevice.deviceId = device.id;
    this.realtime.emit({ type: "DEVICE_UPDATED", payload: device });
    return copy(device);
  }

  /**
   * Applies the changes and pushes `DEVICE_UPDATED`.
   *
   * @param id - Device id.
   * @param request - The fields to change.
   * @returns The updated device.
   * @throws {@link AppError} `NOT_FOUND` for an unknown id, or `SERVER` (503)
   * when the device is offline.
   */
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

  /**
   * Removes the device and pushes `DEVICE_REMOVED`. A device added from the
   * network list becomes available again.
   *
   * @param id - Device id.
   * @throws {@link AppError} `NOT_FOUND` for an unknown id.
   */
  async deleteDevice(id: string) {
    await delay();
    const index = this.db.devices.findIndex((d) => d.id === id);
    if (index < 0) notFound("Device");
    this.db.devices.splice(index, 1);
    const networkDevice = this.db.networkDevices.find((n) => n.deviceId === id);
    if (networkDevice) networkDevice.deviceId = null;
    this.realtime.emit({ type: "DEVICE_REMOVED", payload: { id } });
  }
}

/** Emulated {@link AlertApi}. Status changes are pushed through {@link MockRealtime}. */
export class MockAlertApi implements AlertApi {
  /**
   * @param db - The emulated data.
   * @param realtime - Where alert changes are pushed.
   */
  constructor(private readonly db: MockDatabase, private readonly realtime: MockRealtime) {}

  /** @returns All alerts except dismissed ones. */
  async getAlerts() {
    await delay();
    return copy(this.db.alerts.filter((a) => a.status !== "DISMISSED"));
  }

  /**
   * Sets the alert's status and pushes `ALERT_UPDATED`.
   *
   * @param id - Alert id.
   * @param request - The new status.
   * @returns The updated alert.
   * @throws {@link AppError} `NOT_FOUND` for an unknown id.
   */
  async updateStatus(id: string, request: UpdateAlertStatusRequest) {
    await delay();
    const alert = this.db.alerts.find((a) => a.id === id) ?? notFound("Alert");
    alert.status = request.status;
    this.realtime.emit({ type: "ALERT_UPDATED", payload: alert });
    return copy(alert);
  }

  /**
   * Acknowledges every open alert, pushing `ALERT_UPDATED` for each one.
   *
   * @returns All alerts except dismissed ones.
   */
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

  /** @returns All notification channels. */
  async getChannels() {
    await delay();
    return copy(this.db.channels);
  }

  /**
   * @param type - Channel type.
   * @param enabled - `true` to turn it on.
   * @returns The updated channel.
   * @throws {@link AppError} `NOT_FOUND` for an unknown channel type.
   */
  async setChannelEnabled(type: string, enabled: boolean) {
    await delay();
    const channel = this.db.channels.find((c) => c.type === type) ?? notFound("Channel");
    channel.enabled = enabled;
    return copy(channel);
  }
}

/** Emulated {@link RuleApi}. Rules are stored but never executed. */
export class MockRuleApi implements RuleApi {
  /** @param db - The emulated data. */
  constructor(private readonly db: MockDatabase) {}

  /** @returns All rules. */
  async getRules() {
    await delay();
    return copy(this.db.rules);
  }

  /**
   * Adds a custom rule that is switched on.
   *
   * @param request - Trigger, actions and priority.
   * @returns The created rule.
   * @throws {@link AppError} `VALIDATION` when no actions are given.
   */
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

  /**
   * @param id - Rule id.
   * @param enabled - `true` to turn it on.
   * @returns The updated rule.
   * @throws {@link AppError} `NOT_FOUND` for an unknown id.
   */
  async setEnabled(id: string, enabled: boolean) {
    await delay();
    const rule = this.db.rules.find((r) => r.id === id) ?? notFound("Rule");
    rule.enabled = enabled;
    return copy(rule);
  }

  /**
   * @param id - Rule id.
   * @throws {@link AppError} `NOT_FOUND` for an unknown id, or `VALIDATION`
   * for a predefined rule.
   */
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

/** Emulated {@link HouseApi}. Mode changes are pushed through {@link MockRealtime}. */
export class MockHouseApi implements HouseApi {
  /**
   * @param db - The emulated data.
   * @param realtime - Where status and activity changes are pushed.
   */
  constructor(private readonly db: MockDatabase, private readonly realtime: MockRealtime) {}

  /** @returns The house status. */
  async getStatus() {
    await delay();
    return copy(this.db.house);
  }

  /**
   * Sets the mode (any mode other than `HOME` arms the house), adds an
   * activity entry, and pushes `HOUSE_UPDATED` and `ACTIVITY`.
   *
   * @param request - The new mode.
   * @returns The house status after the change.
   */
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

  /**
   * @param limit - Maximum number of entries.
   * @returns Entries, newest first.
   */
  async getActivity(limit: number) {
    await delay();
    return copy(this.db.activity.slice(0, limit));
  }
}

/** Emulated {@link AnalyticsApi} that returns a fixed summary. */
export class MockAnalyticsApi implements AnalyticsApi {
  /** @param db - The emulated data. */
  constructor(private readonly db: MockDatabase) {}

  /** @returns The fixed summary from the mock database. */
  async getSummary() {
    await delay(400);
    return copy(this.db.analytics);
  }
}
