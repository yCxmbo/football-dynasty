import { describe, expect, it } from 'vitest';
import { isShotChance, PITCH_L, PITCH_W, PitchSim, seeded, type SimTeam } from './pitchsim';

const team = (p: string, formation: SimTeam['formation'] = '4-3-3'): SimTeam => ({ ids: Array.from({ length: 11 }, (_, i) => `${p}${i}`), formation });
const inGoal = (s: PitchSim) => (s.ball.x <= 0.6 || s.ball.x >= PITCH_L - 0.6) && Math.abs(s.ball.y - PITCH_W / 2) < 3.66;

function fresh(seed: number, share = 0.5) {
  const s = new PitchSim(seeded(seed));
  s.sync(team('h'), team('a', '4-4-2'), share);
  s.kickoff('home');
  return s;
}

describe('pitch picture', () => {
  it('keeps everyone on the pitch and moving, and the ball changes hands in open play', () => {
    for (const seed of [1, 2, 3]) {
      const s = fresh(seed);
      const owners = { home: 0, away: 0 };
      const start = new Map([...s.players.values()].map((p) => [p.id, { x: p.x, y: p.y }]));
      let off = 0, scored = 0, shots = 0;
      for (let i = 0; i < 60 * 90; i++) {
        s.step(1 / 60);
        for (const p of s.players.values()) if (!(p.x >= 0 && p.x <= PITCH_L && p.y >= 0 && p.y <= PITCH_W)) off++;
        owners[s.inPossession]++;
        // open play never scores and never shoots: only the engine does
        if (inGoal(s)) scored++;
        if (s.flash) shots++;
      }
      expect({ off, scored, shots }).toEqual({ off: 0, scored: 0, shots: 0 });
      expect(owners.home).toBeGreaterThan(600);
      expect(owners.away).toBeGreaterThan(600);
      const moved = [...s.players.values()].filter((p) => Math.hypot(p.x - start.get(p.id)!.x, p.y - start.get(p.id)!.y) > 3).length;
      expect(moved).toBeGreaterThan(15);
    }
  });

  it('possession follows the engine share', () => {
    const count = (share: number) => {
      let home = 0;
      for (const seed of [4, 5, 6]) { const s = fresh(seed, share); for (let i = 0; i < 60 * 120; i++) { s.step(1 / 60); if (s.inPossession === 'home') home++; } }
      return home;
    };
    expect(count(0.7)).toBeGreaterThan(count(0.3));
  });

  it('a goal from the engine ends in the net, then a kickoff to the other side', () => {
    for (const seed of [7, 8, 9]) {
      const s = fresh(seed);
      for (let i = 0; i < 300; i++) s.step(1 / 60);
      s.event('goal', 'away');
      let netted = false, kicked = false;
      for (let i = 0; i < 60 * 12 && !kicked; i++) {
        s.step(1 / 60);
        if (s.ball.x <= 0.6 && Math.abs(s.ball.y - PITCH_W / 2) < 3.66) netted = true;
        if (netted && s.ball.x === PITCH_L / 2 && s.ball.y === PITCH_W / 2) kicked = true;
      }
      expect(netted).toBe(true);
      expect(kicked).toBe(true);
      expect(s.inPossession).toBe('home');
    }
  });

  it('a save or a miss never goes in', () => {
    for (const kind of ['save', 'wide'] as const) for (const seed of [10, 11, 12]) {
      const s = fresh(seed);
      s.event(kind, 'home');
      let shown = false;
      let scored = 0;
      for (let i = 0; i < 60 * 10; i++) { s.step(1 / 60); if (inGoal(s)) scored++; if (s.flash?.kind === kind) shown = true; }
      expect(scored).toBe(0);
      expect(shown).toBe(true);
    }
  });

  it('substitutions and red cards change who is on', () => {
    const s = fresh(13);
    const h = team('h'); h.ids[9] = 'sub'; h.ids[4] = null;
    s.sync(h, team('a', '4-4-2'), 0.5);
    expect(s.players.has('sub')).toBe(true);
    expect(s.players.has('h9')).toBe(false);
    expect(s.players.has('h4')).toBe(false);
    for (let i = 0; i < 600; i++) s.step(1 / 60);
    expect(s.players.size).toBe(21);
  });

  it('only shots among the chance events are shown as shots', () => {
    expect(isShotChance('Smith drags a shot just wide.')).toBe(true);
    expect(isShotChance('Ashford shut up shop, dropping deep to protect the lead.')).toBe(false);
    expect(isShotChance('Late drama: Ashford snatch the lead!')).toBe(false);
  });
});
