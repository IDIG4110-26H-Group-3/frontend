import type { ActivityEntry, HouseMode, HouseStatus } from "../model/domain/House";
import { toActivityEntry, toHouseStatus } from "../model/dto/HouseDto";
import type { HouseApi } from "../remote/api/HouseApi";
import type { RealtimeSource } from "../remote/RealtimeClient";
import { runCatching, type Result } from "@/util/Result";

export class HouseRepository {
  constructor(
    private readonly api: HouseApi,
    private readonly realtime: RealtimeSource,
  ) {}

  getStatus(): Promise<Result<HouseStatus>> {
    return runCatching(async () => toHouseStatus(await this.api.getStatus()));
  }

  setMode(mode: HouseMode): Promise<Result<HouseStatus>> {
    return runCatching(async () => toHouseStatus(await this.api.setMode({ mode })));
  }

  getActivity(limit = 8): Promise<Result<ActivityEntry[]>> {
    return runCatching(async () => (await this.api.getActivity(limit)).map(toActivityEntry));
  }

  observeStatus(listener: (status: HouseStatus) => void): () => void {
    return this.realtime.subscribe((message) => {
      if (message.type === "HOUSE_UPDATED") listener(toHouseStatus(message.payload));
    });
  }

  observeActivity(listener: (entry: ActivityEntry) => void): () => void {
    return this.realtime.subscribe((message) => {
      if (message.type === "ACTIVITY") listener(toActivityEntry(message.payload));
    });
  }
}
