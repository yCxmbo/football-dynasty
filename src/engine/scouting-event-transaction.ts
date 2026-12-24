import type { GameState } from './types';
import { asClub } from './humans';

/** Scouting delivery changes only the manager's network, knowledge and inbox.
 * Restore those fields if delivery fails, without replacing world/player
 * objects or invalidating the active squad index. */
export function runScoutingEvent(s: GameState, clubId: string, deliver: () => void): boolean {
  return asClub(s, clubId, () => {
    const snapshot = structuredClone({
      network: s.network, scoutingCoverage:s.scoutingCoverage, scoutingIntel:s.scoutingIntel, knowledge: s.knowledge, inbox: s.inbox, simStop: s.simStop, nextId: s.nextId,
    });
    try {
      deliver();
      return true;
    } catch (error) {
      if (snapshot.network === undefined) delete s.network; else s.network = snapshot.network;
      if(snapshot.scoutingCoverage===undefined)delete s.scoutingCoverage;else s.scoutingCoverage=snapshot.scoutingCoverage;
      if(snapshot.scoutingIntel===undefined)delete s.scoutingIntel;else s.scoutingIntel=snapshot.scoutingIntel;
      s.knowledge = snapshot.knowledge;
      s.inbox = snapshot.inbox;
      if (snapshot.simStop === undefined) delete s.simStop; else s.simStop = snapshot.simStop;
      s.nextId = snapshot.nextId;
      throw error;
    }
  });
}
