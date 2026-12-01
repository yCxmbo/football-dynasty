import { useState } from 'react';
import { FD } from '../ds';
import { acceptOffer, applyChance, boardConfidence, career, clubLine, confidenceWord, currentSpell, interviewForJob, interviewQuestions, managerWage, requestNewContract, resign } from '../engine/career';
import { toCur } from '../store';
import { askBoard, makeVision, REQUESTS, type BoardRequest } from '../engine/vision';
import { baseTarget, boardTarget } from '../engine/game';
import { ACHIEVEMENTS } from '../engine/achievements';
import { STYLES, setStyle, styleOf } from '../engine/style';
import { scenarioInfo } from '../engine/scenarios';
import { BADGES, MGR_ATTRS, licenceNeeded, licencePenalty, nextBadge, profileOf, startBadge, studyProgress, untilLabel } from '../engine/manager';
import { managerReputation } from '../engine/nationaljob';
import { legacyOf } from '../engine/legacy';
import { favouriteFor, topManagers } from '../engine/managers';
import { nationName } from '../engine/nations';
import { seasonLabel, type GameState } from '../engine/types';
import { badgeUrl } from './badge';
import type { Screen } from './shared';
import { tr } from '../i18n';
import { RivalsCard } from './Rivals';
import { StoryHistory } from './Stories';

const stars = (rep: number) => Math.max(0.5, Math.min(5, Math.round(((rep - 30) / 60) * 10) / 2));
const LEFT: Record<string, string> = { sacked: 'Sacked', resigned: 'Resigned', moved: 'Moved on' };

function ClubCell({ g, id, go }: { g: GameState; id: string; go?: (s: Screen, id?: string) => void }) {
  const c = g.clubs[id];
  const inner = <><img className="club-badge" src={badgeUrl(c)} alt="" /><strong>{c.name}</strong></>;
  return go ? <button type="button" className="pg-link club-cell" onClick={() => go('club', id)}>{inner}</button> : <span className="club-cell">{inner}</span>;
}

