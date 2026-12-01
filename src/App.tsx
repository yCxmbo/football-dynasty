import type { StartOpts } from './screens/NewGame';
import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { FD } from './ds';
import { endTurn, hotSeat, newTurns, stoppedFor } from './engine/humans';
import { Handover, TurnChip } from './screens/HotSeat';
import UpdateBanner from './screens/UpdateBanner';
import { currentDate, markAllRead, markRead, newGame, playMatchday, promote, seasonOver, setAutoRotate, setTactics, startUserMatch, advanceDay, todaysFixture, daysToNextMatch } from './engine/game';
import type { Formation } from './engine/match';
import { formatDate } from './engine/fixtures';
import { seasonLabel, type GameState } from './engine/types';
import { toCur, useGame, useTheme } from './store';
import { compInfo, currentSlot } from './engine/competitions';
import { makeOffer, respondToBid, startScouting, toggleShortlist, toggleTransferList, type OfferTerms } from './engine/transfers';
const Contract = lazy(() => import('./screens/Contract'));
const Finances = lazy(() => import('./screens/Finances'));
const Training = lazy(() => import('./screens/Training'));
const Offer = lazy(() => import('./screens/Offer'));
const Scouting = lazy(() => import('./screens/Scouting'));
const Transfers = lazy(() => import('./screens/Transfers'));
const Fixtures = lazy(() => import('./screens/Fixtures'));
const History = lazy(() => import('./screens/History'));
import Home from './screens/Home';
const InboxScreen = lazy(() => import('./screens/InboxScreen'));
const Match = lazy(() => import('./screens/Match'));
import type { LiveState } from './screens/Match';
import { runToEnd } from './engine/live';
import { summerTournaments, tournamentName } from './engine/international';
const NewGame = lazy(() => import('./screens/NewGame'));
const International = lazy(() => import('./screens/International'));
const Career = lazy(() => import('./screens/Career'));
const Staff = lazy(() => import('./screens/Staff'));
const Medical = lazy(() => import('./screens/Medical'));
const SeasonReview = lazy(() => import('./screens/SeasonReview'));
const PressRoom = lazy(() => import('./screens/PressRoom'));
const Affiliates = lazy(() => import('./screens/Affiliates'));
const DataHub = lazy(() => import('./screens/DataHub'));
const Editor = lazy(() => import('./screens/Editor'));
const Deadline = lazy(() => import('./screens/Deadline'));
const ClubScreen = lazy(() => import('./screens/ClubScreen'));
const StatsHub = lazy(() => import('./screens/StatsHub'));
const Calendar = lazy(() => import('./screens/Calendar'));
import { windowsFor } from './engine/windows';
const Records = lazy(() => import('./screens/Records'));
const Legacy = lazy(() => import('./screens/Legacy'));
const QuickMatch = lazy(() => import('./screens/QuickMatch'));
const Palette = lazy(() => import('./screens/Palette'));
import Tip, { TIPS } from './screens/Tip';
import { simulate } from './sim/client';
const NationalMatch = lazy(() => import('./screens/NationalMatch'));
import { beginSummer, summerLabel, summerStep, summerTournamentFor } from './engine/summer';
import { NATION } from './engine/nations';
const FacilitiesScreen = lazy(() => import('./screens/FacilitiesScreen'));
import { answer } from './engine/media';
import Placeholder from './screens/Placeholder';
const PlayerScreen = lazy(() => import('./screens/PlayerScreen'));
const Settings = lazy(() => import('./screens/Settings'));
const Squad = lazy(() => import('./screens/Squad'));
const Table = lazy(() => import('./screens/Table'));
const Tactics = lazy(() => import('./screens/Tactics'));
const Youth = lazy(() => import('./screens/Youth'));
import Frame from './screens/Frame';
import { noteVisit } from './engine/guide';
import { deadlinePending } from './engine/deadline';
import { isTyping, shortcutAction, SHORTCUT_HELP } from './screens/shortcuts';
/** Screens that don't depend on having a club, still open while you're out of work. */
const NAV_IDS = new Set<string>(NAV(0).map((n) => n.id));
const OPEN_WHEN_OUT = new Set<string>(['career', 'inbox', 'table', 'stats', 'records', 'settings', 'review', 'legacy']);
import { NAV, type Screen, NAV_LABEL } from './screens/shared';
import { getLang, LangContext, loadLang, setLang, setWomen, tr, type Lang, trMsg } from './i18n';

