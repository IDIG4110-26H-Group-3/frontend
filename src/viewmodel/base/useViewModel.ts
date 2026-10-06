import { useEffect, useState, useSyncExternalStore } from "react";
import type { ViewModel } from "./ViewModel";

/**
 * Creates a ViewModel for the lifetime of a component – like
 * `viewModel()` in Compose. It is started on mount and cleared on unmount.
 * Handles React StrictMode's mount → unmount → mount by recreating the
 * ViewModel if the first instance was already cleared.
 */
export function useViewModel<VM extends ViewModel<unknown>>(factory: () => VM): VM {
  const [viewModel, setViewModel] = useState(factory);

  useEffect(() => {
    if (viewModel.isCleared) {
      setViewModel(factory());
      return;
    }
    viewModel.start();
    return () => viewModel.clear();
    // factory is intentionally not a dependency: one ViewModel per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewModel]);

  return viewModel;
}

/** Subscribes to a ViewModel's uiState – like `collectAsState()`. */
export function useUiState<S>(viewModel: ViewModel<S>): S {
  return useSyncExternalStore(viewModel.uiState.subscribe, viewModel.uiState.getSnapshot);
}
