import { useEffect, useMemo, useRef, useState } from 'react';
import { FD } from '../ds';
import { builtinWorld, templateWorld, womensWorld } from '../engine/builtin';
import { validateWorld, type ClubDef, type LeagueDef, type Validation, type WorldDef } from '../engine/worlddef';
import type { Currency } from '../engine/types';
import { badgeUrl } from './badge';
import { STYLES, type ManagerStyle } from '../engine/style';
import { SCENARIOS, type ScenarioId } from '../engine/scenarios';
import Careers from './Careers';
import type { Career } from '../store';
import { LANGS, tr, useLang, type Lang } from '../i18n';
import { syncSupported } from '../sync';

type Source = 'real' | 'builtin' | 'women' | 'import';
export interface StartOpts { clubId: string; name: string; currency: Currency; world: WorldDef; source: Exclude<Source, 'women'>; style: ManagerStyle; scenario?: ScenarioId }

const SOURCES: Array<[Source, string, string]> = [
  ['real', 'Real world', '15 countries with their real leagues and competitions, real players from 2025/26, and club names close to the real ones.'],
  ['builtin', 'Fictional world', 'Invented clubs and players in five countries. Nobody knows who the stars are.'],
  ['women', 'Women\'s game', 'The fictional world\'s clubs as women\'s sides: invented players, coaches and staff, women\'s leagues and cups, the Women\'s Champions League and the Women\'s World Cup.'],
  ['import', 'Load a world file', 'Play with leagues, clubs and players from a world file you made or downloaded.'],
];

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** What the board would expect, from the club's rank by reputation and the league's rules. */
function expectation(l: LeagueDef, rank: number, size: number, world: WorldDef) {
  const cont = world.continental.filter((k) => k.rank === 1).reduce((a, k) => a + (k.places[l.country] ?? 0), 0);
  if (l.tier === 1) {
    if (rank < 2) return 'Title favourites';
    if (cont && rank < cont) return 'Expected: continental places';
    if (rank < size / 2) return 'Expected: top half';
    return l.relegate ? tr("Expected: avoid relegation") : tr("Expected: lower half");
  }
  if (rank < l.promote) return 'Expected: promotion';
  if (l.playoff && rank < l.playoff[1]) return 'Expected: play-offs';
  return l.relegate ? tr("Expected: avoid relegation") : tr("Expected: build for the future");
}

const stars = (rep: number) => Math.max(0.5, Math.min(5, Math.round(((rep - 30) / 60) * 10) / 2));