/** Shown while a screen's code downloads (first visit only; it's cached after). */
/** If a screen's code can't be fetched (offline before it was cached, or an old copy after an update), offer a reload
    instead of a blank page. */
class ChunkBoundary extends Component<{ children: ReactNode; screen: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(prev: { screen: string }) { if (prev.screen !== this.props.screen && this.state.failed) this.setState({ failed: false }); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <section className="pg-card" role="alert"><h2 className="pg-h">{tr("This screen didn’t load")}</h2><p className="hm-note">{tr("Check your connection, or reload to get the latest version of the game. Your career is saved.")}</p><FD.Button onClick={() => window.location.reload()}>{tr("Reload")}</FD.Button></section>;
  }
}
/** Fetch the new-game screen and the real-world database side by side, while saved careers are still being read. */
let warmed = false;
function warmNewGame() { if (warmed) return; warmed = true; void import('./screens/NewGame').catch(() => undefined); void import('./data/real').catch(() => undefined); }
// started at once: a new visitor needs both straight away, and a returning one has them precached by the service worker
if (typeof window !== 'undefined') warmNewGame();
function Loading() { return <main className="ng ng--loading"><p className="hm-note" role="status">{tr("Loading…")}</p></main>; }

function liveFx0(g: NonNullable<ReturnType<typeof useGame>['game']>, live: LiveState | null) {
  return live ? g.fixtures.find((f) => f.id === live.fixtureId) : undefined;
}

/** The language switch around the game: changing it re-renders every screen in the new language. */
/** What a first visit asked for before the game had loaded (see FirstRun.tsx): a new career or an imported save. */
export interface FirstAction { start?: StartOptions; importText?: string }
export type StartOptions = StartOpts;

export default function App({ first }: { first?: FirstAction }) {
  const [lang, setL] = useState<Lang>(getLang());
  const change = (l: Lang) => { void loadLang(l).then(() => { setLang(l); setL(l); }); };
  return <LangContext.Provider value={{ lang, change }}><Game lang={lang} first={first} /></LangContext.Provider>;
}

