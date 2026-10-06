export type HouseMode = "HOME" | "AWAY" | "NIGHT";

export const HOUSE_MODE_LABELS: Record<HouseMode, string> = {
  HOME: "Home",
  AWAY: "Away",
  NIGHT: "Night",
};

export interface HouseStatus {
  address: string;
  mode: HouseMode;
  armed: boolean;
  entrySensorsClosed: number;
  entrySensorsTotal: number;
}

export type ActivityTone = "danger" | "warning" | "success" | "info";

/** One line in the dashboard "Recent activity" feed. */
export interface ActivityEntry {
  id: string;
  text: string;
  tone: ActivityTone;
  timestamp: Date;
}
