export type AlertSeverity = "CRITICAL" | "WARNING" | "INFO";
export type AlertStatus = "OPEN" | "ACKNOWLEDGED" | "DISMISSED";

export interface Alert {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  status: AlertStatus;
  createdAt: Date;
  deviceId: string | null;
  /** How many sensors agreed on this incident (multi-sensor correlation). */
  correlatedSensorCount: number;
}

/** Lower number = more urgent. Used to sort alerts by severity. */
export const SEVERITY_RANK: Record<AlertSeverity, number> = {
  CRITICAL: 0,
  WARNING: 1,
  INFO: 2,
};

export type NotificationChannelType = "PUSH" | "EMAIL" | "SMS" | "EMERGENCY_CALL";

export interface NotificationChannel {
  type: NotificationChannelType;
  enabled: boolean;
}

export const CHANNEL_LABELS: Record<NotificationChannelType, string> = {
  PUSH: "Push notification",
  EMAIL: "Email",
  SMS: "SMS",
  EMERGENCY_CALL: "Emergency response centre",
};
