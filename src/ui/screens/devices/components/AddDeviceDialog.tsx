import { useState, type FormEvent } from "react";
import { DEVICE_TYPE_LABELS, type DeviceType, type NewDevice } from "@/data/model/domain/Device";
import type { Room } from "@/data/model/domain/Room";
import { Dialog } from "../../../components/common/Dialog";

const TYPES = Object.keys(DEVICE_TYPE_LABELS) as DeviceType[];

export function AddDeviceDialog({
  rooms,
  isSaving,
  errorMessage,
  onCancel,
  onSubmit,
}: {
  rooms: Room[];
  isSaving: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onSubmit: (input: NewDevice) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<DeviceType>("MOTION_LIGHT");
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? "");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({ name, type, roomId });
  };

  return (
    <Dialog title="Add device" onClose={onCancel}>
      <form onSubmit={submit} noValidate>
        <label className="field">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bedroom motion light" />
        </label>
        <label className="field">
          Type
          <select value={type} onChange={(e) => setType(e.target.value as DeviceType)}>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {DEVICE_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Room
          <select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
        </label>
        {errorMessage && (
          <div className="banner" role="alert">
            {errorMessage}
          </div>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? "Adding…" : "Add device"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
