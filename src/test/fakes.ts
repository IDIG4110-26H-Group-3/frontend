import type { RealtimeListener, RealtimeSource } from "@/data/remote/RealtimeClient";
import type { RealtimeMessageDto } from "@/data/model/dto/RealtimeMessageDto";
import type { DeviceDto } from "@/data/model/dto/DeviceDto";

/** Realtime source the test can push messages into. */
export class FakeRealtime implements RealtimeSource {
  private listeners = new Set<RealtimeListener>();
  subscribe(listener: RealtimeListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  push(message: RealtimeMessageDto) {
    this.listeners.forEach((l) => l(message));
  }
  get listenerCount() {
    return this.listeners.size;
  }
}

export function deviceDto(overrides: Partial<DeviceDto> = {}): DeviceDto {
  return {
    id: "d1",
    name: "Front door lock",
    type: "SMART_LOCK",
    roomId: "front",
    online: true,
    enabled: true,
    batteryLevel: 80,
    stateText: "Locked",
    lastSeen: "2026-09-01T10:00:00Z",
    ...overrides,
  };
}

/** Lets pending promises settle. */
export const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
