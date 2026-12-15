import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { promotionsAndRelegations, leaguesOf, clubsInLeague, leagueTableOf } from './competitions';
import { planCountryRollover, applyCountrySportingOutcomes } from './country-rollover';
import { prepareAtomicDomesticRollover } from './atomic-domestic-rollover';
import type { GameState } from './types';

describe('country sporting rollover', () => {
  it('partitions shared sporting outcomes by country without changing membership', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = JSON.stringify(s.clubs);
    const global = promotionsAndRelegations(s);
    const parts = s.world.countries.map(c => promotionsAndRelegations(s, c.id));
    expect(Object.assign({}, ...parts.map(p => p.champions))).toEqual(global.champions);
    expect(Object.assign({}, ...parts.map(p => p.moves))).toEqual(global.moves);
    const england = promotionsAndRelegations(s, 'eng');
    const leagueIds = new Set(leaguesOf(s, 'eng').map(l => l.id));
    expect(Object.keys(england.champions).length).toBeGreaterThan(0);
    expect(Object.keys(england.champions).every(id => leagueIds.has(id))).toBe(true);
    expect(Object.values(england.moves).every(m => leagueIds.has(m.to))).toBe(true);
    expect(JSON.stringify(s.clubs)).toBe(before);
  });
  it('does not prepare outcomes for unfinished or unknown pyramids', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    expect(planCountryRollover(s, 'eng')).toBeUndefined();
    expect(planCountryRollover(s, 'unknown')).toBeUndefined();
    expect(applyCountrySportingOutcomes(s, 'eng')).toBe(false);
  });
  it('requires matching domestic years across tiers and all associated playoffs', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const leagues = leaguesOf(s, 'eng');
    expect(leagues.length).toBeGreaterThan(1);
    const ids = new Set(leagues.map(l => l.id));
    const result = { score: [0, 0] } as NonNullable<GameState['fixtures'][number]['result']>;
    // Populate every scheduled league round, including any not yet drawn.
    for (const slot of s.calendar) for (const entry of slot.entries) {
      if (!ids.has(entry.comp)) continue;
      const fixtures = s.fixtures.filter(f => f.comp === entry.comp && f.matchday === slot.index);
      if (!fixtures.length) {
        const clubs = Object.values(s.clubs).filter(c => c.league === entry.comp);
        s.fixtures.push({ id: 'test-' + entry.comp + '-' + slot.index, comp: entry.comp, round: entry.round, date: slot.date, matchday: slot.index, homeId: clubs[0].id, awayId: clubs[1].id, result });
      } else for (const f of fixtures) f.result = result;
    }
    for (const c of Object.values(s.comps)) if (c.leagueId && ids.has(c.leagueId) && (c.kind === 'title' || c.kind === 'playoff')) {
      const winner = Object.values(s.clubs).find(club => club.league === c.leagueId)!.id;
      s.cups[c.id] = { round: 0, alive: [], exits: {}, winner };
      for (const f of s.fixtures.filter(f => f.comp === c.id)) f.result = result;
    }
    expect(planCountryRollover(s, 'eng')?.year).toBe(s.year);
    s.independentDomesticSeasons = { [leagues[0].id]: { year: s.year + 1 } };
    expect(planCountryRollover(s, 'eng')).toBeUndefined();
    delete s.independentDomesticSeasons;
    const plan = planCountryRollover(s, 'eng')!;
    // The completed sporting results alone are insufficient until the
    // simulation has passed the final scoped calendar slot.
    const beforeRejected = JSON.stringify(s);
    expect(prepareAtomicDomesticRollover(s, 'eng')).toBeUndefined();
    expect(JSON.stringify(s)).toBe(beforeRejected);
    const completed = structuredClone(s);
    completed.matchday = completed.calendar.length + 1;
    delete completed.today;
    const original = JSON.stringify(completed);
    const rolled = prepareAtomicDomesticRollover(completed, 'eng');
    expect(rolled).toBeDefined();
    expect(JSON.stringify(completed)).toBe(original);
    expect(rolled!.domesticCompetitionArchive?.eng?.[s.year]).toBeDefined();
    for (const l of leagues) {
      expect(rolled!.independentDomesticSeasons?.[l.id]?.year).toBe(s.year + 1);
      expect(rolled!.fixtures.filter(f => f.comp === l.id).every(f => !f.result)).toBe(true);
    }
    expect(prepareAtomicDomesticRollover(rolled!, 'eng')).toBeUndefined();
    const financial = prepareAtomicDomesticRollover(completed, 'eng', { settleFinances: true });
    expect(financial).toBeDefined();
    expect(JSON.stringify(completed)).toBe(original);
    const books = financial!.independentFinancialArchive?.[completed.userClubId]?.[completed.year];
    expect(books?.ledger?.income.prize).toBeGreaterThan(completed.ledger.income.prize);
    expect(financial!.lastLedger).toEqual(books?.ledger);
    expect(financial!.ledger.income.prize).toBe(0);
    expect(financial!.ledger.balanceHistory).toEqual([financial!.clubs[completed.userClubId].balance]);
    expect(financial!.installments).toEqual(completed.installments);
    expect(books?.balance).toBe(financial!.clubs[completed.userClubId].balance);
    expect(financial!.clubs[completed.userClubId].wageBudget).toBeGreaterThan(0);
    for (const club of Object.values(completed.clubs).filter(c => c.country !== 'eng')) {
      expect(financial!.clubs[club.id]).toEqual(club);
    }
    expect(prepareAtomicDomesticRollover(financial!, 'eng', { settleFinances: true })).toBeUndefined();

    // Settlement runs before the domestic ledger advances and is scoped to England.
    const settlement = structuredClone(completed);
    const expiring = Object.values(settlement.players).find(p => p.clubId === settlement.userClubId && !p.loan && !p.preContract)!;
    expiring.contractType = 'full-time';
    expiring.contractEnd = settlement.year;
    const foreign = Object.values(settlement.players).find(p => settlement.clubs[p.clubId]?.country !== 'eng' && settlement.clubs[p.clubId] && !p.loan)!;
    foreign.contractEnd = settlement.year;
    const foreignClub = foreign.clubId;
    const snapshot = JSON.stringify(settlement);
    const settled = prepareAtomicDomesticRollover(settlement, 'eng', { settleContracts: true });
    expect(settled).toBeDefined();
    expect(JSON.stringify(settlement)).toBe(snapshot);
    expect(settled!.players[expiring.id].clubId).not.toBe(settlement.userClubId);
    expect(settled!.players[foreign.id].clubId).toBe(foreignClub);
    expect(settled!.players[foreign.id].contractEnd).toBe(settlement.year);
    expect(prepareAtomicDomesticRollover(settled!, 'eng', { settleContracts: true })).toBeUndefined();

    // Opt-in cup rollover rejects unfinished cups without touching the save.
    expect(prepareAtomicDomesticRollover(completed, 'eng', { includeCups: true })).toBeUndefined();
    expect(JSON.stringify(completed)).toBe(original);
    const cupScope = Object.values(completed.comps).filter(c => c.country === 'eng' && (c.kind === 'cup' || c.kind === 'super'));
    for (const c of cupScope) {
      const matches = completed.fixtures.filter(f => f.comp === c.id);
      const slot = completed.calendar.find(slot => slot.entries.some(e => e.comp === c.id && e.round === 'Final'))!;
      const clubs = Object.values(completed.clubs).filter(club => club.country === 'eng' && club.league);
      const final = matches.find(f => f.round === 'Final') ?? { id: 'test-final-' + c.id, comp: c.id, round: 'Final', date: slot.date, matchday: slot.index, homeId: clubs[0].id, awayId: clubs[1].id };
      const cupResult = { score: [2, 1] } as NonNullable<GameState['fixtures'][number]['result']>;
      for (const f of matches) f.result = cupResult;
      if (!matches.includes(final)) completed.fixtures.push({ ...final, result: cupResult });
      completed.cups[c.id] = { round: 0, alive: [final.homeId], exits: {}, winner: final.homeId, runnerUp: final.awayId };
    }
    const beforeCups = JSON.stringify(completed);
    const withCups = prepareAtomicDomesticRollover(completed, 'eng', { includeCups: true });
    expect(withCups).toBeDefined();
    expect(JSON.stringify(completed)).toBe(beforeCups);
    for (const c of cupScope) {
      expect(withCups!.domesticCupArchive?.[c.id]?.[s.year]?.state.winner).toBe(completed.cups[c.id].winner);
      const fresh = withCups!.fixtures.filter(f => f.comp === c.id);
      expect(fresh.length).toBeGreaterThan(0);
      expect(fresh.every(f => !f.result && f.date > completed.calendar[completed.calendar.length - 1].date)).toBe(true);
    }
    expect(withCups!.qualified['sc-eng']).toHaveLength(2);
    expect(new Set(withCups!.qualified['sc-eng']).size).toBe(2);
    expect(withCups!.fixtures.filter(f => f.comp === 'sc-eng').map(f => [f.homeId, f.awayId])).toEqual([withCups!.qualified['sc-eng']]);
    const unaffected = completed.fixtures.filter(f => completed.comps[f.comp]?.country !== 'eng');
    expect(withCups!.fixtures.filter(f => withCups!.comps[f.comp]?.country !== 'eng').map(({ matchday, ...f }) => f)).toEqual(unaffected.map(({ matchday, ...f }) => f));

    const sizes = leagues.map(l => clubsInLeague(s, l.id).length);
    const before = Object.fromEntries(Object.values(s.clubs).map(c => [c.id, c.league]));
    const standings = Object.fromEntries(leagues.map(l => [l.id, leagueTableOf(s, l.id).map(r => r.clubId)]));
    expect(applyCountrySportingOutcomes(s, 'eng')).toBe(true);
    const archive = s.domesticCompetitionArchive?.eng?.[s.year];
    expect(archive).toBeDefined();
    expect(archive!.champions).toEqual(plan.outcomes.champions);
    expect(archive!.moves).toEqual(plan.outcomes.moves);
    for (const l of leagues) expect(archive!.standings[l.id].map(r => r.clubId)).toEqual(standings[l.id]);
    expect(archive!.matches.length).toBeGreaterThan(0);
    const archived = JSON.stringify(archive);
    const match = s.fixtures.find(f => f.id === archive!.matches[0].id)!;
    match.result = { ...match.result!, score: [9, 9] };
    expect(JSON.stringify(archive)).toBe(archived);
    expect(leagues.map(l => clubsInLeague(s, l.id).length)).toEqual(sizes);
    expect(s.countrySportingOutcomes?.eng).toEqual({ year: s.year, ...plan.outcomes });
    for (const club of Object.values(s.clubs)) {
      expect(club.league).toBe(plan.outcomes.moves[club.id]?.to ?? before[club.id]);
    }
    expect(applyCountrySportingOutcomes(s, 'eng')).toBe(false);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(applyCountrySportingOutcomes(loaded, 'eng')).toBe(false);
    expect(JSON.stringify(loaded.domesticCompetitionArchive?.eng?.[s.year])).toBe(archived);
  });
});
