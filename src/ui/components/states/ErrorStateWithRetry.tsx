export function ErrorStateWithRetry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="state-box" role="alert">
      <h2>Couldn't load this page</h2>
      <span>{message}</span>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
