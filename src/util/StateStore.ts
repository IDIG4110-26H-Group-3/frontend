/**
 * Minimal observable state holder – the React-side equivalent of
 * Kotlin's MutableStateFlow. ViewModels keep their UiState in one of these,
 * and React components subscribe with `useUiState`.
 */
export type Listener = () => void;

export class StateStore<S> {
  private state: S;
  private listeners = new Set<Listener>();

  constructor(initial: S) {
    this.state = initial;
  }

  /** Current value (like StateFlow.value). */
  get value(): S {
    return this.state;
  }

  /** Arrow functions so they can be passed directly to useSyncExternalStore. */
  getSnapshot = (): S => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  set(next: S): void {
    if (Object.is(next, this.state)) return;
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }

  /** Like MutableStateFlow.update { it.copy(...) }. */
  update(transform: (current: S) => S): void {
    this.set(transform(this.state));
  }
}
