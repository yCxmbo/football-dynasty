/* Your preferences for long sims and the inbox: which new messages stop a sim, and which kinds of message you don't
   want at all. Messages that need a decision or open a screen are never muted. */
import type { GameState, InboxMessage } from './types';

export type StopKind = 'bid' | 'decision' | 'injury' | 'deadline' | 'press' | 'window' | 'youth' | 'scouting';
export interface Prefs { stop: Record<StopKind, boolean>; mute: Partial<Record<InboxMessage['category'], boolean>>; /** Matches abroad: 'fast' (a quick model) or 'full' (minute by minute, like the rest). */ detail?: 'fast' | 'full' }
export const DEFAULT_PREFS: Prefs = { stop: { bid: true, decision: true, injury: true, deadline: true, press: false, window: false, youth: false, scouting: false }, mute: {} };
export const STOP_LABELS: Array<{ k: StopKind; label: string }> = [
  { k: 'bid', label: 'A bid for one of your players' },
  { k: 'decision', label: 'A question waiting for an answer (a player asks to leave, the press)' },
  { k: 'injury', label: 'An injury in your squad' },
  { k: 'deadline', label: 'Deadline day, to follow it live' },
  { k: 'press', label: 'A press conference' },
  { k: 'window', label: 'A transfer window opening or closing' },
  { k: 'youth', label: 'Youth intake news' },
  { k: 'scouting', label: 'Scouting reports' },
];
export const MUTABLE: Array<{ c: InboxMessage['category']; label: string }> = [
  { c: 'media', label: 'Media and football news' }, { c: 'match', label: 'Match reports and bans' }, { c: 'scouting', label: 'Scouting reports' },
  { c: 'training', label: 'Training updates' }, { c: 'finance', label: 'Finance notes' }, { c: 'youth', label: 'Youth news' }, { c: 'medical', label: 'Medical news' },
];

export const prefsOf = (s: GameState): Prefs => ({ stop: { ...DEFAULT_PREFS.stop, ...(s.prefs?.stop ?? {}) }, mute: { ...(s.prefs?.mute ?? {}) }, detail: s.prefs?.detail ?? 'fast' });
/** Which matches the quick model plays: computer-only games in other countries' leagues and cups, and in your own
    country's other divisions (unless every league is followed). Your league, your country's cups and continental
    football stay minute by minute; with two managers, both managers' leagues do. */
export function quickFor(s: GameState, comp: { id?: string; kind: string; country?: string }) {
  if (s.prefs?.detail === 'full') return false;
  if (comp.kind === 'continental' || comp.kind === 'friendly' || !comp.country) return false;
  if (comp.country !== s.clubs[s.userClubId]?.country) return true;
  if (comp.kind !== 'league' || !comp.id) return false;
  return comp.id !== s.clubs[s.userClubId]?.league && !(s.hotSeat?.humans ?? []).some((h) => s.clubs[h.clubId]?.league === comp.id);
}
export function setDetail(s: GameState, d: 'fast' | 'full') { s.prefs = { ...prefsOf(s), detail: d }; }

/** Whether a new message should be kept (not muted). Board messages and anything needing you always are. */
export function keepMessage(s: GameState, m: Pick<InboxMessage, 'category' | 'choice' | 'bidId' | 'link'>) {
  if (m.category === 'board' || m.choice || m.bidId || m.link) return true;
  return !s.prefs?.mute?.[m.category];
}

/** The reason this message stops a long sim, or undefined. */
export function stopReason(s: GameState, m: InboxMessage): string | undefined {
  const p = prefsOf(s).stop;
  if (p.bid && m.bidId) return 'a bid arrived';
  if (p.decision && m.choice && m.choice.answered === undefined) return 'a question needs an answer';
  if (p.injury && m.category === 'medical' && /injur|out \d|broken down|relapse|strain|ligament|knock/i.test(m.subject)) return 'an injury';
  if (p.deadline && m.link?.screen === 'deadline') return 'it\'s deadline day';
  if (p.press && m.link?.screen === 'press') return 'a press conference';
  if (p.window && m.category === 'transfers' && /window is open|window has closed|Deadline day/i.test(m.subject)) return 'transfer window news';
  if (p.youth && m.category === 'youth') return 'youth news';
  if (p.scouting && m.category === 'scouting') return 'a scouting report';
  return undefined;
}

export function setStop(s: GameState, k: StopKind, on: boolean) { s.prefs = { ...prefsOf(s), stop: { ...prefsOf(s).stop, [k]: on } }; }
export function setMute(s: GameState, c: InboxMessage['category'], on: boolean) { s.prefs = { ...prefsOf(s), mute: { ...prefsOf(s).mute, [c]: on } }; }
