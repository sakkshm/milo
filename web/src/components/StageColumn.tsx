import type { ReactNode } from "react";

export default function StageColumn({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="stage-col" aria-label={title}>
      <h2>
        {title} <span className="count">{count}</span>
      </h2>
      <div className="stage-cards">{children}</div>
    </section>
  );
}
