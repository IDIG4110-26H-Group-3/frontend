import { describe, expect, it } from "vitest";
import { DeviceRepository } from "@/data/repository/DeviceRepository";
import type { DeviceApi } from "@/data/remote/api/DeviceApi";
import { AppError } from "@/util/Result";
import { DevicesViewModel, visibleDeviceGroups } from "@/viewmodel/DevicesViewModel";
import { FakeRealtime, deviceDto, flush } from "./fakes";

function fakeApi(overrides: Partial<DeviceApi> = {}): DeviceApi {
  return {
    getRooms: async () => [{ id: "front", name: "Front entrance" }, { id: "kitchen", name: "Kitchen" }],
    getDevices: async () => [deviceDto(), deviceDto({ id: "d2", name: "Smoke", type: "SMOKE_GAS_DETECTOR", roomId: "kitchen", online: false })],
    createRoom: async (r) => ({ id: "room-new", name: r.name }),
    getAvailableDevices: async () => [
      { networkId: "net-1", name: "Aqara water leak sensor", type: "WATER_LEAK_SENSOR", address: "192.168.1.41" },
      { networkId: "net-2", name: "Smart TV", type: "MEDIA_PLAYER", address: null },
    ],
    createDevice: async (r) => deviceDto({ id: "new", name: r.name, roomId: r.roomId, type: "WATER_LEAK_SENSOR" }),
    updateDevice: async (id, r) => deviceDto({ id, ...r }),
    deleteDevice: async () => undefined,
    ...overrides,
  };
}

