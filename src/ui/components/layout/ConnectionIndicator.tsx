import type { ConnectionState } from "@/data/remote/ConnectionManager";

const COPY: Record<ConnectionState["mode"], { title: string; detail: string; color: string }> = {
  CHECKING: { title: "Connecting…", detail: "Looking for your house", color: "var(--ink-faint)" },
  LOCAL: { title: "Connected at home", detail: "Using the local server", color: "var(--success)" },
  CLOUD: { title: "Connected remotely", detail: "Using the cloud service", color: "var(--info)" },
  OFFLINE: { title: "No connection", detail: "Safety rules still run in the house", color: "var(--danger)" },
  EMULATED: { title: "Demo mode", detail: "Showing emulated sensors", color: "var(--warning)" },
};

/** Shows which backend the app is using – the edge-cloud choice made visible. */
export function ConnectionIndicator({ connection }: { connection: ConnectionState }) {
  const copy = COPY[connection.mode];
  return (
    <div className="connection" role="status">
      <span className="dot" style={{ background: copy.color }} />
      <span>
        <strong>{copy.title}</strong>
        {copy.detail}
      </span>
    </div>
  );
}
