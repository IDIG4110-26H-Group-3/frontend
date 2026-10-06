/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCK?: string;
  readonly VITE_LOCAL_API_URL?: string;
  readonly VITE_CLOUD_API_URL?: string;
  readonly VITE_LOCAL_PROBE_TIMEOUT_MS?: string;
  readonly VITE_REQUEST_TIMEOUT_MS?: string;
}
