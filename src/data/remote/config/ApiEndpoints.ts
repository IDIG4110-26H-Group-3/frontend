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
  DEVICES_AVAILABLE: "/devices/available",
  /**
   * @param id - Device id. It is URL-encoded.
   * @returns `/devices/{id}`
   */
  device: (id: string) => `/devices/${encodeURIComponent(id)}`,

  RULES: "/rules",
  /**
   * @param id - Rule id. It is URL-encoded.
   * @returns `/rules/{id}`
   */
  rule: (id: string) => `/rules/${encodeURIComponent(id)}`,

  ALERTS: "/alerts",
  /**
   * @param id - Alert id. It is URL-encoded.
   * @returns `/alerts/{id}`
   */
  alert: (id: string) => `/alerts/${encodeURIComponent(id)}`,
  ALERTS_ACKNOWLEDGE_ALL: "/alerts/acknowledge-all",
  NOTIFICATION_CHANNELS: "/notification-channels",
  /**
   * @param type - Channel type, e.g. `"EMAIL"`. It is URL-encoded.
   * @returns `/notification-channels/{type}`
   */
  notificationChannel: (type: string) => `/notification-channels/${encodeURIComponent(type)}`,

  ANALYTICS: "/analytics/summary",
} as const;
