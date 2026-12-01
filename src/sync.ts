/* A sync folder: pick a folder on this device that a cloud drive already syncs (Dropbox, Google Drive, OneDrive,
   iCloud Drive…) and every career is also kept there as a save file, updated as you play. On another device, pick the
   same synced folder and open the career from it. Nothing is sent anywhere by the game itself: the cloud drive's own
   app does the syncing. Uses the browser's File System Access API (Chrome, Edge and other Chromium browsers on a
   computer); elsewhere the export and import buttons do the same by hand. */
import { idbDel, idbGet, idbPut } from './idb';
import { fromFileText, toFileText } from './savecodec';
import type { GameState } from './engine/types';

interface PermHandle { queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>; requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState> }
interface FileH extends PermHandle { kind: 'file'; name: string; getFile(): Promise<File>; createWritable(): Promise<{ write(d: string): Promise<void>; close(): Promise<void> }> }
interface DirH extends PermHandle { kind: 'directory'; name: string; values(): AsyncIterable<FileH | DirH>; getFileHandle(name: string, o?: { create?: boolean }): Promise<FileH>; removeEntry(name: string): Promise<void> }

const KEY = 'sync:folder';
export const syncSupported = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window;

export type SyncState = { kind: 'off' } | { kind: 'ready' | 'needs-permission'; folder: string };

async function handle(): Promise<DirH | undefined> { return (await idbGet<DirH>(KEY).catch(() => undefined)) ?? undefined; }

export async function syncState(): Promise<SyncState> {
  const h = await handle();
  if (!h) return { kind: 'off' };
  const p = await h.queryPermission({ mode: 'readwrite' }).catch(() => 'prompt' as PermissionState);
  return { kind: p === 'granted' ? 'ready' : 'needs-permission', folder: h.name };
}

/** Asks for a folder (needs a click). */
export async function chooseFolder(): Promise<SyncState> {
  const pick = (window as unknown as { showDirectoryPicker(o: object): Promise<DirH> }).showDirectoryPicker;
  const h = await pick({ id: 'football-dynasty-sync', mode: 'readwrite' });
  await idbPut(KEY, h);
  return { kind: 'ready', folder: h.name };
}

/** Asks again for access to the folder chosen before (browsers forget it between visits; needs a click). */
export async function reconnect(): Promise<SyncState> {
  const h = await handle();
  if (!h) return { kind: 'off' };
  const p = await h.requestPermission({ mode: 'readwrite' }).catch(() => 'denied' as PermissionState);
  return { kind: p === 'granted' ? 'ready' : 'needs-permission', folder: h.name };
}

export async function stopSync() { await idbDel(KEY).catch(() => undefined); }

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'career';
/** The career's file in the folder: its club and its id, so a career keeps one file whatever club it moves to. */
export const fileNameFor = (id: string, g: GameState) => `${slug(g.clubs[g.userClubId]?.name ?? 'career')}.${id}.fdsave`;
const idOf = (name: string) => name.match(/\.(c\d+)\.fdsave$/)?.[1];

let last: Record<string, number> = {};
let pending: Record<string, ReturnType<typeof setTimeout>> = {};
/** Keeps the career's file up to date: at most every 30 seconds while playing, at once when `now` (the page hidden). */
export function syncCareer(id: string, g: GameState, now = false) {
  if (!syncSupported()) return;
  const wait = now ? 0 : Math.max(0, 30_000 - (Date.now() - (last[id] ?? 0)));
  clearTimeout(pending[id]);
  pending[id] = setTimeout(() => { void writeNow(id, g); }, wait);
}

async function writeNow(id: string, g: GameState) {
  const h = await handle();
  if (!h || (await h.queryPermission({ mode: 'readwrite' }).catch(() => 'prompt')) !== 'granted') return;
  last[id] = Date.now();
  const name = fileNameFor(id, g);
  // a career that changed club: drop its old file
  for await (const e of h.values()) if (e.kind === 'file' && e.name !== name && idOf(e.name) === id) await h.removeEntry(e.name).catch(() => undefined);
  const f = await h.getFileHandle(name, { create: true });
  const w = await f.createWritable();
  await w.write(await toFileText(g));
  await w.close();
}

export interface FolderSave { name: string; id?: string; modified: number; size: number }
/** The saves in the folder, newest first. */
export async function folderSaves(): Promise<FolderSave[]> {
  const h = await handle();
  if (!h) return [];
  const out: FolderSave[] = [];
  for await (const e of h.values()) {
    if (e.kind !== 'file' || !e.name.endsWith('.fdsave')) continue;
    const f = await e.getFile();
    out.push({ name: e.name, id: idOf(e.name), modified: f.lastModified, size: f.size });
  }
  return out.sort((a, b) => b.modified - a.modified);
}

/** Reads one save from the folder. */
export async function readFolderSave(name: string): Promise<{ text: string; game?: GameState }> {
  const h = await handle();
  if (!h) throw new Error('No sync folder.');
  const text = await (await (await h.getFileHandle(name)).getFile()).text();
  return { text, game: await fromFileText(text).catch(() => undefined) };
}

/** For tests: forget throttling. */
export function _resetSync() { last = {}; pending = {}; }
