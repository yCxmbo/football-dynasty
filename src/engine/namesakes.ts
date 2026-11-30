/* Players who share a name (Luis Suárez of Uruguay and of Colombia, say) are told apart on screen by a short tag:
   their nationality, or nationality and birth year if that is the same too. Only clashing names get one. */
import type { GameState, Player } from './types';

/** Sets `tag` on players whose name another player also has, and clears it on the rest. */
export function tagNamesakes(s: GameState) {
  const byName = new Map<string, Player[]>();
  for (const p of Object.values(s.players)) {
    if (p.tag) delete p.tag;
    const list = byName.get(p.name);
    if (list) list.push(p); else byName.set(p.name, [p]);
  }
  for (const list of byName.values()) {
    if (list.length < 2) continue;
    const nats = new Map<string, number>();
    for (const p of list) nats.set(p.nationality, (nats.get(p.nationality) ?? 0) + 1);
    for (const p of list) p.tag = (nats.get(p.nationality) ?? 0) > 1 ? `${p.nationality} ${s.year - p.age}` : p.nationality;
  }
}

/** A player's name as shown, with the tag when another player has the same name ("Luis Suárez (URU)"). */
export const pName = (p: { name: string; tag?: string }) => (p.tag ? `${p.name} (${p.tag})` : p.name);
