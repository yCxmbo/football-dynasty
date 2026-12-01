import type { ReactNode } from 'react';

/** Consistent compact section title used across management screens. */
export default function SectionHeading({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return <h2 id={id} className={['pg-h', 'fd-section-heading', className].filter(Boolean).join(' ')}>{children}</h2>;
}
