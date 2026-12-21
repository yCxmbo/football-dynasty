import type { Club, GameState, Player } from './types';

export type WorkingLanguage = 'en' | 'es' | 'pt' | 'fr' | 'de' | 'it' | 'nl' | 'tr' | 'ar';
export interface PlayerCommunication {
  scores: Partial<Record<WorkingLanguage, number>>;
  lastOn?: string;
}

// Gameplay defaults for supported domestic systems, not assertions about
// real clubs or real players. Multilingual/unknown systems need an override.
const DEFAULTS: Readonly<Record<string, WorkingLanguage>> = {
  eng: 'en', sco: 'en', usa: 'en', esp: 'es', mex: 'es', arg: 'es',
  por: 'pt', bra: 'pt', fra: 'fr', ger: 'de', ita: 'it', ned: 'nl', tur: 'tr', ksa: 'ar',
};
const LANGUAGES: readonly WorkingLanguage[] = ['en','es','pt','fr','de','it','nl','tr','ar'];
const isLanguage = (x: unknown): x is WorkingLanguage => LANGUAGES.includes(x as WorkingLanguage);
const bounded = (n: number) => Math.max(0, Math.min(100, n));
const valid = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const countryLanguage = (country: string) => Object.prototype.hasOwnProperty.call(DEFAULTS, country) ? DEFAULTS[country] : undefined;

export function workingLanguage(club: Club | undefined): WorkingLanguage | undefined {
  return club ? isLanguage(club.workingLanguage) ? club.workingLanguage : countryLanguage(club.country) : undefined;
}

export function suppliedCommunication(scores: Partial<Record<WorkingLanguage, number>> | undefined): PlayerCommunication | undefined {
  const known: PlayerCommunication['scores'] = {};
  for (const lang of LANGUAGES) {
    const n = scores?.[lang];
    if (valid(n)) known[lang] = bounded(n);
  }
  return Object.keys(known).length ? { scores: known } : undefined;
}

function priorExperience(s: GameState, p: Player, language: WorkingLanguage): boolean {
  return [...(p.independentCareer ?? []), ...Object.values(p.independentStats ?? {})]
    .some(row => row.apps > 0 && (workingLanguage(s.clubs[row.clubId]) ?? countryLanguage(row.country)) === language);
}

/** On a recorded move, retain learned languages; use prior club experience
 * rather than nationality to establish a newcomer baseline. */
export function recordCommunicationMove(s: GameState, p: Player, previousClubId: string): void {
  if (!s.experimentalIndependentRollover || p.clubId === previousClubId) return;
  const from = workingLanguage(s.clubs[previousClubId]), to = workingLanguage(s.clubs[p.clubId]);
  if (!p.communication && (!from || !to || from === to)) return;
  const communication = p.communication ??= { scores: {} };
  if (from && !valid(communication.scores[from])) communication.scores[from] = 100;
  if (to && !valid(communication.scores[to])) communication.scores[to] = priorExperience(s,p,to) ? 65 : 25;
}

/** Missing scores are neutral for legacy saves and unsupported leagues. */
export function communicationScore(p: Player, language: WorkingLanguage | undefined): number {
  const n = language && p.communication?.scores[language];
  return valid(n) ? bounded(n) : 100;
}

/** Learn through daily club activity, including supported mentorship.
 * One receipt per date, and no effect on ability or nationality. */
export function progressCommunication(s: GameState, p: Player, date: string): void {
  const data = p.communication, lang = workingLanguage(s.clubs[p.clubId]);
  const time = Date.parse(date);
  if (!s.experimentalIndependentRollover || !data || !lang || !Number.isFinite(time) ||
      new Date(time).toISOString().slice(0,10) !== date || (data.lastOn ?? '') >= date) return;
  // Unknown scores may occur after a free transfer or a custom-world edit.
  const n = data.scores[lang];
  const base = valid(n) ? bounded(n) : priorExperience(s,p,lang) ? 65 : 25;
  const support = p.adaptation?.support;
  const mentor = support?.mentorId && s.players[support.mentorId];
  const supported = !!support && !!mentor && mentor.clubId === p.clubId && support.clubId === p.clubId &&
    mentor.morale !== 'low' && (support.lastOn === date || Date.parse(date) - Date.parse(support.lastOn) === 86_400_000);
  data.scores[lang] = Math.min(100, Math.round((base + (supported ? 0.6 : 0.4)) * 10) / 10);
  data.lastOn = date;
}

/** Communication complements adaptation; never changes player attributes.
 * Maximum two percentage points of collective starting-XI coordination. */
export function communicationMatchFactor(players: readonly Player[], language: WorkingLanguage | undefined): number {
  if (!language || !players.length) return 1;
  return 1 - 0.02 * players.reduce((sum,p) => sum + (1 - communicationScore(p,language)/100),0) / players.length;
}
