export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="state-box" role="status">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}
