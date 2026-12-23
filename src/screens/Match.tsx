import TacticalSelect, { formationOption } from './TacticalSelect';
import { pName } from '../engine/namesakes';
import ShootoutPanel from './Shootout';
import MatchAnalysis from './MatchAnalysis';
import MatchPitch from './MatchPitch';
import { badgeUrl } from './badge';
import InstructionsPanel from './InstructionsPanel';
import PressingPolicyPanel from './PressingPolicyPanel';
import { normalizePressingPolicy } from '../engine/pressing-traps';
import { AUTOMATION_ACTIONS } from '../engine/tactical-automation';
import { useEffect, useMemo, useRef, useState } from 'react';
import AssistantCard from './Assistant';
import { staffRating } from '../engine/staff';
import { KeyEventAnnouncer, matchSummary, setTextMatch, TextMatch, textMatchOn } from './TextMatch';
import { FD } from '../ds';
import { compInfo } from '../engine/competitions';
import { setLiveInstructions, setLiveAutomation, changePhaseShape, changeTactic, changeLivePressing, resetLivePressing, MAX_SUBS, OPP_INSTR, ratingOf, setOppInstr, shout, SHOUTS, shoutCooldown, substitute, tick, type LiveMatch, type OppInstr, TALKS, talkDue, teamTalk } from '../engine/live';
import { tacticsOf, availableFormations } from '../engine/tactics';
import { formationLabel, slotsOf, type Formation } from '../engine/match';
import type { GameState, MatchStats } from '../engine/types';
import type { Screen } from './shared';
import { tr, trMsg } from '../i18n';

export const TICK_MS: Record<string, number> = { '1': 700, '2': 320, '4': 120 };

export interface LiveState { fixtureId: string; lm: LiveMatch }

