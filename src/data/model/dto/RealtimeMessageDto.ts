import type { ActivityEntryDto, HouseStatusDto } from "./HouseDto";
import type { AlertDto } from "./AlertDto";
import type { DeviceDto } from "./DeviceDto";

/**
 * Messages pushed by the backend over Server-Sent Events (GET /stream).
 * Each SSE message's `data` field is one of these as JSON.
 */
export type RealtimeMessageDto =
  | { type: "DEVICE_UPDATED"; payload: DeviceDto }
  | { type: "DEVICE_REMOVED"; payload: { id: string } }
  | { type: "ALERT_CREATED"; payload: AlertDto }
  | { type: "ALERT_UPDATED"; payload: AlertDto }
  | { type: "HOUSE_UPDATED"; payload: HouseStatusDto }
  | { type: "ACTIVITY"; payload: ActivityEntryDto };
