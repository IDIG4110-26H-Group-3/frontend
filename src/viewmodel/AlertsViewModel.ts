import { SEVERITY_RANK, type Alert, type NotificationChannel, type NotificationChannelType } from "@/data/model/domain/Alert";
import type { AlertRepository } from "@/data/repository/AlertRepository";
import { ViewModel } from "./base/ViewModel";

export interface AlertsUiState {
  alerts: Alert[];
  channels: NotificationChannel[];
  pendingIds: string[];
  isLoading: boolean;
  errorMessage: string | null;
  actionError: string | null;
}

export class AlertsViewModel extends ViewModel<AlertsUiState> {
  constructor(private readonly repo: AlertRepository) {
    super({ alerts: [], channels: [], pendingIds: [], isLoading: true, errorMessage: null, actionError: null });
  }

  protected onStart(): void {
    this.addCloseable(this.repo.observeAlerts((alert) => this.update((s) => ({ ...s, alerts: applyAlert(s.alerts, alert) }))));
    void this.load();
  }

  async load(): Promise<void> {
    this.update((s) => ({ ...s, isLoading: true, errorMessage: null }));
    const [alerts, channels] = await Promise.all([this.repo.getAlerts(), this.repo.getChannels()]);
    if (!alerts.ok) {
      this.update((s) => ({ ...s, isLoading: false, errorMessage: alerts.error.userMessage }));
      return;
    }
    this.update((s) => ({
      ...s,
      alerts: sortAlerts(alerts.value),
      channels: channels.ok ? channels.value : [],
      isLoading: false,
    }));
  }

  acknowledge(id: string): Promise<void> {
    return this.changeStatus(id, "acknowledge");
  }

  dismiss(id: string): Promise<void> {
    return this.changeStatus(id, "dismiss");
  }

  async acknowledgeAll(): Promise<void> {
    this.update((s) => ({ ...s, actionError: null }));
    const result = await this.repo.acknowledgeAll();
    this.update((s) =>
      result.ok
        ? { ...s, alerts: sortAlerts(result.value) }
        : { ...s, actionError: `Couldn't mark alerts as read. ${result.error.userMessage}` },
    );
  }

  async toggleChannel(type: NotificationChannelType): Promise<void> {
    const channel = this.state.channels.find((c) => c.type === type);
    if (!channel) return;
    const enabled = !channel.enabled;
    const setEnabled = (value: boolean) => (c: NotificationChannel) => (c.type === type ? { ...c, enabled: value } : c);
    this.update((s) => ({ ...s, channels: s.channels.map(setEnabled(enabled)) }));
    const result = await this.repo.setChannelEnabled(type, enabled);
    if (!result.ok) {
      this.update((s) => ({
        ...s,
        channels: s.channels.map(setEnabled(!enabled)),
        actionError: `Couldn't update notification settings. ${result.error.userMessage}`,
      }));
    }
  }

  clearActionError(): void {
    this.update((s) => ({ ...s, actionError: null }));
  }

  private async changeStatus(id: string, action: "acknowledge" | "dismiss"): Promise<void> {
    if (this.state.pendingIds.includes(id)) return;
    this.update((s) => ({ ...s, pendingIds: [...s.pendingIds, id], actionError: null }));
    const result = action === "acknowledge" ? await this.repo.acknowledge(id) : await this.repo.dismiss(id);
    this.update((s) => ({
      ...s,
      pendingIds: s.pendingIds.filter((p) => p !== id),
      alerts: result.ok ? applyAlert(s.alerts, result.value) : s.alerts,
      actionError: result.ok ? null : `Couldn't ${action} the alert. ${result.error.userMessage}`,
    }));
  }
}

/** Open alerts first, then by severity, then newest first. */
export function sortAlerts(alerts: Alert[]): Alert[] {
  return alerts.slice().sort((a, b) => {
    const openDiff = Number(b.status === "OPEN") - Number(a.status === "OPEN");
    if (openDiff !== 0) return openDiff;
    const severityDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (severityDiff !== 0) return severityDiff;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}

function applyAlert(alerts: Alert[], alert: Alert): Alert[] {
  const others = alerts.filter((a) => a.id !== alert.id);
  return sortAlerts(alert.status === "DISMISSED" ? others : [...others, alert]);
}
