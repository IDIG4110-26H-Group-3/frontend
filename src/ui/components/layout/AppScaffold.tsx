import { Outlet } from "react-router-dom";
import { useAppContainer } from "@/di/AppContainerProvider";
import { useViewModel } from "@/viewmodel/base/useViewModel";
import { HouseViewModel } from "@/viewmodel/HouseViewModel";
import { HouseViewModelContext } from "./HouseViewModelContext";
import { Sidebar } from "./Sidebar";

/** Signed-in shell: sidebar + current screen. Owns the shared HouseViewModel. */
export function AppScaffold() {
  const { repositories, connection } = useAppContainer();
  const houseViewModel = useViewModel(() => new HouseViewModel(repositories.house, repositories.alerts, connection));

  return (
    <HouseViewModelContext.Provider value={houseViewModel}>
      <div className="app">
        <Sidebar />
        <main className="main">
          <Outlet />
        </main>
      </div>
    </HouseViewModelContext.Provider>
  );
}
