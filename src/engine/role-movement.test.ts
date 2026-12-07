import { describe, expect, it } from 'vitest';
import { roleMovement } from './role-movement';
describe('role movement', () => {
  it('keeps ordinary roles neutral', () => {
    expect(roleMovement([{role:'cd', duty:'D'}, {role:'cm', duty:'S'}])).toEqual({attack:1, midfield:1, transitionDefence:1});
  });
  it('rewards overlapping and inside movement but exposes defence', () => {
    const roles = [{role:'wb', duty:'A'}, {role:'if', duty:'A'}] as const;
    const result = roleMovement(roles);
    expect(result.attack).toBeGreaterThan(1);
    expect(result.transitionDefence).toBeLessThan(1);
    expect(roleMovement([...roles, {role:'anc', duty:'D'}]).transitionDefence).toBe(1);
  });
  it('rewards inverted movement with width and false nine with runners', () => {
    expect(roleMovement([{role:'iwb', duty:'S'}, {role:'w', duty:'A'}]).midfield).toBeGreaterThan(1);
    expect(roleMovement([{role:'f9', duty:'S'}, {role:'ss', duty:'A'}]).attack).toBeGreaterThan(1);
  });
  it('ignores empty slots and caps exposure', () => {
    expect(roleMovement([undefined]).attack).toBe(1);
    expect(roleMovement(Array.from({length:10}, () => ({role:'wb', duty:'A' as const}))).transitionDefence).toBeGreaterThanOrEqual(0.96);
  });
});
