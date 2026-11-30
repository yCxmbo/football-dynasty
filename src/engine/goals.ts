/* Personal goals: at the start of each season up to six of your key players (the best, and your best youngster)
   set themselves a goal that fits them: goals for strikers and wingers, assists for creators, clean sheets for the
   goalkeeper, an average rating for defenders and holding players, starts for a young player. Counted in all
   competitions. Met at the season's end: high morale, value up 8%, and he asks a little less when his contract is
   next renewed. Missed: morale drops (more for a big miss). You hear when a goal is met early, and three quarters
   of the way through the season about anyone far behind. */
import { pName } from './namesakes';
import { POS_GROUP } from './ratings';
import { squadOf } from './index';
import type { GameState, InboxMessage, Player } from './types';

export type GoalKind = 'goals' | 'assists' | 'cleanSheets' | 'rating' | 'starts';
export interface PlayerGoal { playerId: string; kind: GoalKind; target: number; season: number; notified?: boolean; behindSaid?: boolean; result?: 'met' | 'missed' }

const MAX = 6;
export const GOAL_LABEL: Record<GoalKind, string> = { goals: '{0} goals', assists: '{0} assists', cleanSheets: '{0} clean sheets', rating: 'an average rating of {0}', starts: '{0} appearances' };
const MIN_APPS_FOR_RATING = 15;

/** How far he has got (for a rating goal: his average once he has played enough). */
export function progress(p: Player | undefined, g: PlayerGoal): number {
  if (!p) return 0;
  const c = p.current;
  switch (g.kind) {
    case 'goals': return c.goals;
    case 'assists': return c.assists;
    case 'cleanSheets': return c.cleanSheets ?? 0;
    case 'starts': return c.apps;
    case 'rating': return c.apps ? Math.round((c.ratingSum / c.apps) * 100) / 100 : 0;
  }
}
export const isMet = (p: Player | undefined, g: PlayerGoal) => (g.kind === 'rating' ? (p?.current.apps ?? 0) >= MIN_APPS_FOR_RATING && progress(p, g) >= g.target : progress(p, g) >= g.target);
/** Share of the target reached (0–1). */
export const share = (p: Player | undefined, g: PlayerGoal) => (g.kind === 'rating' ? Math.min(1, ((p?.current.apps ?? 0) / MIN_APPS_FOR_RATING) * (progress(p, g) >= g.target ? 1 : 0.85)) : Math.min(1, progress(p, g) / Math.max(1, g.target)));

/** On track, behind or met, judged against how far the season has gone (a rating goal: his average so far). */
export function goalStatus(s: GameState, p: Player | undefined, g: PlayerGoal): 'met' | 'on' | 'behind' {
  if (isMet(p, g)) return 'met';
  if (g.kind === 'rating') return (p?.current.apps ?? 0) < 5 || progress(p, g) >= g.target ? 'on' : 'behind';
  const gone = Math.min(1, (s.matchday - 1) / Math.max(1, s.calendar.length));
  return share(p, g) >= gone * 0.8 ? 'on' : 'behind';
}

/** The goal that fits a player (targets scaled to the league's length). */
function goalFor(s: GameState, p: Player, young: boolean): PlayerGoal {
  const scale = Math.max(0.6, Math.min(1.3, s.leagueWeeks / 38));
  const last = p.career[0];
  const lastGoals = last && last.apps >= 10 ? last.goals : 0;
  const g = POS_GROUP[p.pos];
  const n = (x: number) => Math.max(1, Math.round(x * scale));
  if (young) return { playerId: p.id, kind: 'starts', target: n(18), season: s.year };
  if (g === 'ST') return { playerId: p.id, kind: 'goals', target: n(Math.max(10, Math.min(30, lastGoals ? lastGoals * 1.1 : p.ability / 9))), season: s.year };
  if (g === 'W') return { playerId: p.id, kind: 'goals', target: n(Math.max(6, Math.min(20, lastGoals ? lastGoals * 1.1 : p.ability / 16))), season: s.year };
  if (g === 'AM' || g === 'CM') return { playerId: p.id, kind: 'assists', target: n(g === 'AM' ? 8 : 6), season: s.year };
  if (g === 'GK') return { playerId: p.id, kind: 'cleanSheets', target: n(12), season: s.year };
  return { playerId: p.id, kind: 'rating', target: 6.9, season: s.year };
}

