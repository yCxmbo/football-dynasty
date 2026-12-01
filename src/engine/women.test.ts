import { describe, expect, it } from 'vitest';
import { womensWorld } from './builtin';
import { newGame, playMatchday, startNewSeason, totalMatchdays } from './game';
import { FEMALE_FIRST, femaleSurname } from './namepools';
import { managers } from './managers';
import { gendered, setWomen, tr, trMsg } from '../i18n';

const women = new Set(Object.values(FEMALE_FIRST).flat());
const firstOf = (name: string) => name.split(' ')[0];

describe("the women's game", () => {
  it('builds a women\'s world: women\'s competitions, and women as players, staff and coaches, from the start and in later seasons', () => {
    const w = womensWorld();
    expect(w.women).toBe(true);
    expect(w.leagues.every((l) => l.name.startsWith("Women's"))).toBe(true);
    const club = w.clubs.find((c) => c.league)!;
    expect(club.name.endsWith(' Women')).toBe(true);
    const s = newGame({ seed: 2, userClubId: club.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
    expect(s.world.women).toBe(true);
    const ps = Object.values(s.players);
    expect(ps.every((p) => women.has(firstOf(p.name)))).toBe(true);
    expect(Object.values(s.staff ?? {}).every((m) => women.has(firstOf(m!.name)))).toBe(true);
    expect(Object.values(managers(s).all).every((m) => women.has(firstOf(m.name)))).toBe(true);
    const W = totalMatchdays(s);
    for (let i = 0; i < W; i++) playMatchday(s);
    startNewSeason(s);
    const youth = Object.values(s.players).filter((p) => p.age <= 16);
    expect(youth.length).toBeGreaterThan(0);
    expect(youth.every((p) => women.has(firstOf(p.name)))).toBe(true);
  }, 120000);
  it('women\'s surnames where the language changes them', () => {
    expect(femaleSurname('Lewandowski', 'pl')).toBe('Lewandowska');
    expect(femaleSurname('Novák', 'cz')).toBe('Nováková');
    expect(femaleSurname('Černý', 'cz')).toBe('Černá');
    expect(femaleSurname('Ivanov', 'ru')).toBe('Ivanova');
    expect(femaleSurname('Papadopoulos', 'gr')).toBe('Papadopoulou');
    expect(femaleSurname('Smith', 'en')).toBe('Smith');
  });
  it('the text says she and her, and names the women\'s tournaments', () => {
    setWomen(true);
    try {
      expect(tr("In the last year of his contract and wants to move on: he won't renew.")).toBe("In the last year of her contract and wants to move on: she won't renew.");
      expect(trMsg('He is the son of Ana Silva. The FIFA World Cup 2030 is coming.')).toBe("She is the daughter of Ana Silva. The FIFA Women's World Cup 2030 is coming.");
      expect(gendered('UEFA Europa League and UEFA Euro 2029')).toBe("UEFA Europa League and UEFA Women's Euro 2029");
      expect(gendered('This history')).toBe('This history');
      // accented words count as words too
      expect(gendered('UEFA Euro')).toBe("UEFA Women's Euro");
    } finally { setWomen(false); }
    expect(tr("he won't renew")).toBe("he won't renew");
  });
});
