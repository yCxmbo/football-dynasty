/* Player bonuses: a real contract's yearly bonus (on top of the wage) is paid as an appearance bonus, a share of it for
   each competitive game, up to the yearly sum. The club he plays for pays; for your club it is booked under wages. */
import { asClub, isHuman } from './humans';
import type { GameState, Player } from './types';

/** Competitive games a season that earn the whole yearly bonus. */
export const BONUS_GAMES = 30;

/** What one appearance earns him (euros). */
export const bonusPerGame = (p: Player) => (p.bonus ? Math.round(p.bonus / BONUS_GAMES) : 0);

/** Pays his appearance bonus for a competitive game just played. */
export function payAppearanceBonus(s: GameState, p: Player) {
  const per = bonusPerGame(p);
  if (!per) return;
  const club = s.clubs[p.clubId];
  if (!club) return;
  const paid = p.current.bonusPaid ?? 0;
  const amount = Math.min(per, p.bonus! - paid);
  if (amount <= 0) return;
  p.current.bonusPaid = paid + amount;
  club.balance -= amount;
  if (isHuman(s, club.id)) asClub(s, club.id, () => { s.ledger.expenses.wages += amount; });
}
