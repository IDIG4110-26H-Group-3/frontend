import { CHANNEL_LABELS, type NotificationChannel, type NotificationChannelType } from "@/data/model/domain/Alert";
import { Icon, type IconName } from "../../../components/common/Icon";
import { Switch } from "../../../components/common/Switch";

const ICON: Record<NotificationChannelType, IconName> = { PUSH: "bell", EMAIL: "mail", SMS: "message", EMERGENCY_CALL: "phone" };

export function NotificationChannels({
  channels,
  onToggle,
}: {
  channels: NotificationChannel[];
  onToggle: (type: NotificationChannelType) => void;
}) {
  return (
    <section className="card" aria-labelledby="channels-title">
      <h2 id="channels-title">Notification channels</h2>
      <div className="muted">Where alerts are sent</div>
      <ul className="channel-list">
        {channels.map((channel) => (
          <li className="channel-row" key={channel.type}>
            <div className="channel-left">
              <Icon name={ICON[channel.type]} />
              <span>{CHANNEL_LABELS[channel.type]}</span>
            </div>
            <Switch checked={channel.enabled} onChange={() => onToggle(channel.type)} label={CHANNEL_LABELS[channel.type]} />
          </li>
        ))}
      </ul>
    </section>
  );
}
