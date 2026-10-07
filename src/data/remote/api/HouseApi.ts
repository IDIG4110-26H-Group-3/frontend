import type { ActivityEntryDto, HouseStatusDto, UpdateHouseModeRequest } from "../../model/dto/HouseDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

/**
 * Backend calls for the house status and the activity feed.
 * Implemented by {@link HttpHouseApi} and the mock backend.
 */
export interface HouseApi {
  /**
   * Fetches the house status: mode, armed state and entry sensors.
   *
   * @returns The current house status.
   */
  getStatus(): Promise<HouseStatusDto>;

  /**
   * Switches the house mode (Home, Away or Night).
   *
   * @param request - The new mode.
   * @returns The house status after the change.
   */
  setMode(request: UpdateHouseModeRequest): Promise<HouseStatusDto>;

  /**
   * Fetches the latest activity feed entries.
   *
   * @param limit - Maximum number of entries to return.
   * @returns Entries, newest first.
   */
  getActivity(limit: number): Promise<ActivityEntryDto[]>;
}

/** {@link HouseApi} over HTTP. All methods reject with `AppError` on failure. */
export class HttpHouseApi implements HouseApi {
  /** @param http - Client used for the requests. */
  constructor(private readonly http: HttpClient) {}

  /** Sends `GET /house`. See {@link HouseApi.getStatus}. */
  getStatus() {
    return this.http.get<HouseStatusDto>(ApiEndpoints.HOUSE);
  }

  /** Sends `PUT /house/mode`. See {@link HouseApi.setMode}. */
  setMode(request: UpdateHouseModeRequest) {
    return this.http.put<HouseStatusDto>(ApiEndpoints.HOUSE_MODE, request);
  }

  /** Sends `GET /house/activity?limit={limit}`. See {@link HouseApi.getActivity}. */
  getActivity(limit: number) {
    return this.http.get<ActivityEntryDto[]>(`${ApiEndpoints.ACTIVITY}?limit=${limit}`);
  }
}
