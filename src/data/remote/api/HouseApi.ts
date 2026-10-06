import type { ActivityEntryDto, HouseStatusDto, UpdateHouseModeRequest } from "../../model/dto/HouseDto";
import type { HttpClient } from "../HttpClient";
import { ApiEndpoints } from "../config/ApiEndpoints";

export interface HouseApi {
  getStatus(): Promise<HouseStatusDto>;
  setMode(request: UpdateHouseModeRequest): Promise<HouseStatusDto>;
  getActivity(limit: number): Promise<ActivityEntryDto[]>;
}

export class HttpHouseApi implements HouseApi {
  constructor(private readonly http: HttpClient) {}
  getStatus() {
    return this.http.get<HouseStatusDto>(ApiEndpoints.HOUSE);
  }
  setMode(request: UpdateHouseModeRequest) {
    return this.http.put<HouseStatusDto>(ApiEndpoints.HOUSE_MODE, request);
  }
  getActivity(limit: number) {
    return this.http.get<ActivityEntryDto[]>(`${ApiEndpoints.ACTIVITY}?limit=${limit}`);
  }
}
