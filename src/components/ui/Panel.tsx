import type { ReactNode } from 'react';

export default function Panel({ title, action, children, className = '' }: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return <section className={['pg-card', 'fd-panel', className].filter(Boolean).join(' ')}>
    {title !== undefined || action !== undefined ? <header className="fd-panel__header">
      {title !== undefined ? <h2 className="pg-h">{title}</h2> : <span />}
      {action}
    </header> : null}
    {children}
  </section>;
}
