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

/** Result of the latest backend check. */
export interface ConnectionState {
  mode: ConnectionMode;
  /** Base URL of the active backend, or `null` when offline or still checking. */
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
  /** Observable connection state. The sidebar subscribes to show the current mode. */
  readonly state = new StateStore<ConnectionState>({ mode: "CHECKING", baseUrl: null, lastCheckedAt: null });
  private timer: ReturnType<typeof setInterval> | null = null;
  private inFlight: Promise<ConnectionState> | null = null;

  /**
   * @param config - Backend URLs and timeouts.
   * @param fetchFn - `fetch` implementation. Tests pass a fake here.
   */
  constructor(
    private readonly config: ApiConfig,
    private readonly fetchFn: FetchFn = (...args) => fetch(...args),
  ) {}

  /** Base URL of the active backend, or `null` if none has been found yet. */
  get baseUrl(): string | null {
    return this.state.value.baseUrl;
  }

  /**
   * Probes the backends and picks the best one: local first, then cloud.
   * Concurrent calls share one probe.
   *
   * @returns The new state, which is also published on {@link ConnectionManager.state}.
   * Never rejects; when no backend answers, the mode is `OFFLINE`.
   */
  resolve(): Promise<ConnectionState> {
    if (!this.inFlight) {
      this.inFlight = this.probe().finally(() => {
        this.inFlight = null;
      });
    }
    return this.inFlight;
  }

  /**
   * Probes now, then again every {@link ApiConfig.reconnectIntervalMs}, so the
   * app switches backend when the user walks in or out of the house.
   * Calling it again while running has no extra effect.
   */
  start(): void {
    void this.resolve();
    if (this.timer === null) {
      this.timer = setInterval(() => void this.resolve(), this.config.reconnectIntervalMs);
    }
  }

  /** Stops the periodic checks started by {@link ConnectionManager.start}. */
  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  /**
   * Starts a new probe right away. Called by `HttpClient` and the realtime
   * client after a network failure, so the app can switch backend quickly.
   */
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
