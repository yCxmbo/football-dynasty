import { useRef, useState } from 'react';
import { FD } from '../ds';
import type { Career } from '../store';
import { tr } from '../i18n';

/** Saved careers with load and delete, plus importing a save file. */
export default function Careers({ careers, activeId, onLoad, onDelete, onImport }: {
  careers: Career[]; activeId?: string | null; onLoad: (id: string) => void; onDelete: (id: string) => void; onImport: (text: string) => Promise<string | null>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const when = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div className="careers">
      {careers.length ? (
        <ul className="career-cards">
          {careers.map((c) => (
            <li key={c.id} className="career-card">
              <div className="career-card__identity"><span className="career-card__icon" aria-hidden="true"><FD.Icon name="trophy" size={24} /></span><div><strong>{c.club}</strong><div className="fd-muted" style={{ fontSize: 12 }}>{c.manager} · {c.season} · {c.world}{c.edited ? tr(" · edited") : ''}</div></div></div>
              <div className="fd-muted career-card__date">{tr("Saved ")}{when(c.updated)}</div>
              <div className="career-card__actions">
                {c.id === activeId ? <span className="fd-muted" style={{ marginRight: 12 }}>{tr("Playing now")}</span> : <FD.Button onClick={() => onLoad(c.id)}>{tr("Load")}</FD.Button>}
                {' '}
                <FD.Button variant="ghost" onClick={() => { if (window.confirm(tr("Delete the {0} career ({1})? This can't be undone.", { 0: c.club, 1: c.season }))) onDelete(c.id); }}>{tr("Delete")}</FD.Button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="hm-note">{tr("No saved careers yet.")}</p>}
      <input ref={fileRef} type="file" accept=".fdsave,.json,text/plain" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        setError((await onImport(await f.text())) ?? '');
      }} />
      <div className="pg-row" style={{ gap: 'var(--space-2)' }}>
        <FD.Button variant="secondary" onClick={() => fileRef.current?.click()}>{tr("Import a save file…")}</FD.Button>
      </div>
      {error && <p className="fd-warn" role="alert">{error}</p>}
    </div>
  );
}
