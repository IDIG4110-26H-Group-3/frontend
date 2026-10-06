/**
 * REST paths, relative to the active base URL (local or cloud).
 * Keep in sync with docs/API_CONTRACT.md and the Kotlin backend.
 */
export const ApiEndpoints = {
  HEALTH: "/health",
  STREAM: "/stream",

  LOGIN: "/auth/login",
  LOGOUT: "/auth/logout",
  ME: "/auth/me",

  HOUSE: "/house",
  HOUSE_MODE: "/house/mode",
  ACTIVITY: "/house/activity",

  ROOMS: "/rooms",
  DEVICES: "/devices",
  device: (id: string) => `/devices/${encodeURIComponent(id)}`,

  RULES: "/rules",
  rule: (id: string) => `/rules/${encodeURIComponent(id)}`,

  ALERTS: "/alerts",
  alert: (id: string) => `/alerts/${encodeURIComponent(id)}`,
  ALERTS_ACKNOWLEDGE_ALL: "/alerts/acknowledge-all",
  NOTIFICATION_CHANNELS: "/notification-channels",
  notificationChannel: (type: string) => `/notification-channels/${encodeURIComponent(type)}`,

  ANALYTICS: "/analytics/summary",
} as const;
