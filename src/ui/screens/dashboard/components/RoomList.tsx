import type { RoomOverview } from "@/viewmodel/DashboardViewModel";
import { Icon } from "../../../components/common/Icon";
import { Pill, type PillTone } from "../../../components/common/Pill";

const TONE: Record<RoomOverview["health"], PillTone> = { normal: "success", check: "warning", alert: "danger" };

export function RoomList({ rooms }: { rooms: RoomOverview[] }) {
  return (
    <section className="card" aria-labelledby="rooms-title">
      <h2 id="rooms-title">Rooms</h2>
      <div className="muted">Live status by area</div>
      <ul className="room-list">
        {rooms.map(({ room, summary, health, healthText }) => (
          <li className="room-row" key={room.id}>
            <div className="room-icon">
              <Icon name="home" />
            </div>
            <div className="room-info">
              <div className="name">{room.name}</div>
              <div className="devices">{summary}</div>
            </div>
            <Pill tone={TONE[health]}>{healthText}</Pill>
          </li>
        ))}
      </ul>
    </section>
  );
}
