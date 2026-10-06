import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AppContainer } from "./AppContainer";

const AppContainerContext = createContext<AppContainer | null>(null);

export function AppContainerProvider({ children, container }: { children: ReactNode; container?: AppContainer }) {
  const [instance] = useState(() => container ?? new AppContainer());

  useEffect(() => {
    instance.start();
    return () => instance.stop();
  }, [instance]);

  return <AppContainerContext.Provider value={instance}>{children}</AppContainerContext.Provider>;
}

export function useAppContainer(): AppContainer {
  const container = useContext(AppContainerContext);
  if (!container) throw new Error("useAppContainer must be used inside AppContainerProvider");
  return container;
}
