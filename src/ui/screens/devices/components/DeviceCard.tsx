import { DEVICE_TYPE_LABELS, LOW_BATTERY_THRESHOLD, type Device } from "@/data/model/domain/Device";
import { formatRelative } from "@/util/format";
import { Icon } from "../../../components/common/Icon";
import { Switch } from "../../../components/common/Switch";
import { DEVICE_ICON } from "../../../components/common/deviceIcon";

export function DeviceCard({
  device,
  pending,
  onToggle,
  onRemove,
}: {
  device: Device;
  pending: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const lowBattery = device.batteryLevel !== null && device.batteryLevel <= LOW_BATTERY_THRESHOLD;

  return (
    <article className={`device-card${device.online ? "" : " offline"}`} aria-busy={pending}>
      <div className="device-top">
        <div className="device-icon">
          <Icon name={device.online ? DEVICE_ICON[device.type] : "wifiOff"} />
        </div>
        <Switch checked={device.enabled} onChange={onToggle} label={`${device.name} on or off`} disabled={pending || !device.online} />
      </div>
      <div>
        <div className="device-name">{device.name}</div>
        <div className="device-meta">
          {device.online ? device.stateText : `Offline since ${formatRelative(device.lastSeen)}`}
        </div>
      </div>
      <div className="device-foot">
        <Icon name="battery" size={12} />
        {device.batteryLevel === null ? (
          <span>Mains powered</span>
        ) : (
          <span className={lowBattery ? "low" : undefined}>
            Battery {device.batteryLevel} %{lowBattery ? ", replace soon" : ""}
          </span>
        )}
        <button
          type="button"
          className="icon-only remove"
          onClick={onRemove}
          disabled={pending}
          aria-label={`Remove ${device.name}`}
          title={`Remove ${DEVICE_TYPE_LABELS[device.type].toLowerCase()}`}
        >
          <Icon name="trash" size={13} />
        </button>
      </div>
    </article>
  );
}