/** Sets this season's goals for your players (once a season). */
export function setGoals(s: GameState) {
  if (s.playerGoals?.some((g) => g.season === s.year) || !s.clubs[s.userClubId]?.league) return;
  const mine = squadOf(s, s.userClubId).filter((p) => !p.loan && p.squad === 'First team');
  const best = mine.slice().sort((a, b) => b.ability - a.ability).slice(0, MAX - 1);
  const kid = mine.filter((p) => p.age <= 21 && !best.includes(p)).sort((a, b) => b.potential - a.potential)[0];
  const goals = [...best.map((p) => goalFor(s, p, false)), ...(kid ? [goalFor(s, kid, true)] : [])];
  s.playerGoals = [...(s.playerGoals ?? []).filter((g) => g.season >= s.year - 2), ...goals];
}

export const goalsNow = (s: GameState) => (s.playerGoals ?? []).filter((g) => g.season === s.year);
export const goalOf = (s: GameState, playerId: string) => goalsNow(s).find((g) => g.playerId === playerId);

type Msg = Pick<InboxMessage, 'subject' | 'body'> & { playerId?: string };
const what = (g: PlayerGoal) => GOAL_LABEL[g.kind].replace('{0}', String(g.target));

/** Each league week: goals met early, and (three quarters in) anyone far behind. Returns messages. */
export function goalsWeek(s: GameState, week: number): Msg[] {
  const out: Msg[] = [];
  for (const g of goalsNow(s)) {
    const p = s.players[g.playerId];
    if (!p || p.clubId !== s.userClubId) continue;
    if (!g.notified && g.kind !== 'rating' && isMet(p, g)) {
      g.notified = true; p.morale = 'high';
      out.push({ playerId: p.id, subject: `${pName(p)} reaches his goal for the season`, body: [`${pName(p)} set himself ${what(g)} this season and has got there already.`] });
    }
    if (!g.behindSaid && week === Math.round(s.leagueWeeks * 0.75) && !isMet(p, g) && share(p, g) < 0.5) {
      g.behindSaid = true;
      out.push({ playerId: p.id, subject: `${pName(p)} is behind on his goal`, body: [`${pName(p)} set himself ${what(g)} and is well short with a quarter of the season left. A word from you might help (see his profile).`] });
    }
  }
  return out;
}

/** Season end (before the stats are reset): every goal judged. Returns the summary message, if any. */
export function judgeGoals(s: GameState): Msg | undefined {
  const now = goalsNow(s).filter((g) => !g.result);
  if (!now.length) return undefined;
  const lines: string[] = [];
  let met = 0;
  for (const g of now) {
    const p = s.players[g.playerId];
    if (!p || p.clubId !== s.userClubId) { g.result = 'missed'; continue; }
    const ok = isMet(p, g);
    g.result = ok ? 'met' : 'missed';
    if (ok) { met++; p.morale = 'high'; p.value = Math.round(p.value * 1.08); }
    else p.morale = share(p, g) < 0.5 ? 'low' : p.morale === 'high' ? 'ok' : p.morale;
    const value = g.kind === 'rating' ? progress(p, g).toFixed(2) : String(progress(p, g));
    lines.push(`${pName(p)}: ${what(g)} (${value}), ${ok ? 'met' : 'missed'}.`);
  }
  return { subject: `Players' goals: ${met} of ${now.length} met`, body: [...lines, 'Players who met their goals are happier, worth more and ask a little less at their next contract talks.'] };
}

/** At contract talks: a player who met his last goal asks 5% less. */
export function goalWageFactor(s: GameState, p: Player) {
  const last = (s.playerGoals ?? []).filter((g) => g.playerId === p.id && g.result).sort((a, b) => b.season - a.season)[0];
  return last?.result === 'met' ? 0.95 : 1;
}
