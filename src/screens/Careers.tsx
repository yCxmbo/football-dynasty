import { useRef, useState } from 'react';
import { FD } from '../ds';
import type { Career } from '../store';
import { tr } from '../i18n';
import SyncPanel from './SyncPanel';

/** Saved careers with load and delete, plus importing a save file. */
export default function Careers({ careers, activeId, onLoad, onDelete, onImport }: {
  careers: Career[]; activeId?: string | null; onLoad: (id: string) => void; onDelete: (id: string) => void; onImport: (text: string, keepId?: string) => Promise<string | null>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const when = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div className="careers">
      {careers.length ? (
        <table className="fd-mini"><tbody>
          {careers.map((c) => (
            <tr key={c.id}>
              <td><strong>{c.club}</strong><div className="fd-muted" style={{ fontSize: 12 }}>{c.manager} · {c.season} · {c.world}{c.edited ? tr(" · edited") : ''}</div></td>
              <td className="fd-muted fd-num">{tr("Saved ")}{when(c.updated)}</td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                {c.id === activeId ? <span className="fd-muted" style={{ marginRight: 12 }}>{tr("Playing now")}</span> : <FD.Button onClick={() => onLoad(c.id)}>{tr("Load")}</FD.Button>}
                {' '}
                <FD.Button variant="ghost" onClick={() => { if (window.confirm(tr("Delete the {0} career ({1})? This can't be undone.", { 0: c.club, 1: c.season }))) onDelete(c.id); }}>{tr("Delete")}</FD.Button>
              </td>
            </tr>
          ))}
        </tbody></table>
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
      <SyncPanel careers={careers} onImport={onImport} />
    </div>
  );
}
