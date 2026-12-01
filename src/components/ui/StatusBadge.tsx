import type { ReactNode } from 'react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/** Text-labelled status indicator. Never relies on colour alone to communicate state. */
export default function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: StatusTone }) {
  return <span className={`fd-status-badge fd-status-badge--${tone}`}>{children}</span>;
}
