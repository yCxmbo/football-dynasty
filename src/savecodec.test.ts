import { describe, expect, it } from 'vitest';
import { realWorld } from './data/real';
import { newGame, playMatchday } from './engine/game';
import { compactJSON, expandJSON, fromFileText, pack, toFileText, unpack } from './savecodec';

const game = () => { const s = newGame({ seed: 5, userClubId: 'eng-everton', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' }); for (let i = 0; i < 6; i++) playMatchday(s); return s; };

describe('packed saves', () => {
  it('a game comes back exactly as it was, and much smaller', async () => {
    const s = game();
    const plain = JSON.stringify(s);
    expect(JSON.parse(JSON.stringify(expandJSON(compactJSON(s))))).toEqual(JSON.parse(plain));
    const t0 = Date.now();
    const p = await pack(s);
    const back = await unpack(p);
    const ms = Date.now() - t0;
    expect(JSON.stringify(back)).toBe(plain);
    expect(p.gz!.size).toBeLessThan(plain.length * 0.15);
    expect(compactJSON(s).length).toBeLessThan(plain.length * 0.75);
    expect(ms).toBeLessThan(5000);
  }, 60_000);

  it('older saves (plain objects) still load; save files round-trip, and plain JSON files are left to the old reader', async () => {
    const s = game();
    expect(await unpack(s)).toBe(s);
    expect(await unpack(undefined)).toBeUndefined();
    const text = await toFileText(s);
    expect(text.startsWith('fdz1:')).toBe(true);
    expect(JSON.stringify(await fromFileText(text))).toBe(JSON.stringify(s));
    expect(await fromFileText(JSON.stringify(s))).toBeUndefined();
  }, 60_000);
});
