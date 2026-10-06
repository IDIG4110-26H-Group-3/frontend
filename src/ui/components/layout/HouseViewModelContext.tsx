import { createContext, useContext } from "react";
import type { HouseViewModel } from "@/viewmodel/HouseViewModel";

/** Gives every screen inside AppScaffold the same HouseViewModel instance. */
export const HouseViewModelContext = createContext<HouseViewModel | null>(null);

export function useHouseViewModel(): HouseViewModel {
  const viewModel = useContext(HouseViewModelContext);
  if (!viewModel) throw new Error("useHouseViewModel must be used inside AppScaffold");
  return viewModel;
}