export default function NewGame({ onStart, oldSave, careers = [], onLoad, onDelete, onImport, onQuick }: {
  onStart: (o: StartOpts) => void; oldSave?: boolean; careers?: Career[]; onLoad?: (id: string) => void; onDelete?: (id: string) => void; onImport?: (text: string, keepId?: string) => Promise<string | null>;
  /** Opens a quick match (any two clubs, nothing saved). */ onQuick?: () => void;
}) {
  const [source, setSource] = useState<Source>('real');
  const [imported, setImported] = useState<{ world: WorldDef; check: Validation; file: string } | null>(null);
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  // the real-world database is a separate download, fetched the first time it's needed
  const [real, setReal] = useState<WorldDef | null>(null);
  const [realError, setRealError] = useState(false);
  useEffect(() => {
    if (source !== 'real' || real) return;
    let live = true;
    import('../data/real').then((m) => { if (live) setReal(m.realWorld()); }).catch(() => { if (live) setRealError(true); });
    return () => { live = false; };
  }, [source, real]);
  const world = useMemo<WorldDef | null>(() => (source === 'real' ? real : source === 'builtin' ? builtinWorld() : source === 'women' ? womensWorld() : imported?.check.ok ? imported.world : null), [source, imported, real]);
  const playable = useMemo(() => (world ? world.countries.filter((k) => world.leagues.some((l) => l.country === k.id)) : []), [world]);
  const [country, setCountry] = useState('eng');
  const [league, setLeague] = useState('eng1');
  const [club, setClub] = useState('eng-arsenal');
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [busy, setBusy] = useState(false);
  const [style, setStyleChoice] = useState<ManagerStyle>('balanced');
  const [scenario, setScenario] = useState<ScenarioId | ''>('');

  const countryId = playable.some((k) => k.id === country) ? country : playable[0]?.id;
  const leagues = world ? world.leagues.filter((l) => l.country === countryId).sort((a, b) => a.tier - b.tier) : [];
  const lg = leagues.find((l) => l.id === league) ?? leagues[0];
  const clubs: ClubDef[] = world && lg ? world.clubs.filter((c) => c.league === lg.id).sort((a, b) => b.reputation - a.reputation) : [];
  const clubId = clubs.some((c) => c.id === club) ? club : clubs[0]?.id;

  const pickCountry = (id: string) => {
    setCountry(id);
    const first = world?.leagues.filter((l) => l.country === id).sort((a, b) => a.tier - b.tier)[0];
    if (first) setLeague(first.id);
  };

  async function readFile(f: File) {
    setImportError('');
    try {
      const raw = JSON.parse(await f.text());
      const check = validateWorld(raw);
      setImported({ world: raw as WorldDef, check, file: f.name });
      if (check.ok) {
        const w = raw as WorldDef;
        const first = w.leagues.slice().sort((a, b) => a.tier - b.tier)[0];
        if (first) { setCountry(first.country); setLeague(first.id); }
      }
    } catch {
      setImported(null);
      setImportError(tr("\"{0}\" isn't a readable JSON file.", { 0: f.name }));
    }
  }

  return (
    <main className="ng">
      <img className="ng__crest" src={`${import.meta.env.BASE_URL}crest-512.png`} alt={tr("Football Dynasty")} />
      {onLoad && onDelete && onImport && (careers.length > 0 || syncSupported()) && (
        <section className="ng__card pg-card">
          <h1 className="pg-title">{tr("Continue a career")}</h1>
          <Careers careers={careers} onLoad={onLoad} onDelete={onDelete} onImport={onImport} />
        </section>
      )}
      <section className="ng__card pg-card">
        <div className="pg-row" style={{ justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <h1 className="pg-title">{tr("Start your dynasty")}</h1>
          <span className="pg-row" style={{ gap: 8, alignItems: 'center' }}>{onQuick ? <FD.Button size="sm" variant="ghost" onClick={onQuick}>{tr('Quick match')}</FD.Button> : null}<LangSwitch /></span>
        </div>
        {oldSave && <p className="fd-warn" role="status">{tr("Your previous save was from an older version and couldn't be loaded. Start a new career below.")}</p>}
        <div className="fd-grid2">
          <FD.Field label={tr("Your name")}><div className="fd-input"><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("Manager name")} aria-label={tr("Your name")} maxLength={40} /></div></FD.Field>
          <FD.Field label={tr("Currency")}><FD.CurrencyToggle value={currency} onChange={setCurrency} /></FD.Field>
        </div>

        <h2 className="pg-h">{tr("Your style")}</h2>
        <div className="fd-seg" role="radiogroup" aria-label={tr("Coaching style")} style={{ alignSelf: 'flex-start', flexWrap: 'wrap' }}>
          {STYLES.map((st) => <button key={st.id} type="button" role="radio" aria-checked={style === st.id} className={'fd-seg__opt' + (style === st.id ? ' is-on' : '')} onClick={() => setStyleChoice(st.id)}>{tr(st.title)}</button>)}
        </div>
        <p className="hm-note" style={{ marginTop: 0 }}>{STYLES.find((x) => x.id === style)!.text}{tr(" You can change it once a season.")}</p>

        <h2 className="pg-h">{tr("Challenge (optional)")}</h2>
        <div className="fd-seg" role="radiogroup" aria-label={tr("Challenge")} style={{ alignSelf: 'flex-start', flexWrap: 'wrap' }}>
          <button type="button" role="radio" aria-checked={!scenario} className={'fd-seg__opt' + (!scenario ? ' is-on' : '')} onClick={() => setScenario('')}>{tr("None")}</button>
          {SCENARIOS.map((sc) => <button key={sc.id} type="button" role="radio" aria-checked={scenario === sc.id} className={'fd-seg__opt' + (scenario === sc.id ? ' is-on' : '')} onClick={() => setScenario(sc.id)}>{tr(sc.title)}</button>)}
        </div>
        <p className="hm-note" style={{ marginTop: 0 }}>{scenario ? tr("{0} You get a grade from A to E when it is decided.", { 0: SCENARIOS.find((x) => x.id === scenario)!.desc }) : 'A normal career. Or pick a challenge with a goal and a grade.'}</p>

        <h2 className="pg-h">{tr("Choose a world")}</h2>
        <div className="ng__worlds" role="radiogroup" aria-label={tr("World")}>
          {SOURCES.map(([id, label, text]) => (
            <button key={id} type="button" role="radio" aria-checked={source === id} className={'ng__world' + (source === id ? ' is-on' : '')}
              onClick={() => { setSource(id); if (id !== 'import') pickCountry('eng'); }}>
              <strong>{tr(label)}</strong><span>{tr(text)}</span>
            </button>
          ))}
        </div>

        {source === 'import' && (
          <div className="ng__import">
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void readFile(f); e.target.value = ''; }} />
            <div className="pg-row" style={{ flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <FD.Button onClick={() => fileRef.current?.click()}>{tr("Choose world file…")}</FD.Button>
              <FD.Button variant="secondary" onClick={() => download('football-dynasty-template.json', templateWorld())}>{tr("Download template")}</FD.Button>
              <FD.Button variant="secondary" onClick={() => { void import('../data/real').then((m) => download('football-dynasty-real-world.json', m.realWorld())); }}>{tr("Download real world to edit")}</FD.Button>
            </div>
            <p className="hm-note">{tr("A world file lists countries, leagues, cups, continental competitions, clubs and (optionally) players. Clubs without enough players get generated ones. Only import names and data you have the right to use.")}</p>
            {importError && <p className="fd-warn" role="alert">{importError}</p>}
            {imported && (
              <div className={'ng__check' + (imported.check.ok ? ' is-ok' : ' is-bad')} role="status">
                <strong>{imported.file}: {imported.check.ok ? 'ready to play' : tr("{0} problem{1} to fix", { 0: imported.check.errors.length, 1: imported.check.errors.length === 1 ? '' : 's' })}</strong>
                {imported.check.summary && <span>{imported.check.summary}</span>}
                {imported.check.errors.length > 0 && <ul>{imported.check.errors.slice(0, 12).map((e) => <li key={e}>{e}</li>)}</ul>}
                {imported.check.warnings.length > 0 && <ul className="ng__warn">{imported.check.warnings.slice(0, 6).map((e) => <li key={e}>{e}</li>)}</ul>}
              </div>
            )}
          </div>
        )}

        {source === 'real' && !real && (realError
          ? <p className="fd-warn" role="alert">{tr("The real-world database didn’t load. Check your connection, then ")}<button type="button" className="pg-link" onClick={() => { setRealError(false); setSource('builtin'); setTimeout(() => setSource('real'), 0); }}>{tr("try again")}</button>.</p>
          : <p className="hm-note" role="status">{tr("Loading the real-world database…")}</p>)}

        {world && countryId && lg && (
          <>
            <h2 className="pg-h">{tr("Choose your club")}</h2>
            <div className="ng__pick">
              <FD.Field label={tr("Country")}><FD.Select value={countryId} label={tr("Country")} options={playable.map((k) => ({ value: k.id, label: k.name }))} onChange={(v: string) => pickCountry(v)} /></FD.Field>
              {leagues.length > 1 && (
                <div className="fd-seg" role="radiogroup" aria-label={tr("League")} style={{ alignSelf: 'flex-end' }}>
                  {leagues.map((l) => <button key={l.id} type="button" role="radio" aria-checked={lg.id === l.id} className={'fd-seg__opt' + (lg.id === l.id ? ' is-on' : '')} onClick={() => setLeague(l.id)}>{l.short ?? l.name}</button>)}
                </div>
              )}
            </div>
            <p className="hm-note">{lg.name}: {clubs.length} clubs{lg.promote ? `, ${lg.promote} promoted` : ''}{lg.playoff ? tr(", play-offs for one more place") : ''}{lg.relegate ? `, ${lg.relegate} relegated` : ''}.</p>
            <div className="ng__clubs" role="radiogroup" aria-label={tr("Club")}>
              {clubs.map((c, i) => (
                <button key={c.id} type="button" role="radio" aria-checked={clubId === c.id} className={'ng__club' + (clubId === c.id ? ' is-on' : '')} onClick={() => setClub(c.id)}>
                  <span className="ng__clubhead"><img className="club-badge" src={badgeUrl({ id: c.id, short: c.short ?? c.name.slice(0, 3), colours: c.colours })} alt="" /><strong>{c.name}</strong></span>
                  <FD.StarRating value={stars(c.reputation)} size={14} />
                  <span>{expectation(lg, i, clubs.length, world)}{c.stadium ? ` · ${c.stadium}` : ''}</span>
                </button>
              ))}
            </div>
            <div className="pg-row" style={{ justifyContent: 'flex-end' }}>
              {busy && <span className="hm-note" role="status">{tr("Building the world and its squads…")}</span>}
              <FD.Button icon="play" disabled={!clubId || busy} onClick={() => { if (!clubId) return; setBusy(true); setTimeout(() => onStart({ clubId, name: name.trim() || 'The Boss', currency, world, source: source === 'women' ? 'builtin' : source, style, ...(scenario ? { scenario } : {}) }), 30); }}>{tr("Start career")}</FD.Button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function LangSwitch() {
  const { lang, change } = useLang();
  return (
    <select className="fd-input ng__lang" style={{ width: 'auto' }} aria-label={tr('Language')} value={lang} onChange={(e) => change(e.target.value as Lang)}>
      {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
    </select>
  );
}
