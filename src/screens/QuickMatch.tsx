import { useEffect, useMemo, useState } from 'react';
import { FD } from '../ds';
import { builtinWorld } from '../engine/builtin';
import { setupQuickMatch } from '../engine/exhibition';
import { toResult } from '../engine/live';
import type { WorldDef } from '../engine/worlddef';
import type { GameState } from '../engine/types';
import Match, { type LiveState } from './Match';
import { badgeUrl } from './badge';
import { tr } from '../i18n';

type Source = 'real' | 'builtin';
interface Pick { country: string; league: string; club: string }

/** One side's club: country, then league, then club. */
function ClubPicker({ w, label, value, onChange }: { w: WorldDef; label: string; value: Pick; onChange: (p: Pick) => void }) {
  const leagues = w.leagues.filter((l) => l.country === value.country).sort((a, b) => a.tier - b.tier);
  const clubs = w.clubs.filter((c) => c.league === value.league).sort((a, b) => a.name.localeCompare(b.name));
  const first = (country: string) => { const l = w.leagues.filter((x) => x.country === country).sort((a, b) => a.tier - b.tier)[0]; const c = w.clubs.filter((x) => x.league === l?.id).sort((a, b) => b.reputation - a.reputation)[0]; return { country, league: l?.id ?? '', club: c?.id ?? '' }; };
  const id = label.replace(/\W+/g, '-').toLowerCase();
  return (
    <fieldset className="qm-side pg-card">
      <legend className="pg-h">{label}</legend>
      <label className="qm-field" htmlFor={`${id}-country`}><span className="fd-label">{tr('Country')}</span>
        <select id={`${id}-country`} className="fd-input" value={value.country} onChange={(e) => onChange(first(e.target.value))}>
          {w.countries.filter((c) => w.leagues.some((l) => l.country === c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="qm-field" htmlFor={`${id}-league`}><span className="fd-label">{tr('League')}</span>
        <select id={`${id}-league`} className="fd-input" value={value.league} onChange={(e) => { const c = w.clubs.filter((x) => x.league === e.target.value).sort((a, b) => b.reputation - a.reputation)[0]; onChange({ ...value, league: e.target.value, club: c?.id ?? '' }); }}>
          {leagues.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </label>
      <label className="qm-field" htmlFor={`${id}-club`}><span className="fd-label">{tr('Club')}</span>
        <select id={`${id}-club`} className="fd-input" value={value.club} onChange={(e) => onChange({ ...value, club: e.target.value })}>
          {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      {(() => { const c = w.clubs.find((x) => x.id === value.club); return c ? <p className="club-cell qm-club"><img className="club-badge club-badge--lg" src={badgeUrl({ id: c.id, name: c.name, short: c.short ?? c.name.slice(0, 3).toUpperCase(), colours: c.colours } as never)} alt="" /><strong>{c.name}</strong></p> : null; })()}
    </fieldset>
  );
}

/** Quick match: any two clubs, one match, nothing saved. */
export default function QuickMatch({ onExit }: { onExit: () => void }) {
  const [source, setSource] = useState<Source>('real');
  const [real, setReal] = useState<WorldDef | null>(null);
  const [realError, setRealError] = useState(false);
  useEffect(() => {
    let live = true;
    import('../data/real').then((m) => { if (live) setReal(m.realWorld()); }).catch(() => { if (live) setRealError(true); });
    return () => { live = false; };
  }, []);
  const w = useMemo(() => (source === 'real' ? real : builtinWorld()), [source, real]);
  const start = (world: WorldDef, nth: number): Pick => {
    const byRep = world.clubs.filter((c) => c.league && world.leagues.find((l) => l.id === c.league)?.tier === 1).sort((a, b) => b.reputation - a.reputation);
    const c = byRep[nth] ?? byRep[0];
    return { country: c.country, league: c.league!, club: c.id };
  };
  const [home, setHome] = useState<Pick | null>(null);
  const [away, setAway] = useState<Pick | null>(null);
  useEffect(() => { if (w) { setHome(start(w, 0)); setAway(start(w, 1)); } }, [w]);
  const [side, setSide] = useState<'home' | 'away'>('home');
  const [knockout, setKnockout] = useState(false);
  const [neutral, setNeutral] = useState(false);
  const [game, setGame] = useState<{ g: GameState; live: LiveState | null } | null>(null);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState('');

  const kickOff = () => {
    if (!w || !home || !away) return;
    setError('');
    try {
      const q = setupQuickMatch({ world: w, source, homeId: home.club, awayId: away.club, side, knockout, neutral });
      setGame({ g: q.g, live: { fixtureId: q.fixtureId, lm: q.lm } });
      setFinished(false);
    } catch (e) { setError(e instanceof Error && /different/.test(e.message) ? tr('Pick two different clubs.') : tr('The match couldn’t be set up.')); }
  };

  if (game) {
    const lm = game.live?.lm;
    const f = game.g.fixtures.find((x) => x.id === 'quick')!;
    const names = [game.g.clubs[f.homeId].name, game.g.clubs[f.awayId].name];
    const result = finished && lm ? toResult(lm, f.homeId, f.awayId).result : null;
    return (
      <main className="fd-main qm qm--playing">
        <div className="pg-row qm-bar">
          <h1 className="pg-title" style={{ margin: 0 }}>{tr('Quick match')}</h1>
          <span className="hm-note" style={{ margin: 0 }}>{tr('Nothing here is saved.')}</span>
          <span style={{ flex: 1 }} />
          <FD.Button variant="ghost" onClick={() => { setGame(null); setFinished(false); }}>{tr('Change the teams')}</FD.Button>
          <FD.Button variant="secondary" onClick={onExit}>{tr('Leave')}</FD.Button>
        </div>
        {result ? (
          <section className="pg-card qm-result" role="status">
            <h2 className="pg-h">{tr('Full time')}</h2>
            <p className="qm-score"><strong>{names[0]} {result.score[0]}–{result.score[1]} {names[1]}</strong>{result.pens ? <span className="fd-muted"> {tr('({0}–{1} on penalties)', { 0: result.pens[0], 1: result.pens[1] })}</span> : null}</p>
            <div className="pg-row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <FD.Button onClick={kickOff}>{tr('Play it again')}</FD.Button>
              <FD.Button variant="secondary" onClick={() => { setGame(null); setFinished(false); }}>{tr('Change the teams')}</FD.Button>
              <FD.Button variant="ghost" onClick={onExit}>{tr('Leave')}</FD.Button>
            </div>
          </section>
        ) : null}
        <div className="pg-stack" style={{ gap: 16 }}>
          <Match g={game.g} live={finished ? null : game.live} id="quick"
            setLive={(fn) => setGame((prev) => (prev ? { ...prev, live: fn(prev.live) } : prev))}
            go={() => document.querySelector('.instr-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            onFinish={() => { if (game.live && lm) { const r = toResult(lm, f.homeId, f.awayId).result; f.result = r; } setFinished(true); window.scrollTo({ top: 0 }); }} />
        </div>
      </main>
    );
  }

  return (
    <main className="fd-main qm">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="pg-title">{tr('Quick match')}</h1>
          <p className="pg-sub">{tr('Any two clubs, one match, nothing saved: try a tactic, settle an argument or show a friend the game.')}</p>
        </div>
        <FD.Button variant="secondary" onClick={onExit}>{tr('Back')}</FD.Button>
      </div>
      <div className="fd-seg" role="radiogroup" aria-label={tr('World')}>
        {([['real', tr('Real world')], ['builtin', tr('Fictional world')]] as const).map(([k, label]) => (
          <button key={k} type="button" role="radio" aria-checked={source === k} className={'fd-seg__opt' + (source === k ? ' is-on' : '')} onClick={() => setSource(k)}>{label}</button>
        ))}
      </div>
      {!w || !home || !away ? (
        <p className="hm-note" role="status">{realError ? tr('The real world couldn’t be loaded. Check your connection, or pick the fictional world.') : tr('Loading…')}</p>
      ) : (
        <>
          <div className="qm-sides">
            <ClubPicker w={w} label={tr('Home')} value={home} onChange={setHome} />
            <ClubPicker w={w} label={tr('Away')} value={away} onChange={setAway} />
          </div>
          <section className="pg-card qm-opts">
            <div className="fd-seg" role="radiogroup" aria-label={tr('You manage')}>
              <span className="fd-label" style={{ alignSelf: 'center', marginRight: 8 }}>{tr('You manage')}</span>
              {(['home', 'away'] as const).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={side === k} className={'fd-seg__opt' + (side === k ? ' is-on' : '')} onClick={() => setSide(k)}>{w.clubs.find((c) => c.id === (k === 'home' ? home.club : away.club))?.name}</button>
              ))}
            </div>
            <label className="qm-check"><input type="checkbox" checked={knockout} onChange={(e) => setKnockout(e.target.checked)} /> {tr('Knockout: penalties if it ends level')}</label>
            <label className="qm-check"><input type="checkbox" checked={neutral} onChange={(e) => setNeutral(e.target.checked)} /> {tr('Neutral ground')}</label>
            <div className="pg-row" style={{ gap: 8 }}>
              <FD.Button onClick={kickOff} disabled={home.club === away.club}>{tr('Kick off')}</FD.Button>
              {home.club === away.club ? <span className="hm-note" style={{ margin: 0 }}>{tr('Pick two different clubs.')}</span> : null}
            </div>
            {error ? <p className="fd-warn" role="alert">{error}</p> : null}
          </section>
        </>
      )}
    </main>
  );
}
