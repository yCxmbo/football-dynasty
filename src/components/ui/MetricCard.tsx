import type { ReactNode } from 'react';

export interface MetricCardProps {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  onClick?: () => void;
  tone?: 'default' | 'teal' | 'gold' | 'warning';
  className?: string;
}

/** Compact dashboard metric. Interactive cards are real buttons; static metrics remain non-interactive. */
export default function MetricCard({ label, value, detail, onClick, tone = 'default', className = '' }: MetricCardProps) {
  const classes = ['hm-stat', 'fd-metric-card', `fd-metric-card--${tone}`, onClick ? 'hm-stat--btn fd-metric-card--interactive' : '', className].filter(Boolean).join(' ');
  const content = <>
    <span className="fd-label">{label}</span>
    <strong>{value}</strong>
    {detail !== undefined && <span className="fd-muted fd-metric-card__detail">{detail}</span>}
  </>;
  return onClick
    ? <button type="button" className={classes} onClick={onClick}>{content}</button>
    : <div className={classes}>{content}</div>;
}
