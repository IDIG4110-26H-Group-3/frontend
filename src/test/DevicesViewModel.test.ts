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

    await vm.addDevice({ networkId: "net-1", name: "  Kitchen leak  ", roomId: "kitchen" });
    expect(sent).toEqual({ networkId: "net-1", name: "Kitchen leak", roomId: "kitchen" });
    expect(vm.uiState.value.isAddDialogOpen).toBe(false);
    expect(vm.uiState.value.devices.some((d) => d.id === "new")).toBe(true);
    expect(vm.uiState.value.availableDevices).toHaveLength(0);
  });

  it("refuses to add without a picked network device", async () => {
    const vm = new DevicesViewModel(new DeviceRepository(fakeApi(), new FakeRealtime()));
    vm.start();
    await flush();
    await vm.addDevice({ networkId: "", name: "Leak", roomId: "kitchen" });
    expect(vm.uiState.value.actionError).toBe("Pick a device from the list.");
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
