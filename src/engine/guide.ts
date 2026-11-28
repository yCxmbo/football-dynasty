/* A short checklist for your first weeks at a new career. Each step ticks itself off from what you have done;
   screen visits are noted as you move around. The card goes away when everything is done or you dismiss it. */
import type { GameState } from './types';

export interface GuideState { seen: string[]; done?: boolean; start: { formation: string; roles: string; training: string; signings: number } }
export interface GuideStep { id: string; label: string; hint: string; screen: string; done: boolean }

const sig = (x: unknown) => JSON.stringify(x ?? null);
/** Starts the guide for a new career, remembering what things looked like at the start. */
export function startGuide(s: GameState) {
  s.guide = { seen: [], start: { formation: s.formation, roles: sig(s.roles), training: sig(s.training), signings: s.records?.transfers?.length ?? 0 } };
}
export function noteVisit(s: GameState, screen: string) {
  const g = s.guide;
  if (g && !g.done && !g.seen.includes(screen)) g.seen.push(screen);
}

export function guideSteps(s: GameState): GuideStep[] {
  const g = s.guide;
  if (!g) return [];
  const us = s.userClubId;
  const signed = Object.values(s.players).some((p) => p.clubId === us && p.joined === s.year && (p.loan || (s.records?.deals ?? []).some((d) => d.playerId === p.id && d.toId === us)));
  return [
    { id: 'squad', label: 'Get to know your squad', hint: 'Who is good, who is tired, where you are thin.', screen: 'squad', done: g.seen.includes('squad') },
    { id: 'tactics', label: 'Set your tactic', hint: 'Pick a formation, then Pick best roles, or start from a style.', screen: 'tactics', done: s.formation !== g.start.formation || sig(s.roles) !== g.start.roles },
    { id: 'opp', label: 'Read the opposition report', hint: 'On Tactics, before your next match: their danger men and where you have the edge.', screen: 'tactics', done: g.seen.includes('tactics') },
    { id: 'training', label: 'Plan training', hint: 'Choose the weekly sessions and the intensity.', screen: 'training', done: sig(s.training) !== g.start.training },
    { id: 'scout', label: 'Scout a player, or send a scout', hint: 'Use player search, then Scout, or give your scouts an assignment.', screen: 'scouting', done: s.scouting.length > 0 || (s.network?.assignments.length ?? 0) > 0 || (s.network?.recs.length ?? 0) > 0 },
    { id: 'sign', label: 'Sign or borrow a player', hint: 'Make an offer, or ask to loan, while the window is open.', screen: 'transfers', done: signed },
    { id: 'talk', label: 'Talk to your players', hint: 'A team meeting (Squad, Dynamics) or a one-to-one from a player\'s page.', screen: 'squad', done: !!s.meeting || Object.keys(s.talks ?? {}).length > 0 },
  ];
}
export const guideVisible = (s: GameState) => !!s.guide && !s.guide.done && guideSteps(s).some((x) => !x.done);
export function dismissGuide(s: GameState) { if (s.guide) s.guide.done = true; }
