import type { ReactNode } from "react";

export default function ReasonChip({ children }: { children: ReactNode }) {
  return <span className="chip">{children}</span>;
}
