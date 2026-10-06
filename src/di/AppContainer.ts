import { readApiConfig, type ApiConfig } from "@/data/remote/config/ApiConfig";
import { ConnectionManager } from "@/data/remote/ConnectionManager";
import { HttpClient } from "@/data/remote/HttpClient";
import { TokenStore } from "@/data/remote/TokenStore";
import { SseRealtimeClient, type RealtimeSource } from "@/data/remote/RealtimeClient";
import { HttpAuthApi, type AuthApi } from "@/data/remote/api/AuthApi";
import { HttpDeviceApi, type DeviceApi } from "@/data/remote/api/DeviceApi";
import { HttpAlertApi, type AlertApi } from "@/data/remote/api/AlertApi";
import { HttpRuleApi, type RuleApi } from "@/data/remote/api/RuleApi";
import { HttpHouseApi, type HouseApi } from "@/data/remote/api/HouseApi";
import { HttpAnalyticsApi, type AnalyticsApi } from "@/data/remote/api/AnalyticsApi";
import { createMockDatabase } from "@/data/mock/MockDatabase";
import {
  MockAlertApi,
  MockAnalyticsApi,
  MockAuthApi,
  MockDeviceApi,
  MockHouseApi,
  MockRealtime,
  MockRuleApi,
} from "@/data/mock/MockApis";
import { SensorEmulator } from "@/data/mock/SensorEmulator";
import { AuthRepository } from "@/data/repository/AuthRepository";
import { DeviceRepository } from "@/data/repository/DeviceRepository";
import { AlertRepository } from "@/data/repository/AlertRepository";
import { RuleRepository } from "@/data/repository/RuleRepository";
import { HouseRepository } from "@/data/repository/HouseRepository";
import { AnalyticsRepository } from "@/data/repository/AnalyticsRepository";
import { SessionViewModel } from "@/viewmodel/SessionViewModel";

export interface Repositories {
  auth: AuthRepository;
  devices: DeviceRepository;
  alerts: AlertRepository;
  rules: RuleRepository;
  house: HouseRepository;
  analytics: AnalyticsRepository;
}

/**
 * Manual dependency injection – builds the whole data layer once.
 * IHost created repositories inside each ViewModel; here they are built
 * in one place and passed in, so tests can swap in fakes easily.
 *
 * VITE_USE_MOCK decides whether the APIs are HTTP (real Kotlin backend)
 * or the in-browser emulator. Nothing above the API layer changes.
 */
export class AppContainer {
  readonly config: ApiConfig;
  readonly tokens = new TokenStore();
  readonly connection: ConnectionManager;
  readonly repositories: Repositories;
  readonly sessionViewModel: SessionViewModel;
  private readonly emulator: SensorEmulator | null;

  constructor(config: ApiConfig = readApiConfig()) {
    this.config = config;
    this.connection = new ConnectionManager(config);

    let apis: { auth: AuthApi; devices: DeviceApi; alerts: AlertApi; rules: RuleApi; house: HouseApi; analytics: AnalyticsApi };
    let realtime: RealtimeSource;

    if (config.useMock) {
      const db = createMockDatabase();
      const mockRealtime = new MockRealtime();
      realtime = mockRealtime;
      this.emulator = new SensorEmulator(db, mockRealtime);
      apis = {
        auth: new MockAuthApi(db, this.tokens),
        devices: new MockDeviceApi(db, mockRealtime),
        alerts: new MockAlertApi(db, mockRealtime),
        rules: new MockRuleApi(db),
        house: new MockHouseApi(db, mockRealtime),
        analytics: new MockAnalyticsApi(db),
      };
      this.connection.state.set({ mode: "EMULATED", baseUrl: "emulated", lastCheckedAt: new Date() });
    } else {
      const http = new HttpClient(this.connection, this.tokens, config.requestTimeoutMs);
      realtime = new SseRealtimeClient(this.connection, this.tokens);
      this.emulator = null;
      apis = {
        auth: new HttpAuthApi(http),
        devices: new HttpDeviceApi(http),
        alerts: new HttpAlertApi(http),
        rules: new HttpRuleApi(http),
        house: new HttpHouseApi(http),
        analytics: new HttpAnalyticsApi(http),
      };
    }

    this.repositories = {
      auth: new AuthRepository(apis.auth, this.tokens),
      devices: new DeviceRepository(apis.devices, realtime),
      alerts: new AlertRepository(apis.alerts, realtime),
      rules: new RuleRepository(apis.rules),
      house: new HouseRepository(apis.house, realtime),
      analytics: new AnalyticsRepository(apis.analytics),
    };

    this.sessionViewModel = new SessionViewModel(this.repositories.auth);
  }

  start(): void {
    if (!this.config.useMock) this.connection.start();
    this.emulator?.start();
    this.sessionViewModel.start();
  }

  stop(): void {
    this.connection.stop();
    this.emulator?.stop();
  }
}
