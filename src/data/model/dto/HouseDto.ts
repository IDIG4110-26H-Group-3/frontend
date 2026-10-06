import type { ActivityEntry, ActivityTone, HouseMode, HouseStatus } from "../domain/House";

export interface HouseStatusDto {
  address: string;
  mode: string;
  armed: boolean;
  entrySensorsClosed: number;
  entrySensorsTotal: number;
}

export interface ActivityEntryDto {
  id: string;
  text: string;
  tone: string;
  timestamp: string;
}

export interface UpdateHouseModeRequest {
  mode: HouseMode;
}

function modeOf(value: string): HouseMode {
  return value === "AWAY" || value === "NIGHT" ? value : "HOME";
}

const TONES: ActivityTone[] = ["danger", "warning", "success", "info"];

export function toHouseStatus(dto: HouseStatusDto): HouseStatus {
  return {
    address: dto.address,
    mode: modeOf(dto.mode),
    armed: dto.armed,
    entrySensorsClosed: dto.entrySensorsClosed,
    entrySensorsTotal: dto.entrySensorsTotal,
  };
}

export function toActivityEntry(dto: ActivityEntryDto): ActivityEntry {
  const tone = dto.tone.toLowerCase() as ActivityTone;
  return {
    id: dto.id,
    text: dto.text,
    tone: TONES.includes(tone) ? tone : "info",
    timestamp: new Date(dto.timestamp),
  };
}
