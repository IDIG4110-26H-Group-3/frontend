import { StateStore } from "@/util/StateStore";
import type { ApiConfig } from "./config/ApiConfig";
import { ApiEndpoints } from "./config/ApiEndpoints";

/**
 * Where the frontend is currently getting its data from.
 *
 *  LOCAL    – backend on the home network (SkyHigh server next to the sensors)
 *  CLOUD    – remote cloud backend (user is away from home)
 *  OFFLINE  – neither backend answered
 *  EMULATED – built-in mock backend (VITE_USE_MOCK=true)
 */
export type ConnectionMode = "CHECKING" | "LOCAL" | "CLOUD" | "OFFLINE" | "EMULATED";

export interface ConnectionState {
  mode: ConnectionMode;
  baseUrl: string | null;
  lastCheckedAt: Date | null;
}

type FetchFn = typeof fetch;

/**
 * Decides which backend to talk to. This is the frontend's part of the
 * edge-cloud hybrid: try the local backend first, fall back to cloud.
 * Repositories and ViewModels never need to know which one is active.
 */
export class ConnectionManager {
  readonly state = new StateStore<ConnectionState>({ mode: "CHECKING", baseUrl: null, lastCheckedAt: null });
  private timer: ReturnType<typeof setInterval> | null = null;
  private inFlight: Promise<ConnectionState> | null = null;

  constructor(
    private readonly config: ApiConfig,
    private readonly fetchFn: FetchFn = (...args) => fetch(...args),
  ) {}

  get baseUrl(): string | null {
    return this.state.value.baseUrl;
  }

  /** Probe backends and pick the best one. Concurrent calls share one probe. */
  resolve(): Promise<ConnectionState> {
    if (!this.inFlight) {
      this.inFlight = this.probe().finally(() => {
        this.inFlight = null;
      });
    }
    return this.inFlight;
  }

  /** Re-check periodically, e.g. when the user walks in or out of the house. */
  start(): void {
    void this.resolve();
    if (this.timer === null) {
      this.timer = setInterval(() => void this.resolve(), this.config.reconnectIntervalMs);
    }
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  /** Called by HttpClient after a network failure so we can switch backend. */
  reportNetworkFailure(): void {
    void this.resolve();
  }

  private async probe(): Promise<ConnectionState> {
    const { localApiUrl, cloudApiUrl, localProbeTimeoutMs, requestTimeoutMs } = this.config;
    let next: ConnectionState = { mode: "OFFLINE", baseUrl: null, lastCheckedAt: new Date() };

    if (localApiUrl && (await this.isHealthy(localApiUrl, localProbeTimeoutMs))) {
      next = { mode: "LOCAL", baseUrl: localApiUrl, lastCheckedAt: new Date() };
    } else if (cloudApiUrl && (await this.isHealthy(cloudApiUrl, requestTimeoutMs))) {
      next = { mode: "CLOUD", baseUrl: cloudApiUrl, lastCheckedAt: new Date() };
    }

    this.state.set(next);
    return next;
  }

  private async isHealthy(baseUrl: string, timeoutMs: number): Promise<boolean> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await this.fetchFn(baseUrl + ApiEndpoints.HEALTH, { signal: controller.signal });
      return response.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }
}
