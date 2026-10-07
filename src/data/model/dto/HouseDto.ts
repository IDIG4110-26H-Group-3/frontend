import type { ActivityEntry, ActivityTone, HouseMode, HouseStatus } from "../domain/House";

/** House status as sent by the backend. */
export interface HouseStatusDto {
  address: string;
  mode: string;
  armed: boolean;
  entrySensorsClosed: number;
  entrySensorsTotal: number;
}

/** One activity feed entry as sent by the backend. */
export interface ActivityEntryDto {
  id: string;
  text: string;
  tone: string;
  timestamp: string;
}

/** Body of `PUT /house/mode`. */
export interface UpdateHouseModeRequest {
  mode: HouseMode;
}

function modeOf(value: string): HouseMode {
  return value === "AWAY" || value === "NIGHT" ? value : "HOME";
}

const TONES: ActivityTone[] = ["danger", "warning", "success", "info"];

/**
 * Converts the house status from the backend into the domain model.
 *
 * @param dto - Status JSON from the backend.
 * @returns The house status. Unknown `mode` values become `HOME`.
 */
export function toHouseStatus(dto: HouseStatusDto): HouseStatus {
  return {
    address: dto.address,
    mode: modeOf(dto.mode),
    armed: dto.armed,
    entrySensorsClosed: dto.entrySensorsClosed,
    entrySensorsTotal: dto.entrySensorsTotal,
  };
}

/**
 * Converts an activity feed entry from the backend into the domain model.
 *
 * @param dto - Activity JSON from the backend.
 * @returns The entry with `timestamp` parsed to a `Date`. `tone` is matched
 * case-insensitively, and unknown values become `info`.
 */
export function toActivityEntry(dto: ActivityEntryDto): ActivityEntry {
  const tone = dto.tone.toLowerCase() as ActivityTone;
  return {
    id: dto.id,
    text: dto.text,
    tone: TONES.includes(tone) ? tone : "info",
    timestamp: new Date(dto.timestamp),
  };
}
