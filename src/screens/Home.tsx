import { pName } from '../engine/namesakes';
import MetricCard from '../components/ui/MetricCard';
import SectionHeading from '../components/ui/SectionHeading';
import StatusBadge from '../components/ui/StatusBadge';
import Panel from '../components/ui/Panel';
import { RotationCard } from './Rotation';
import { FD } from '../ds';
import { formatDate } from '../engine/fixtures';
import OppReport from './OppReport';
import { boardTarget, currentDate, daysToNextMatch, leagueTable, nextUserFixture, seasonOver, todaysFixture } from '../engine/game';
import { compInfo, cupResult, topLeague, withThe } from '../engine/competitions';
import type { GameState } from '../engine/types';
import { fixtureCardProps, leagueLabel, zonesFor } from './comp-ui';
import { toCur } from '../store';
import { boardConfidence, confidenceWord } from '../engine/career';
import { MAX_FRIENDLIES, arrangeFriendly, canArrange, friendliesArranged, tourFans, tourOf } from '../engine/friendlies';
import type { Screen } from './shared';
import { bidsFor } from './shared-transfers';
import { atmosphere, atmosphereWord } from '../engine/dynamics';
import { windowsFor } from '../engine/windows';
import { fanWord } from '../engine/fans';
import { dismissGuide, guideSteps, guideVisible } from '../engine/guide';
import { today } from '../engine/game';
import { badgeUrl } from './badge';
import type { Fixture } from '../engine/types';
import { getLang, tr, trDate, trMsg, ordinalFor as ordinal } from '../i18n';
import { MatchdayCard } from './Matchday';
import { StoryCard } from './Stories';

/** Date of your first competitive game (friendlies come before it). */
function seasonStart(g: GameState) {
  const f = g.fixtures.filter((x) => x.comp !== 'friendly' && (x.homeId === g.userClubId || x.awayId === g.userClubId)).sort((a, b) => a.matchday - b.matchday)[0];
  return f ? formatDate(f.date) : currentDate(g);
}

