import type { MockDatabase } from "./MockDatabase";
import type { MockRealtime } from "./MockApis";

/**
 * Makes the emulated house feel alive: climate readings drift and motion
 * lights report activity, pushed through the same realtime channel the
 * real backend will use. Stands in for the sensor emulators until the
 * Kotlin backend is connected.
 */
export class SensorEmulator {
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly db: MockDatabase,
    private readonly realtime: MockRealtime,
    private readonly intervalMs = 8000,
  ) {}

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), this.intervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private tick(): void {
    const now = new Date().toISOString();

    for (const device of this.db.devices) {
      if (!device.online || !device.enabled) continue;
      if (device.type === "CLIMATE_SENSOR") {
        const [tempPart] = device.stateText.split(" °C");
        const temp = Number.parseFloat(tempPart ?? "21") + (Math.random() - 0.5) * 0.4;
        const humidity = 35 + Math.round(Math.random() * 10);
        device.stateText = `${temp.toFixed(1)} °C · ${humidity} %`;
        device.lastSeen = now;
        this.realtime.emit({ type: "DEVICE_UPDATED", payload: device });
      }
    }

    if (Math.random() < 0.3) {
      const lights = this.db.devices.filter((d) => d.type === "MOTION_LIGHT" && d.online && d.enabled);
      const light = lights[Math.floor(Math.random() * lights.length)];
      if (light) {
        light.stateText = "Motion just now";
        light.lastSeen = now;
        this.realtime.emit({ type: "DEVICE_UPDATED", payload: light });
        const entry = { id: `e${this.db.nextId++}`, text: `Motion detected by ${light.name}`, tone: "info", timestamp: now };
        this.db.activity.unshift(entry);
        this.realtime.emit({ type: "ACTIVITY", payload: entry });
      }
    }
  }
}
