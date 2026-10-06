import { StateStore } from "@/util/StateStore";

/**
 * Base class for all ViewModels – the React version of androidx ViewModel.
 *
 *  - UI state lives in `uiState` (a StateStore, like StateFlow).
 *  - `start()` runs once when the screen appears (load data, subscribe).
 *  - `clear()` runs when the screen goes away (like onCleared). After that,
 *    late async results are ignored, similar to viewModelScope cancellation.
 *
 * ViewModels contain no React code, so they can be unit-tested directly.
 */
export abstract class ViewModel<S> {
  private readonly store: StateStore<S>;
  private readonly closeables: Array<() => void> = [];
  private started = false;
  private cleared = false;

  protected constructor(initialState: S) {
    this.store = new StateStore(initialState);
  }

  /** Read-only view of the state for the UI. */
  get uiState(): Pick<StateStore<S>, "getSnapshot" | "subscribe" | "value"> {
    return this.store;
  }

  get isCleared(): boolean {
    return this.cleared;
  }

  start(): void {
    if (this.started || this.cleared) return;
    this.started = true;
    this.onStart();
  }

  clear(): void {
    if (this.cleared) return;
    this.cleared = true;
    this.closeables.splice(0).forEach((close) => close());
    this.onCleared();
  }

  /** Override to load data and subscribe to live updates. */
  protected onStart(): void {}

  /** Override for extra cleanup. Subscriptions from addCloseable are closed automatically. */
  protected onCleared(): void {}

  /** Like `_uiState.update { it.copy(...) }`. Ignored after clear(). */
  protected update(transform: (current: S) => S): void {
    if (!this.cleared) this.store.update(transform);
  }

  protected get state(): S {
    return this.store.value;
  }

  /** Register an unsubscribe function to run on clear(). */
  protected addCloseable(close: () => void): void {
    if (this.cleared) close();
    else this.closeables.push(close);
  }
}
