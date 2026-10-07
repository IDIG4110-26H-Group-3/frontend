import type { Alert, NotificationChannel, NotificationChannelType } from "../model/domain/Alert";
import { toAlert, toNotificationChannel } from "../model/dto/AlertDto";
import type { AlertApi } from "../remote/api/AlertApi";
import type { RealtimeSource } from "../remote/RealtimeClient";
import { runCatching, type Result } from "@/util/Result";

/**
 * Alerts and notification channels for the UI.
 *
 * @remarks
 * Methods that return a `Result` never reject. Failures come back as
 * `{ ok: false, error }` with an `AppError`.
 */
export class AlertRepository {
  /**
   * @param api - Backend calls for alerts (HTTP or mock).
   * @param realtime - Source of pushed alert updates.
   */
  constructor(
    private readonly api: AlertApi,
    private readonly realtime: RealtimeSource,
  ) {}

  /**
   * Loads the active alerts.
   *
   * @returns Every alert except dismissed ones.
   */
  getAlerts(): Promise<Result<Alert[]>> {
    return runCatching(async () => (await this.api.getAlerts()).map(toAlert));
  }

  /**
   * Marks an alert as seen. It stays in the list.
   *
   * @param id - Alert id.
   * @returns The updated alert.
   */
  acknowledge(id: string): Promise<Result<Alert>> {
    return runCatching(async () => toAlert(await this.api.updateStatus(id, { status: "ACKNOWLEDGED" })));
  }

  /**
   * Dismisses an alert, which removes it from the active list.
   *
   * @param id - Alert id.
   * @returns The updated alert.
   */
  dismiss(id: string): Promise<Result<Alert>> {
    return runCatching(async () => toAlert(await this.api.updateStatus(id, { status: "DISMISSED" })));
  }

  /**
   * Acknowledges every open alert.
   *
   * @returns The active alerts after the change.
   */
  acknowledgeAll(): Promise<Result<Alert[]>> {
    return runCatching(async () => (await this.api.acknowledgeAll()).map(toAlert));
  }

  /**
   * Loads the notification channels.
   *
   * @returns All channels and whether each one is on.
   */
  getChannels(): Promise<Result<NotificationChannel[]>> {
    return runCatching(async () => (await this.api.getChannels()).map(toNotificationChannel));
  }

  /**
   * Turns a notification channel on or off.
   *
   * @param type - Which channel.
   * @param enabled - `true` to turn it on.
   * @returns The updated channel.
   */
  setChannelEnabled(type: NotificationChannelType, enabled: boolean): Promise<Result<NotificationChannel>> {
    return runCatching(async () => toNotificationChannel(await this.api.setChannelEnabled(type, enabled)));
  }

  /**
   * Listens for new or changed alerts pushed by the backend.
   *
   * @param listener - Called with the alert on every `ALERT_CREATED` or `ALERT_UPDATED` message.
   * @returns A function that stops listening.
   */
  observeAlerts(listener: (alert: Alert) => void): () => void {
    return this.realtime.subscribe((message) => {
      if (message.type === "ALERT_CREATED" || message.type === "ALERT_UPDATED") {
        listener(toAlert(message.payload));
      }
    });
  }
}
