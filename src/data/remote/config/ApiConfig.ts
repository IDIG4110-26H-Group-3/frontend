/**
 * Runtime configuration, read from Vite env variables (see .env.example).
 * Equivalent to IHost's ApiEndpoints/BASE_URL, but with two backends:
 *
 *  - localApiUrl: backend on the SkyHigh NTNU server, same network as
 *    the sensors/emulators. Preferred when reachable (low latency).
 *  - cloudApiUrl: cloud backend for remote access when not home.
 */
export interface ApiConfig {
  useMock: boolean;
  localApiUrl: string | null;
  cloudApiUrl: string | null;
  localProbeTimeoutMs: number;
  requestTimeoutMs: number;
  /** How often to re-check which backend is reachable. */
  reconnectIntervalMs: number;
}

function clean(url: string | undefined): string | null {
  const trimmed = (url ?? "").trim().replace(/\/+$/, "");
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Builds the API configuration from Vite env variables.
 *
 * @param env - Variables to read. Defaults to `import.meta.env`; tests pass a plain object.
 * @returns The configuration. Mock mode is on unless `VITE_USE_MOCK` is
 * `"false"`. Blank URLs become `null` and trailing slashes are removed.
 * Timeouts default to 1500 ms (local probe) and 8000 ms (requests).
 */
export function readApiConfig(env: Record<string, string | undefined> = import.meta.env): ApiConfig {
  return {
    useMock: (env.VITE_USE_MOCK ?? "true").toLowerCase() === "true",
    localApiUrl: clean(env.VITE_LOCAL_API_URL),
    cloudApiUrl: clean(env.VITE_CLOUD_API_URL),
    localProbeTimeoutMs: Number(env.VITE_LOCAL_PROBE_TIMEOUT_MS ?? 1500),
    requestTimeoutMs: Number(env.VITE_REQUEST_TIMEOUT_MS ?? 8000),
    reconnectIntervalMs: 30_000,
  };
}
