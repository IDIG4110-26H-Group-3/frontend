import type { Room } from "@/data/model/domain/Room";

export function RoomFilter({
  rooms,
  selectedRoomId,
  offlineOnly,
  offlineCount,
  onSelectRoom,
  onToggleOffline,
}: {
  rooms: Room[];
  selectedRoomId: string | null;
  offlineOnly: boolean;
  offlineCount: number;
  onSelectRoom: (id: string | null) => void;
  onToggleOffline: () => void;
}) {
  return (
    <div className="filter-row" role="toolbar" aria-label="Filter devices">
      <button type="button" className="chip" aria-pressed={selectedRoomId === null} onClick={() => onSelectRoom(null)}>
        All rooms
      </button>
      {rooms.map((room) => (
        <button
          key={room.id}
          type="button"
          className="chip"
          aria-pressed={selectedRoomId === room.id}
          onClick={() => onSelectRoom(room.id)}
        >
          {room.name}
        </button>
      ))}
      <span className="spacer" />
      <button type="button" className="chip" aria-pressed={offlineOnly} onClick={onToggleOffline}>
        Offline ({offlineCount})
      </button>
    </div>
  );
}
