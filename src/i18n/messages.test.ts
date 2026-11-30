import { beforeAll, describe, expect, it } from 'vitest';
import { builtinWorld } from '../engine/builtin';
import { newGame, playMatchday } from '../engine/game';
import { squadOf } from '../engine/index';
import { createLive, runToEnd } from '../engine/live';
import { pickLineup } from '../engine/match';
import { loadLang, ordinalFor, setLang, trDate, trMsg } from '.';

describe('generated messages in Spanish, Portuguese, French and German', () => {
  beforeAll(async () => { for (const l of ['es', 'pt', 'fr', 'de'] as const) await loadLang(l); });

  it('fills a template’s blanks, translating the ones that are known text too', () => {
    setLang('es');
    expect(trMsg('Premier Division, Matchday 4: Ashford United beat Carrow City 2–1.')).toBe('Premier Division, Jornada 4: Ashford United ganó a Carrow City por 2–1.');
    expect(trMsg('Tom Holmes: sprained ankle, out 3 matches')).toBe('Tom Holmes: esguince de tobillo, baja 3 partidos');
    expect(trMsg('Frustration after 0–0 (4–5 on penalties) defeat at Old Castle')).toBe('Frustración tras la derrota por 0–0 (4–5 en los penaltis) en el campo de Old Castle');
    expect(trDate('Wed 20 Aug')).toBe('mié 20 ago');
    // ordinals, "the" before a name, and lists
    expect(ordinalFor(3)).toBe('3.º');
    expect(trMsg('They are 3rd in the Championship after 32 matches.')).toBe('Van 3.º en Championship tras 32 partidos.');
    expect(trMsg("Luis Sosa's unhappiness is spreading in the dressing room: Nils Pedersen and Iván Serrano are affected.")).toBe('El descontento de Luis Sosa se extiende en el vestuario: Nils Pedersen y Iván Serrano están afectados.');
    setLang('pt');
    expect(trMsg('Bid for Lewis Morris: 28M')).toBe('Proposta por Lewis Morris: 28M');
    expect(ordinalFor(2)).toBe('2º');
    setLang('fr');
    expect(ordinalFor(1)).toBe('1er');
    expect(trMsg('Bid for Lewis Morris: 28M')).toBe('Offre pour Lewis Morris : 28 M');
    expect(trMsg("Luis Sosa's unhappiness is spreading in the dressing room: Nils Pedersen and Iván Serrano are affected.")).toBe('Le mécontentement de Luis Sosa gagne le vestiaire : Nils Pedersen et Iván Serrano sont touchés.');
    setLang('de');
    expect(ordinalFor(3)).toBe('3.');
    expect(trMsg('Tom Holmes: sprained ankle, out 3 matches')).toBe('Tom Holmes: verstauchter Knöchel, fällt 3 Spiele aus');
    expect(trDate('Wed 20 Aug')).toBe('Mi 20 Aug');
    // unknown text, names and English stay as they are
    expect(trMsg('Ashford United')).toBe('Ashford United');
    setLang('en');
    expect(trMsg('Bid for Lewis Morris: 28M')).toBe('Bid for Lewis Morris: 28M');
  });

  it('almost every inbox line and commentary line from a few weeks of play is translated', () => {
    const w = builtinWorld();
    const s = newGame({ seed: 5, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
    for (let g = 0; g < 8; g++) playMatchday(s);
    const lines = s.inbox.flatMap((m) => [m.subject, ...m.body]);
    const clubs = Object.values(s.clubs).filter((c) => c.league === 'eng1');
    const side = (id: string) => { const sq = squadOf(s, id); const xi = pickLineup(sq, '4-3-3').map((x) => s.players[x]); return { xi, bench: sq.filter((p) => !xi.includes(p)).slice(0, 7), formation: '4-3-3' as const, name: s.clubs[id].name, user: true }; };
    for (let i = 0; i < 4; i++) { const lm = createLive(50 + i, side(clubs[i].id), side(clubs[10 + i].id), 'Ground'); runToEnd(lm); lines.push(...lm.events.map((e) => e.text).filter(Boolean)); }
    for (const lang of ['es', 'pt', 'fr', 'de'] as const) {
      setLang(lang);
      const missed = lines.filter((l) => trMsg(l) === l);
      expect(missed.length / lines.length, missed.slice(0, 5).join(' | ')).toBeLessThan(0.02);
    }
    setLang('en');
  }, 60000);
});
