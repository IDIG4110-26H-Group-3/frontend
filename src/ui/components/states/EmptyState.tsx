import type { ReactNode } from "react";

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="state-box">
      <h2>{title}</h2>
      <span>{message}</span>
      {action}
    </div>
  );
}