/** Live match (user's game, ticked here) or a stored match report. */
export default function Match({ g, id, live, setLive, go, onFinish }: {
  g: GameState; id?: string; live: LiveState | null; setLive: (fn: (prev: LiveState | null) => LiveState | null) => void; go: (s: Screen) => void; onFinish: () => void;
}) {
  const f = g.fixtures.find((x) => x.id === (live?.fixtureId ?? id));
  const isLive = !!live && !!f && live.fixtureId === f.id;
  const [speed, setSpeed] = useState<string>('2');
  const [pitch, setPitchState] = useState(() => { try { return localStorage.getItem('fd-pitch') !== 'off'; } catch { return true; } });
  const setPitch = (v: boolean) => { setPitchState(v); try { localStorage.setItem('fd-pitch', v ? 'on' : 'off'); } catch { /* private mode */ } };
  const [subOpen, setSubOpen] = useState(false);
  const [textMode, setTextModeState] = useState(textMatchOn);
  const setTextMode = (v: boolean) => { setTextModeState(v); setTextMatch(v); };
  const [summary, setSummary] = useState('');
  const focusRef = useRef<HTMLHeadingElement>(null);
  const [allInstr, setAllInstr] = useState(false);
  const [matchTab, setMatchTab] = useState<'stats' | 'ratings'>('stats');
  const lm = live?.lm;
  const userKey = f && f.homeId === g.userClubId ? 'home' : 'away';
  const talk = isLive && lm ? talkDue(lm, userKey) : null;

  useEffect(() => {
    if (!isLive || !lm || lm.done || speed === 'pause' || subOpen || talk) return;
    const t = setTimeout(() => setLive((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev.lm);
      tick(next);
      return { ...prev, lm: next };
    }), TICK_MS[speed] ?? 300);
    return () => clearTimeout(t);
  }, [isLive, lm, speed, subOpen, talk, setLive]);

  // after a dialog (substitutions, a team talk) closes, focus goes back to the top of the match
  const dialogOpen = !!(subOpen || talk);
  const wasOpen = useRef(false);
  useEffect(() => { if (wasOpen.current && !dialogOpen) focusRef.current?.focus(); wasOpen.current = dialogOpen; }, [dialogOpen]);

  // keys during a live match: P pause or play, 1 / 2 / 4 speed, U substitutions, K a summary
  const lastSpeed = useRef('2');
  useEffect(() => {
    if (!isLive || !lm) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable))) return;
      if (dialogOpen || lm.done) { if (e.key.toLowerCase() === 'k') { setSummary(matchSummary(lm, [g.clubs[f!.homeId].name, g.clubs[f!.awayId].name])); e.preventDefault(); } return; }
      const k = e.key.toLowerCase();
      if (k === 'p') { if (speed === 'pause') setSpeed(lastSpeed.current); else { lastSpeed.current = speed; setSpeed('pause'); } e.preventDefault(); }
      else if (k === '1' || k === '2' || k === '4') { setSpeed(k); e.preventDefault(); }
      else if (k === 'u') { setSubOpen(true); e.preventDefault(); }
      else if (k === 'k') { setSummary(matchSummary(lm, [g.clubs[f!.homeId].name, g.clubs[f!.awayId].name])); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLive, lm, speed, dialogOpen, g.clubs, f]);

  const view = useMemo(() => {
    if (!f) return null;
    const H = g.clubs[f.homeId], A = g.clubs[f.awayId];
    const userHome = f.homeId === g.userClubId;
    const base = {
      competition: `${compInfo(g, f.comp).name} · ${trMsg(f.round)}`, venue: f.neutral ? tr("Neutral venue") : H.stadium,
      home: { name: H.name, short: H.short, isUser: userHome }, away: { name: A.name, short: A.short, isUser: !userHome },
    };
    if (isLive && lm) {
      const key = userHome ? 'home' : 'away';
      const mins = Math.max(1, lm.minute);
      const stats: MatchStats = {
        possession: [Math.round(lm.stats.possession / mins), 100 - Math.round(lm.stats.possession / mins)],
        shots: lm.stats.shots, onTarget: lm.stats.onTarget, xg: [Math.round(lm.stats.xg[0] * 100) / 100, Math.round(lm.stats.xg[1] * 100) / 100],
        corners: lm.stats.corners, fouls: lm.stats.fouls,
        yellow: [0, 1].map((i) => Object.entries(lm.perf).filter(([pid, p]) => lm.sideOf[pid] === (i ? 'away' : 'home') && p.card === 'yellow').length) as [number, number],
        red: [0, 1].map((i) => Object.entries(lm.perf).filter(([pid, p]) => lm.sideOf[pid] === (i ? 'away' : 'home') && p.card === 'red').length) as [number, number],
        passAcc: [Math.round(lm.stats.passAcc[0] / mins) || 0, Math.round(lm.stats.passAcc[1] / mins) || 0],
      };
      const ratings = Object.entries(lm.perf).filter(([pid]) => lm.sideOf[pid] === key)
        .sort((a, b) => (a[1].onAt - b[1].onAt) || (lm[key].xi.indexOf(a[0]) - lm[key].xi.indexOf(b[0])))
        .map(([pid, p]) => ({ number: lm.players[pid].number, name: lm.players[pid].name, pos: lm.players[pid].pos, rating: ratingOf(lm, pid, key), goals: p.goals, card: p.card,
          subbedOff: p.offAt !== undefined && p.card !== 'red' ? p.offAt : undefined, injured: p.injured, condition: Math.round(lm.players[pid].condition) }));
      return {
        match: { ...base, status: lm.done ? 'FT' : lm.minute === 45 ? 'HT' : 'live', minute: lm.minute, score: lm.score,
          events: lm.events.map((e) => ({ ...e, isUser: !!e.side && (e.side === 'home') === userHome })) },
        stats, ratings, key, done: lm.done,
      };
    }
    if (!f.result) return null;
    const r = f.result;
    const mine = userHome ? r.ratings.home : r.ratings.away;
    const ratings = mine.map((pr) => {
      const p = g.players[pr.playerId];
      return { number: p?.number ?? 0, name: p?.name ?? tr("Former player"), pos: p?.pos ?? '', rating: pr.rating, goals: pr.goals, card: pr.card, subbedOff: pr.subbedOff, injured: pr.injured };
    });
    return { match: { ...base, status: 'FT', minute: 90, score: r.score, events: r.events.map((e) => ({ ...e, isUser: !!e.side && (e.side === 'home') === userHome })) }, stats: r.stats, ratings, key: userHome ? 'home' : 'away', done: true };
  }, [f, g, isLive, lm]);

  if (!f || !view) return <div className="pg-empty">{tr("No match to show. ")}<button className="pg-link" onClick={() => go('fixtures')}>{tr("Fixtures")}</button></div>;
  const side = isLive && lm ? lm[view.key as 'home' | 'away'] : undefined;
  const final = view.done;
  return (
    <div className="match-center">
      <div className="match-center__score">
        <div className="match-center__crests" aria-hidden="true">
          <img src={badgeUrl(g.clubs[f.homeId])} alt="" />
          <img src={badgeUrl(g.clubs[f.awayId])} alt="" />
        </div>
        <FD.MatchScoreboard {...view.match} />
      </div>
      <div className="pg-card fd-matchday__bar match-center__controls">
        {!final ? <>
          <div className="fd-seg" role="radiogroup" aria-label={tr("Match speed")}>
            {(['pause', '1', '2', '4'] as const).map((s) => <button key={s} type="button" role="radio" aria-checked={speed === s} className={'fd-seg__opt' + (speed === s ? ' is-on' : '')} onClick={() => setSpeed(s)}>{s === 'pause' ? tr("Pause") : s + '×'}</button>)}
          </div>
          <FD.Button size="sm" variant="secondary" icon="sim" onClick={() => setLive((prev) => { if (!prev) return prev; const next = structuredClone(prev.lm); while (!next.done) tick(next); return { ...prev, lm: next }; })}>{tr("Sim to end")}</FD.Button>
          <span className="fd-matchday__spacer" />
          {side ? <span className="fd-muted fd-matchday__subs">{MAX_SUBS - side.subsUsed} / {MAX_SUBS} · {tr("Substitutes")}</span> : null}
          <FD.Button size="sm" variant="secondary" icon="tactics" onClick={() => go('tactics')}>{tr("Tactics")}</FD.Button>
          <FD.Button size="sm" icon="transfers" disabled={!!side && side.subsUsed >= MAX_SUBS} onClick={() => setSubOpen(true)}>{tr("Make substitution")}</FD.Button>
        </> : <FD.Button size="sm" icon="play" onClick={() => (isLive ? onFinish() : go('fixtures'))}>{tr("Continue")}</FD.Button>}
      </div>
      {isLive && lm ? (
        <div className="mp-wrap">
          <h2 className="sr-only" tabIndex={-1} ref={focusRef}>{tr('Live match: {0} {1}–{2} {3}, minute {4}', { 0: g.clubs[f.homeId].name, 1: lm.score[0], 2: lm.score[1], 3: g.clubs[f.awayId].name, 4: lm.minute })}</h2>
          <KeyEventAnnouncer lm={lm} />
          <div className="pg-row mp-toggles">
            <button type="button" className="pg-link mp-toggle" aria-pressed={textMode} onClick={() => setTextMode(!textMode)}>{textMode ? tr('Show the full match view') : tr('Text-first view')}</button>
            {!textMode ? <button type="button" className="pg-link mp-toggle" aria-pressed={pitch} onClick={() => setPitch(!pitch)}>{pitch ? tr("Hide pitch view") : tr("Show pitch view")}</button> : null}
            <span className="hm-note" style={{ margin: 0 }}>{tr('Keys: P pause, 1 2 4 speed, U substitutions, K summary')}</span>
          </div>
          {summary ? <p className="tm__summary pg-card" role="status">{summary}</p> : null}
          {textMode ? <TextMatch lm={lm} names={[g.clubs[f.homeId].name, g.clubs[f.awayId].name]} onSummary={() => setSummary(matchSummary(lm, [g.clubs[f.homeId].name, g.clubs[f.awayId].name]))} /> : null}
          {pitch && !textMode ? <MatchPitch lm={lm} userSide={view.key as 'home' | 'away'} speed={subOpen || talk ? 'pause' : speed} names={[g.clubs[f.homeId].short, g.clubs[f.awayId].short]} /> : null}
        </div>
      ) : null}
      {isLive && lm && side && !lm.done ? (
        <section className="pg-card instr-bar" aria-label={tr("Instructions during the match")}>
          <div className="match-tac">
            <span className="pg-h" style={{ margin: 0 }}>{tr("Tactic")}</span>
            <div className="fd-seg" role="radiogroup" aria-label={tr("Switch tactic")}>
              {tacticsOf(structuredClone({ tactics: g.tactics, formation: g.formation, roles: g.roles, attFormation: g.attFormation, defFormation: g.defFormation, instructions: g.instructions }) as GameState).slots.map((tc, i) => (
                <button key={i} type="button" role="radio" aria-checked={side.formation === tc.formation && side.attFormation === tc.attFormation && side.defFormation === tc.defFormation && JSON.stringify(side.roles) === JSON.stringify(tc.roles) && JSON.stringify(side.attRoles) === JSON.stringify(tc.attRoles) && JSON.stringify(side.defRoles) === JSON.stringify(tc.defRoles) && JSON.stringify(side.movementPolicy) === JSON.stringify(tc.movement) && JSON.stringify(side.automation?.plan)===JSON.stringify(tc.automation?.rules?.length?tc.automation:undefined) && ((side.pressingOverride??!!side.pressingPlan)||JSON.stringify(normalizePressingPolicy(side.pressingPlan))===JSON.stringify(normalizePressingPolicy(tc.pressing)))} className={'fd-seg__opt' + (side.formation === tc.formation && side.attFormation === tc.attFormation && side.defFormation === tc.defFormation && JSON.stringify(side.roles) === JSON.stringify(tc.roles) && JSON.stringify(side.attRoles) === JSON.stringify(tc.attRoles) && JSON.stringify(side.defRoles) === JSON.stringify(tc.defRoles) && JSON.stringify(side.movementPolicy) === JSON.stringify(tc.movement) && JSON.stringify(side.automation?.plan)===JSON.stringify(tc.automation?.rules?.length?tc.automation:undefined) && ((side.pressingOverride??!!side.pressingPlan)||JSON.stringify(normalizePressingPolicy(side.pressingPlan))===JSON.stringify(normalizePressingPolicy(tc.pressing))) ? ' is-on' : '')}
                  title={`${tc.name}: ${formationLabel(tc.formation)}`} onClick={() => setLive((prev) => {
                    if (!prev) return prev;
                    const next = structuredClone(prev.lm);
                    changeTactic(next, view.key as 'home' | 'away', { formation: tc.formation, attFormation: tc.attFormation, defFormation: tc.defFormation, roles: tc.roles, attRoles:tc.attRoles, defRoles:tc.defRoles, pressing:tc.pressing, movement:tc.movement, automation:tc.automation, instr: tc.instr, name: tc.name });
                    return { ...prev, lm: next };
                  })}>{trMsg(tc.name)} · {formationLabel(tc.formation)}</button>
              ))}
            </div>
            <span className="hm-note" style={{ margin: 0 }}>{tr("Now: ")}{formationLabel(side.formation)}{side.defFormation ? tr(" ({0} without the ball)", { 0: formationLabel(side.defFormation) }) : ''}</span>
            {(['attack','defence'] as const).map(phase=><TacticalSelect key={phase}
              label={phase==='attack'?tr("With the ball"):tr("Without the ball")}
              value={(phase==='attack'?side.attFormation:side.defFormation)??''}
              options={[{value:'',label:tr("Same shape"),formation:side.formation},...availableFormations(g).filter(f=>f!==side.formation).map(f=>formationOption(f))]}
              onChange={v=>setLive(prev=>{if(!prev||prev.lm.done)return prev;const next=structuredClone(prev.lm);changePhaseShape(next,view.key as 'home'|'away',phase,(v as Formation)||undefined);return {...prev,lm:next};})}/>)}
            <button type="button" className="pg-link" onClick={() => setAllInstr((v) => !v)}>{allInstr ? tr("Fewer instructions") : tr("More instructions")}</button>
          </div>
          {side.automation&&<div className="opp__prep">
            <div className="tactical-library__head"><strong>{tr("Conditional match plan")}</strong><button type="button" className="tactical-secondary" onClick={()=>setLive(prev=>{if(!prev)return prev;const next=structuredClone(prev.lm),key=view.key as 'home'|'away';setLiveAutomation(next,key,!next[key].automation?.enabled);return {...prev,lm:next};})}>{side.automation.enabled?tr("Pause automation"):tr("Resume automation")}</button></div>
            <p className="hm-note" role="status">{!side.automation.enabled?tr("Manual control"):side.automation.active===null?tr("Baseline instructions active"):tr("Rule {0}: {1} · since {2}′",{0:side.automation.active+1,1:tr(AUTOMATION_ACTIONS.find(a=>a.value===side.automation!.plan.rules[side.automation!.active!].action)?.label??''),2:side.automation.since??lm.minute})}</p>
          </div>}
          <InstructionsPanel compact keys={allInstr ? undefined : ['mentality', 'passing', 'tempo', 'press', 'line']} value={side.instr} onChange={(c) => setLive((prev) => {
            if (!prev) return prev;
            const next = structuredClone(prev.lm);
            setLiveInstructions(next,view.key as 'home'|'away',c);
            return { ...prev, lm: next };
          })} />
          {allInstr&&<div className="pressing-policy-section"><div className="tactical-library__head"><h3 className="pg-h">{tr("Pressing traps and triggers")}</h3>{(side.pressingOverride??!!side.pressingPlan)&&<button type="button" className="pg-link" onClick={()=>setLive(prev=>{if(!prev||prev.lm.done)return prev;const next=structuredClone(prev.lm);resetLivePressing(next,view.key as 'home'|'away');return {...prev,lm:next};})}>{tr("Use saved pressing policy")}</button>}</div><PressingPolicyPanel value={side.pressingPlan} onChange={v=>setLive(prev=>{if(!prev||prev.lm.done)return prev;const next=structuredClone(prev.lm);changeLivePressing(next,view.key as 'home'|'away',v);return {...prev,lm:next};})}/></div>}
        </section>
      ) : null}
      {isLive && lm && side && !lm.done ? <Touchline lm={lm} sideKey={view.key as 'home' | 'away'} setLive={setLive} /> : null}
      {isLive && lm && side && !lm.done ? <AssistantCard lm={lm} sideKey={view.key as 'home' | 'away'} quality={staffRating(g, 'assistant')} setLive={setLive} paused={!!(subOpen || talk)} /> : null}
      {isLive && lm && lm.done && lm.shootout ? <ShootoutPanel lm={lm} userKey={userKey} setLm={(fn) => setLive((prev) => { if (!prev) return prev; const next = structuredClone(prev.lm); fn(next); return { ...prev, lm: next }; })} /> : null}
      <div className="fd-matchday__grid match-center__detail">
        <section className="fd-matchday__feed">
          <h3 className="fd-panel__title">{tr("Commentary")}</h3>
          <FD.Commentary events={view.match.events} quiet={textMode} />
        </section>
        <section className="fd-matchday__side">
          <div className="fd-tabs" role="tablist">
            {(['stats', 'ratings'] as const).map((t) => <button key={t} type="button" role="tab" aria-selected={matchTab === t} className={'fd-tab' + (matchTab === t ? ' is-on' : '')} onClick={() => setMatchTab(t)}>{t === 'stats' ? tr("Stats") : tr("Ratings")}</button>)}
          </div>
          {matchTab === 'stats' ? <FD.MatchStats stats={view.stats} home={view.match.home.short} away={view.match.away.short} userSide={view.key} /> : <FD.MatchRatings players={view.ratings} final={final} title={(view.match.home.isUser ? view.match.home.name : view.match.away.name) + ' · ' + tr("Ratings")} />}
        </section>
      </div>
      {(() => {
        const an = isLive && lm ? lm.analysis : f.result?.analysis;
        if (!an || an.xg.length < 2) return null;
        const us = f.homeId === g.userClubId ? 0 : 1;
        return <MatchAnalysis a={an} names={[g.clubs[f.homeId].name, g.clubs[f.awayId].name]} shorts={[g.clubs[f.homeId].short, g.clubs[f.awayId].short]} us={us} instr={(isLive && lm ? lm[us ? 'away' : 'home'].instr : undefined) ?? g.instructions} live={!!(isLive && lm && !lm.done)} />;
      })()}
      {talk && isLive && lm && (
        <div className="sub-backdrop" role="dialog" aria-modal="true" aria-label={tr("Team talk")} ref={(el) => { if (el && !el.contains(document.activeElement)) el.querySelector<HTMLButtonElement>('button')?.focus(); }}>
          <div className="pg-card talk-panel">
            <h2 className="pg-title" style={{ fontSize: 24, lineHeight: '28px', margin: 0 }}>{talk === 'pre' ? tr('Team talk before kickoff') : tr("Half-time team talk · {0}–{1}", { 0: lm.score[0], 1: lm.score[1] })}</h2>
            <p className="hm-note" style={{ margin: 0 }}>{tr("What works depends on the moment: keep calm when you're on top, demand more when you're behind, encourage when it's even. The players' reaction shows in the commentary.")}</p>
            <div className="talk-options">
              {TALKS.map((t) => (
                <FD.Button key={t.tone} variant="secondary" onClick={() => setLive((prev) => { if (!prev) return prev; const next = structuredClone(prev.lm); teamTalk(next, userKey, t.tone); return { ...prev, lm: next }; })}>{t.label}</FD.Button>
              ))}
              <FD.Button variant="ghost" onClick={() => setLive((prev) => { if (!prev) return prev; const next = structuredClone(prev.lm); teamTalk(next, userKey, 'skip'); return { ...prev, lm: next }; })}>{tr("Say nothing")}</FD.Button>
            </div>
          </div>
        </div>
      )}
      {subOpen && isLive && lm && side && (
        <SubPanel lm={lm} sideKey={view.key as 'home' | 'away'} onClose={() => setSubOpen(false)}
          onSub={(off, on) => {
            let err: string | null = null;
            setLive((prev) => {
              if (!prev) return prev;
              const next = structuredClone(prev.lm);
              err = substitute(next, view.key as 'home' | 'away', off, on);
              return err ? prev : { ...prev, lm: next };
            });
            return err;
          }} />
      )}
    </div>
  );
}

