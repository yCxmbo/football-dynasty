/* Storylines: events that run over a few weeks, one at a time, about three a season. Each step is a question in
   the inbox; the answer has consequences (morale, the board's trust, the supporters, a player's value or future)
   and decides what happens next. A question left unanswered for ten days is taken as the middle answer.
     clique        senior players meeting without you
     outburst      a star goes public about his role
     takeover      a consortium approaches the club
     breakthrough  a youngster turns heads
   Their randomness comes from the seed and the date, never the game's own sequence, so match results are unchanged. */
import { pName } from './namesakes';
import { career } from './career';
import { formatDate } from './fixtures';
import { squadOf } from './index';
import { createRng, type Rng } from './rng';
import type { GameState, Player } from './types';
import { maybeTakeover } from './vision';

export type StoryId = 'clique' | 'outburst' | 'takeover' | 'breakthrough';
export interface Story { id: StoryId; step: number; players: string[]; /** Message waiting for an answer. */ messageId?: string; asked?: string; /** Next step due on this date. */ next?: string; flag?: string }
export interface StoriesState { active?: Story; done: Array<{ id: StoryId; year: number; outcome: string; players: string[] }>; lastEnded?: string }
export const STORY_TITLE: Record<StoryId, string> = { clique: 'A dressing-room clique', outburst: 'A star goes public', takeover: 'A takeover bid', breakthrough: 'A breakthrough youngster' };

const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10);
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rngFor = (s: GameState, today: string, salt: string) => createRng((s.seed ^ hash(today + salt + s.userClubId)) >>> 0);
const firstTeam = (s: GameState) => squadOf(s, s.userClubId).filter((p) => p.squad === 'First team' && !p.loan);
const down = (p: Player) => { p.morale = p.morale === 'high' ? 'ok' : 'low'; };
const up = (p: Player) => { p.morale = p.morale === 'low' ? 'ok' : 'high'; };
const trust = (s: GameState, n: number) => { const c = career(s); c.trust = Math.max(0, Math.min(100, c.trust + n)); };
const fans = (s: GameState, n: number) => { if (s.fans) s.fans.mood = Math.max(0, Math.min(100, s.fans.mood + n)); };
const name = (s: GameState, id: string) => s.players[id]?.name ?? 'He';

function ask(s: GameState, st: Story, today: string, subject: string, body: string[], options: string[]) {
  const id = `m${s.nextId++}`;
  s.inbox.unshift({ id, date: formatDate(today), unread: true, category: 'media', from: 'Assistant manager', role: STORY_TITLE[st.id], subject, body, choice: { kind: 'story', question: `${st.id}:${st.step}`, options } });
  if (s.inbox.length > 80) s.inbox.length = 80;
  st.messageId = id; st.asked = today; delete st.next;
}
function tell(s: GameState, st: Story, today: string, subject: string, body: string[]) {
  s.inbox.unshift({ id: `m${s.nextId++}`, date: formatDate(today), unread: true, category: 'media', from: 'Assistant manager', role: STORY_TITLE[st.id], subject, body });
  if (s.inbox.length > 80) s.inbox.length = 80;
}
function finish(s: GameState, st: Story, today: string, outcome: string) {
  const ss = s.stories!;
  ss.done.unshift({ id: st.id, year: s.year, outcome, players: st.players });
  if (ss.done.length > 30) ss.done.length = 30;
  delete ss.active; ss.lastEnded = today;
}

/** Who a story could be about now (undefined: it can't start). */
function cast(s: GameState, id: StoryId, rng: Rng): string[] | undefined {
  const ft = firstTeam(s);
  if (id === 'clique') {
    const seniors = ft.filter((p) => p.age >= 28 && p.morale !== 'high').sort((a, b) => a.current.apps - b.current.apps);
    return seniors.length >= 3 ? seniors.slice(0, 3).map((p) => p.id) : undefined;
  }
  if (id === 'outburst') {
    const top = ft.slice().sort((a, b) => b.ability - a.ability).slice(0, 8).filter((p) => p.morale === 'low' || p.current.apps <= 2);
    return top.length ? [top[rng.int(0, top.length - 1)].id] : undefined;
  }
  if (id === 'breakthrough') {
    const kids = squadOf(s, s.userClubId).filter((p) => p.age <= 20 && !p.loan && p.potential >= 130).sort((a, b) => b.potential - a.potential);
    return kids.length ? [kids[0].id] : undefined;
  }
  if (s.stories?.done.some((d) => d.id === 'takeover' && d.year >= s.year - 2)) return undefined; // a takeover saga at most every three seasons
  return [];
}

