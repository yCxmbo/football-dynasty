import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { advanceDay, newGame, seasonOver } from './game';
import { answer } from './media';
import { startStory, storyDay, type StoryId } from './stories';

const game = (seed = 51) => {
  const w = builtinWorld();
  const s = newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  // the conditions each story needs
  const mine = Object.values(s.players).filter((p) => p.clubId === s.userClubId);
  for (const p of mine) if (p.age >= 28) p.morale = 'low';
  const kid = mine.find((p) => p.age <= 20) ?? mine[0];
  kid.age = 19; kid.potential = 160;
  return s;
};
const later = (iso: string, n: number) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10);

describe('storylines', () => {
  for (const id of ['clique', 'outburst', 'takeover', 'breakthrough'] as StoryId[]) for (const opt of [0, 1, 2]) {
    it(`${id}: answering ${opt} every time reaches an ending`, () => {
      const s = game();
      let day = '2026-10-01';
      expect(startStory(s, id, day)).toBe(true);
      for (let i = 0; i < 6 && s.stories!.active; i++) {
        const st = s.stories!.active!;
        if (st.messageId) { const m = s.inbox.find((x) => x.id === st.messageId)!; expect(m.choice!.options).toHaveLength(3); s.today = day; answer(s, m.id, opt); }
        day = later(day, 22);
        storyDay(s, day, 10);
      }
      expect(s.stories!.active).toBeUndefined();
      expect(s.stories!.done[0].id).toBe(id);
      expect(s.stories!.done[0].outcome.length).toBeGreaterThan(5);
    });
  }

  it('one at a time; an unanswered question is settled after ten days', () => {
    const s = game();
    startStory(s, 'clique', '2026-10-01');
    expect(startStory(s, 'outburst', '2026-10-01')).toBe(false);
    storyDay(s, '2026-10-12', 10);
    const m = s.inbox.find((x) => x.choice?.kind === 'story')!;
    expect(m.choice!.answered).toBe(1);
  });

  it('a season brings a few storylines', () => {
    const s = game(52);
    for (let i = 0; i < 400 && !seasonOver(s); i++) advanceDay(s);
    const n = (s.stories?.done.length ?? 0) + (s.stories?.active ? 1 : 0);
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(6);
  }, 60000);
});
