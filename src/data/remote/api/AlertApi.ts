import type { AlertDto, NotificationChannelDto, UpdateAlertStatusRequest } from "../../model/dto/AlertDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

export interface AlertApi {
  getAlerts(): Promise<AlertDto[]>;
  updateStatus(id: string, request: UpdateAlertStatusRequest): Promise<AlertDto>;
  acknowledgeAll(): Promise<AlertDto[]>;
  getChannels(): Promise<NotificationChannelDto[]>;
  setChannelEnabled(type: string, enabled: boolean): Promise<NotificationChannelDto>;
}

export class HttpAlertApi implements AlertApi {
  constructor(private readonly http: HttpClient) {}
  getAlerts() {
    return this.http.get<AlertDto[]>(ApiEndpoints.ALERTS);
  }
  updateStatus(id: string, request: UpdateAlertStatusRequest) {
    return this.http.patch<AlertDto>(ApiEndpoints.alert(id), request);
  }
  acknowledgeAll() {
    return this.http.post<AlertDto[]>(ApiEndpoints.ALERTS_ACKNOWLEDGE_ALL);
  }
  getChannels() {
    return this.http.get<NotificationChannelDto[]>(ApiEndpoints.NOTIFICATION_CHANNELS);
  }
  setChannelEnabled(type: string, enabled: boolean) {
    return this.http.patch<NotificationChannelDto>(ApiEndpoints.notificationChannel(type), { enabled });
  }
}