export default function Home({ g, go, onPlay, onSimNext, update }: { g: GameState; go: (s: Screen, id?: string) => void; onPlay: () => void; onSimNext: () => void; update: (fn: (d: GameState) => void) => void }) {
  const cur = g.currency;
  const club = g.clubs[g.userClubId];
  const table = leagueTable(g);
  const pos = table.findIndex((t) => t.clubId === g.userClubId) + 1;
  const played = table[pos - 1].p;
  const target = boardTarget(g, g.userClubId);
  const next = nextUserFixture(g);
  const isNow = !!next && todaysFixture(g)?.id === next.id;
  const daysAway = daysToNextMatch(g);
  const last = g.fixtures.filter((f) => f.result && (f.homeId === g.userClubId || f.awayId === g.userClubId)).sort((a, b) => a.matchday - b.matchday).pop();
  const cups = Object.values(g.comps).filter((c) => c.kind === 'cup' || c.kind === 'continental' || c.kind === 'title').map((c) => ({ c: c.id, r: cupResult(g, c.id, club.id) })).filter((x) => x.r);
  void topLeague;
  const over = seasonOver(g);
  const conf = boardConfidence(g, target);
  const confWord = tr(confidenceWord(conf));
  const mine = Object.values(g.players).filter((p) => p.clubId === g.userClubId);
  const alerts = [
    ...(g.press && !g.press.done ? [{ icon: 'inbox', tone: 'fd-warn', t: tr("{0} press conference", { 0: g.press.kind === 'pre' ? tr("Pre-match") : tr("Post-match") }), s: tr("{0} questions about {1}", { 0: g.press.questions.length, 1: g.press.opp }), id: '', screen: 'press' as Screen }] : []),
    ...bidsFor(g).map(({ b, p }) => ({ icon: 'transfers', tone: 'fd-ok', t: tr("Bid for {0}", { 0: p.name }), s: tr('{0} offer {1}', { 0: g.clubs[b.fromClubId].name, 1: FD.formatMoney(toCur(b.fee, cur), cur) }), id: p.id, screen: 'scouting' as Screen })),
    ...g.lineup.map((id) => g.players[id]).filter((p) => p && (p.condition ?? 100) < 70).map((p) => ({ icon: 'training', tone: 'fd-warn', t: tr('{0}: tired ({1}%)', { 0: p.name, 1: Math.round(p.condition ?? 100) }), s: g.autoRotate !== false ? tr("Will be rested if a fresh player is available") : tr("Consider resting this player"), id: p.id, screen: 'tactics' as Screen })),
    ...mine.filter((p) => p.injuredFor > 0).map((p) => ({ icon: 'injury', tone: 'fd-money--neg', t: `${pName(p)}: ${p.injury?.type.toLowerCase() ?? tr('injured')}`, s: tr(p.injuredFor === 1 ? 'Out {0} more match' : 'Out {0} more matches', { 0: p.injuredFor }), id: p.id, screen: 'medical' as Screen })),
    ...mine.filter((p) => p.suspendedFor > 0).map((p) => ({ icon: 'booking', tone: 'fd-money--neg', t: tr('{0}: suspended', { 0: p.name }), s: tr('Misses the next match'), id: p.id })),
    ...mine.filter((p) => p.squad === 'First team' && p.contractEnd <= g.year).map((p) => ({ icon: 'contract', tone: 'fd-warn', t: tr("{0}: contract expiring", { 0: p.name }), s: tr('Ends this summer'), id: p.id })),
    ...mine.filter((p) => p.squad === 'First team' && p.morale === 'low').map((p) => ({ icon: 'morale-low', tone: 'fd-warn', t: tr('{0}: unhappy', { 0: p.name }), s: tr('Low morale'), id: p.id })),
  ].slice(0, 5);
  const unread = g.inbox.filter((m) => m.unread).slice(0, 3);
  const greeting = over ? tr("The season is over") : pos === 1 && played > 0 ? tr('Top of the league, boss') : tr("Good morning, {0}", { 0: g.managerName.startsWith('The ') ? g.managerName.toLowerCase() : g.managerName.split(' ')[0] });
  const lead = played === 0 ? tr("A new season in {0} starts {1}. The board wants {2}.", { 0: getLang() === 'en' ? withThe(leagueLabel(g, club.league)) : leagueLabel(g, club.league), 1: seasonStart(g), 2: trMsg(target.text) })
    : over ? tr("You finished {0}. Read the board's review, then start the new season.", { 0: ordinal(pos) })
    : tr(played === 1 ? '{0} after {1} match, {2}.' : '{0} after {1} matches, {2}.', { 0: ordinal(pos), 1: played, 2: pos === 1 ? tr(table[0].pts - table[1].pts === 1 ? '{0} point clear' : '{0} points clear', { 0: table[0].pts - table[1].pts }) : tr('{0} points off the top', { 0: table[0].pts - table[pos - 1].pts }) });

  const us = g.userClubId;
  const now = today(g);
  const mineFx = g.fixtures.filter((f) => f.homeId === us || f.awayId === us);
  const resultOf = (f: Fixture): 'W' | 'D' | 'L' => {
    const [h, a] = f.result!.score, home = f.homeId === us, gf = home ? h : a, ga = home ? a : h;
    if (f.result!.winnerId) return f.result!.winnerId === us ? 'W' : 'L';
    return gf > ga ? 'W' : gf < ga ? 'L' : 'D';
  };
  const form = mineFx.filter((f) => f.result && f.comp !== 'friendly').sort((a, b) => a.matchday - b.matchday).slice(-5).map(resultOf);
  const decisions = g.inbox.filter((m) => (m.bidId && g.bids.find((b) => b.id === m.bidId)?.status === 'open') || (m.choice && m.choice.answered === undefined && m.choice.options.length)).length;
  const atm = atmosphere(g);
  const coming = mineFx.filter((f) => !f.result).sort((a, b) => a.matchday - b.matchday).slice(next ? 1 : 0, next ? 5 : 4);
  const dates = windowsFor(club.country, g.year).flatMap((w) => [{ d: w.from, t: `The ${w.label} opens` }, { d: w.to, t: tr("Deadline day: the {0} closes", { 0: w.label }) }]).filter((x) => x.d >= now).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 2);
  const inDays = (d: string) => Math.round((Date.parse(d) - Date.parse(now)) / 86_400_000);

  return (
    <div>
      <div className="hm-hero">
        <div className="hm-hero__identity">
          <div className="hm-hero__club"><img src={badgeUrl(club)} alt="" className="hm-hero__crest" /><div><strong>{club.name}</strong><span>{leagueLabel(g, club.league)} · {formatDate(currentDate(g))}</span></div></div>
          <h1 className="pg-title">{greeting}</h1>
          <p className="pg-sub">{lead}</p>
          {over ? <FD.Button icon="trophy" variant="secondary" onClick={() => go('review')}>{tr("Season review")}</FD.Button> : null}
        </div>
        <div className="hm-hero__fixture">
          <SectionHeading>{tr("Next match")}</SectionHeading>
          {next ? <FD.FixtureCard {...fixtureCardProps(g, next)} action={isNow ? <FD.Button size="sm" icon="play" onClick={onPlay}>{tr("Play match")}</FD.Button> : <FD.Button size="sm" variant="secondary" icon="sim" onClick={onSimNext}>{daysAway ? `In ${daysAway} ${daysAway === 1 ? 'day' : 'days'} · go to it` : tr("Go to it")}</FD.Button>} />
            : <div className="pg-card hm-note">{over ? tr("No more league matches this season.") : tr("No match this week.")}</div>}
        </div>
      </div>
      <div className="hm-strip">
        <MetricCard label={tr("Form")} value={<span className="hm-form">{form.length ? form.map((f, i) => <span key={i} className={`fd-form fd-form--${f}`}>{tr(f)}</span>) : <span className="fd-muted">{tr("No games yet")}</span>}</span>} />
        <MetricCard label={tr("League")} value={played ? ordinal(pos) : '—'} detail={tr('target {0}', { 0: trMsg(target.text) })} onClick={() => go('table')} tone="teal" />
        <MetricCard label={tr("Dressing room")} value={tr(atmosphereWord(atm))} detail={<>{mine.filter((p) => p.morale === 'low' && p.squad === 'First team').length} {tr('unhappy')}</>} onClick={() => go('squad')} />
        <MetricCard label={tr("Supporters")} value={tr(fanWord(g.fans?.mood ?? 60))} detail={g.fans?.notes[0] ?? tr("Ticket prices on Finances")} onClick={() => go('finances')} />
        <MetricCard label={tr("Decisions waiting")} value={decisions} detail={decisions ? <><StatusBadge tone="warning">{tr("Action needed")}</StatusBadge> {tr("Bids and questions in your inbox")}</> : <StatusBadge tone="success">{tr("All clear")}</StatusBadge>} onClick={() => go('inbox')} tone={decisions ? 'warning' : 'default'} />
      </div>
      {guideVisible(g) ? <Guide g={g} go={go} update={update} /> : null}
      <div className="hm-grid">
        <div className="hm-col">
          {next && next.comp !== 'friendly' ? <OppReport g={g} f={next} go={go} compact /> : null}
          <StoryCard g={g} go={go} />
          <RotationCard g={g} update={update} />
          <MatchdayCard g={g} update={update} />
          {g.matchday === 1 && ((g.friendlyOffers?.length ?? 0) > 0 || friendliesArranged(g).length > 0) && <>
            <SectionHeading>{tr("Pre-season friendlies")}</SectionHeading>
            <div className="pg-card hm-pre">
              <p className="hm-note" style={{ margin: 0 }}>{tr("Arrange up to ")}{MAX_FRIENDLIES}{tr(" before the first game: they don't count for stats, each one sharpens the team for the opening weeks, and tours pay well and raise your profile abroad.")} {tr('One tour a summer.')}</p>
              {friendliesArranged(g).sort((a, b) => a.matchday - b.matchday).map((f) => (
                <div key={f.id} className="hm-pre__row"><span><strong>{f.round.endsWith(' tour') ? tr('{0} tour', { 0: tr(f.round.slice(0, -5)) }) : tr(f.round)}</strong> · {g.clubs[f.homeId === g.userClubId ? f.awayId : f.homeId].name}</span><span className="fd-muted">{FD.formatMoney(toCur(g.friendlyFees?.[f.id] ?? 0, cur), cur)}{tr(" · arranged")}</span></div>
              ))}
              {canArrange(g) && (g.friendlyOffers ?? []).map((o) => (
                <div key={o.clubId} className="hm-pre__row">
                  <span><strong>{o.kind === 'tour' ? tr('{0} tour', { 0: tr(o.region ?? '') }) : tr("Home friendly")}</strong> · {g.clubs[o.clubId].name}{o.kind === 'tour' && tourOf(o.region) ? <><br /><span className="fd-muted">{tr('+{0} fans there', { 0: tourFans(g, tourOf(o.region)!) })} · {tourOf(o.region)!.long ? tr('long-haul: tiring, a little rusty for two games') : tr('short-haul')}</span></> : null}</span>
                  <span className="hm-pre__act"><span className="fd-muted">{FD.formatMoney(toCur(o.fee, cur), cur)}</span><FD.Button size="sm" variant="secondary" onClick={() => update((d) => { arrangeFriendly(d, o.clubId); })}>{tr("Arrange")}<span className="sr-only">: {o.kind === 'tour' ? tr('{0} tour', { 0: tr(o.region ?? '') }) : tr('Home friendly')}, {g.clubs[o.clubId].name}</span></FD.Button></span>
                </div>
              ))}
            </div>
          </>}
          {(coming.length > 0 || dates.length > 0) && <>
            <SectionHeading>{tr("Coming up")}</SectionHeading>
            <ul className="pg-card hm-list hm-coming">
              {coming.map((f) => {
                const home = f.homeId === us, opp = g.clubs[home ? f.awayId : f.homeId], d = g.calendar[f.matchday - 1]?.date ?? f.date;
                return (
                  <li key={f.id} className="hm-item"><button onClick={() => go('club', opp.id)}>
                    <span className="hm-item__icon"><img className="club-badge" src={badgeUrl(opp)} alt="" /></span>
                    <span className="hm-item__text"><strong>{opp.name} ({home ? 'H' : 'A'})</strong><span className="fd-muted">{f.comp === 'friendly' ? tr("Friendly") : compInfo(g, f.comp).name} · {formatDate(d)}{d ? ` · in ${inDays(d)} days` : ''}</span></span>
                  </button></li>
                );
              })}
              {dates.map((x) => (
                <li key={x.d + x.t} className="hm-item"><button onClick={() => go('transfers')}>
                  <span className="hm-item__icon fd-warn"><FD.Icon name="transfers" size={18} /></span>
                  <span className="hm-item__text"><strong>{x.t}</strong><span className="fd-muted">{formatDate(x.d)} · in {inDays(x.d)} days</span></span>
                </button></li>
              ))}
            </ul>
          </>}
          {last && <>
            <SectionHeading>{tr("Last result")}</SectionHeading>
            <FD.FixtureCard {...fixtureCardProps(g, last)} action={<FD.Button size="sm" variant="ghost" onClick={() => go('match', last.id)}>{tr("Match report")}</FD.Button>} />
          </>}
        </div>
        <div className="hm-col">
          <SectionHeading>{leagueLabel(g, club.league)}</SectionHeading>
          <FD.LeagueTable compact rows={table.map((r) => ({ ...r }))} zones={zonesFor(g, club.league)} />
          <button className="pg-link" style={{ alignSelf: 'flex-start' }} onClick={() => go('table')}>{tr("Full table")}</button>
          {cups.length > 0 && <>
            <SectionHeading>{tr("Cups")}</SectionHeading>
            <div className="pg-card hm-fin">
              {cups.map(({ c, r }) => {
                const out = r !== 'Winners' && g.cups[c]?.exits[club.id];
                return <div key={c}><span className="pg-h">{compInfo(g, c).name}</span><strong className={r === 'Winners' ? 'fd-gold' : out ? 'fd-muted' : 'fd-ok'}>{r === 'Winners' ? tr("Winners") : out ? `Out (${r})` : r}</strong></div>;
              })}
            </div>
          </>}
          <Panel title={tr("Board")} className="hm-board">
            <div className="hm-board__row"><span className="pg-h">{tr("Board confidence")}</span><strong className={conf >= 60 ? 'fd-ok' : conf >= 40 ? 'fd-warn' : 'fd-money--neg'}>{confWord}</strong></div>
            <span className="fd-meter fd-meter--wide"><span className={`fd-meter__bar fd-meter__bar--${conf >= 60 ? 'low' : conf >= 40 ? 'medium' : 'high'}`} style={{ width: conf + '%' }} /></span>
            <p className="hm-note">{tr("Target: ")}{trMsg(target.text)}. {played ? tr('Currently {0}.', { 0: ordinal(pos) }) : ''}</p>
          </Panel>
        </div>
        <div className="hm-col">
          <SectionHeading>{tr("Inbox")}</SectionHeading>
          <ul className="pg-card hm-list">
            {unread.length ? unread.map((m) => (
              <li key={m.id} className="hm-item"><button onClick={() => go('inbox', m.id)}>
                <span className="hm-item__icon"><FD.Icon name={m.category === 'board' ? 'crown' : m.category === 'medical' ? 'injury' : m.category === 'youth' ? 'youth' : m.category === 'transfers' ? 'transfers' : 'inbox'} size={18} /></span>
                <span className="hm-item__text"><strong>{trMsg(m.subject)}</strong><span className="fd-muted">{trMsg(m.from)} · {trDate(m.date)}</span></span>
              </button></li>)) : <li className="hm-item hm-note">{tr("No unread messages.")}</li>}
          </ul>
          <SectionHeading>{tr("Squad alerts")}</SectionHeading>
          <ul className="pg-card hm-list">
            {alerts.length ? alerts.map((a) => (
              <li key={a.t} className="hm-item"><button onClick={() => { const to = (a as { screen?: Screen }).screen; if (to) go(to); else go('player', a.id); }}>
                <span className={`hm-item__icon ${a.tone}`}><FD.Icon name={a.icon} size={18} /></span>
                <span className="hm-item__text"><strong>{a.t}</strong><span className="fd-muted">{a.s}</span></span>
              </button></li>)) : <li className="hm-item hm-note">{tr("Everyone is fit and available.")}</li>}
          </ul>
          <Panel title={tr("Finances")} className="hm-fin">
            <div><span className="pg-h">{tr("Balance")}</span><strong><FD.Money amount={toCur(club.balance, cur)} currency={cur} /></strong></div>
            <div><span className="pg-h">{tr("Transfer budget")}</span><strong><FD.Money amount={toCur(club.transferBudget, cur)} currency={cur} /></strong></div>
            <div><span className="pg-h">{tr("Profit this season")}</span><strong><FD.Money amount={toCur(Object.values(g.ledger.income).reduce((a, b) => a + b, 0) - Object.values(g.ledger.expenses).reduce((a, b) => a + b, 0), cur)} currency={cur} signed /></strong></div>
            <div><span className="pg-h">{tr("Wage bill")}</span><strong><FD.Money amount={toCur(mine.reduce((s, p) => s + p.wage, 0), cur)} currency={cur} perWeek /></strong></div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

/** The first-season checklist: ticks itself off as you go. */
function Guide({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const steps = guideSteps(g), done = steps.filter((x) => x.done).length;
  return (
    <section className="pg-card guide" aria-labelledby="guide-h">
      <div className="talk__head">
        <h2 className="pg-h" id="guide-h" style={{ margin: 0 }}>{tr("Your first weeks · ")}{tr('{0} of {1} done', { 0: done, 1: steps.length })}</h2>
        <button type="button" className="pg-link" onClick={() => update((d) => dismissGuide(d))}>{tr("Hide this")}</button>
      </div>
      <span className="fd-meter fd-meter--wide"><span className="fd-meter__bar fd-meter__bar--low" style={{ width: `${(done / steps.length) * 100}%` }} /></span>
      <ul className="guide__list">
        {steps.map((x) => (
          <li key={x.id} className={x.done ? 'is-done' : undefined}>
            <span className="guide__mark" aria-hidden="true">{x.done ? '✓' : ''}</span>
            <span><button type="button" className="pg-link" onClick={() => go(x.screen as Screen)}>{tr(x.label)}</button>{x.done ? <span className="sr-only">{tr(" (done)")}</span> : null}<span className="fd-muted"> · {tr(x.hint)}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
