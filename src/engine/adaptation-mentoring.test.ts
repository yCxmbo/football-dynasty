import { describe, expect, it } from 'vitest';
import { progressAdaptationMentoring } from './adaptation-mentoring';
import { settlingDaysRemaining, settlingLoad } from './player-adaptation';
import type { Player } from './types';

const veteran = (id: string, leadership: number, clubId = 'a') => ({
  id, clubId, age: 29, squad: 'First team', morale: 'ok', attributes: { Leadership: leadership },
} as unknown as Player);
const newcomer = (id: string, clubId = 'a') => ({
  id, clubId, age: 23, squad: 'First team', morale: 'ok', attributes: { Leadership: 10 },
  adaptation: { country: 'eng', joinedOn: '2026-07-01', settlesOn: '2026-09-14' },
} as unknown as Player);

describe('international newcomer mentoring', () => {
  it('earns half a day of progress per day and is retry safe', () => {
    const p = newcomer('p'), m = veteran('m', 16);
    progressAdaptationMentoring([p,m], '2026-07-01');
    expect(p.adaptation?.support?.bonusDays).toBe(0.5);
    expect(p.adaptation?.support?.mentorId).toBe('m');
    progressAdaptationMentoring([p,m], '2026-07-01');
    progressAdaptationMentoring([p,m], '2026-07-02');
    expect(p.adaptation?.support?.bonusDays).toBe(1);
    expect(settlingDaysRemaining(p, '2026-07-02')).toBe(73);
    expect(settlingLoad(p,'2026-06-30')).toBe(0);
  });

  it('gives an eligible explicit mentor priority and limits a veteran to one newcomer', () => {
    const a = newcomer('a'), b = newcomer('b'), m = veteran('m', 17);
    progressAdaptationMentoring([a,b,m], '2026-07-01', [{ mentor: 'm', pupil: 'b', since: 2026 }]);
    expect(b.adaptation?.support?.mentorId).toBe('m');
    expect(a.adaptation?.support?.mentorId).toBeUndefined();
  });

  it('does not use unhappy or different-club veterans and preserves earned progress when a mentor leaves', () => {
    const p = newcomer('p'), m = veteran('m', 18), n = veteran('n', 19, 'b');
    progressAdaptationMentoring([p,m,n], '2026-07-01');
    m.morale = 'low';
    progressAdaptationMentoring([p,m,n], '2026-07-02');
    expect(p.adaptation?.support?.mentorId).toBeUndefined();
    expect(p.adaptation?.support?.bonusDays).toBe(0.5);
    expect(p.adaptation?.support?.clubId).toBe('a');
  });

  it('completes earlier without modifying the original end date or ability', () => {
    const p = newcomer('p'), m = veteran('m', 18);
    p.ability = 130;
    for(let i=0;i<=50;i++) {
      const date = new Date(Date.UTC(2026,6,1+i)).toISOString().slice(0,10);
      progressAdaptationMentoring([p,m], date);
    }
    expect(settlingLoad(p,'2026-08-20')).toBe(0);
    expect(settlingDaysRemaining(p,'2026-08-20')).toBe(0);
    expect(p.adaptation?.settlesOn).toBe('2026-09-14');
    expect(p.ability).toBe(130);
  });
});
