import { createCustomFormation, layoutOf, slotsOf, type Formation } from './match';

export type Point = [number, number];
export interface FormationDraft { positions: string[]; layout: Point[] }
export interface DraftHistory { past: FormationDraft[]; present: FormationDraft; future: FormationDraft[] }
const HISTORY_LIMIT = 50;

export function draftOf(formation: Formation): FormationDraft {
  return { positions: [...slotsOf(formation)], layout: layoutOf(formation).map(([x, y]) => [x, y]) };
}
export function draftHistory(formation: Formation): DraftHistory {
  return { past: [], present: draftOf(formation), future: [] };
}
export function pitchPoint(x: number, y: number, snap: boolean): Point {
  const bound = (v: number) => Math.max(5, Math.min(95, snap ? Math.round(v / 5) * 5 : Math.round(v)));
  return [bound(x), bound(y)];
}
/** The goalkeeper remains fixed, and the engine's saved-shape validation is shared here. */
export function moveDraft(draft: FormationDraft, index: number, point: Point): FormationDraft | undefined {
  if (!Number.isInteger(index) || index <= 0 || index >= draft.layout.length) return;
  if (draft.layout[index][0] === point[0] && draft.layout[index][1] === point[1]) return draft;
  const next = { ...draft, layout: draft.layout.map((q, i) => i === index ? point : q) };
  return createCustomFormation('Draft', next.positions, next.layout) ? next : undefined;
}
export function changeDraftPosition(draft: FormationDraft, index: number, position: string): FormationDraft | undefined {
  if (!Number.isInteger(index) || index <= 0 || index >= draft.positions.length) return;
  if (draft.positions[index] === position) return draft;
  const next = { ...draft, positions: draft.positions.map((p, i) => i === index ? position : p) };
  return createCustomFormation('Draft', next.positions, next.layout) ? next : undefined;
}
export function commitDraft(history: DraftHistory, next: FormationDraft): DraftHistory {
  if (history.present === next || JSON.stringify(history.present) === JSON.stringify(next)) return history;
  return { past: [...history.past, history.present].slice(-HISTORY_LIMIT), present: next, future: [] };
}
export function undoDraft(history: DraftHistory): DraftHistory {
  if (!history.past.length) return history;
  return { past: history.past.slice(0, -1), present: history.past[history.past.length - 1], future: [history.present, ...history.future] };
}
export function redoDraft(history: DraftHistory): DraftHistory {
  if (!history.future.length) return history;
  return { past: [...history.past, history.present], present: history.future[0], future: history.future.slice(1) };
}
