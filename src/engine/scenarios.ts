/* Challenge scenarios: a career that starts with a twist and a goal, graded A–E when it is decided.
   - Club in crisis: deep in debt with no transfer money; stay up and clear the debt within two seasons.
   - Great escape: a 15-point deduction; survive this season.
   - Underdog: win the league within three seasons (best with a club well short of the title).
   - Youth project: sign nobody over 21; finish in the top half within two seasons. */
import { transferBanned } from './rules';
import { dateOf } from './windows';
import { leagueDef, leagueTableOf } from './competitions';
import type { GameState } from './types';

export type ScenarioId = 'crisis' | 'escape' | 'underdog' | 'youth';
export interface ScenarioState { id: ScenarioId; start: number; seasons: number; results: Array<{ season: number; pos: number; of: number; relegated: boolean; balance: number }>; grade?: string; summary?: string }
export const SCENARIOS: Array<{ id: ScenarioId; title: string; desc: string; seasons: number }> = [
  { id: 'crisis', title: 'Club in crisis', desc: 'The club is deep in debt, with no transfer money and wages over budget. Stay up and get the balance back above zero within two seasons.', seasons: 2 },
  { id: 'escape', title: 'Great escape', desc: 'The club starts the season with a 15-point deduction. Survive.', seasons: 1 },
  { id: 'underdog', title: 'Underdog', desc: 'Win the league within three seasons. Best with a club the pundits don\'t fancy.', seasons: 3 },
  { id: 'youth', title: 'Youth project', desc: 'You may not sign or borrow anyone over 21. Finish in the top half within two seasons.', seasons: 2 },
];
export const scenarioInfo = (id: ScenarioId) => SCENARIOS.find((x) => x.id === id)!;

/** Sets a new career up for a scenario. */
export function applyScenario(s: GameState, id: ScenarioId) {
  const c = s.clubs[s.userClubId];
  s.scenario = { id, start: s.year, seasons: scenarioInfo(id).seasons, results: [] };
  if (id === 'crisis') {
    c.balance = -Math.round((c.reputation ** 2 * 6000) / 1e6) * 1e6;
    c.transferBudget = 0;
    c.wageBudget = Math.round(c.wageBudget * 0.8);
  }
  if (id === 'escape') s.deductions = { [c.id]: 15 };
}

/** Youth project: signings and loans over 21 are not allowed. */
export const blockedSigning = (s: GameState, age: number) => (s.scenario?.id === 'youth' && !s.scenario.grade && age > 21 ? 'Youth project: you may not sign or borrow players over 21.'
  : transferBanned(s, s.userClubId, dateOf(s)) ? 'Transfer ban: the club broke the spending rules and may not sign or borrow players this window.' : null);

/** Season end (before the year rolls over): records the season and, once decided, grades it. Returns a message. */
export function scenarioSeasonEnd(s: GameState): { subject: string; body: string[] } | undefined {
  const sc = s.scenario;
  if (!sc || sc.grade) return undefined;
  const c = s.clubs[s.userClubId], l = leagueDef(s, c.league);
  if (!l) return undefined;
  const t = leagueTableOf(s, l.id), pos = t.findIndex((r) => r.clubId === c.id) + 1, of = t.length;
  const relegated = l.relegate > 0 && pos > of - l.relegate;
  sc.results.push({ season: s.year, pos, of, relegated, balance: c.balance });
  const n = sc.results.length, last = n >= sc.seasons;
  let grade: string | undefined, summary = '';
  if (sc.id === 'escape') {
    const margin = of - l.relegate - pos; // places above the drop
    grade = relegated ? (pos - (of - l.relegate) <= 1 ? 'D' : 'E') : margin >= 4 ? 'A' : margin >= 1 ? 'B' : 'C';
    summary = relegated ? `Relegated in ${ordinalWord(pos)} despite the fight.` : `Survived in ${ordinalWord(pos)}, ${margin} ${margin === 1 ? 'place' : 'places'} above the drop, after a 15-point deduction.`;
  }
  if (sc.id === 'crisis') {
    const clear = c.balance >= 0, anyDown = sc.results.some((r) => r.relegated);
    if ((clear && !anyDown) || last) {
      grade = clear && !anyDown ? (n === 1 ? 'A' : 'B') : !anyDown ? 'C' : clear ? 'D' : 'E';
      summary = `${anyDown ? 'Relegated along the way' : 'Kept the club up'}, and the balance is ${clear ? 'back above zero' : 'still in the red'} after ${n} ${n === 1 ? 'season' : 'seasons'}.`;
    }
  }
  if (sc.id === 'underdog') {
    if (pos === 1 || last) {
      grade = pos === 1 ? (['A', 'B', 'C'][n - 1] ?? 'C') : sc.results.some((r) => r.pos <= 3) ? 'D' : 'E';
      summary = pos === 1 ? `Champions in season ${n}!` : `No title in ${n} seasons; best finish ${ordinalWord(Math.min(...sc.results.map((r) => r.pos)))}.`;
    }
  }
  if (sc.id === 'youth') {
    const top = pos <= Math.floor(of / 2);
    if (top || last) {
      const best = Math.min(...sc.results.map((r) => r.pos));
      grade = top ? (best <= 4 ? 'A' : n === 1 ? 'A' : 'B') : best <= Math.floor(of / 2) + 3 ? 'C' : sc.results.some((r) => r.relegated) ? 'E' : 'D';
      summary = top ? `Top half in ${ordinalWord(pos)} with a squad of homegrown and young players.` : `Best finish ${ordinalWord(best)}: short of the top half.`;
    }
  }
  if (!grade) return { subject: `${scenarioInfo(sc.id).title}: season ${n} of ${sc.seasons}`, body: [`${ordinalWord(pos)} of ${of}. The challenge goes on.`] };
  sc.grade = grade; sc.summary = summary;
  return { subject: `${scenarioInfo(sc.id).title}: grade ${grade}`, body: [summary, 'The challenge is over; your career carries on as normal.'] };
}

/** At the season's turn: deductions apply for one season only. */
export function scenarioRollover(s: GameState) { delete s.deductions; }

function ordinalWord(n: number) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
