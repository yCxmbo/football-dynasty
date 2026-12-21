import { describe, expect, it } from 'vitest';
import { loanWageSplit } from './loan-wages';
import { noteJoined, removePlayer, wageBillOf, withSquadIndex } from './index';
import type { GameState, Player } from './types';

const p = (id: string, clubId: string, wage: number) => ({ id, clubId, wage, squad:'First team' } as unknown as Player);
const world = () => ({
  experimentalIndependentRollover:true, players:{}, clubs:{ a:{id:'a'}, b:{id:'b'} }
} as unknown as GameState);

describe('loan payroll allocation', () => {
  it('defaults older loan records to full borrower wages and exactly splits negotiated wages', () => {
    const player=p('p','b',1001);
    player.loan={from:'a',until:2026,squad:'First team'};
    expect(loanWageSplit(player)).toEqual({borrower:1001,parent:0});
    player.loan.borrowerWagePercent=60;
    expect(loanWageSplit(player)).toEqual({borrower:601,parent:400});
    expect(player.wage).toBe(1001);
  });
  it('keeps indexed payroll consistent through moves, recalls, conversions and deletion', () => {
    const s=world(), player=p('p','a',1001), other=p('q','b',2000);
    s.players={p:player,q:other};
    withSquadIndex(s,()=>{
      expect(wageBillOf(s,'a')).toBe(1001);
      player.loan={from:'a',until:2026,squad:'First team',borrowerWagePercent:60};
      player.clubId='b'; noteJoined(s,player);
      expect(wageBillOf(s,'a')).toBe(400);
      expect(wageBillOf(s,'b')).toBe(2601);
      player.loan=undefined; player.clubId='a'; noteJoined(s,player);
      expect(wageBillOf(s,'a')).toBe(1001);
      expect(wageBillOf(s,'b')).toBe(2000);
      player.loan={from:'a',until:2026,squad:'First team',borrowerWagePercent:50};
      player.clubId='b';noteJoined(s,player);
      player.loan=undefined;
      expect(wageBillOf(s,'a')).toBe(0);
      expect(wageBillOf(s,'b')).toBe(3001);
      player.loan={from:'a',until:2026,squad:'First team',borrowerWagePercent:50};
      noteJoined(s,player);removePlayer(s,player);
      expect(wageBillOf(s,'a')).toBe(0);
      expect(wageBillOf(s,'b')).toBe(2000);
    });
  });
  it('preserves legacy payroll and split obligations on reload', () => {
    const s=world(), player=p('p','b',1000);
    player.loan={from:'a',until:2026,squad:'First team',borrowerWagePercent:70};s.players.p=player;
    const loaded=JSON.parse(JSON.stringify(s)) as GameState;
    expect(wageBillOf(loaded,'a')).toBe(300);
    expect(wageBillOf(loaded,'b')).toBe(700);
    loaded.experimentalIndependentRollover=false;
    expect(wageBillOf(loaded,'a')).toBe(0);
    expect(wageBillOf(loaded,'b')).toBe(1000);
  });
});
