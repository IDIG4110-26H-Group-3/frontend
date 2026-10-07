import type { ActivityEntry, HouseMode, HouseStatus } from "../model/domain/House";
import { toActivityEntry, toHouseStatus } from "../model/dto/HouseDto";
import type { HouseApi } from "../remote/api/HouseApi";
import type { RealtimeSource } from "../remote/RealtimeClient";
import { runCatching, type Result } from "@/util/Result";

/**
 * House status and the activity feed for the UI.
 *
 * @remarks
 * Methods that return a `Result` never reject. Failures come back as
 * `{ ok: false, error }` with an `AppError`.
 */
export class HouseRepository {
  /**
   * @param api - Backend calls for the house (HTTP or mock).
   * @param realtime - Source of pushed status and activity updates.
   */
  constructor(
    private readonly api: HouseApi,
    private readonly realtime: RealtimeSource,
  ) {}

  /**
   * Loads the house status.
   *
   * @returns Mode, armed state and entry sensor counts.
   */
  getStatus(): Promise<Result<HouseStatus>> {
    return runCatching(async () => toHouseStatus(await this.api.getStatus()));
  }

  /**
   * Switches the house mode.
   *
   * @param mode - `HOME`, `AWAY` or `NIGHT`.
   * @returns The house status after the change.
   */
  setMode(mode: HouseMode): Promise<Result<HouseStatus>> {
    return runCatching(async () => toHouseStatus(await this.api.setMode({ mode })));
  }

  /**
   * Loads the latest activity feed entries.
   *
   * @param limit - Maximum number of entries. Defaults to 8.
   * @returns Entries, newest first.
   */
  getActivity(limit = 8): Promise<Result<ActivityEntry[]>> {
    return runCatching(async () => (await this.api.getActivity(limit)).map(toActivityEntry));
  }

  /**
   * Listens for house status changes pushed by the backend.
   *
   * @param listener - Called with the new status on every `HOUSE_UPDATED` message.
   * @returns A function that stops listening.
   */
  observeStatus(listener: (status: HouseStatus) => void): () => void {
    return this.realtime.subscribe((message) => {
      if (message.type === "HOUSE_UPDATED") listener(toHouseStatus(message.payload));
    });
  }

  /**
   * Listens for new activity feed entries pushed by the backend.
   *
   * @param listener - Called with the entry on every `ACTIVITY` message.
   * @returns A function that stops listening.
   */
  observeActivity(listener: (entry: ActivityEntry) => void): () => void {
    return this.realtime.subscribe((message) => {
      if (message.type === "ACTIVITY") listener(toActivityEntry(message.payload));
    });
  }
}
