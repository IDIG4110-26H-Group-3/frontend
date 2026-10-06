import type { Alert, NotificationChannel, NotificationChannelType } from "../model/domain/Alert";
import { toAlert, toNotificationChannel } from "../model/dto/AlertDto";
import type { AlertApi } from "../remote/api/AlertApi";
import type { RealtimeSource } from "../remote/RealtimeClient";
import { runCatching, type Result } from "@/util/Result";

export class AlertRepository {
  constructor(
    private readonly api: AlertApi,
    private readonly realtime: RealtimeSource,
  ) {}

  getAlerts(): Promise<Result<Alert[]>> {
    return runCatching(async () => (await this.api.getAlerts()).map(toAlert));
  }

  acknowledge(id: string): Promise<Result<Alert>> {
    return runCatching(async () => toAlert(await this.api.updateStatus(id, { status: "ACKNOWLEDGED" })));
  }

  dismiss(id: string): Promise<Result<Alert>> {
    return runCatching(async () => toAlert(await this.api.updateStatus(id, { status: "DISMISSED" })));
  }

  acknowledgeAll(): Promise<Result<Alert[]>> {
    return runCatching(async () => (await this.api.acknowledgeAll()).map(toAlert));
  }

  getChannels(): Promise<Result<NotificationChannel[]>> {
    return runCatching(async () => (await this.api.getChannels()).map(toNotificationChannel));
  }

  setChannelEnabled(type: NotificationChannelType, enabled: boolean): Promise<Result<NotificationChannel>> {
    return runCatching(async () => toNotificationChannel(await this.api.setChannelEnabled(type, enabled)));
  }

  /** New or changed alerts pushed by the backend. */
  observeAlerts(listener: (alert: Alert) => void): () => void {
    return this.realtime.subscribe((message) => {
      if (message.type === "ALERT_CREATED" || message.type === "ALERT_UPDATED") {
        listener(toAlert(message.payload));
      }
    });
  }
}
