import type { AlertDto, NotificationChannelDto, UpdateAlertStatusRequest } from "../../model/dto/AlertDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

/**
 * Backend calls for alerts and notification channels.
 * Implemented by {@link HttpAlertApi} and the mock backend.
 */
export interface AlertApi {
  /**
   * Fetches the active alerts.
   *
   * @returns Every alert except `DISMISSED` ones.
   */
  getAlerts(): Promise<AlertDto[]>;

  /**
   * Acknowledges or dismisses one alert.
   *
   * @param id - Alert id.
   * @param request - The new status.
   * @returns The updated alert.
   */
  updateStatus(id: string, request: UpdateAlertStatusRequest): Promise<AlertDto>;

  /**
   * Marks every `OPEN` alert as `ACKNOWLEDGED`.
   *
   * @returns The active alerts after the change.
   */
  acknowledgeAll(): Promise<AlertDto[]>;

  /**
   * Fetches the notification channels and whether each one is on.
   *
   * @returns All channels.
   */
  getChannels(): Promise<NotificationChannelDto[]>;

  /**
   * Turns a notification channel on or off.
   *
   * @param type - Channel type, e.g. `"EMAIL"`.
   * @param enabled - `true` to turn it on.
   * @returns The updated channel.
   */
  setChannelEnabled(type: string, enabled: boolean): Promise<NotificationChannelDto>;
}

/** {@link AlertApi} over HTTP. All methods reject with `AppError` on failure. */
export class HttpAlertApi implements AlertApi {
  /** @param http - Client used for the requests. */
  constructor(private readonly http: HttpClient) {}

  /** Sends `GET /alerts`. See {@link AlertApi.getAlerts}. */
  getAlerts() {
    return this.http.get<AlertDto[]>(ApiEndpoints.ALERTS);
  }

  /** Sends `PATCH /alerts/{id}`. See {@link AlertApi.updateStatus}. */
  updateStatus(id: string, request: UpdateAlertStatusRequest) {
    return this.http.patch<AlertDto>(ApiEndpoints.alert(id), request);
  }

  /** Sends `POST /alerts/acknowledge-all`. See {@link AlertApi.acknowledgeAll}. */
  acknowledgeAll() {
    return this.http.post<AlertDto[]>(ApiEndpoints.ALERTS_ACKNOWLEDGE_ALL);
  }

  /** Sends `GET /notification-channels`. See {@link AlertApi.getChannels}. */
  getChannels() {
    return this.http.get<NotificationChannelDto[]>(ApiEndpoints.NOTIFICATION_CHANNELS);
  }

  /** Sends `PATCH /notification-channels/{type}`. See {@link AlertApi.setChannelEnabled}. */
  setChannelEnabled(type: string, enabled: boolean) {
    return this.http.patch<NotificationChannelDto>(ApiEndpoints.notificationChannel(type), { enabled });
  }
}
