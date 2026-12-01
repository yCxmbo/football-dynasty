import { HotSeatRow } from './HotSeat';
import { setTextMatch, textMatchOn } from './TextMatch';
import { useEffect, useState } from 'react';
import { FD } from '../ds';
import type { Currency, GameState } from '../engine/types';
import { exportSave, type Career, type Theme } from '../store';
import Saves from './Saves';
import { MUTABLE, prefsOf, setDetail, setMute, setStop, STOP_LABELS } from '../engine/prefs';
import { canInstall, install, isInstalled, onInstallChange } from '../install';
import Careers from './Careers';
import { resetTips } from './Tip';
import { LANGS, tr, useLang, type Lang } from '../i18n';

export default function Settings({ g, theme, setTheme, setCurrency, onNewCareer, careers, activeId, onLoad, onDelete, onImport, onRestore, update, onEditor, onQuick }: {
  g: GameState; theme: Theme; setTheme: (t: Theme) => void; setCurrency: (c: Currency) => void; onNewCareer: () => void; onQuick?: () => void;
  careers: Career[]; activeId: string | null; onLoad: (id: string) => void; onDelete: (id: string) => void; onImport: (text: string, keepId?: string) => Promise<string | null>; onRestore: (s: GameState) => void; update: (fn: (d: GameState) => void) => void; onEditor: () => void;
}) {
  const [tipsReset, setTipsReset] = useState(false);
  return (
    <div className="st">
      <h1 className="pg-title">{tr("Settings")}</h1>
      <p className="pg-sub">{tr("Keyboard: press ")}<kbd>?</kbd>{tr(" anywhere for the list of shortcuts (")}<kbd>{tr("Space")}</kbd>{tr(" to continue, ")}<kbd>S</kbd>{tr(" to sim to your next match, ")}<kbd>/</kbd>{tr(" to search players, ")}<kbd>G</kbd>{tr(" then a letter to change screen).")}</p>
      <div className="st__row"><div><strong>{tr("Theme")}</strong><p>{tr('Night is the default; Day suits long sessions in bright rooms.')}</p></div>
        <div className="fd-seg" role="radiogroup" aria-label={tr("Theme")}>
          {(['dark', 'light'] as Theme[]).map((t) => <button key={t} type="button" role="radio" aria-checked={theme === t} className={'fd-seg__opt' + (theme === t ? ' is-on' : '')} onClick={() => setTheme(t)}>{t === 'dark' ? tr("Night") : tr("Day")}</button>)}
        </div></div>
      <LanguageRow />
      <HotSeatRow g={g} update={update} />
      <TextMatchRow />
      <div className="st__row"><div><strong>{tr('Match detail')}</strong><p>{tr('Matches between computer-run clubs in other countries’ leagues and cups can use a quick model fitted to the full engine (season sims are much faster), or be played minute by minute like everything else.')}</p></div>
        <div className="fd-seg" role="radiogroup" aria-label={tr('Match detail')}>
          {(['fast', 'full'] as const).map((d) => <button key={d} type="button" role="radio" aria-checked={(g.prefs?.detail ?? 'fast') === d} className={'fd-seg__opt' + ((g.prefs?.detail ?? 'fast') === d ? ' is-on' : '')} onClick={() => update((x) => setDetail(x, d))}>{d === 'fast' ? tr('Fast') : tr('Every league in full')}</button>)}
        </div></div>
      <div className="st__row"><div><strong>{tr("Currency")}</strong><p>{tr("Every amount in the game is shown in this currency.")}</p></div><FD.CurrencyToggle value={g.currency} onChange={setCurrency} /></div>
      <div className="st__row"><div><strong>{tr("Saving")}</strong><p>{tr("The game saves automatically in this browser. Export a save file to back it up or move it to another device.")}</p></div>
        <FD.Button variant="secondary" onClick={() => void exportSave(g)}>{tr("Export save file")}</FD.Button></div>
      <div className="st__block"><Saves g={g} careerId={activeId} onRestore={onRestore} /></div>
      <InstallRow />
      <div className="st__block"><SimPrefs g={g} update={update} /></div>
      <div className="st__row"><div><strong>{tr("Editor")}</strong><p>{tr("Change any player, club or your own career.")}{g.edited ? tr(" This career has been edited.") : tr(" Saving a change marks the career as edited.")}</p></div>
        <FD.Button variant="secondary" onClick={onEditor}>{tr("Open the editor")}</FD.Button></div>
      <div className="st__row"><div><strong>{tr("Tips")}</strong><p>{tr("Short tips appear the first time you open each screen.")}</p></div>
        <FD.Button variant="secondary" disabled={tipsReset} onClick={() => { resetTips(); setTipsReset(true); }}>{tipsReset ? tr("Tips will show again") : tr("Show tips again")}</FD.Button></div>
      <div className="st__row"><div><strong>{tr("New career")}</strong><p>{tr("Starts another career. This one stays saved below.")}</p></div>
        <FD.Button variant="secondary" onClick={onNewCareer}>{tr("Start a new career")}</FD.Button>{onQuick ? <> <FD.Button variant="ghost" onClick={onQuick}>{tr('Quick match')}</FD.Button></> : null}</div>
      <div className="st__block">
        <strong>{tr("Your careers")}</strong>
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
    <div className="st__row"><div><strong>{tr("Install as an app")}</strong><p>{installed ? tr("Installed: you are playing the app version.") : tr("Put Football Dynasty on your home screen or desktop. It opens full screen and plays offline once loaded.")}{!installed && !canInstall() ? tr(" If there is no button, use your browser menu: “Install app” or “Add to Home Screen” (on iPhone: Share, then Add to Home Screen).") : ''}</p></div>
      {!installed && canInstall() ? <FD.Button variant="secondary" onClick={() => void install()}>{tr("Install")}</FD.Button> : null}</div>
  );
}

