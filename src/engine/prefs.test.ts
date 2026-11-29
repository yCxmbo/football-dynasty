import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { keepMessage, setMute, setStop, stopReason } from './prefs';
import { runJob } from '../sim/jobs';
import type { InboxMessage } from './types';

const msg = (o: Partial<InboxMessage>): InboxMessage => ({ id: 'x', category: 'media', from: 'f', date: '', subject: 's', body: [], unread: true, ...o });

describe('sim stops and inbox prefs', () => {
  it('stops for the kinds you chose; mutes never hide what needs you', () => {
    const s = newGame({ seed: 3, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    expect(stopReason(s, msg({ bidId: 'b1', category: 'transfers' }))).toMatch(/bid/);
    expect(stopReason(s, msg({ category: 'medical', subject: 'Saka: hamstring strain, out 3 matches' }))).toMatch(/injury/);
    expect(stopReason(s, msg({ link: { screen: 'press', label: '' } }))).toBeUndefined();
    expect(stopReason(s, msg({ category: 'transfers', subject: 'Deadline day: the summer window closes tonight', link: { screen: 'deadline', label: '' } }))).toMatch(/deadline day/);
    setStop(s, 'press', true);
    expect(stopReason(s, msg({ link: { screen: 'press', label: '' } }))).toMatch(/press/);
    setMute(s, 'media', true);
    expect(keepMessage(s, msg({ category: 'media' }))).toBe(false);
    expect(keepMessage(s, msg({ category: 'media', link: { screen: 'press', label: '' } }))).toBe(true);
    expect(keepMessage(s, msg({ category: 'board' }))).toBe(true);
  });
  it('a season sim stops early when a bid arrives for a listed player', async () => {
    const s = newGame({ seed: 3, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    for (const p of squadOf(s, 'ash').filter((x) => x.squad === 'First team').slice(0, 8)) s.transferListed.push(p.id);
    await runJob(s, { kind: 'ahead', until: 'season' }, () => {}, () => false);
    expect(s.simStop?.reason).toMatch(/bid/);
    expect(s.inbox.find((m) => m.id === s.simStop!.messageId)?.bidId).toBeTruthy();
  }, 60_000);
});