function Game({ lang, first }: { lang: Lang; first?: FirstAction }) {
  void lang; // a new language re-renders the game
  const { game: g, setGame, update, loading, oldSave, careers, activeId, leave, loadCareer, deleteCareer, importSave, restore } = useGame();
  const [theme, setTheme] = useTheme();
  const [screen, setScreen] = useState<Screen>('home');
  const [quick, setQuick] = useState(false);
  const [palette, setPalette] = useState(false);
  /** The screen was opened from the sidebar, tab bar or a G shortcut (no Back link then), not from inside another screen. */
  const [viaNav, setViaNav] = useState(true);
  // the women's game says she and her (i18n): set before this render's text is built
  setWomen(!quick && !!g?.world.women);
  const startCareer = ({ clubId, name, currency, world, source, style, scenario }: StartOptions) => { setGame(newGame({ seed: Math.floor(Math.random() * 2 ** 31), userClubId: clubId, managerName: name, currency, world, source, style, scenario })); setScreen('home'); };
  // a first visit's choice, made on the new-game screen before the rest of the game had loaded
  const firstDone = useRef(false);
  useEffect(() => {
    if (loading || firstDone.current || !first) return;
    firstDone.current = true;
    if (first.start) startCareer(first.start);
    else if (first.importText) void importSave(first.importText).then((e) => { if (!e) setScreen('home'); });
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps
  const [param, setParam] = useState<string | undefined>();
  // where you came from, for the Back button (and the browser's back)
  const [hist, setHist] = useState<Array<{ s: Screen; p?: string }>>([]);
  const backRef = useRef<() => void>(() => {});
  // keyboard shortcuts: the listener calls the latest handler (set each render, below)
  const keysRef = useRef<(e: KeyboardEvent) => void>(() => {});
  // on a phone, wide tables scroll sideways: make each one reachable by keyboard (checked after every render)
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      document.querySelectorAll<HTMLElement>('.fd-main table, .fd-main .fd-table').forEach((t) => {
        if (t.scrollWidth > t.clientWidth + 1) { if (t.tabIndex < 0) t.tabIndex = 0; } else if (t.getAttribute('tabindex') === '0' && !t.dataset.keepTab) t.removeAttribute('tabindex');
      });
      // a tab row that scrolls sideways (phones): keep the chosen tab in view
      document.querySelectorAll<HTMLElement>('.fd-main [role=tablist], .fd-main .fd-tabs').forEach((row) => {
        if (row.scrollWidth <= row.clientWidth + 1) return;
        const on = row.querySelector<HTMLElement>('[aria-selected=true], .is-on');
        if (!on || row.dataset.shown === on.textContent) return;
        row.dataset.shown = on.textContent ?? '';
        if (on.offsetLeft < row.scrollLeft || on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = Math.max(0, on.offsetLeft - row.offsetLeft - 16);
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => { mo.disconnect(); window.removeEventListener('resize', schedule); if (frame) cancelAnimationFrame(frame); };
  }, []);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const on = (e: KeyboardEvent) => keysRef.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  const pendingG = useRef(0);
  // after moving to another screen, put keyboard and screen-reader focus on its heading
  const firstScreen = useRef(true);
  useEffect(() => {
    if (firstScreen.current) { firstScreen.current = false; return; }
    const h = document.querySelector('.fd-main h1') as HTMLElement | null;
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }, [screen, param]);
  useEffect(() => {
    const onPop = () => backRef.current();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [live, setLive] = useState<LiveState | null>(null);
  // browser tests only (a flag they set): change the live match, e.g. to reach a drawn knockout tie
  useEffect(() => {
    let on = false; try { on = localStorage.getItem('fd-e2e') === '1'; } catch { /* storage blocked */ }
    if (!on) return;
    (window as unknown as { __fdE2E?: unknown }).__fdE2E = { patchLive: (fn: (lm: LiveState['lm']) => void) => setLive((prev) => { if (!prev) return prev; const lm = structuredClone(prev.lm); fn(lm); return { ...prev, lm }; }) };
  }, []);
  const [sim, setSim] = useState<string | null>(null);
  /** Two managers: the hand-over screen between turns. */
  const [handover, setHandover] = useState(false);
  const [simMenu, setSimMenu] = useState(false);
  const [stopNote, setStopNote] = useState('');
  const stopSim = useRef<() => void>(() => {});
  const rolling = useRef(false);

  if (loading) {
    return <main className="ng ng--loading"><img className="ng__crest" src={`${import.meta.env.BASE_URL}crest-512.png`} alt={tr("Football Dynasty")} /><p className="hm-note" role="status">{tr("Loading your career…")}</p></main>;
  }
  if (quick) {
    keysRef.current = () => {}; // the career's shortcuts are off during a quick match
    return <ChunkBoundary screen="quick"><Suspense fallback={<Loading />}><QuickMatch onExit={() => setQuick(false)} /></Suspense></ChunkBoundary>;
  }
  if (!g) {
    return <ChunkBoundary screen="new"><Suspense fallback={<Loading />}><NewGame onQuick={() => setQuick(true)} oldSave={oldSave} careers={careers} onLoad={(id) => { void loadCareer(id); setScreen('home'); }} onDelete={(id) => void deleteCareer(id)} onImport={async (t, keep) => { const e = await importSave(t, keep); if (!e) setScreen('home'); return e; }} onStart={startCareer} /></Suspense></ChunkBoundary>;
  }

  const go = (s: Screen, id?: string, fromNav = false) => {
    setViaNav(fromNav);
    if (s !== screen || id !== param) {
      setHist((h) => [...h.slice(-40), { s: screen, p: param }]);
      try { window.history.pushState({ fd: true }, ''); } catch { /* not available */ }
    }
    setScreen(s); setParam(id);
    if (s === 'inbox' && id) update((d) => markRead(d, id));
    if (g?.guide && !g.guide.done && !g.guide.seen.includes(s)) update((d) => noteVisit(d, s)); // the first-season checklist
    document.querySelector('.fd-main')?.scrollTo(0, 0);
  };

  const back = () => {
    setHist((h) => {
      if (!h.length) return h;
      const last = h[h.length - 1];
      setScreen(last.s); setParam(last.p); setViaNav(false);
      document.querySelector('.fd-main')?.scrollTo(0, 0);
      return h.slice(0, -1);
    });
  };
  backRef.current = back;

  /** Two managers: this manager's turn is over (the day moves on once both have played it). One manager: the day moves on. */
  const nextTurn = (then?: (d: GameState) => void) => {
    if (!hotSeat(g)) { update((d) => { then?.(d); advanceDay(d); }); return; }
    update((d) => { then?.(d); if (endTurn(d)) { advanceDay(d); newTurns(d); } });
    setHandover(true);
    go('home');
  };
  /** On your match day: starts your match live (nothing is saved until full time). Otherwise moves on one day. */
  const play = () => {
    if (live) { setScreen('match'); return; }
    const fx = todaysFixture(g);
    if (fx && hotSeat(g) && g.pendingLive?.[fx.id]) { nextTurn(); return; } // already watched (a head-to-head)
    if (fx) {
      const lm = startUserMatch(g);
      if (lm) { setLive({ fixtureId: fx.id, lm }); setScreen('match'); setParam(fx.id); }
      return;
    }
    if (deadlinePending(g)) { go('deadline'); return; } // the last day of the window is played out live
    nextTurn();
  };

  /** Simulates ahead without watching: your matches are played with your tactics. Runs in steps so the page stays responsive. */
  const simAhead = async (kind: 'next' | 'through' | 'week' | 'month' | 'season') => {
    setSimMenu(false);
    if (live) return;
    if (hotSeat(g) && kind === 'through') { nextTurn(); return; } // the match is played with your tactics when the day moves on
    setSim(tr('Simulating…'));
    const run = simulate(g, { kind: 'ahead', until: kind }, setSim);
    stopSim.current = run.stop;
    let d: GameState;
    try { d = await run.result; } catch { setSim(null); return; }
    if (hotSeat(d)) { newTurns(d, stoppedFor(d)); setHandover(true); }
    setGame(d);
    setSim(null);
    if (d.simStop && !d.career?.sacked) {
      const stop = d.simStop;
      if (d.inbox.find((m) => m.id === stop.messageId)?.link?.screen === 'deadline') { setStopNote(''); go('deadline'); return; } // straight to the live day
      setStopNote(tr("The sim stopped early: {0}.", { 0: stop.reason })); go('inbox', stop.messageId); return;
    }
    setStopNote('');
    go(d.career?.sacked ? 'career' : 'home');
  };

  /** Season rollover, including any summer tournament, behind the progress box. */
  const startSeason = async () => {
    rolling.current = true; // the season's turn can't be stopped half-way
    const t = summerTournaments(g.year).map(tournamentName);
    setSim(t.length ? tr("Playing the {0} {1}…", { 0: t.join(' and '), 1: g.year + 1 }) : tr("Preparing the new season…"));
    let d: GameState;
    try { d = await simulate(g, { kind: 'rollover' }, () => {}).result; } catch { rolling.current = false; setSim(null); return; }
    rolling.current = false;
    if (hotSeat(d)) { newTurns(d); setHandover(true); }
    setGame(d);
    setSim(null);
    go(d.career?.sacked ? 'career' : t.length ? 'international' : 'home');
  };

  const over = seasonOver(g);
  const summerReq = g.summer ? summerStep(g)?.request : undefined;
  const hasMatch = !!todaysFixture(g);
  const watched = !!(hasMatch && g.pendingLive?.[todaysFixture(g)!.id]);
  const deadline = !hasMatch && deadlinePending(g);
  keysRef.current = (e: KeyboardEvent) => {
    if (help && e.key === 'Escape') { setHelp(false); e.preventDefault(); return; }
    // Ctrl+K / ⌘K: search from anywhere (even while typing)
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { if (!sim) setPalette((v) => !v); e.preventDefault(); return; }
    if (palette) return;
    const a = shortcutAction(e.key, { pendingG: Date.now() - pendingG.current < 1500, typing: isTyping(e.target), modifier: e.ctrlKey || e.metaKey || e.altKey });
    pendingG.current = 0;
    if (!a || sim || document.querySelector('.sheet, .sim-overlay, [role=dialog][aria-modal=true]:not(.kb-help)')) return;
    const playing = !!live && screen === 'match';
    if (a.kind === 'goPending') { pendingG.current = Date.now(); return; }
    if (a.kind === 'help') { setHelp((v) => !v); e.preventDefault(); return; }
    if (playing && a.kind !== 'go') return; // the match screen has its own controls
    e.preventDefault();
    if (a.kind === 'go') { if (!outOfWork || OPEN_WHEN_OUT.has(a.screen)) go(a.screen, undefined, true); return; }
    if (a.kind === 'back') { if (hist.length) window.history.back(); return; }
    if (outOfWork) return;
    if (a.kind === 'continue') { if (live) setScreen('match'); else if (!over) play(); return; }
    if (a.kind === 'sim') { if (!live && !over) void simAhead(hasMatch ? 'through' : 'next'); return; }
    if (a.kind === 'search') { setPalette(true); }
  };
  const toMatch = daysToNextMatch(g);
  /** Full time: store the user's match (with their substitutions) and play the rest of the slot. */
  const finishLive = () => {
    if (!live) return;
    const done = structuredClone(live.lm);
    runToEnd(done);
    setLive(null);
    // two managers: the match is kept until the other has played their turn, then the day is played for real
    if (hotSeat(g)) { const id = live.fixtureId; nextTurn((d) => { d.pendingLive = { ...d.pendingLive, [id]: done }; }); return; }
    update((d) => { playMatchday(d, { fixtureId: live.fixtureId, lm: done }); });
    go('home');
  };
  const outOfWork = !!g.career?.sacked;
  const primary = outOfWork ? <span style={{ color: 'var(--on-navy-muted)', fontSize: 13, fontWeight: 600 }}>{tr("Out of work")}</span>
    : live
    ? (screen === 'match' ? <span style={{ color: 'var(--on-navy-muted)', fontSize: 13, fontWeight: 600 }}>{tr("Match in progress")}</span>
      : <FD.Button icon="play" onClick={() => setScreen('match')}>{tr("Back to match")}</FD.Button>)
    : over && summerReq ? <FD.Button icon="play" onClick={() => go('nationalMatch')}>{tr("Play ")}{NATION[summerReq.h]?.name} v {NATION[summerReq.a]?.name}</FD.Button>
    : over && !g.summer && summerTournamentFor(g) ? <FD.Button icon="trophy" onClick={() => { update((d) => beginSummer(d)); go('international'); }}>{tr("Go to the ")}{summerLabel(g)}</FD.Button>
    : over ? <FD.Button icon="trophy" onClick={() => void startSeason()}>{tr("Start ")}{seasonLabel(g.year + 1)}</FD.Button>
    : (
      <div className="sim-actions">
        <div className="sim-menu">
          <FD.Button variant="secondary" icon="sim" onClick={() => setSimMenu((v) => !v)} aria-expanded={simMenu}><span className="sim-label">{tr("Sim")}</span></FD.Button>
          {simMenu && (
            <div className="sim-menu__list" role="menu">
              {hasMatch ? <button role="menuitem" onClick={() => void simAhead('through')}>{tr("Sim this match")}</button>
                : <button role="menuitem" onClick={() => void simAhead('next')}>{tr("To my next match")}{toMatch ? ` (${toMatch} ${toMatch === 1 ? 'day' : 'days'})` : ''}</button>}
              <button role="menuitem" onClick={() => void simAhead('week')}>{tr("Sim a week")}</button>
              <button role="menuitem" onClick={() => void simAhead('month')}>{tr("Sim four weeks")}</button>
              <button role="menuitem" onClick={() => void simAhead('season')}>{tr("Sim to end of season")}</button>
            </div>
          )}
        </div>
        <TurnChip g={g} />
        <FD.Button icon={hasMatch && !watched ? 'play' : 'sim'} onClick={play} title={hasMatch ? undefined : hotSeat(g) ? tr("End your turn") : tr("Move on one day")}>{hasMatch && !watched ? tr("Play match") : deadline ? tr("Deadline day") : hotSeat(g) ? tr("End turn") : tr("Continue")}</FD.Button>
      </div>
    );

  const club = g.clubs[g.userClubId];
  const shownFx = liveFx0(g, live) ?? todaysFixture(g);
  const slotLabel = over ? (g.summer ? tr('Summer · {0}', { 0: summerLabel(g) }) : tr("Season finished")) : shownFx ? (shownFx.comp === 'friendly' ? tr('Pre-season · {0}', { 0: tr(shownFx.round) }) : `${compInfo(g, shownFx.comp).name}, ${trMsg(shownFx.round)}`) : currentSlot(g).week === 0 ? tr('Pre-season') : tr('Week {0}', { 0: currentSlot(g).week });
  const liveFx = liveFx0(g, live);
  const unread = g.inbox.filter((m) => m.unread).length;
  // counts beside screens that need you: injured first-teamers, bids for your players
  const badges = {
    medical: Object.values(g.players).filter((p) => p.clubId === g.userClubId && p.squad === 'First team' && p.injuredFor > 0).length,
    transfers: g.bids.filter((b) => b.status === 'open' && g.players[b.playerId]?.clubId === g.userClubId).length,
  };
  const navItems = outOfWork && !live ? NAV(unread, badges).filter((n) => OPEN_WHEN_OUT.has(n.id as Screen)) : NAV(unread, badges);
  const navActive = screen === 'nationalMatch' ? 'international' : screen === 'player' ? (param && g.players[param]?.clubId !== g.userClubId ? 'transfers' : 'squad') : screen === 'match' ? 'fixtures' : screen === 'offer' || screen === 'deadline' ? 'transfers' : screen === 'club' ? (param === g.userClubId ? 'history' : 'table') : screen === 'contract' ? 'squad' : screen;

  let body: JSX.Element;
  switch (screen) {
    case 'home': body = <Home g={g} go={go} onPlay={play} onSimNext={() => void simAhead('next')} update={update} />; break;
    case 'squad': body = <Squad key={param ?? ''} g={g} go={go} update={update} initialTab={param} />; break;
    case 'player': body = <PlayerScreen g={g} id={param} go={go} act={{
      promote: (id) => update((d) => promote(d, id)), scout: (id) => update((d) => { startScouting(d, id); }),
      shortlist: (id) => update((d) => toggleShortlist(d, id)), transferList: (id) => update((d) => toggleTransferList(d, id)) }} update={update} />; break;
    case 'transfers': body = <Transfers g={g} go={go} update={update} />; break;
    case 'scouting': body = <Scouting g={g} go={go} update={update} />; break;
    case 'offer': body = <Offer g={g} id={param} go={go} submit={(id: string, o: OfferTerms) => update((d) => { makeOffer(d, id, o); })} />; break;
    case 'deadline': body = <Deadline g={g} go={go} update={update} onDone={() => { nextTurn(); go('home'); }} />; break;
    case 'training': body = <Training g={g} update={update} />; break;
    case 'finances': body = <Finances g={g} update={update} />; break;
    case 'contract': body = <Contract key={param} g={g} id={param} go={go} update={update} />; break;
    case 'tactics': body = <Tactics g={g} go={go} update={update} liveNote={!!live} onAutoRotate={(on) => update((d) => setAutoRotate(d, on))} onChange={(f: Formation, l: string[]) => update((d) => setTactics(d, f, l))} />; break;
    case 'fixtures': body = <Fixtures g={g} go={go} />; break;
    case 'table': body = <Table key={param ?? ''} g={g} go={go} id={param} />; break;
    case 'nationalMatch': body = <NationalMatch key={`${g.summer?.results.length}`} g={g} go={go} update={update} />; break;
    case 'records': body = <Records g={g} go={go} />; break;
    case 'legacy': body = <Legacy g={g} go={go} />; break;
    case 'stats': body = <StatsHub key={param ?? ''} g={g} go={go} initialView={param === 'compare' ? 'compare' : undefined} />; break;
    case 'calendar': body = <Calendar g={g} go={go} notes={windowsFor(g.clubs[g.userClubId].country, g.year).flatMap((w) => [{ date: w.from, text: `${w.label.replace(/^./, (c) => c.toUpperCase())} opens`, tone: 'teal' as const }, { date: w.to, text: tr("Deadline day"), tone: 'gold' as const }])} />; break;
    case 'club': body = <ClubScreen key={param} g={g} id={param} go={go} />; break;
    case 'facilities': body = <FacilitiesScreen g={g} update={update} />; break;
    case 'staff': body = <Staff g={g} update={update} />; break;
    case 'medical': body = <Medical g={g} go={go} update={update} />; break;
    case 'review': body = <SeasonReview g={g} go={go} />; break;
    case 'press': body = <PressRoom g={g} go={go} update={update} />; break;
    case 'affiliates': body = <Affiliates g={g} go={go} update={update} />; break;
    case 'data': body = <DataHub g={g} go={go} />; break;
    case 'editor': body = <Editor g={g} go={go} update={update} />; break;
    case 'career': body = <Career g={g} go={go} update={update} />; break;
    case 'international': body = <International g={g} go={go} update={update} />; break;
    case 'match': body = <Match key={live?.fixtureId ?? param} g={g} id={live?.fixtureId ?? param} live={live} setLive={setLive} go={go} onFinish={finishLive} />; break;
    case 'youth': body = <Youth g={g} go={go} update={update} onPromote={(id) => update((d) => promote(d, id))} />; break;
    case 'history': body = <History g={g} />; break;
    case 'inbox': body = <InboxScreen g={g} selectedId={param} go={go} onOpen={(id) => { setParam(id); update((d) => markRead(d, id)); }} onBid={(bid, ok) => update((d) => respondToBid(d, bid, ok))} onAnswer={(mid, i) => update((d) => { answer(d, mid, i); })} onReadAll={(c) => update((d) => markAllRead(d, c))} />; break;
    case 'settings': body = <Settings g={g} theme={theme} setTheme={setTheme} setCurrency={(c) => update((d) => { d.currency = c; })} onNewCareer={() => { leave(); setScreen('home'); }} careers={careers} activeId={activeId} onLoad={(id) => { void loadCareer(id); setScreen('home'); }} onDelete={(id) => void deleteCareer(id)} onImport={async (t, keep) => { const e = await importSave(t, keep); if (!e) go('home'); return e; }} onRestore={(s) => { restore(s); setLive(null); }} update={update} onEditor={() => go('editor')} onQuick={() => setQuick(true)} />; break;
    default: body = <Placeholder id={screen} />;
  }
  // a first-visit tip above each main screen
  if (TIPS[screen] && !(screen === 'match' && !live)) body = <>{<Tip key={screen} id={screen} />}{body}</>;
  // out of work: only the career screen until you take a new job
  if (outOfWork && !live && !OPEN_WHEN_OUT.has(screen)) body = <Career g={g} go={go} update={update} />;

  return (
    <Frame
      crestSrc={`${import.meta.env.BASE_URL}crest-128.png`} club={outOfWork && !live ? g.managerName : club.name}
      season={outOfWork && !live ? tr("Unattached manager · {0}", { 0: currentDate(g) }) : tr('Season {0} · {1} · {2}', { 0: g.year - g.manager.since + 1, 1: slotLabel, 2: liveFx ? formatDate(liveFx.date) : currentDate(g) })}
      budget={outOfWork && !live ? undefined : toCur(club.transferBudget, g.currency)} currency={g.currency}
      onCurrencyChange={(c: 'EUR' | 'USD' | 'GBP') => update((d) => { d.currency = c; })}
      active={outOfWork && !live && !OPEN_WHEN_OUT.has(screen) ? 'career' : navActive} nav={navItems} onNavigate={(id) => go(id as Screen, undefined, true)} primaryAction={primary} onSearch={() => setPalette(true)}
    >
      <UpdateBanner busy={!!live || !!sim} />
      {stopNote && screen === 'inbox' ? <p className="tr-window" role="status">{stopNote} <button type="button" className="pg-link" onClick={() => { setStopNote(''); go('settings'); }}>{tr("Change what stops a sim")}</button></p> : null}
      {hist.length && !viaNav && !(outOfWork && !live && !OPEN_WHEN_OUT.has(screen)) ? (() => {
        // only after going into something from a screen (a player, a club, a match…): back to where you were, by name
        const prev = hist[hist.length - 1];
        const name = prev.s === 'player' && prev.p ? g.players[prev.p]?.name : prev.s === 'club' && prev.p ? g.clubs[prev.p]?.name : NAV_LABEL[prev.s] ? tr(NAV_LABEL[prev.s]!) : undefined;
        const label = prev.s === 'match' ? tr('Back to the match') : name ? tr('Back to {screen}', { screen: name }) : tr('Back');
        return (
          <button type="button" className="nav-back" onClick={() => { try { window.history.back(); } catch { back(); } }} aria-label={name ? label : tr('Back to the previous screen')}>
            <span aria-hidden="true">←</span> {label}
          </button>
        );
      })() : null}
      <ChunkBoundary screen={screen}><Suspense fallback={<p className="hm-note" role="status">{tr("Loading…")}</p>}>{body}</Suspense></ChunkBoundary>
      {help ? (
        <div className="kb-help" role="dialog" aria-modal="true" aria-labelledby="kb-h" onClick={() => setHelp(false)}>
          <div className="kb-help__box pg-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="pg-h" id="kb-h">{tr("Keyboard shortcuts")}</h2>
            <dl className="kb-help__list">{SHORTCUT_HELP.map(([k, d]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{trMsg(d)}</dd></div>)}</dl>
            <FD.Button variant="secondary" onClick={() => setHelp(false)}>{tr("Close")}</FD.Button>
          </div>
        </div>
      ) : null}
      {palette ? <Suspense fallback={null}><Palette g={g} nav={navItems} go={(s, id) => go(s, id, NAV_IDS.has(s) && !id)} onClose={() => setPalette(false)} actions={[
        ...(!outOfWork && !live && !over ? [{ id: 'continue', label: hasMatch && !watched ? tr('Play match') : tr('Continue'), hint: tr('Space'), run: play }, { id: 'sim', label: tr('To my next match'), hint: tr('Sim'), run: () => void simAhead(hasMatch ? 'through' : 'next') }] : []),
        ...(unread ? [{ id: 'read', label: tr('Mark all as read'), hint: tr('Inbox'), run: () => update((d) => markAllRead(d)) }] : []),
        { id: 'quick', label: tr('Quick match'), run: () => setQuick(true) },
        { id: 'keys', label: tr('Keyboard shortcuts'), hint: '?', run: () => setHelp(true) },
      ]} /></Suspense> : null}
      {handover && hotSeat(g) && !sim ? <Handover g={g} onStart={() => setHandover(false)} /> : null}
      {sim && (
        <div className="sim-overlay" role="status" aria-live="polite">
          <div className="sim-overlay__box pg-card">
            <strong>{sim.replace('Simulating…', tr('Simulating…'))}</strong>
            <span className="hm-note">{tr("Your matches are played with your current tactics. Bids and offers that arrive meanwhile wait in your inbox.")}</span>
            {!rolling.current && <FD.Button variant="secondary" onClick={() => stopSim.current()}>{tr('Stop')}</FD.Button>}
          </div>
        </div>
      )}
    </Frame>
  );
}
