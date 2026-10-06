import { HOUSE_MODE_LABELS, type HouseMode } from "@/data/model/domain/House";
import { useUiState } from "@/viewmodel/base/useViewModel";
import { useHouseViewModel } from "./HouseViewModelContext";

const MODES: HouseMode[] = ["HOME", "AWAY", "NIGHT"];

export function HouseModeToggle() {
  const viewModel = useHouseViewModel();
  const state = useUiState(viewModel);
  const current = state.status?.mode;

  return (
    <div className="house-toggle" role="group" aria-labelledby="house-mode-label">
      <div className="label" id="house-mode-label">
        House mode
      </div>
      <div className="mode-row">
        {MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            className="mode-btn"
            aria-pressed={current === mode}
            disabled={!state.status || state.isChangingMode}
            onClick={() => void viewModel.setMode(mode)}
          >
            {HOUSE_MODE_LABELS[mode]}
          </button>
        ))}
      </div>
      {state.errorMessage && (
        <div className="muted" role="alert" style={{ color: "var(--danger)", fontSize: 11.5 }}>
          {state.errorMessage}
        </div>
      )}
    </div>
  );
}
