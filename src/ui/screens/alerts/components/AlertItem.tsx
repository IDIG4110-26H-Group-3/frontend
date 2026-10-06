import type { Alert } from "@/data/model/domain/Alert";
import { formatRelative } from "@/util/format";
import { Icon, type IconName } from "../../../components/common/Icon";
import { Pill, type PillTone } from "../../../components/common/Pill";

const TONE: Record<Alert["severity"], PillTone> = { CRITICAL: "danger", WARNING: "warning", INFO: "info" };
const ICON: Record<Alert["severity"], IconName> = { CRITICAL: "flame", WARNING: "warning", INFO: "bell" };
const LABEL: Record<Alert["severity"], string> = { CRITICAL: "Critical", WARNING: "Warning", INFO: "Info" };

export function AlertItem({
  alert,
  pending,
  onAcknowledge,
  onDismiss,
}: {
  alert: Alert;
  pending: boolean;
  onAcknowledge: () => void;
  onDismiss: () => void;
}) {
  const tone = TONE[alert.severity];
  const isOpen = alert.status === "OPEN";

  return (
    <article className={`alert-item${isOpen ? "" : " read"}`} aria-busy={pending}>
      <div className={`alert-icon ${tone}`}>
        <Icon name={ICON[alert.severity]} size={17} />
      </div>
      <div className="alert-body">
        <div className="alert-top">
          <h2 className="alert-title">{alert.title}</h2>
          <Pill tone={isOpen ? tone : "neutral"}>{isOpen ? LABEL[alert.severity] : "Acknowledged"}</Pill>
        </div>
        <div className="alert-desc">
          {alert.description}
          {alert.correlatedSensorCount > 1 && ` Verified by ${alert.correlatedSensorCount} sensors.`}
        </div>
        <div className="alert-actions">
          {isOpen && (
            <button type="button" className="mini-btn primary" onClick={onAcknowledge} disabled={pending}>
              Acknowledge
            </button>
          )}
          {alert.severity === "CRITICAL" && isOpen && (
            <a className="mini-btn" href="tel:110" style={{ textDecoration: "none" }}>
              Call fire department
            </a>
          )}
          <button type="button" className="mini-btn" onClick={onDismiss} disabled={pending}>
            Dismiss
          </button>
          <span className="muted" style={{ fontSize: 11 }}>
            {formatRelative(alert.createdAt)}
          </span>
        </div>
      </div>
    </article>
  );
}
