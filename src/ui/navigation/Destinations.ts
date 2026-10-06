import type { IconName } from "../components/common/Icon";

/** All routes in one place, like IHost's Destinations.kt. */
export const Destinations = {
  LOGIN: "/login",
  DASHBOARD: "/",
  DEVICES: "/devices",
  RULES: "/rules",
  ALERTS: "/alerts",
  ANALYTICS: "/analytics",
} as const;

export interface NavEntry {
  path: string;
  label: string;
  icon: IconName;
}

export const MAIN_NAV: NavEntry[] = [
  { path: Destinations.DASHBOARD, label: "Dashboard", icon: "dashboard" },
  { path: Destinations.DEVICES, label: "Devices", icon: "chip" },
  { path: Destinations.RULES, label: "Rules & automation", icon: "rules" },
  { path: Destinations.ALERTS, label: "Alerts", icon: "bell" },
  { path: Destinations.ANALYTICS, label: "Analytics", icon: "chart" },
];
