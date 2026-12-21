import type { Club, Player } from './types';
import { NATION, homeNation, nationCode } from './nations';

const countryKey = (code: string) => code.toLowerCase();
const nationality = (p: Player) => nationCode(p.nationality)?.toLowerCase();
const confed = (country: string) => NATION[homeNation(country) ?? '']?.confed;

/** A lightweight scouting footprint from the current senior squad, not
 * omniscient scouts or a permanent nationality-based restriction. */
export function recruitmentMarkets(senior: readonly Player[]): ReadonlySet<string> {
  const markets = new Set<string>();
  for (const p of senior) {
    const home = nationality(p);
    if (home) markets.add(home);
    for (const line of (p.independentCareer ?? []).slice(0, 3)) if (line.apps > 0) markets.add(countryKey(line.country));
    for (const line of Object.values(p.independentStats ?? {})) if (line.apps > 0) markets.add(countryKey(line.country));
  }
  return markets;
}

/** Small scouting and settling-in tie-breaker. A strong overseas target
 * remains eligible; no nationality penalty to actual ability or potential. */
export function internationalRecruitmentBonus(buyer: Pick<Club, 'country' | 'reputation'>,
  sellerCountry: string, player: Player, markets: ReadonlySet<string>): number {
  const home = countryKey(buyer.country), source = countryKey(sellerCountry);
  if (home === source) return 2;
  const familiar = nationality(player) === home ||
    (player.independentCareer ?? []).some(line => countryKey(line.country) === home && line.apps > 0) ||
    Object.values(player.independentStats ?? {}).some(line => countryKey(line.country) === home && line.apps > 0);
  if (familiar) return 2;
  if (markets.has(source)) return 1;
  const region = confed(home), origin = confed(source);
  if (region && region === origin) return 0;
  if (!region || !origin) return 0; // custom countries: no invented geography
  return buyer.reputation >= 80 ? -0.5 : buyer.reputation >= 65 ? -1 : -2;
}