/** Each day: maybe a new storyline, a follow-up that is due, or an unanswered question settled. */
export function storyDay(s: GameState, today: string, leagueWeek: number) {
  if (s.career?.sacked || !s.clubs[s.userClubId]?.league) return;
  const ss = (s.stories ??= { done: [] });
  const st = ss.active;
  if (st) {
    if (st.messageId && st.asked && days(st.asked, today) >= 10) {
      const m = s.inbox.find((x) => x.id === st.messageId);
      if (!m?.choice || m.choice.answered === undefined) { if (m?.choice) m.choice.answered = 1; storyAnswer(s, 1, today, true); }
      return;
    }
    if (st.next && today >= st.next) step(s, st, today);
    return;
  }
  if (leagueWeek < 3 || (ss.lastEnded && days(ss.lastEnded, today) < 30)) return;
  const rng = rngFor(s, today, 'story');
  if (!rng.chance(0.03)) return;
  const order: StoryId[] = ['clique', 'outburst', 'takeover', 'breakthrough'];
  const recent = new Set(ss.done.filter((d) => d.year === s.year).map((d) => d.id));
  const choices = order.filter((id) => !recent.has(id)).map((id) => ({ id, who: cast(s, id, rng) })).filter((x) => x.who);
  if (!choices.length) return;
  const pick = choices[rng.int(0, choices.length - 1)];
  ss.active = { id: pick.id, step: 1, players: pick.who! };
  step(s, ss.active, today);
}
/** Starts a particular storyline now, if it can (for tests and the editor). */
export function startStory(s: GameState, id: StoryId, today: string): boolean {
  const ss = (s.stories ??= { done: [] });
  if (ss.active) return false;
  const who = cast(s, id, rngFor(s, today, 'cast'));
  if (!who) return false;
  ss.active = { id, step: 1, players: who };
  step(s, ss.active, today);
  return true;
}

/** Posts the current step's question (or its ending). */
function step(s: GameState, st: Story, today: string) {
  const [a, b, c] = st.players.map((id) => name(s, id));
  if (st.id === 'clique') {
    if (st.step === 1) ask(s, st, today, 'Senior players are meeting without you', [`${a}, ${b} and ${c} have been meeting away from the training ground. Younger players say the mood is changing.`, 'How do you handle it?'], ['Call a squad meeting', 'Speak to the ringleader alone', 'Let it run its course']);
    else ask(s, st, today, 'The clique: what next?', [st.flag === 'worse' ? `The group around ${a} has grown louder. Some of the youngsters are picking sides.` : `Things are calmer, but ${a} still leads a group of his own.`, 'One more decision.'], ['Make him part of your leadership group', 'Leave him out for a match', 'Put him on the transfer list']);
  } else if (st.id === 'outburst') {
    if (st.step === 1) ask(s, st, today, `${a} goes public`, [`${a} has told a newspaper he deserves a bigger role. The story is everywhere.`, 'How do you respond?'], ['Fine him', 'Talk to him privately', 'Back him in public']);
    else ask(s, st, today, `${a}'s agent calls`, [`${a}'s agent says his client wants to leave if nothing changes.`, 'What do you tell him?'], ['Put him on the transfer list', 'Promise him more games', 'He stays and fights for his place']);
  } else if (st.id === 'takeover') {
    if (st.step === 1) ask(s, st, today, 'A consortium wants to buy the club', ['An investment consortium has approached the owners. The board would like to know where you stand.', 'The supporters are split.'], ['Back the takeover', 'Stay neutral', 'Speak against it']);
    else {
      const rng = rngFor(s, today, 'takeover');
      const chance = st.flag === 'back' ? 0.75 : st.flag === 'against' ? 0.25 : 0.5;
      if (rng.chance(chance)) {
        const lines = maybeTakeover(s, rng, rng.chance(0.65) ? 'ambitious' : 'cost') ?? [];
        tell(s, st, today, 'The takeover goes through', [...lines, 'See the new club vision on the Career screen.']);
        if (st.flag === 'back') trust(s, 4); else if (st.flag === 'against') trust(s, -6);
        finish(s, st, today, 'The club changed hands');
      } else {
        tell(s, st, today, 'The takeover bid collapses', ['The consortium has walked away. The owners stay.', st.flag === 'against' ? 'The board remembers you stood by them.' : st.flag === 'back' ? 'The board noticed you backed the bid.' : 'Nothing changes.']);
        if (st.flag === 'against') trust(s, 5); else if (st.flag === 'back') trust(s, -5);
        finish(s, st, today, 'The bid collapsed');
      }
    }
  } else if (st.id === 'breakthrough') {
    if (st.step === 1) ask(s, st, today, `${a} is turning heads`, [`${a} has been outstanding in training and the press have noticed.`, 'What do you do with him?'], ['Promote him to the first team', 'Keep him with the youth side', 'Talk him up to the press']);
    else ask(s, st, today, `A bigger club asks about ${a}`, [`A bigger club has asked whether ${a} is available.`, 'Your answer?'], ['Rule out a sale', 'Name a price', 'Offer him a new contract']);
  }
}

