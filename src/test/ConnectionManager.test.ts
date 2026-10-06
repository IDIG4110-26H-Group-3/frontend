import { describe, expect, it } from "vitest";
import { ConnectionManager } from "@/data/remote/ConnectionManager";
import type { ApiConfig } from "@/data/remote/config/ApiConfig";

const config: ApiConfig = {
  useMock: false,
  localApiUrl: "http://local:8080/api",
  cloudApiUrl: "https://cloud.example/api",
  localProbeTimeoutMs: 50,
  requestTimeoutMs: 50,
  reconnectIntervalMs: 60_000,
};

function fetchReachable(reachable: string[]): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (reachable.some((base) => url.startsWith(base))) return new Response("ok", { status: 200 });
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
}

describe("ConnectionManager (edge-cloud selection)", () => {
  it("prefers the local backend when at home", async () => {
    const manager = new ConnectionManager(config, fetchReachable([config.localApiUrl!, config.cloudApiUrl!]));
    const state = await manager.resolve();
    expect(state.mode).toBe("LOCAL");
    expect(state.baseUrl).toBe(config.localApiUrl);
  });

  it("falls back to the cloud when the local server is unreachable", async () => {
    const manager = new ConnectionManager(config, fetchReachable([config.cloudApiUrl!]));
    expect((await manager.resolve()).mode).toBe("CLOUD");
  });

  it("reports offline when nothing answers", async () => {
    const manager = new ConnectionManager(config, fetchReachable([]));
    const state = await manager.resolve();
    expect(state.mode).toBe("OFFLINE");
    expect(state.baseUrl).toBeNull();
  });

  it("stays offline-safe when no cloud URL is configured yet", async () => {
    const manager = new ConnectionManager({ ...config, cloudApiUrl: null }, fetchReachable([]));
    expect((await manager.resolve()).mode).toBe("OFFLINE");
  });
});
