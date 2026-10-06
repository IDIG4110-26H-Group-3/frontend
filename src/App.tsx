import { AppContainerProvider } from "./di/AppContainerProvider";
import { AppNavHost } from "./ui/navigation/AppNavHost";

export default function App() {
  return (
    <AppContainerProvider>
      <AppNavHost />
    </AppContainerProvider>
  );
}
