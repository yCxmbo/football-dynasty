import type { GameState, Player } from './types';
import { isHuman } from './humans';

/** At most two active dissatisfaction listings per AI club; protect thin squads. */
export function applyAITransferRequests(s: GameState, date: string): number {
  if (!s.experimentalIndependentRollover) return 0;
  const squads = new Map<string, Player[]>();
  for (const p of Object.values(s.players)) {
    if (p.squad !== 'First team' || p.loan || !s.clubs[p.clubId]?.league || s.clubs[p.clubId].reserve || isHuman(s, p.clubId)) continue;
    const squad = squads.get(p.clubId) ?? [];
    squad.push(p); squads.set(p.clubId, squad);
  }
  const listed = new Set(s.transferListedAI ?? []);
  let count = 0;
  for (const [clubId, squad] of squads) {
    let slots = Math.min(2 - squad.filter(p => listed.has(p.id)).length, squad.length - 22 - squad.filter(p => listed.has(p.id)).length);
    if (slots <= 0) continue;
    const candidates = squad.filter(p => !listed.has(p.id) && p.dailyLeaveRequest?.clubId !== clubId && p.dailyDissatisfaction?.date === date && p.dailyDissatisfaction.score >= 90 && p.injuredFor <= 0);
    candidates.sort((a,b) => b.dailyDissatisfaction!.score - a.dailyDissatisfaction!.score || a.id.localeCompare(b.id));
    for (const p of candidates) {
      if (slots <= 0) break;
      if (!squad.some(q => q.id !== p.id && !listed.has(q.id) && q.pos === p.pos && q.ability >= p.ability * 0.8)) continue;
      listed.add(p.id); p.dailyLeaveRequest = { clubId, date }; slots--; count++;
    }
  }
  if (count) s.transferListedAI = [...listed];
  return count;
}
