import { describe, expect, it, vi } from "vitest";
import { DisabledRealtimeSource } from "@/data/remote/RealtimeClient";

describe("DisabledRealtimeSource", () => {
  it("does not deliver updates while the backend has no stream endpoint", () => {
    const source = new DisabledRealtimeSource();
    const listener = vi.fn();

    const unsubscribe = source.subscribe(listener);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
