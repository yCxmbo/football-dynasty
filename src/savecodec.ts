/* How a game is stored. A real-world save is mostly players (about 15,000), and most of each player is his named
   attributes and career lines; stored as plain objects that is some 25 MB after a few seasons. A save is now
   packed: attributes become a list in a fixed order and career lines become arrays, the JSON is gzip-compressed
   (CompressionStream, in every current browser), and it is stored as a Blob, about a tenth of the size. Saves
   written before this (plain objects) still load as they are. */
import type { GameState, Player, SeasonLine } from './engine/types';

export const PACKED = 'fd-packed-1';
export interface Packed { fmt: typeof PACKED; gz?: Blob; json?: string }

type Row = [string, string, number, number, number | null, string | null];
/** The game as compact JSON (attributes and career lines as arrays). */
export function compactJSON(g: GameState): string {
  const first = Object.values(g.players)[0];
  const keys = first ? Object.keys(first.attributes) : [];
  const same = (p: Player) => { const k = Object.keys(p.attributes); return k.length === keys.length && k.every((x, i) => x === keys[i]); };
  const players: Record<string, unknown> = {};
  for (const id in g.players) {
    const p = g.players[id];
    const career: Row[] = p.career.map((c) => [c.season, c.club, c.apps, c.goals, c.rating ?? null, c.honour ?? null]);
    players[id] = { ...p, attributes: same(p) ? keys.map((k) => (p.attributes as Record<string, number>)[k]) : p.attributes, career };
  }
  return JSON.stringify({ ...g, players, __packed: { attrKeys: keys } });
}
/** Back from compact JSON to the game. */
export function expandJSON(json: string): GameState {
  const raw = JSON.parse(json) as GameState & { __packed?: { attrKeys: string[] } };
  const pk = raw.__packed;
  if (!pk) return raw;
  delete raw.__packed;
  for (const id in raw.players) {
    const p = raw.players[id] as unknown as { attributes: unknown; career: unknown };
    if (Array.isArray(p.attributes)) { const list = p.attributes as number[]; const a: Record<string, number> = {}; pk.attrKeys.forEach((k, i) => { a[k] = list[i]; }); p.attributes = a; }
    if (Array.isArray(p.career)) p.career = (p.career as Array<Row | SeasonLine>).map((r) => (Array.isArray(r) ? ({ season: r[0], club: r[1], apps: r[2], goals: r[3], ...(r[4] !== null ? { rating: r[4] } : {}), ...(r[5] !== null ? { honour: r[5] } : {}) } as SeasonLine) : (r as SeasonLine)));
  }
  return raw;
}

const canGzip = () => typeof CompressionStream !== 'undefined' && typeof Blob !== 'undefined' && typeof Response !== 'undefined';
async function gzip(text: string): Promise<Blob> { return new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob(); }
async function gunzip(b: Blob): Promise<string> { return new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text(); }

/** A game packed for storage. */
export async function pack(g: GameState): Promise<Packed> {
  const json = compactJSON(g);
  return canGzip() ? { fmt: PACKED, gz: await gzip(json) } : { fmt: PACKED, json };
}
/** A stored game: packed, or (older saves) the plain object. */
export async function unpack(v: unknown): Promise<GameState | undefined> {
  if (!v || typeof v !== 'object') return undefined;
  const pk = v as Packed;
  if (pk.fmt !== PACKED) return v as GameState;
  return expandJSON(pk.gz ? await gunzip(pk.gz) : pk.json ?? '');
}

/* ---------- save files ---------- */
const FILE_PREFIX = 'fdz1:';
/** A save file's text: gzip-compressed compact JSON, base64, after a short prefix. */
export async function toFileText(g: GameState): Promise<string> {
  if (!canGzip()) return compactJSON(g);
  const bytes = new Uint8Array(await (await gzip(compactJSON(g))).arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return FILE_PREFIX + btoa(bin);
}
/** Reads a save file in this format; other formats (plain JSON, the older lz-string files) return undefined. */
export async function fromFileText(text: string): Promise<GameState | undefined> {
  const t = text.trim();
  if (!t.startsWith(FILE_PREFIX)) return t.startsWith('{') && t.includes('"__packed"') ? expandJSON(t) : undefined;
  const bin = atob(t.slice(FILE_PREFIX.length));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return expandJSON(await gunzip(new Blob([bytes])));
}