export default function Career({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const c = g.career ?? career(structuredClone(g));
  const [note, setNote] = useState('');
  const club = g.clubs[g.userClubId];
  const spell = currentSpell(g);
  const conf = boardConfidence(g, boardTarget(g, g.userClubId));
  const rep = managerReputation(g);
  const legacy = legacyOf(g);
  // the ten most relevant: the biggest clubs that might realistically hire you
  const vacancies = c.vacancies.filter((id) => g.clubs[id] && id !== g.userClubId && g.clubs[id].reputation >= rep - 30)
    .sort((a, b) => g.clubs[b].reputation - g.clubs[a].reputation).slice(0, 10);

  const take = (id: string) => {
    if (!c.sacked && !window.confirm(`Leave ${club.name} for ${g.clubs[id].name}?`)) return;
    update((d) => acceptOffer(d, id));
    go('home');
  };
  const [interview, setInterview] = useState<{ id: string; answers: Array<number | undefined> } | null>(null);
  const [contractNote, setContractNote] = useState('');
  const money = (n: number) => FD.formatMoney(toCur(n, g.currency), g.currency);
  const wk = (n: number) => tr('{0} a week', { 0: money(n) });
  const submitInterview = () => {
    if (!interview) return;
    const id = interview.id, answers = interview.answers.map((a) => a ?? 0);
    let ok = false;
    update((d) => { ok = interviewForJob(d, id, baseTarget(d, id).pos, answers); });
    // the update runs synchronously inside React's state setter; read the result on the next tick
    setTimeout(() => {
      setInterview(null);
      if (ok) go('home');
      else setNote(tr("{0} thanked you for your time and went with another candidate.", { 0: g.clubs[id].name }));
    }, 0);
  };
  const askContract = () => {
    let r = { ok: false, text: '' };
    update((d) => { r = requestNewContract(d, conf); });
    setTimeout(() => setContractNote(r.text), 0);
  };

  return (
    <div className="pg-stack" style={{ gap: 16 }}>
      <div>
        <h1 className="pg-title">{tr("Manager career")}</h1>
        <p className="hm-note" style={{ margin: 0 }}>{g.managerName}{tr(" · reputation ")}{rep} · {g.manager.w} won, {g.manager.d} drawn, {g.manager.l}{tr(" lost · ")}{g.manager.trophies.length} trophies</p>
        <p className="hm-note" style={{ margin: 0 }}><button type="button" className="pg-link" onClick={() => go('legacy')}>{tr('Dynasty score {0} · {1}', { 0: legacy.score, 1: tr(legacy.rank.title) })}</button></p>
      </div>

      {c.sacked ? (
        <section className="pg-card career-out" role="status">
          <h2 className="pg-title" style={{ margin: 0 }}>{tr("Out of work")}</h2>
          <p className="hm-note" style={{ margin: 0 }}>{tr("Your time at ")}{club.name} is over. Take one of the offers below, or apply for a vacancy, to carry on. Nothing is played until you have a new club.</p>
        </section>
      ) : (
        <section className="pg-card intl-hero">
          <img className="club-badge club-badge--lg" src={badgeUrl(club)} alt="" />
          <div style={{ flex: 1 }}>
            <p className="pg-h" style={{ margin: 0 }}>{tr("Manager since ")}{seasonLabel(spell.from)}</p>
            <h2 className="pg-title" style={{ margin: '2px 0' }}>{club.name}</h2>
            <p className="hm-note" style={{ margin: 0 }}>{clubLine(g, club.id).league} · {spell.w}–{spell.d}–{spell.l} · {spell.trophies}{tr(" trophies here · Board: ")}{tr(confidenceWord(conf))}</p>
            <p className="hm-note" style={{ margin: '4px 0 0' }}>{tr("Contract: ")}{c.contract ? `${wk(c.contract.wage)} until ${seasonLabel(c.contract.until)}` : '—'}{tr(" · career earnings ")}{money(c.earnings ?? 0)}
              {' '}<button type="button" className="pg-link" onClick={askContract}>{tr("Ask for a new contract")}</button></p>
            {contractNote ? <p className="fd-warn" role="status" style={{ margin: '4px 0 0' }}>{contractNote}</p> : null}
            <span className="fd-meter fd-meter--wide" style={{ marginTop: 8 }}><span className={`fd-meter__bar fd-meter__bar--${conf >= 60 ? 'low' : conf >= 40 ? 'medium' : 'high'}`} style={{ width: conf + '%' }} /></span>
          </div>
          <FD.Button variant="ghost" onClick={() => { if (window.confirm(tr("Resign as {0} manager? You'll have to find a new club before playing on.", { 0: club.name }))) update((d) => resign(d)); }}>{tr("Resign")}</FD.Button>
        </section>
      )}

      {!c.sacked ? <VisionCard g={g} conf={conf} update={update} /> : null}

      {g.scenario ? <ScenarioCard g={g} /> : null}
      <ProfileCard g={g} update={update} />

      {!g.career?.sacked ? <RivalsCard g={g} go={go} /> : null}
      <StoryHistory g={g} />
      <section className="pg-card">
        <h2 className="pg-h">{tr("Coaching style")}</h2>
        <div className="fd-seg" role="radiogroup" aria-label={tr("Coaching style")} style={{ flexWrap: 'wrap' }}>
          {STYLES.map((st) => <button key={st.id} type="button" role="radio" aria-checked={styleOf(g) === st.id} disabled={g.styleChanged === g.year && styleOf(g) !== st.id} className={'fd-seg__opt' + (styleOf(g) === st.id ? ' is-on' : '')}
            onClick={() => { if (styleOf(g) !== st.id && window.confirm(tr("Switch to {0}? You can change your style once a season.", { 0: tr(st.title) }))) update((d) => { setStyle(d, st.id); }); }}>{tr(st.title)}</button>)}
        </div>
        <p className="hm-note" style={{ marginBottom: 0 }}>{tr(STYLES.find((x) => x.id === styleOf(g))!.text)}{g.styleChanged === g.year ? tr(" Changed this season.") : tr(" You can change it once a season.")}</p>
      </section>

      <section className="pg-card">
        <h2 className="pg-h">{tr("Offers")}</h2>
        {c.offers.length ? (
          <table className="fd-mini"><tbody>
            {c.offers.filter((o) => g.clubs[o.clubId]).map((o) => {
              const line = clubLine(g, o.clubId);
              return (
                <tr key={o.clubId}>
                  <td><ClubCell g={g} go={go} id={o.clubId} /></td>
                  <td className="fd-muted">{line.league} · {line.country}</td>
                  <td><FD.StarRating value={stars(line.reputation)} size={13} /></td>
                  <td className="fd-muted">{wk(managerWage(g, o.clubId))}{tr(" · 3 seasons")}</td>
                  <td style={{ textAlign: 'right' }}><FD.Button onClick={() => take(o.clubId)}>{tr("Accept")}</FD.Button></td>
                </tr>
              );
            })}
          </tbody></table>
        ) : <p className="hm-note">{tr("No offers right now. A good season brings offers from bigger clubs.")}</p>}
      </section>

      <section className="pg-card">
        <h2 className="pg-h">{tr("Vacancies")}</h2>
        <p className="hm-note" style={{ marginTop: 0 }}>{tr("Clubs without a manager. You can apply once to each and the club answers straight away, weighing you against the best manager out of work. Clubs fill their jobs within a few weeks, so don't wait too long.")}</p>
        {note && <p className="fd-warn" role="status">{note}</p>}
        {interview && g.clubs[interview.id] ? (() => {
          const target = baseTarget(g, interview.id).pos;
          const qs = interviewQuestions(g, interview.id, target);
          const done = qs.every((_, i) => interview.answers[i] !== undefined);
          return (
            <div className="pg-card interview" role="group" aria-label={tr("Interview at {0}", { 0: g.clubs[interview.id].name })}>
              <h3 className="pg-title" style={{ margin: 0, fontSize: 20 }}>{tr("Interview: ")}{g.clubs[interview.id].name}</h3>
              <p className="hm-note" style={{ margin: '4px 0 10px' }}>{tr("The board meets you. On offer: ")}{wk(managerWage(g, interview.id))}{tr(" for two seasons. Promise more than they expect and they'll hold you to it in your first season.")}</p>
              {qs.map((q, i) => (
                <fieldset key={i} className="interview__q">
                  <legend>{q.q}</legend>
                  {q.options.map((o, j) => (
                    <label key={j} className="interview__opt"><input type="radio" name={`iq${i}`} checked={interview.answers[i] === j}
                      onChange={() => setInterview({ ...interview, answers: Object.assign([...interview.answers], { [i]: j }) })} /> {tr(o.label)}</label>
                  ))}
                </fieldset>
              ))}
              <div className="pg-row" style={{ marginTop: 8 }}>
                <FD.Button disabled={!done} onClick={submitInterview}>{tr("Give your answers")}</FD.Button>
                <FD.Button variant="ghost" onClick={() => setInterview(null)}>{tr("Cancel")}</FD.Button>
              </div>
            </div>
          );
        })() : null}
        {vacancies.length ? (
          <table className="fd-mini"><tbody>
            {vacancies.map((id) => {
              const line = clubLine(g, id);
              const p = applyChance(g, id);
              return (
                <tr key={id}>
                  <td><ClubCell g={g} go={go} id={id} /></td>
                  <td className="fd-muted">{line.league} · {line.country}</td>
                  <td><FD.StarRating value={stars(line.reputation)} size={13} /></td>
                  <td className="fd-muted">{(() => { const f = favouriteFor(g, id); return f ? <>{tr("Rival: ")}{f.name} <span title={tr("Reputation")}>({f.rep})</span></> : 'No strong rival'; })()}</td>
                  <td className="fd-muted">{p >= 0.7 ? tr("Good chance") : p >= 0.35 ? tr("Possible") : tr("Long shot")}{licencePenalty(g, line.reputation) > 0 ? <span className="fd-tag fd-tag--warn" style={{ marginLeft: 6 }} title={tr("Your licence is below what this club expects: it counts against you")}>{tr("Wants ")}{licenceNeeded(line.reputation)} licence</span> : null}</td>
                  <td style={{ textAlign: 'right' }}><FD.Button variant="secondary" onClick={() => { setNote(''); setInterview({ id, answers: [] }); }}>{tr("Apply")}</FD.Button></td>
                </tr>
              );
            })}
          </tbody></table>
        ) : <p className="hm-note">{tr("No vacancies yet. They open at the end of each season.")}</p>}
      </section>

      <section className="pg-card">
        <h2 className="pg-h">{tr("Achievements · ")}{Object.keys(g.achievements ?? {}).length} of {ACHIEVEMENTS.length}</h2>
        {(['Results', 'Trophies', 'Club', 'Career'] as const).map((group) => (
          <div key={group} className="ach-group">
            <h3 className="ach-h">{tr(group)}</h3>
            <div className="ach-grid">
              {ACHIEVEMENTS.filter((a) => a.group === group).map((a) => {
                const when = g.achievements?.[a.id];
                return (
                  <div key={a.id} className={'ach' + (when ? ' is-on' : '')} title={tr(a.desc)}>
                    <strong>{tr(a.title)}</strong>
                    <span>{tr(a.desc)}</span>
                    <em>{when ? `Unlocked ${when}` : tr("Locked")}</em>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {g.manager.awards?.length ? (
        <section className="pg-card intl-line">
          <h2 className="pg-h" style={{ margin: 0 }}>{tr("Your awards")}</h2>
          {g.manager.awards.map((x, i) => <span key={i} className="aw-chip aw-chip--gold">{x}</span>)}
        </section>
      ) : null}
      <Managers g={g} rep={rep} />

      <section className="pg-card">
        <h2 className="pg-h">{tr("Clubs managed")}</h2>
        <table className="fd-mini"><thead><tr><th>{tr("Club")}</th><th>{tr("Seasons")}</th><th className="fd-num">W</th><th className="fd-num">D</th><th className="fd-num">L</th><th className="fd-num">{tr("Trophies")}</th><th>{tr("Left")}</th></tr></thead><tbody>
          {c.spells.map((sp, i) => {
            const open = i === c.spells.length - 1 && sp.to === undefined;
            const row = open ? spell : sp;
            return (
              <tr key={i}>
                <td>{g.clubs[sp.clubId] ? <ClubCell g={g} go={go} id={sp.clubId} /> : sp.club}</td>
                <td className="fd-muted">{seasonLabel(sp.from)}{sp.to !== undefined ? ` – ${seasonLabel(sp.to)}` : ' – now'}</td>
                <td className="fd-num">{row.w}</td><td className="fd-num">{row.d}</td><td className="fd-num">{row.l}</td><td className="fd-num">{row.trophies}</td>
                <td className="fd-muted">{open ? (c.sacked ? (sp.left === 'resigned' ? tr("Resigned") : tr("Sacked")) : tr("Current")) : LEFT[sp.left ?? ''] ?? ''}</td>
              </tr>
            );
          })}
        </tbody></table>
      </section>
    </div>
  );
}

/** The world's best managers by reputation, with you placed among them. */
function Managers({ g, rep }: { g: GameState; rep: number }) {
  const [all, setAll] = useState(false);
  const list = topManagers(g, all ? 50 : 12);
  const you = { you: true as const, rep };
  const rows: Array<typeof you | ReturnType<typeof topManagers>[number]> = [...list];
  const at = rows.findIndex((x) => x.rep < rep);
  if (at >= 0) rows.splice(at, 0, you); else if (all) rows.push(you);
  const free = Object.values(g.managers?.all ?? {}).filter((m) => !m.clubId).length;
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr("The world's top managers")}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>Ranked by reputation (1–100), which decides who gets the big jobs. {free}{tr(" managers are out of work.")}</p>
      <div className="mg-scroll">
        <table className="fd-mini"><thead><tr><th className="fd-num">#</th><th>{tr("Manager")}</th><th>{tr("Club")}</th><th className="fd-num">{tr("Age")}</th><th className="fd-num">W-D-L</th><th className="fd-num">{tr("Trophies")}</th><th className="fd-num">{tr("Rep")}</th></tr></thead><tbody>
          {rows.map((m, i) => 'you' in m ? (
            <tr key="you"><td className="fd-num fd-muted">{i + 1}</td><td><strong className="fd-gold">{g.managerName} (you)</strong></td><td>{g.clubs[g.userClubId].name}</td><td className="fd-num">—</td>
              <td className="fd-num">{g.manager.w}-{g.manager.d}-{g.manager.l}</td><td className="fd-num">{g.manager.trophies.length}</td><td className="fd-num"><strong>{m.rep}</strong></td></tr>
          ) : (
            <tr key={m.id} title={m.trophies.slice(0, 6).join(', ')}>
              <td className="fd-num fd-muted">{i + 1}</td>
              <td>{m.name} <span className="fd-muted">· {nationName(m.nation)}</span></td>
              <td>{m.clubId ? g.clubs[m.clubId]?.name : <span className="fd-muted">{tr("Out of work")}</span>}</td>
              <td className="fd-num">{m.age}</td>
              <td className="fd-num">{m.w}-{m.d}-{m.l}</td>
              <td className="fd-num">{m.trophies.length}</td>
              <td className="fd-num">{m.rep}</td>
            </tr>
          ))}
        </tbody></table>
      </div>
      <FD.Button size="sm" variant="secondary" onClick={() => setAll((v) => !v)}>{all ? tr("Show fewer") : tr("Show top 50")}</FD.Button>
    </section>
  );
}

/** The board's objectives for the club and requests you can make (once a season). */
function VisionCard({ g, conf, update }: { g: GameState; conf: number; update: (fn: (d: GameState) => void) => void }) {
  // the saved vision, or the one the board would set (building it changes nothing)
  const v = g.vision && g.vision.clubId === g.userClubId ? g.vision : makeVision(g, g.userClubId);
  const [note, setNote] = useState('');
  const asked = g.vision?.asked === g.year && g.vision?.clubId === g.userClubId;
  const LABEL: Record<string, string> = { met: 'Met', 'on track': 'On track', behind: 'Behind', failed: 'Failed' };
  const chip = (st?: string) => <span className={'vis-chip vis-chip--' + (st ?? 'new').replace(' ', '-')}>{st ? LABEL[st] : tr("Not judged yet")}</span>;
  const ask = (r: BoardRequest) => {
    let res = { ok: false, text: '' };
    update((d) => { res = askBoard(d, r, conf); });
    setTimeout(() => setNote(res.text), 0);
  };
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr("Club vision")}</h2>
      {v.owners ? <p className="hm-note" style={{ marginTop: 0 }}>{v.owners}</p> : null}
      <table className="fd-mini"><tbody>
        {v.goals.map((x, i) => (
          <tr key={i}><td>{tr(x.text)}{x.kind === 'league' && x.by ? <span className="fd-muted"> (by {seasonLabel(x.by)})</span> : null}</td><td>{chip(x.status)}</td><td className="fd-muted">{x.last ?? ''}</td></tr>
        ))}
      </tbody></table>
      <p className="hm-note">{tr("Judged at the end of each season: objectives met raise the board's trust, missed ones lower it.")}</p>
      <div className="pg-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        {REQUESTS.map((r) => <FD.Button key={r.id} size="sm" variant="secondary" disabled={asked} onClick={() => ask(r.id)} title={tr(r.desc)}>{tr(r.label)}</FD.Button>)}
        <span className="hm-note" style={{ margin: 0 }}>{asked ? tr("You have been to the board this season.") : tr("One request a season; the board weighs its trust in you and the finances.")}</span>
      </div>
      {note ? <p className="fd-warn" role="status" style={{ marginBottom: 0 }}>{note}</p> : null}
    </section>
  );
}

/** You as a manager: attributes, licence, and studying for the next one. */
function ProfileCard({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const [msg, setMsg] = useState('');
  const pr = g.managerProfile ?? profileOf(structuredClone(g));
  const next = nextBadge(structuredClone(g));
  const held = BADGES.find((b) => b.id === pr.badge);
  return (
    <section className="pg-card" aria-labelledby="mgr-h">
      <div className="talk__head">
        <h2 className="pg-h" id="mgr-h" style={{ margin: 0 }}>{tr("You as a manager")}</h2>
        <span className="fd-muted talk__meta">{held ? held.name : tr("No coaching licence")}</span>
      </div>
      <div className="mgr-attrs">
        {MGR_ATTRS.map((a) => {
          const v = pr.attrs[a.id];
          return (
            <div key={a.id} className="mgr-attr" title={a.effect}>
              <span>{tr(a.label)}</span>
              <span className="fd-meter"><span className={`fd-meter__bar sq-attbar ${v >= 15 ? 'sq-att--hi' : v >= 11 ? 'sq-att--mid' : 'sq-att--lo'}`} style={{ width: (v / 20) * 100 + '%' }} /></span>
              <strong className="fd-num">{Math.floor(v)}</strong>
            </div>
          );
        })}
      </div>
      <p className="hm-note">{tr("They start from your coaching style and grow with experience: winning sharpens your tactics, playing youngsters your youth work, clean games your discipline, deals your negotiating, and talks your man management. Hover one for what it does.")}</p>
      {pr.studying ? (
        <div className="mgr-study">
          <span>{tr("Studying for the ")}<strong>{BADGES.find((b) => b.id === pr.studying!.badge)!.name}</strong>{tr(", until ")}{untilLabel(g)}</span>
          <span className="fd-meter fd-meter--wide"><span className="fd-meter__bar fd-meter__bar--low" style={{ width: studyProgress(g) + '%' }} /></span>
        </div>
      ) : next ? (
        <div className="mgr-study">
          <span>{tr("Next: the ")}<strong>{next.name}</strong> · {Math.round(next.cost / 1000)}{tr("k from your own earnings · about ")}{Math.round(next.days / 30)}{tr(" months alongside the job. Passing it raises every attribute.")}</span>
          <FD.Button size="sm" variant="secondary" onClick={() => { const e = startBadge(structuredClone(g)); if (e) setMsg(e); else { setMsg(''); update((d) => { startBadge(d); }); } }}>{tr("Start the course")}</FD.Button>
        </div>
      ) : <p className="hm-note">{tr("You hold the highest licence there is.")}</p>}
      {msg ? <p className="fd-warn" role="status" style={{ margin: '6px 0 0' }}>{msg}</p> : null}
      <p className="hm-note" style={{ marginBottom: 0 }}>{tr("Clubs expect a licence by size: B for mid-sized clubs, A for big ones, Pro for the biggest. Each level short of that costs you at interview.")}</p>
    </section>
  );
}

/** The challenge you're playing: goal, seasons so far, and the grade once decided. */
function ScenarioCard({ g }: { g: GameState }) {
  const sc = g.scenario!, info = scenarioInfo(sc.id);
  const ord = (n: number) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  return (
    <section className="pg-card" aria-labelledby="sc-h">
      <div className="talk__head"><h2 className="pg-h" id="sc-h" style={{ margin: 0 }}>{tr("Challenge: ")}{info.title}</h2>
        {sc.grade ? <span className={`sc-grade sc-grade--${sc.grade}`} aria-label={`Grade ${sc.grade}`}>{sc.grade}</span> : <span className="fd-muted talk__meta">{tr("Season ")}{Math.min(sc.results.length + 1, sc.seasons)} of {sc.seasons}</span>}</div>
      <p className="hm-note" style={{ marginTop: 0 }}>{info.desc}</p>
      {sc.results.length ? <ul className="med-log">{sc.results.map((r) => <li key={r.season}>{r.season}/{String((r.season + 1) % 100).padStart(2, '0')}: {ord(r.pos)} of {r.of}{r.relegated ? tr(" (relegated)") : ''}{sc.id === 'crisis' ? ` · balance ${Math.round(r.balance / 1e6)}M` : ''}</li>)}</ul> : null}
      {sc.summary ? <p style={{ marginBottom: 0 }}><strong>{sc.summary}</strong></p> : null}
    </section>
  );
}
