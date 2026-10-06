import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAppContainer } from "@/di/AppContainerProvider";
import { useUiState } from "@/viewmodel/base/useViewModel";
import { AppScaffold } from "../components/layout/AppScaffold";
import { LoadingState } from "../components/states/LoadingState";
import { LoginScreen } from "../screens/auth/login/LoginScreen";
import { DashboardScreen } from "../screens/dashboard/DashboardScreen";
import { DevicesScreen } from "../screens/devices/DevicesScreen";
import { RulesScreen } from "../screens/rules/RulesScreen";
import { AlertsScreen } from "../screens/alerts/AlertsScreen";
import { AnalyticsScreen } from "../screens/analytics/AnalyticsScreen";
import { Destinations } from "./Destinations";

/** Routing + auth guard, like IHost's AppNavHost/NavGraph. */
export function AppNavHost() {
  const { sessionViewModel } = useAppContainer();
  const session = useUiState(sessionViewModel);

  if (session.status === "RESTORING") return <LoadingState label="Connecting to your house…" />;

  const signedIn = session.status === "SIGNED_IN";

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path={Destinations.LOGIN}
          element={signedIn ? <Navigate to={Destinations.DASHBOARD} replace /> : <LoginScreen />}
        />
        <Route element={signedIn ? <AppScaffold /> : <Navigate to={Destinations.LOGIN} replace />}>
          <Route path={Destinations.DASHBOARD} element={<DashboardScreen />} />
          <Route path={Destinations.DEVICES} element={<DevicesScreen />} />
          <Route path={Destinations.RULES} element={<RulesScreen />} />
          <Route path={Destinations.ALERTS} element={<AlertsScreen />} />
          <Route path={Destinations.ANALYTICS} element={<AnalyticsScreen />} />
        </Route>
        <Route path="*" element={<Navigate to={Destinations.DASHBOARD} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
