import type { ReactNode } from "react";

export type PillTone = "success" | "warning" | "danger" | "info" | "neutral";

export function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}