function Cond({ c }: { c: number }) {
  return (
    <span className="sub-cond" title={`Condition ${c}%`}>
      <span className="fd-meter"><span className={`fd-meter__bar fd-meter__bar--${c >= 75 ? 'low' : c >= 60 ? 'medium' : 'high'}`} style={{ width: c + '%' }} /></span>
      <span className={c < 60 ? 'fd-money--neg' : c < 75 ? 'fd-warn' : 'fd-muted'}>{c}%</span>
    </span>
  );
}

export function SubPanel({ lm, sideKey, onSub, onClose }: { lm: LiveMatch; sideKey: 'home' | 'away'; onSub: (off: string, on: string) => string | null; onClose: () => void }) {
  const s = lm[sideKey];
  const slots = slotsOf(s.formation);
  const [off, setOff] = useState<string | null>(null);
  const [on, setOn] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const left = MAX_SUBS - s.subsUsed;
  const bench = s.bench.filter((id) => !lm.perf[id]);
  // keyboard: focus moves into the panel when it opens, and Escape closes it
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('button, select, [tabindex]')?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close.current(); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  return (
    <div className="sub-backdrop" role="dialog" aria-modal="true" aria-label={tr("Make a substitution")} onClick={onClose}>
      <div className="sub-panel pg-card" ref={box} onClick={(e) => e.stopPropagation()}>
        <div className="pg-row" style={{ justifyContent: 'space-between' }}>
          <h2 className="pg-title" style={{ fontSize: 24, lineHeight: '28px' }}>{tr("Substitution · ")}{lm.minute}′</h2>
          <span className="fd-muted">{left} of {MAX_SUBS}{tr(" left · match paused")}</span>
        </div>
        <div className="sub-cols">
          <section>
            <h3 className="pg-h">{tr("Take off")}</h3>
            <ul className="sub-list">
              {s.xi.map((id, i) => id ? (
                <li key={id}><button type="button" className={'sub-row' + (off === id ? ' is-on' : '')} aria-pressed={off === id} onClick={() => setOff(id)}>
                  <span className="sub-num">{lm.players[id].number}</span><span className="sub-name">{lm.players[id].name}</span><span className="fd-pos">{slots[i]}</span>
                  <span className="sub-rating">{ratingOf(lm, id, sideKey).toFixed(1)}</span><Cond c={Math.round(lm.players[id].condition)} />
                </button></li>) : <li key={'x' + i} className="sub-row sub-row--empty"><span className="fd-muted">{slots[i]}{tr(": sent off")}</span></li>)}
            </ul>
          </section>
          <section>
            <h3 className="pg-h">{tr("Bring on")}</h3>
            <ul className="sub-list">
              {bench.length ? bench.map((id) => (
                <li key={id}><button type="button" className={'sub-row' + (on === id ? ' is-on' : '')} aria-pressed={on === id} onClick={() => setOn(id)}>
                  <span className="sub-num">{lm.players[id].number}</span><span className="sub-name">{lm.players[id].name}</span><span className="fd-pos">{lm.players[id].pos}</span>
                  <span /><Cond c={Math.round(lm.players[id].condition)} />
                </button></li>)) : <li className="hm-note">{tr("Nobody left on the bench.")}</li>}
            </ul>
          </section>
        </div>
        {err && <p className="fd-money--neg" role="alert">{err}</p>}
        <div className="pg-row" style={{ justifyContent: 'flex-end' }}>
          <FD.Button variant="ghost" onClick={onClose}>{tr("Back to the match")}</FD.Button>
          <FD.Button icon="transfers" disabled={!off || !on || left <= 0} onClick={() => {
            const e = off && on ? onSub(off, on) : 'Pick one player to take off and one to bring on.';
            if (e) setErr(e); else { setOff(null); setOn(null); setErr(null); onClose(); }
          }}>{tr("Make substitution")}</FD.Button>
        </div>
      </div>
    </div>
  );
}

