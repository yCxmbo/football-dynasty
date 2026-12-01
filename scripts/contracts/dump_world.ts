// Writes the game's real-world clubs and named players (before contracts are applied) for the contracts pipeline.
// npx vite-node scripts/contracts/dump_world.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { realWorld } from '../../src/data/real';

const dir = process.env.CONTRACTS_CACHE ?? join(__dirname, '.cache');
mkdirSync(dir, { recursive: true });
const w = realWorld();
writeFileSync(join(dir, 'world.json'), JSON.stringify({
  clubs: w.clubs.map((c) => ({ id: c.id, name: c.name, league: c.league, country: c.country, reputation: c.reputation })),
  players: w.players!.map((p) => ({ name: p.name, club: p.club, age: p.age, nationality: p.nationality, loanFrom: p.loanFrom })),
}));
console.log(`${w.clubs.length} clubs, ${w.players!.length} named players`);
