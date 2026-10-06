import type {
  Alert,
  AlertSeverity,
  AlertStatus,
  NotificationChannel,
  NotificationChannelType,
} from "../domain/Alert";

export interface AlertDto {
  id: string;
  title: string;
  description: string;
  severity: string;
  status: string;
  createdAt: string;
  deviceId: string | null;
  correlatedSensorCount: number;
}

export interface NotificationChannelDto {
  type: string;
  enabled: boolean;
}

export interface UpdateAlertStatusRequest {
  status: Exclude<AlertStatus, "OPEN">;
}

function severityOf(value: string): AlertSeverity {
  return value === "CRITICAL" || value === "WARNING" ? value : "INFO";
}

function statusOf(value: string): AlertStatus {
  return value === "ACKNOWLEDGED" || value === "DISMISSED" ? value : "OPEN";
}

export function toAlert(dto: AlertDto): Alert {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    severity: severityOf(dto.severity),
    status: statusOf(dto.status),
    createdAt: new Date(dto.createdAt),
    deviceId: dto.deviceId,
    correlatedSensorCount: dto.correlatedSensorCount,
  };
}

export function toNotificationChannel(dto: NotificationChannelDto): NotificationChannel {
  return { type: dto.type as NotificationChannelType, enabled: dto.enabled };
}
