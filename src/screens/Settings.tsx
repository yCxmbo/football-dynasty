import { useEffect, useState } from 'react';
import { FD } from '../ds';
import type { Currency, GameState } from '../engine/types';
import { exportSave, type Career, type Theme } from '../store';
import Saves from './Saves';
import { MUTABLE, prefsOf, setMute, setStop, STOP_LABELS } from '../engine/prefs';
import { canInstall, install, isInstalled, onInstallChange } from '../install';
import Careers from './Careers';
import { resetTips } from './Tip';

export default function Settings({ g, theme, setTheme, setCurrency, onNewCareer, careers, activeId, onLoad, onDelete, onImport, onRestore, update, onEditor }: {
  g: GameState; theme: Theme; setTheme: (t: Theme) => void; setCurrency: (c: Currency) => void; onNewCareer: () => void;
  careers: Career[]; activeId: string | null; onLoad: (id: string) => void; onDelete: (id: string) => void; onImport: (text: string) => Promise<string | null>; onRestore: (s: GameState) => void; update: (fn: (d: GameState) => void) => void; onEditor: () => void;
}) {
  const [tipsReset, setTipsReset] = useState(false);
  return (
    <div className="st">
      <h1 className="pg-title">Settings</h1>
      <p className="pg-sub">Keyboard: press <kbd>?</kbd> anywhere for the list of shortcuts (<kbd>Space</kbd> to continue, <kbd>S</kbd> to sim to your next match, <kbd>/</kbd> to search players, <kbd>G</kbd> then a letter to change screen).</p>
      <div className="st__row"><div><strong>Theme</strong><p>Night is the default; Day suits long sessions in bright rooms.</p></div>
        <div className="fd-seg" role="radiogroup" aria-label="Theme">
          {(['dark', 'light'] as Theme[]).map((t) => <button key={t} type="button" role="radio" aria-checked={theme === t} className={'fd-seg__opt' + (theme === t ? ' is-on' : '')} onClick={() => setTheme(t)}>{t === 'dark' ? 'Night' : 'Day'}</button>)}
        </div></div>
      <div className="st__row"><div><strong>Currency</strong><p>Every amount in the game is shown in this currency.</p></div><FD.CurrencyToggle value={g.currency} onChange={setCurrency} /></div>
      <div className="st__row"><div><strong>Saving</strong><p>The game saves automatically in this browser. Export a save file to back it up or move it to another device.</p></div>
        <FD.Button variant="secondary" onClick={() => exportSave(g)}>Export save file</FD.Button></div>
      <div className="st__block"><Saves g={g} careerId={activeId} onRestore={onRestore} /></div>
      <InstallRow />
      <div className="st__block"><SimPrefs g={g} update={update} /></div>
      <div className="st__row"><div><strong>Editor</strong><p>Change any player, club or your own career.{g.edited ? ' This career has been edited.' : ' Saving a change marks the career as edited.'}</p></div>
        <FD.Button variant="secondary" onClick={onEditor}>Open the editor</FD.Button></div>
      <div className="st__row"><div><strong>Tips</strong><p>Short tips appear the first time you open each screen.</p></div>
        <FD.Button variant="secondary" disabled={tipsReset} onClick={() => { resetTips(); setTipsReset(true); }}>{tipsReset ? 'Tips will show again' : 'Show tips again'}</FD.Button></div>
      <div className="st__row"><div><strong>New career</strong><p>Starts another career. This one stays saved below.</p></div>
        <FD.Button variant="secondary" onClick={onNewCareer}>Start a new career</FD.Button></div>
      <div className="st__block">
        <strong>Your careers</strong>
        <Careers careers={careers} activeId={activeId} onLoad={onLoad} onDelete={onDelete} onImport={onImport} />
      </div>
    </div>
  );
}

/** Install the game as an app (home-screen icon, full screen, plays offline). */
function InstallRow() {
  const [, bump] = useState(0);
  useEffect(() => onInstallChange(() => bump((n) => n + 1)), []);
  const installed = isInstalled();
  return (
    <div className="st__row"><div><strong>Install as an app</strong><p>{installed ? 'Installed: you are playing the app version.' : 'Put Football Dynasty on your home screen or desktop. It opens full screen and plays offline once loaded.'}{!installed && !canInstall() ? ' If there is no button, use your browser menu: “Install app” or “Add to Home Screen” (on iPhone: Share, then Add to Home Screen).' : ''}</p></div>
      {!installed && canInstall() ? <FD.Button variant="secondary" onClick={() => void install()}>Install</FD.Button> : null}</div>
  );
}

/** What stops a long sim, and which messages you get. */
function SimPrefs({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const p = prefsOf(g);
  return (
    <section className="pg-card" aria-labelledby="prefs-h">
      <h2 className="pg-h" id="prefs-h">Sim stops and inbox</h2>
      <div className="prefs-grid">
        <fieldset className="prefs-set"><legend className="fd-label">Stop a long sim (a week or more) for</legend>
          {STOP_LABELS.map(({ k, label }) => <label key={k} className="tr-check"><input type="checkbox" checked={p.stop[k]} onChange={(e) => update((d) => setStop(d, k, e.target.checked))} /> {label}</label>)}
        </fieldset>
        <fieldset className="prefs-set"><legend className="fd-label">Messages you don't want</legend>
          {MUTABLE.map(({ c, label }) => <label key={c} className="tr-check"><input type="checkbox" checked={!!p.mute[c]} onChange={(e) => update((d) => setMute(d, c, e.target.checked))} /> Mute {label.toLowerCase()}</label>)}
          <span className="hm-note">The board, bids, questions and anything you need to act on always come through.</span>
        </fieldset>
      </div>
    </section>
  );
}