/** What stops a long sim, and which messages you get. */
function SimPrefs({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const p = prefsOf(g);
  return (
    <section className="pg-card" aria-labelledby="prefs-h">
      <h2 className="pg-h" id="prefs-h">{tr("Sim stops and inbox")}</h2>
      <div className="prefs-grid">
        <fieldset className="prefs-set"><legend className="fd-label">{tr("Stop a long sim (a week or more) for")}</legend>
          {STOP_LABELS.map(({ k, label }) => <label key={k} className="tr-check"><input type="checkbox" checked={p.stop[k]} onChange={(e) => update((d) => setStop(d, k, e.target.checked))} /> {tr(label)}</label>)}
        </fieldset>
        <fieldset className="prefs-set"><legend className="fd-label">{tr("Messages you don't want")}</legend>
          {MUTABLE.map(({ c, label }) => <label key={c} className="tr-check"><input type="checkbox" checked={!!p.mute[c]} onChange={(e) => update((d) => setMute(d, c, e.target.checked))} />{tr(" Mute ")}{label.toLowerCase()}</label>)}
          <span className="hm-note">{tr("The board, bids, questions and anything you need to act on always come through.")}</span>
        </fieldset>
      </div>
    </section>
  );
}

/** The interface language (kept in this browser, for every career). */
export function LanguageRow() {
  const { lang, change } = useLang();
  return (
    <div className="st__row"><div><strong>{tr('Language')}</strong><p>{tr('Screens, messages, press conferences and match commentary. Names stay as they are.')}</p></div>
      <select className="fd-input" style={{ width: 'auto' }} aria-label={tr('Language')} value={lang} onChange={(e) => change(e.target.value as Lang)}>
        {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
    </div>
  );
}

/** Live matches as text first (kept in this browser). */
function TextMatchRow() {
  const [on, setOn] = useState(textMatchOn);
  return (
    <div className="st__row"><div><strong>{tr('Text-first live match')}</strong><p>{tr('Live matches open with a large score, the minute and the latest key event instead of the pitch, with a summary on demand. Screen readers hear only goals, cards, substitutions, injuries, half time and full time.')}</p></div>
      <label className="pg-row"><input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); setTextMatch(e.target.checked); }} /> {tr('On')}</label>
    </div>
  );
}
