import type { Alert } from "@/data/model/domain/Alert";
import type { HouseStatus } from "@/data/model/domain/House";
import type { DeviceSummary } from "@/viewmodel/DashboardViewModel";
import { Icon } from "../../../components/common/Icon";
import { Pill } from "../../../components/common/Pill";

export function StatCards({
  status,
  summary,
  openAlerts,
}: {
  status: HouseStatus | null;
  summary: DeviceSummary;
  openAlerts: Alert[];
}) {
  const allClosed = status ? status.entrySensorsClosed === status.entrySensorsTotal : false;
  const critical = openAlerts.some((a) => a.severity === "CRITICAL");

  return (
    <div className="stat-row">
      <div className={`stat-card${status?.armed ? " armed" : ""}`}>
        <div className="top">
          <div className="stat-icon" style={{ background: "var(--peach)" }}>
            <Icon name="lock" size={18} />
          </div>
          <Pill tone={status?.armed ? "success" : "neutral"}>{status?.armed ? "Armed" : "Disarmed"}</Pill>
        </div>
        <div className="stat-num">{allClosed ? "Secure" : "Check doors"}</div>
        <div className="stat-label">
          {status
            ? allClosed
              ? `All ${status.entrySensorsTotal} entry sensors closed`
              : `${status.entrySensorsTotal - status.entrySensorsClosed} of ${status.entrySensorsTotal} entry sensors open`
            : "Loading status…"}
        </div>
      </div>

      <div className="stat-card">
        <div className="top">
          <div className="stat-icon" style={{ background: "var(--sky)" }}>
            <Icon name="chip" size={18} />
          </div>
          <Pill tone={summary.offline > 0 ? "warning" : "success"}>{summary.online} online</Pill>
        </div>
        <div className="stat-num">{summary.total}</div>
        <div className="stat-label">Registered devices, {summary.offline} offline</div>
      </div>

      <div className="stat-card">
        <div className="top">
          <div className="stat-icon" style={{ background: "var(--peach-light)" }}>
            <Icon name="bell" size={18} />
          </div>
          {openAlerts.length > 0 ? (
            <Pill tone={critical ? "danger" : "warning"}>Needs review</Pill>
          ) : (
            <Pill tone="success">All clear</Pill>
          )}
        </div>
        <div className="stat-num">{openAlerts.length}</div>
        <div className="stat-label">Open alerts</div>
      </div>
    </div>
  );
}
