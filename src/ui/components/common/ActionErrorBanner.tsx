/** Shows a failed action (e.g. toggle rolled back) without replacing the screen. */
export function ActionErrorBanner({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  if (!message) return null;
  return (
    <div className="banner" role="alert">
      <span>{message}</span>
      <button type="button" className="mini-btn" onClick={onDismiss}>
        Dismiss
      </button>
    </div>
  );
}
