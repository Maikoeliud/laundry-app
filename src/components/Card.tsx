import type { ReactNode } from "react";

interface Props { title?: string; tone?: string; children: ReactNode }

export function Card({ title, tone = "", children }: Props) {
  return (
    <article className={tone}>
      {title && <h2>{title}</h2>}
      {children}
    </article>
  );
}
