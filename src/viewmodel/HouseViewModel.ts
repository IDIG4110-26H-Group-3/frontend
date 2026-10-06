import type { HouseMode, HouseStatus } from "@/data/model/domain/House";
import type { Alert } from "@/data/model/domain/Alert";
import type { HouseRepository } from "@/data/repository/HouseRepository";
import type { AlertRepository } from "@/data/repository/AlertRepository";
import type { ConnectionManager, ConnectionState } from "@/data/remote/ConnectionManager";
import { ViewModel } from "./base/ViewModel";

export interface HouseUiState {
  status: HouseStatus | null;
  connection: ConnectionState;
  openAlertCount: number;
  isChangingMode: boolean;
  errorMessage: string | null;
}

/**
 * Shared by the whole signed-in shell: sidebar mode switch, alert badge,
 * connection indicator and the dashboard's security card.
 * Scoped to AppScaffold, like a navigation-graph-scoped ViewModel.
 */
export class HouseViewModel extends ViewModel<HouseUiState> {
  private alertStatus = new Map<string, Alert["status"]>();

  constructor(
    private readonly house: HouseRepository,
    private readonly alerts: AlertRepository,
    private readonly connection: ConnectionManager,
  ) {
    super({
      status: null,
      connection: connection.state.value,
      openAlertCount: 0,
      isChangingMode: false,
      errorMessage: null,
    });
  }

  protected onStart(): void {
    this.addCloseable(
      this.connection.state.subscribe(() => {
        const previous = this.state.connection.mode;
        const next = this.connection.state.value;
        this.update((s) => ({ ...s, connection: next }));
        // Came back online, or switched between local and cloud: refresh.
        if (previous !== next.mode && next.baseUrl) void this.refresh();
      }),
    );
    this.addCloseable(this.house.observeStatus((status) => this.update((s) => ({ ...s, status }))));
    this.addCloseable(
      this.alerts.observeAlerts((alert) => {
        this.alertStatus.set(alert.id, alert.status);
        this.recountAlerts();
      }),
    );
    void this.refresh();
  }

  async refresh(): Promise<void> {
    const [status, alerts] = await Promise.all([this.house.getStatus(), this.alerts.getAlerts()]);
    if (status.ok) this.update((s) => ({ ...s, status: status.value }));
    if (alerts.ok) {
      this.alertStatus = new Map(alerts.value.map((a) => [a.id, a.status]));
      this.recountAlerts();
    }
  }

  /** Optimistic: switch immediately, roll back if the backend refuses. */
  async setMode(mode: HouseMode): Promise<void> {
    const previous = this.state.status;
    if (!previous || previous.mode === mode || this.state.isChangingMode) return;

    this.update((s) => ({
      ...s,
      isChangingMode: true,
      errorMessage: null,
      status: { ...previous, mode, armed: mode !== "HOME" },
    }));
    const result = await this.house.setMode(mode);
    this.update((s) =>
      result.ok
        ? { ...s, isChangingMode: false, status: result.value }
        : {
            ...s,
            isChangingMode: false,
            status: previous,
            errorMessage: `Couldn't change house mode. ${result.error.userMessage}`,
          },
    );
  }

  clearError(): void {
    this.update((s) => ({ ...s, errorMessage: null }));
  }

  private recountAlerts(): void {
    let open = 0;
    this.alertStatus.forEach((status) => {
      if (status === "OPEN") open++;
    });
    this.update((s) => ({ ...s, openAlertCount: open }));
  }
}
