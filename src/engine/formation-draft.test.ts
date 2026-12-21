import { describe, expect, it } from 'vitest';
import { changeDraftPosition, commitDraft, draftHistory, draftOf, moveDraft, pitchPoint, redoDraft, undoDraft } from './formation-draft';
import { createCustomFormation, layoutOf, slotsOf } from './match';

describe('formation draft editing', () => {
  it('snaps and clamps pointer coordinates without mutating built-in shapes', () => {
    const draft=draftOf('4-3-3');
    expect(pitchPoint(21.2, 11.8, true)).toEqual([20, 10]);
    expect(pitchPoint(-20, 120, true)).toEqual([5, 95]);
    expect(pitchPoint(21.2, 11.8, false)).toEqual([21, 12]);
    const moved=moveDraft(draft,1,[20,10])!;
    expect(moved.layout[1]).toEqual([20,10]);
    expect(draft.layout[1]).toEqual(layoutOf('4-3-3')[1]);
    expect(createCustomFormation('Press',moved.positions,moved.layout)).toBeDefined();
  });
  it('rejects overlaps, illegal coordinates, and edits to the fixed goalkeeper',()=>{
    const draft=draftOf('4-3-3');
    expect(moveDraft(draft,1,draft.layout[2])).toBeUndefined();
    expect(moveDraft(draft,1,[draft.layout[2][0]+7,draft.layout[2][1]])).toBeUndefined();
    expect(moveDraft(draft,0,[50,80])).toBeUndefined();
    expect(moveDraft(draft,1,[0,0])).toBeUndefined();
    expect(moveDraft(draft,1,[NaN,10])).toBeUndefined();
    expect(changeDraftPosition(draft,1,'GK')).toBeUndefined();
    expect(changeDraftPosition(draft,0,'ST')).toBeUndefined();
  });
  it('undoes and redoes a move, role change and reset as independent steps',()=>{
    let h=draftHistory('4-3-3');
    h=commitDraft(h,moveDraft(h.present,1,[20,10])!);
    h=commitDraft(h,changeDraftPosition(h.present,1,'LW')!);
    h=commitDraft(h,draftOf('4-3-3'));
    expect(h.past).toHaveLength(3);
    h=undoDraft(h);expect(h.present.positions[1]).toBe('LW');
    h=undoDraft(h);expect(h.present.positions[1]).toBe(slotsOf('4-3-3')[1]);
    h=undoDraft(h);expect(h.present.layout).toEqual(layoutOf('4-3-3'));
    h=redoDraft(h);expect(h.present.layout[1]).toEqual([20,10]);
    h=commitDraft(h,moveDraft(h.present,1,[15,10])!);
    expect(h.future).toHaveLength(0);
    expect(redoDraft(h)).toBe(h);
    expect(commitDraft(h,h.present)).toBe(h);
  });
  it('caps history at 50 actions and keeps draft data isolated',()=>{
    let h=draftHistory('4-3-3');
    for(let i=0;i<70;i++)h=commitDraft(h,moveDraft(h.present,1,[i%2?20:21,10])!);
    expect(h.past).toHaveLength(50);
    expect(h.present.layout[1]).toEqual([20,10]);
  });
});
