import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame, squadOf } from './game';
import { pickLineup } from './match';
import { quickResult } from './quickmatch';
import { createRng } from './rng';
import { effectOf } from './weather';

const makeGame = () => {
  const world = builtinWorld();
  return newGame({
    seed: 42,
    userClubId: world.clubs.find((club) => club.league === 'eng1')!.id,
    managerName: 'Test',
    currency: 'EUR',
    world,
    source: 'builtin',
  });
};

const makeSide = (state: ReturnType<typeof makeGame>, clubId: string, boost = 1) => {
  const squad = squadOf(state, clubId);
  const xi = pickLineup(squad, '4-3-3').map((id) => state.players[id]);
  return {
    id: clubId,
    xi,
    bench: squad.filter((player) => !xi.includes(player) && player.squad === 'First team').slice(0, 9),
    formation: '4-3-3' as const,
    boost,
  };
};

describe('quick match simulation realism', () => {
  it('produces reproducible results for the same seed and teams', () => {
    const state = makeGame();
    const clubs = Object.values(state.clubs).filter((club) => club.league).slice(0, 2);
    const home = makeSide(state, clubs[0].id);
    const away = makeSide(state, clubs[1].id);
    const options = { weather: effectOf(undefined) };

    const first = quickResult(createRng(9182), home, away, options);
    const second = quickResult(createRng(9182), home, away, options);

    expect(second).toEqual(first);
  });

  it('gives a stronger team a higher expected goal output over a large sample', () => {
    const state = makeGame();
    const clubs = Object.values(state.clubs).filter((club) => club.league).slice(0, 2);
    const ordinary = makeSide(state, clubs[0].id, 1);
    const stronger = makeSide(state, clubs[0].id, 1.2);
    const opposition = makeSide(state, clubs[1].id, 1);
    let ordinaryGoals = 0;
    let strongerGoals = 0;

    for (let seed = 1; seed <= 300; seed++) {
      ordinaryGoals += quickResult(createRng(seed), ordinary, opposition, { weather: effectOf(undefined) }).result.score[0];
      strongerGoals += quickResult(createRng(seed), stronger, opposition, { weather: effectOf(undefined) }).result.score[0];
    }

    expect(strongerGoals).toBeGreaterThan(ordinaryGoals);
  });

  it('rewards a high-finishing striker with a larger share of his side’s goals', () => {
    const state = makeGame();
    const clubs = Object.values(state.clubs).filter((club) => club.league).slice(0, 2);
    const ordinary = makeSide(state, clubs[0].id);
    const opposition = makeSide(state, clubs[1].id);
    const striker = ordinary.xi.find((player) => player.pos === 'ST');
    expect(striker).toBeTruthy();
    const highFinishing = {
      ...ordinary,
      xi: ordinary.xi.map((player) => player.id === striker!.id
        ? { ...player, attributes: { ...player.attributes, Finishing: 20 } }
        : player),
    };
    const lowFinishing = {
      ...ordinary,
      xi: ordinary.xi.map((player) => player.id === striker!.id
        ? { ...player, attributes: { ...player.attributes, Finishing: 1 } }
        : player),
    };
    let highGoals = 0;
    let lowGoals = 0;

    for (let seed = 1; seed <= 500; seed++) {
      const high = quickResult(createRng(seed), highFinishing, opposition, { weather: effectOf(undefined) }).result;
      const low = quickResult(createRng(seed), lowFinishing, opposition, { weather: effectOf(undefined) }).result;
      highGoals += high.ratings.home.find((rating) => rating.playerId === striker!.id)?.goals ?? 0;
      lowGoals += low.ratings.home.find((rating) => rating.playerId === striker!.id)?.goals ?? 0;
    }

    expect(highGoals).toBeGreaterThan(lowGoals);
  });
});