/** Answers the waiting question (called from media.ts answer()). Returns the outcome line. */
export function storyAnswer(s: GameState, option: number, today: string, auto = false): string {
  const st = s.stories?.active;
  if (!st) return '';
  const ps = st.players.map((id) => s.players[id]).filter(Boolean);
  const [p] = ps;
  const ft = firstTeam(s);
  const rng = rngFor(s, today, `answer${st.step}`);
  let out = '';
  delete st.messageId; delete st.asked;
  const then = (n: number) => { st.step++; st.next = addDays(today, n); };
  if (st.id === 'clique') {
    if (st.step === 1) {
      if (option === 0) { ps.forEach(up); for (const q of ft) if (q.morale === 'low' && rng.chance(0.4)) up(q); out = 'The air is cleared. The group listens, for now.'; st.flag = 'calm'; }
      else if (option === 1) { if (p && rng.chance(0.6)) { up(p); out = `${pName(p)} hears you out. The others follow his lead.`; st.flag = 'calm'; } else { if (p) down(p); out = 'The talk goes badly; word gets round.'; st.flag = 'worse'; } }
      else { ps.forEach(down); for (const q of ft) if (q.age <= 23 && rng.chance(0.3)) down(q); out = 'Left alone, the group grows.'; st.flag = 'worse'; }
      then(14);
    } else {
      if (option === 0) { if (p) { p.morale = 'high'; } ps.slice(1).forEach(up); trust(s, 1); out = 'Given responsibility, he settles. The squad pulls together.'; }
      else if (option === 1) { if (p) p.morale = 'low'; for (const q of ps.slice(1)) if (rng.chance(0.5)) down(q); trust(s, 2); out = 'A firm message. The group breaks up, but not quietly.'; }
      else { if (p && !s.transferListed.includes(p.id)) s.transferListed.push(p.id); ps.slice(1).forEach(up); out = 'He is on his way out. The others fall into line.'; }
      finish(s, st, today, out);
    }
  } else if (st.id === 'outburst') {
    if (st.step === 1) {
      if (option === 0) { if (p) down(p); trust(s, 2); fans(s, -2); out = 'Discipline first. He is not happy about it.'; }
      else if (option === 1) { if (p) { if (rng.chance(0.6)) { p.morale = 'ok'; out = 'A frank talk. He calms down.'; } else { down(p); out = 'The talk goes nowhere.'; } } }
      else { if (p) p.morale = 'high'; for (const q of ft) if (q !== p && rng.chance(0.15)) down(q); fans(s, 2); out = 'He is delighted. Some team-mates wonder why he gets special treatment.'; }
      if (p && p.morale === 'low') then(10); else finish(s, st, today, out);
    } else {
      if (option === 0) { if (p && !s.transferListed.includes(p.id)) s.transferListed.push(p.id); if (p) p.morale = 'ok'; out = 'He will be sold. The saga is over.'; }
      else if (option === 1) { if (p) { p.morale = 'ok'; (s.promises ??= []).push({ playerId: p.id, apps: p.current.apps, byWeek: (s.calendar[Math.min(s.matchday, s.calendar.length) - 1]?.week ?? 0) + 6 }); } out = 'He accepts, and expects three games in the next six weeks.'; }
      else { if (p) p.morale = 'low'; trust(s, 1); out = 'He stays, unhappy. It may come up again.'; }
      finish(s, st, today, out);
    }
  } else if (st.id === 'takeover') {
    st.flag = option === 0 ? 'back' : option === 2 ? 'against' : 'neutral';
    if (option === 0) fans(s, -2); else if (option === 2) fans(s, 3);
    out = option === 0 ? 'Your support is noted. A decision is expected in a fortnight.' : option === 2 ? 'The supporters like your loyalty. A decision is expected in a fortnight.' : 'You keep out of it. A decision is expected in a fortnight.';
    then(14);
  } else if (st.id === 'breakthrough') {
    if (st.step === 1) {
      if (option === 0) { if (p) { p.squad = 'First team'; p.morale = 'high'; } out = 'He joins the first team, thrilled.'; }
      else if (option === 1) { if (p) p.ability = Math.min(p.potential, p.ability + 2); out = 'Out of the spotlight, he keeps improving.'; }
      else { if (p) { p.value = Math.round(p.value * 1.3); p.morale = 'high'; } out = 'His value rises, and so does the interest.'; }
      if (option === 1 && !auto) finish(s, st, today, out); else then(21);
    } else {
      if (option === 0) { if (p) up(p); fans(s, 2); out = 'Not for sale. The supporters love it.'; }
      else if (option === 1) { if (p && !s.transferListed.includes(p.id)) s.transferListed.push(p.id); out = 'He is on the market, at the right price.'; }
      else { if (p) { p.contractEnd = Math.max(p.contractEnd, s.year + 4); p.wage = Math.round(p.wage * 1.5); p.morale = 'high'; } out = 'A new long contract, and a happy player.'; }
      finish(s, st, today, out);
    }
  }
  return out;
}
