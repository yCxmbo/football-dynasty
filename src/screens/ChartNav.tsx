import { type ReactNode, useRef } from 'react';
import { tr } from '../i18n';

/* Charts that screen readers and keyboards can read point by point. The chart is one stop in the tab order: it
   announces its summary, and the arrow keys then move along its points (Home and End for the first and last; with
   Shift, ten at a time), each read out as it is reached and shown with the chart's own crosshair. Escape leaves the
   points. The drawing itself is hidden from screen readers, which get these words instead. */
export function ChartNav({ label, count, index, setIndex, describe, children, className, onActivate, activateHint }: {
  label: string; count: number; index: number | null; setIndex: (i: number | null) => void; describe: (i: number) => string; children: ReactNode; className?: string;
  /** Enter on a point (e.g. open that match), and what it does, for the label. */ onActivate?: (i: number) => void; activateHint?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!count) return;
    const step = e.shiftKey ? 10 : 1;
    const cur = index ?? -1;
    let next: number | null | undefined;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(count - 1, cur < 0 ? 0 : cur + step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = cur < 0 ? count - 1 : Math.max(0, cur - step);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = count - 1;
    else if (e.key === 'Escape' && index !== null) next = null;
    else if (e.key === 'Enter' && onActivate && index !== null) { e.preventDefault(); onActivate(index); return; }
    if (next === undefined) return;
    e.preventDefault();
    e.stopPropagation(); // the game's own shortcuts wait while you read a chart
    setIndex(next);
  };
  return (
    <div ref={ref} className={`chart-nav${className ? ` ${className}` : ''}`} role="group" aria-roledescription={tr('chart')} tabIndex={count ? 0 : -1}
      aria-label={count ? `${label} ${tr('Arrow keys read each point.')}${activateHint ? ` ${activateHint}` : ''}` : label} onKeyDown={onKeyDown} onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget as Node)) setIndex(null); }}>
      <div aria-hidden="true">{children}</div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">{index !== null && index >= 0 && index < count ? describe(index) : ''}</span>
    </div>
  );
}
