import { useEffect, useState } from 'react';
import { FD } from '../ds';
import { chooseFolder, folderSaves, readFolderSave, reconnect, stopSync, syncCareer, syncState, syncSupported, type FolderSave, type SyncState } from '../sync';
import { idbGetGame } from '../idb';
import type { Career } from '../store';
import { tr } from '../i18n';

/** The sync folder: choose one, see the careers in it, open one (Settings and the new-game screen). */
export default function SyncPanel({ careers, onImport }: { careers: Career[]; onImport: (text: string, keepId?: string) => Promise<string | null> }) {
  const [st, setSt] = useState<SyncState | null>(null);
  const [files, setFiles] = useState<FolderSave[]>([]);
  const [note, setNote] = useState('');
  const refresh = async (s?: SyncState) => {
    const now = s ?? await syncState();
    setSt(now);
    setFiles(now.kind === 'ready' ? await folderSaves().catch(() => []) : []);
  };
  useEffect(() => { if (syncSupported()) void refresh(); }, []);
  // the folder changes as you play (and as the cloud drive brings in other devices' saves): look again now and then
  useEffect(() => {
    if (st?.kind !== 'ready') return;
    const t = setInterval(() => void folderSaves().then(setFiles).catch(() => undefined), 4000);
    return () => clearInterval(t);
  }, [st?.kind]);
  if (!syncSupported()) return <p className="hm-note sync-note">{tr('To play one career on several devices, keep its save file in a folder your cloud drive syncs: Export save file here, Import on the other device. (Chrome and Edge on a computer can keep that folder up to date by themselves.)')}</p>;
  if (!st) return null;
  const when = (t: number) => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const writeAll = async () => { for (const c of careers) { const g = await idbGetGame(c.id).catch(() => undefined); if (g) syncCareer(c.id, g, true); } };
  const open = async (f: FolderSave) => {
    const local = careers.find((c) => c.id === f.id);
    if (local && local.updated > f.modified + 60_000 && !window.confirm(tr('This device has a newer copy of this career (saved {0}). Replace it with the one in the folder?', { 0: when(local.updated) }))) return;
    const { text } = await readFolderSave(f.name);
    const err = await onImport(text, f.id);
    setNote(err ? err : '');
  };
  return (
    <section className="sync" aria-label={tr('Sync folder')}>
      <h3 className="pg-h">{tr('Sync folder')}</h3>
      {st.kind === 'off' ? (
        <>
          <p className="hm-note">{tr('Choose a folder that Dropbox, Google Drive, OneDrive or iCloud Drive syncs, and every career is kept there as you play. On your other computer, choose the same folder and open the career from it.')}</p>
          <FD.Button variant="secondary" onClick={async () => { try { const s = await chooseFolder(); await writeAll(); setTimeout(() => void refresh(s), 800); } catch { /* cancelled */ } }}>{tr('Choose a sync folder…')}</FD.Button>
        </>
      ) : st.kind === 'needs-permission' ? (
        <div className="pg-row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="hm-note" style={{ margin: 0 }}>{tr('Syncing to “{0}” is paused: the browser needs your permission again.', { 0: st.folder })}</span>
          <FD.Button size="sm" onClick={async () => { const s = await reconnect(); if (s.kind === 'ready') await writeAll(); void refresh(s); }}>{tr('Carry on syncing')}</FD.Button>
          <FD.Button size="sm" variant="ghost" onClick={async () => { await stopSync(); void refresh(); }}>{tr('Stop syncing')}</FD.Button>
        </div>
      ) : (
        <>
          <p className="hm-note">{tr('Careers are kept in “{0}” as you play (every half a minute or so, and when you leave the page).', { 0: st.folder })}</p>
          {files.length ? (
            <table className="fd-mini"><tbody>
              {files.map((f) => {
                const local = careers.find((c) => c.id === f.id);
                const newer = !local || f.modified > local.updated + 60_000;
                return (
                  <tr key={f.name}>
                    <td><strong>{f.name.replace(/\.c\d+\.fdsave$/, '').replace(/-/g, ' ')}</strong><div className="fd-muted" style={{ fontSize: 12 }}>{when(f.modified)}{!local ? ` ${tr('· not on this device yet')}` : newer ? ` ${tr('· newer than this device\'s copy')}` : ''}</div></td>
                    <td style={{ textAlign: 'right' }}>{newer ? <FD.Button size="sm" onClick={() => void open(f)}>{local ? tr('Open the newer copy') : tr('Open')}</FD.Button> : <span className="fd-muted">{tr('Up to date')}</span>}</td>
                  </tr>
                );
              })}
            </tbody></table>
          ) : <p className="hm-note">{tr('No careers in the folder yet.')}</p>}
          <div className="pg-row" style={{ gap: 8 }}>
            <FD.Button size="sm" variant="ghost" onClick={() => void refresh()}>{tr('Check the folder again')}</FD.Button>
            <FD.Button size="sm" variant="ghost" onClick={async () => { await stopSync(); void refresh(); }}>{tr('Stop syncing')}</FD.Button>
          </div>
        </>
      )}
      {note ? <p className="fd-warn" role="alert">{note}</p> : null}
    </section>
  );
}
