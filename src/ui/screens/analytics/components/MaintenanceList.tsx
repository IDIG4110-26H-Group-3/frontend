import type { MaintenanceItem } from "@/data/model/domain/Analytics";
import { Icon } from "../../../components/common/Icon";

export function MaintenanceList({ items }: { items: MaintenanceItem[] }) {
  return (
    <section className="card" aria-labelledby="maint-title">
      <h2 id="maint-title">Predictive maintenance</h2>
      <div className="muted">Devices likely to need attention</div>
      {items.length === 0 ? (
        <p className="muted">All devices are healthy.</p>
      ) : (
        <ul className="maint-list">
          {items.map((item) => (
            <li className="maint-row" key={item.deviceId}>
              <div className="maint-icon">
                <Icon name="battery" size={14} />
              </div>
              <div className="maint-body">
                <div className="maint-name">{item.deviceName}</div>
                <div className="maint-detail">{item.detail}</div>
              </div>
              {item.batteryLevel !== null && (
                <div className="battery-track" role="img" aria-label={`Battery ${item.batteryLevel} %`}>
                  <div className="battery-fill" style={{ width: `${item.batteryLevel}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
