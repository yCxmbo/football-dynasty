import type { GameState } from './types';
import { facilitiesOf } from './facilities';
import { isHuman, otherCtx } from './humans';

/** AI clubs have no individual staff roster: use a reputation-based
 * proxy, while human clubs use their own appointed physio. */
export function rehabilitationQuality(s: GameState, clubId: string): { physio: number; facilities: number; factor: number } {
  const c = s.clubs[clubId];
  const rating = clubId === s.userClubId ? s.staff?.physio?.rating ?? 10
    : isHuman(s, clubId) ? otherCtx(s, clubId)?.staff?.physio?.rating ?? 10
    : c ? Math.round(5 + c.reputation * 0.1) : 10;
  const physio = Math.max(1, Math.min(20, rating));
  const facilities = c ? Math.max(1, Math.min(5, facilitiesOf(s, clubId).training)) : 3;
  const factor = Math.max(0.7, Math.min(1.3, 1 - (physio - 10) * 0.018 - (facilities - 3) * 0.035));
  return { physio, facilities, factor };
}

/** Adjust newly estimated injuries only; existing return dates remain fixed. */
export function rehabilitationDays(s: GameState, clubId: string, baseDays: number): number {
  return Math.max(1, Math.round(baseDays * rehabilitationQuality(s, clubId).factor));
}
