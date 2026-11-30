/* Simulation jobs, shared by the background worker and the main-thread fallback. */
import { forEachHuman } from '../engine/humans';
import { formatDate } from '../engine/fixtures';
import { advanceDay, migrate, seasonOver, startNewSeason, today, todaysFixture } from '../engine/game';
import { withSquadIndex } from '../engine/index';
import { stopReason } from '../engine/prefs';
import type { GameState } from '../engine/types';

/** Lets a stop request in between batches. A MessageChannel isn't clamped to 4 ms the way nested timeouts are in
    browsers (a season has a couple of hundred batches); setTimeout where there's no MessageChannel. */
function yieldNow() {
  if (typeof MessageChannel === 'undefined') return new Promise<void>((r) => setTimeout(r, 0));
  return new Promise<void>((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => { ch.port1.close(); r(); }; ch.port2.postMessage(0); });
}

export type SimJob = { kind: 'ahead'; until: 'next' | 'through' | 'week' | 'month' | 'season' } | { kind: 'rollover' };

/** Runs a job on a game state (changing it), day by day. Calls onProgress now and then, and stops early when shouldStop says so.
    next: to the morning of your next match (unplayed) · through: past your next match · week / month: 7 / 28 days · season: to the end. */
export async function runJob(d: GameState, job: SimJob, onProgress: (label: string) => void, shouldStop: () => boolean) {
  migrate(d); // restores per-world setup that isn't part of the save (e.g. reserved real names)
  if (job.kind === 'rollover') { startNewSeason(d); return d; }
  forEachHuman(d, () => { delete d.simStop; });
  const days = job.until === 'week' ? 7 : job.until === 'month' ? 28 : Infinity;
  let passed = 0;
  // already on a match day and asked for the next one: that is today's
  if (job.until === 'next' && todaysFixture(d)) return d;
  let done = false;
  while (!done && !seasonOver(d) && !shouldStop() && !d.career?.sacked && passed < days) {
    // a batch of days under one squad index (building it scans every player), then a pause so a stop request gets in
    const t0 = Date.now();
    withSquadIndex(d, () => {
      while (!seasonOver(d) && !d.career?.sacked && passed < days && Date.now() - t0 < 50) {
        const mine = !!todaysFixture(d);
        const tops: string[] = [];
        forEachHuman(d, (i) => { tops[i] = d.inbox[0]?.id; });
        advanceDay(d);
        passed++;
        // a long sim stops for the messages you asked to be stopped for (not when going to or through your match);
        // with two managers, for either one's (by their own rules)
        if (job.until !== 'next' && job.until !== 'through') {
          forEachHuman(d, (i) => {
            if (done) return;
            const top = tops[i];
            const fresh = d.inbox.slice(0, Math.max(0, d.inbox.findIndex((m) => m.id === top)));
            const hit = (top ? fresh : d.inbox).map((m) => ({ m, why: stopReason(d, m) })).find((x) => x.why);
            if (hit) { d.simStop = { reason: hit.why!, messageId: hit.m.id }; done = true; }
          });
          if (done) return;
        }
        if ((job.until === 'through' && mine) || (job.until === 'next' && todaysFixture(d))) { done = true; return; }
      }
    });
    onProgress(`Simulating… ${formatDate(today(d))}`);
    await yieldNow();
  }
  return d;
}
