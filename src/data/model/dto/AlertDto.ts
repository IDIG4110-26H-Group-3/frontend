import type {
  Alert,
  AlertSeverity,
  AlertStatus,
  NotificationChannel,
  NotificationChannelType,
} from "../domain/Alert";

/** Alert as sent by the backend. Dates are ISO-8601 strings. */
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

/** Notification channel as sent by the backend. */
export interface NotificationChannelDto {
  type: string;
  enabled: boolean;
}

/** Body of `PATCH /alerts/{id}`. An alert can't be set back to `OPEN`. */
export interface UpdateAlertStatusRequest {
  status: Exclude<AlertStatus, "OPEN">;
}

function severityOf(value: string): AlertSeverity {
  return value === "CRITICAL" || value === "WARNING" ? value : "INFO";
}

function statusOf(value: string): AlertStatus {
  return value === "ACKNOWLEDGED" || value === "DISMISSED" ? value : "OPEN";
}

/**
 * Converts an alert from the backend into the domain model.
 *
 * @param dto - Alert JSON from the backend.
 * @returns The alert with `createdAt` parsed to a `Date`.
 *
 * @remarks
 * Unknown `severity` values become `INFO` and unknown `status` values become
 * `OPEN`, so a new value on the backend never crashes the UI.
 */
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

/**
 * Converts a notification channel from the backend into the domain model.
 *
 * @param dto - Channel JSON from the backend.
 * @returns The channel. `type` is not validated.
 */
export function toNotificationChannel(dto: NotificationChannelDto): NotificationChannel {
  return { type: dto.type as NotificationChannelType, enabled: dto.enabled };
}