/** Touchline shouts (one every ten minutes) and instructions on up to two opposition players. */
function Touchline({ lm, sideKey, setLive }: { lm: LiveMatch; sideKey: 'home' | 'away'; setLive: (fn: (prev: LiveState | null) => LiveState | null) => void }) {
  const us = lm[sideKey], them = lm[sideKey === 'home' ? 'away' : 'home'];
  const cd = shoutCooldown(lm, sideKey);
  const change = (fn: (next: LiveMatch) => void) => setLive((prev) => { if (!prev) return prev; const next = structuredClone(prev.lm); fn(next); return { ...prev, lm: next }; });
  const theirs = them.xi.filter((id): id is string => !!id).map((id) => lm.players[id]);
  const on = them.instrOn ?? {};
  return (
    <section className="pg-card touch" aria-label={tr("Touchline")}>
      <div className="touch__row">
        <span className="pg-h" style={{ margin: 0 }}>{tr("Shout")}</span>
        <div className="touch__btns">
          {SHOUTS.map((x) => <button key={x.kind} type="button" className={'fd-seg__opt touch__btn' + (us.shout?.kind === x.kind ? ' is-on' : '')} disabled={cd > 0} title={tr(x.desc)} onClick={() => change((n) => { shout(n, sideKey, x.kind); })}>{tr(x.label)}</button>)}
        </div>
        <span className="hm-note" style={{ margin: 0 }}>{us.shout ? tr('{0} until {1}′. ', { 0: tr(SHOUTS.find((x) => x.kind === us.shout!.kind)!.label), 1: us.shout.until }) : ''}{cd ? tr("Next shout in {0}′.", { 0: cd }) : tr("Ready.")}</span>
      </div>
      <div className="touch__row">
        <span className="pg-h" style={{ margin: 0 }}>{tr("Their players")}</span>
        {Object.entries(on).map(([pid, k]) => (
          <span key={pid} className="fd-chip">{lm.players[pid]?.name.split(' ').slice(-1)[0]} · {tr(OPP_INSTR.find((x) => x.id === k)?.label??k)}
            <button type="button" className="tr-saved__x" aria-label={tr("Clear instruction on {0}", { 0: lm.players[pid]?.name })} onClick={() => change((n) => { setOppInstr(n, sideKey, pid, null); })}>×</button></span>
        ))}
        {Object.keys(on).length < 2 ? (
          <TacticalSelect label={tr("Opposition instruction")} value="" placeholder={tr("Add an instruction…")} options={theirs.filter(p=>!on[p.id]&&p.pos!=='GK').flatMap(p=>OPP_INSTR.map(o=>({value:p.id+'|'+o.id,label:pName(p)+' · '+tr(o.label),detail:tr(o.desc)})))} onChange={v=>{const [pid,k]=v.split('|');if(pid)change(n=>{setOppInstr(n,sideKey,pid,k as OppInstr);});}}/>
        ) : null}
      </div>
    </section>
  );
}
