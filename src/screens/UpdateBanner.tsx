/* "A new version is ready": shown when an update has installed (see update.ts). Hidden while a live match or a sim
   is running, so nothing reloads under you; Later hides it until the next update. */
import { useEffect, useState } from 'react';
import { tr } from '../i18n';
import { flushSave } from '../store';
import { applyUpdate, onUpdate, updateReady } from '../update';

export default function UpdateBanner({ busy }: { busy?: boolean }) {
  const [ready, setReady] = useState(updateReady);
  const [later, setLater] = useState(false);
  useEffect(() => onUpdate(() => { setReady(true); setLater(false); }), []);
  if (!ready || later || busy) return null;
  return (
    <div className="upd" role="status">
      <span>{tr('A new version of the game is ready.')}</span>
      <button type="button" className="fd-btn fd-btn--primary fd-btn--sm" onClick={() => void applyUpdate(flushSave)}>{tr('Reload')}</button>
      <button type="button" className="pg-link" onClick={() => setLater(true)}>{tr('Later')}</button>
    </div>
  );
}
