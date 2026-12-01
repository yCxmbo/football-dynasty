/* Quick match: any two clubs of a world, one match, nothing saved. A throwaway game is built around the side you
   manage (so its squad, tactics and staff are ready), the match is added as a friendly today, and the usual live
   match engine plays it. A knockout match goes to penalties if it ends level. */
import { newGame, startFixtureLive } from './game';
import type { LiveMatch } from './live';
import type { WorldDef } from './worlddef';
import type { Fixture, GameState } from './types';

export interface QuickSetup { world: WorldDef; source: 'real' | 'builtin'; homeId: string; awayId: string; /** Which side you manage. */ side: 'home' | 'away'; knockout?: boolean; neutral?: boolean; seed?: number }

export function setupQuickMatch(o: QuickSetup): { g: GameState; fixtureId: string; lm: LiveMatch } {
  if (o.homeId === o.awayId) throw new Error('Pick two different clubs.');
  const seed = o.seed ?? Math.floor(Math.random() * 2 ** 31);
  const you = o.side === 'home' ? o.homeId : o.awayId;
  const g = newGame({ seed, userClubId: you, managerName: 'Quick match', currency: 'EUR', world: o.world, source: o.source });
  delete g.guide; // no first-season checklist in a one-off match
  const date = g.today ?? g.calendar[0]?.date ?? `${g.year}-08-01`;
  const f: Fixture = { id: 'quick', matchday: 1, date, homeId: o.homeId, awayId: o.awayId, comp: 'friendly', round: 'Quick match', ...(o.knockout ? { ko: true } : {}), ...(o.neutral ? { neutral: true } : {}) };
  g.fixtures.push(f);
  return { g, fixtureId: f.id, lm: startFixtureLive(g, f, seed ^ 0x2545f491) };
}
