export interface AnomalyDay {
  label: string;
  eventCount: number;
  flagged: boolean;
}

export interface MaintenanceItem {
  deviceId: string;
  deviceName: string;
  detail: string;
  batteryLevel: number | null;
}

export interface WellnessSummary {
  activityScore: number; // 0–100
  detail: string;
}

export interface AnalyticsSummary {
  anomalyDays: AnomalyDay[];
  anomalyNote: string;
  maintenance: MaintenanceItem[];
  energyTips: string[];
  wellness: WellnessSummary | null;
}
