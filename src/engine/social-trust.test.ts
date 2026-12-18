import { describe, expect, it } from 'vitest';
import { adjustPlayerTrust, meetingTrustEffects, peerTrustInfluence, playerTrust, progressPlayerTrust, squadManagerTrust } from './player-trust';
import type { GameState, Player } from './types';

const DATE = '2026-08-01';
function sample(): GameState {
  const make = (id: string, clubId = 'club', scores: Record<string,number> = {}) => ({
    id, clubId, age: 27, squad: 'First team', morale: 'ok', attributes: { Leadership: 10 },
    hidden: { loyalty: 10, professionalism: 10 },
    teammateBonds: { clubId, date: DATE, scores },
  // Only fields consumed by the social-trust engine are needed in this fixture.
  } as unknown as Player);
  const players = { a: make('a','club',{b:80}), b: make('b','club',{a:80}), c: make('c'), d: make('d','away',{a:100}) };
  return { players, userClubId: 'club', experimentalIndependentRollover: true } as unknown as GameState;
}

describe('manager support and social trust', () => {
  it('changes meeting receptiveness by trust, professionalism and loyalty', () => {
    const p = sample().players.a;
    const low = meetingTrustEffects(p,10,0.5,0.2,true);
    const high = meetingTrustEffects(p,90,0.5,0.2,true);
    expect(high.good).toBeGreaterThan(low.good);
    expect(high.bad).toBeLessThan(low.bad);
    p.hidden.professionalism = 20;
    p.hidden.loyalty = 20;
    const loyal = meetingTrustEffects(p,90,0.5,0.2,true);
    expect(loyal.good).toBeGreaterThan(high.good);
    expect(loyal.penalty).toBeGreaterThan(high.penalty);
    expect(meetingTrustEffects(p,100,1,0,true).good).toBeLessThanOrEqual(0.95);
  });
  it('spreads trust in both directions only through mutual first-team bonds', () => {
    const g = sample();
    adjustPlayerTrust(g,g.players.a,40,DATE);
    const peer = peerTrustInfluence(g);
    expect(peer.get('a')).toBeLessThan(0);
    expect(peer.get('b')).toBeGreaterThan(0);
    expect(peer.get('c')).toBe(0);
    expect(peer.has('d')).toBe(false);
    expect(squadManagerTrust(g)).toBeCloseTo((90+50+50)/3);
    g.players.a.attributes.Leadership = 18;
    expect(peerTrustInfluence(g).get('b')!).toBeGreaterThan(peer.get('b')!);
  });
  it('influence is independent of player iteration order and applies once per date', () => {
    const g = sample();
    adjustPlayerTrust(g,g.players.a,-40,DATE);
    const reverse = structuredClone(g);
    reverse.players = Object.fromEntries(Object.entries(reverse.players).reverse());
    progressPlayerTrust(g,'2026-08-02');
    progressPlayerTrust(reverse,'2026-08-02');
    expect(playerTrust(g,'b')).toBeLessThan(50);
    expect(playerTrust(g,'b')).toBe(playerTrust(reverse,'b'));
    expect(playerTrust(g,'a')).toBe(playerTrust(reverse,'a'));
    expect(playerTrust(g,'c')).toBe(50);
    const snapshot = JSON.stringify(g);
    progressPlayerTrust(g,'2026-08-02');
    expect(JSON.stringify(g)).toBe(snapshot);
    g.experimentalIndependentRollover = false;
    progressPlayerTrust(g,'2026-08-03');
    expect(playerTrust(g,'b')).toBe(playerTrust(reverse,'b'));
  });
});