describe("DevicesViewModel", () => {
  it("loads rooms and devices on start", async () => {
    const vm = new DevicesViewModel(new DeviceRepository(fakeApi(), new FakeRealtime()));
    vm.start();
    await flush();
    expect(vm.uiState.value.isLoading).toBe(false);
    expect(vm.uiState.value.devices).toHaveLength(2);
    expect(vm.uiState.value.rooms).toHaveLength(2);
  });

  it("rolls back an optimistic toggle when the backend fails", async () => {
    const api = fakeApi({
      updateDevice: async () => {
        throw new AppError("SERVER", "boom", 500);
      },
    });
    const vm = new DevicesViewModel(new DeviceRepository(api, new FakeRealtime()));
    vm.start();
    await flush();

    const toggle = vm.toggleDevice("d1");
    expect(vm.uiState.value.devices.find((d) => d.id === "d1")?.enabled).toBe(false); // optimistic
    await toggle;
    expect(vm.uiState.value.devices.find((d) => d.id === "d1")?.enabled).toBe(true); // rolled back
    expect(vm.uiState.value.actionError).toContain("Couldn't switch");
  });

  it("refuses to control offline devices", async () => {
    const vm = new DevicesViewModel(new DeviceRepository(fakeApi(), new FakeRealtime()));
    vm.start();
    await flush();
    await vm.toggleDevice("d2");
    expect(vm.uiState.value.actionError).toContain("offline");
  });

  it("applies realtime updates and stops listening after clear()", async () => {
    const realtime = new FakeRealtime();
    const vm = new DevicesViewModel(new DeviceRepository(fakeApi(), realtime));
    vm.start();
    await flush();

    realtime.push({ type: "DEVICE_UPDATED", payload: deviceDto({ stateText: "Unlocked" }) });
    expect(vm.uiState.value.devices.find((d) => d.id === "d1")?.stateText).toBe("Unlocked");

    vm.clear();
    expect(realtime.listenerCount).toBe(0);
  });

  it("scans the network when the add dialog opens and skips unsupported types", async () => {
    const vm = new DevicesViewModel(new DeviceRepository(fakeApi(), new FakeRealtime()));
    vm.start();
    await flush();

    vm.openAddDialog();
    expect(vm.uiState.value.isLoadingAvailable).toBe(true);
    await flush();
    expect(vm.uiState.value.isLoadingAvailable).toBe(false);
    expect(vm.uiState.value.availableDevices.map((d) => d.networkId)).toEqual(["net-1"]);
  });

  it("shows an error in the dialog when the network scan fails", async () => {
    const api = fakeApi({
      getAvailableDevices: async () => {
        throw new AppError("NETWORK", "down");
      },
    });
    const vm = new DevicesViewModel(new DeviceRepository(api, new FakeRealtime()));
    vm.start();
    await flush();
    vm.openAddDialog();
    await flush();
    expect(vm.uiState.value.availableError).toContain("Couldn't search the network");
  });

  it("registers a picked network device and removes it from the available list", async () => {
    let sent: unknown = null;
    const api = fakeApi({
      createDevice: async (r) => {
        sent = r;
        return deviceDto({ id: "new", name: r.name, roomId: r.roomId, type: "WATER_LEAK_SENSOR" });
      },
    });
    const vm = new DevicesViewModel(new DeviceRepository(api, new FakeRealtime()));
    vm.start();
    await flush();
    vm.openAddDialog();
    await flush();

    await vm.addDevice({ networkId: "net-1", name: "  Kitchen leak  ", room: { kind: "existing", roomId: "kitchen" } });
    expect(sent).toEqual({ networkId: "net-1", name: "Kitchen leak", roomId: "kitchen" });
    expect(vm.uiState.value.isAddDialogOpen).toBe(false);
    expect(vm.uiState.value.devices.some((d) => d.id === "new")).toBe(true);
    expect(vm.uiState.value.availableDevices).toHaveLength(0);
  });

  it("refuses to add without a picked network device", async () => {
    const vm = new DevicesViewModel(new DeviceRepository(fakeApi(), new FakeRealtime()));
    vm.start();
    await flush();
    await vm.addDevice({ networkId: "", name: "Leak", room: { kind: "existing", roomId: "kitchen" } });
    expect(vm.uiState.value.actionError).toBe("Pick a device from the list.");
  });

  it("creates a new room first when the user types a room name", async () => {
    const calls: string[] = [];
    let sentRoomId: string | null = null;
    const api = fakeApi({
      createRoom: async (r) => {
        calls.push(`room:${r.name}`);
        return { id: "bedroom", name: r.name };
      },
      createDevice: async (r) => {
        calls.push("device");
        sentRoomId = r.roomId;
        return deviceDto({ id: "new", name: r.name, roomId: r.roomId, type: "WATER_LEAK_SENSOR" });
      },
    });
    const vm = new DevicesViewModel(new DeviceRepository(api, new FakeRealtime()));
    vm.start();
    await flush();

    await vm.addDevice({ networkId: "net-1", name: "Leak", room: { kind: "new", name: "  Bedroom " } });
    expect(calls).toEqual(["room:Bedroom", "device"]);
    expect(sentRoomId).toBe("bedroom");
    expect(vm.uiState.value.rooms.map((r) => r.id)).toContain("bedroom");
    expect(vm.uiState.value.isAddDialogOpen).toBe(false);
  });

  it("reuses an existing room when the typed name matches it", async () => {
    let roomCreated = false;
    let sentRoomId: string | null = null;
    const api = fakeApi({
      createRoom: async (r) => {
        roomCreated = true;
        return { id: "x", name: r.name };
      },
      createDevice: async (r) => {
        sentRoomId = r.roomId;
        return deviceDto({ id: "new", name: r.name, roomId: r.roomId, type: "WATER_LEAK_SENSOR" });
      },
    });
    const vm = new DevicesViewModel(new DeviceRepository(api, new FakeRealtime()));
    vm.start();
    await flush();

    await vm.addDevice({ networkId: "net-1", name: "Leak", room: { kind: "new", name: "kitchen" } });
    expect(roomCreated).toBe(false);
    expect(sentRoomId).toBe("kitchen");
  });

  it("doesn't add the device when the new room can't be created", async () => {
    let deviceCreated = false;
    const api = fakeApi({
      createRoom: async () => {
        throw new AppError("VALIDATION", "Room name is too long.", 422);
      },
      createDevice: async (r) => {
        deviceCreated = true;
        return deviceDto({ id: "new", name: r.name, roomId: r.roomId });
      },
    });
    const vm = new DevicesViewModel(new DeviceRepository(api, new FakeRealtime()));
    vm.start();
    await flush();

    await vm.addDevice({ networkId: "net-1", name: "Leak", room: { kind: "new", name: "Attic" } });
    expect(deviceCreated).toBe(false);
    expect(vm.uiState.value.isSaving).toBe(false);
    expect(vm.uiState.value.actionError).toBe("Couldn't create the room. Room name is too long.");
  });

  it("asks for a room name when the new room field is empty", async () => {
    const vm = new DevicesViewModel(new DeviceRepository(fakeApi(), new FakeRealtime()));
    vm.start();
    await flush();
    await vm.addDevice({ networkId: "net-1", name: "Leak", room: { kind: "new", name: "  " } });
    expect(vm.uiState.value.actionError).toBe("Give the room a name.");
  });

  it("filters by room and offline state", async () => {
    const vm = new DevicesViewModel(new DeviceRepository(fakeApi(), new FakeRealtime()));
    vm.start();
    await flush();
    vm.toggleOfflineOnly();
    const groups = visibleDeviceGroups(vm.uiState.value);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.room.id).toBe("kitchen");
  });
});
