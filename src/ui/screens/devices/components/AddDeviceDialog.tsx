import { useState, type FormEvent } from "react";
import { DEVICE_TYPE_LABELS, type AvailableDevice } from "@/data/model/domain/Device";
import type { Room } from "@/data/model/domain/Room";
import type { AddDeviceInput } from "@/viewmodel/DevicesViewModel";
import { Dialog } from "../../../components/common/Dialog";
import { Icon } from "../../../components/common/Icon";
import { DEVICE_ICON } from "../../../components/common/deviceIcon";

/** Select value for the "+ New room…" option. Never sent to the backend. */
const NEW_ROOM = "__new__";

export function AddDeviceDialog({
  rooms,
  availableDevices,
  isLoadingAvailable,
  availableError,
  isSaving,
  errorMessage,
  onRefresh,
  onCancel,
  onSubmit,
}: {
  rooms: Room[];
  availableDevices: AvailableDevice[];
  isLoadingAvailable: boolean;
  availableError: string | null;
  isSaving: boolean;
  errorMessage: string | null;
  onRefresh: () => void;
  onCancel: () => void;
  onSubmit: (input: AddDeviceInput) => void;
}) {
  const [networkId, setNetworkId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? NEW_ROOM);
  const [newRoomName, setNewRoomName] = useState("");
  const isNewRoom = roomId === NEW_ROOM;

  // A refresh can drop the picked device (e.g. someone else registered it).
  const selected = availableDevices.find((d) => d.networkId === networkId) ?? null;

  const pick = (device: AvailableDevice) => {
    setNetworkId(device.networkId);
    setName(device.name);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({
      networkId: selected?.networkId ?? "",
      name,
      room: isNewRoom ? { kind: "new", name: newRoomName } : { kind: "existing", roomId },
    });
  };

  return (
    <Dialog title="Add device" onClose={onCancel}>
      <form onSubmit={submit} noValidate>
        <fieldset className="network-field" aria-busy={isLoadingAvailable}>
          <legend className="network-head">
            <span>Found on your network</span>
            <button type="button" className="mini-btn" onClick={onRefresh} disabled={isLoadingAvailable}>
              {isLoadingAvailable ? "Searching…" : "Refresh"}
            </button>
          </legend>

          {availableError ? (
            <div className="banner" role="alert">
              {availableError}
            </div>
          ) : isLoadingAvailable && availableDevices.length === 0 ? (
            <div className="network-empty">
              <div className="spinner" aria-hidden="true" />
              Searching for devices…
            </div>
          ) : availableDevices.length === 0 ? (
            <div className="network-empty">
              No new devices found. Check that the device is switched on and connected to the home network, then refresh.
            </div>
          ) : (
            <div className="network-list">
              {availableDevices.map((device) => (
                <label
                  key={device.networkId}
                  className={`network-item${device.networkId === selected?.networkId ? " selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="network-device"
                    value={device.networkId}
                    checked={device.networkId === selected?.networkId}
                    onChange={() => pick(device)}
                  />
                  <span className="device-icon">
                    <Icon name={DEVICE_ICON[device.type]} />
                  </span>
                  <span className="network-text">
                    <span className="device-name">{device.name}</span>
                    <span className="device-meta">
                      {DEVICE_TYPE_LABELS[device.type]}
                      {device.address ? ` · ${device.address}` : ""}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </fieldset>

        {selected && (
          <>
            <label className="field">
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bedroom motion light" />
            </label>
            <label className="field">
              Room
              <select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                {rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
                <option value={NEW_ROOM}>+ New room…</option>
              </select>
            </label>
            {isNewRoom && (
              <label className="field">
                New room name
                <input
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="e.g. Bedroom"
                  autoFocus={rooms.length > 0}
                />
              </label>
            )}
          </>
        )}

        {errorMessage && (
          <div className="banner" role="alert">
            {errorMessage}
          </div>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving || !selected}>
            {isSaving ? "Adding…" : "Add device"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
