import {describe,expect,it} from 'vitest';
import {oppositionIdentity} from './opposition-identity';
import {identityFor,managerPersonality} from './ai-identity';
import {FORMATION_PREFERENCES} from './ai-formation';
describe('opposition identity forecast',()=>{
  it('uses the same manager identity and personality as the match engine',()=>{
    const key='manager-42';
    const r=oppositionIdentity(key,'Coach','4-3-3',[],[]);
    expect(r.identity).toBe(identityFor(key));
    expect(r.risk).toBe(managerPersonality(key).risk);
    expect(r.flexible).toBe(managerPersonality(key).flexible);
    expect(r.preferred).toEqual(FORMATION_PREFERENCES[r.identity]);
    expect(r.formation).toBe('4-3-3');
  });
  it('forecasts different plans when leading and trailing late',()=>{
    const r=oppositionIdentity('manager-42',undefined,'4-3-3',[],[]);
    expect(r.leading.mentality).toBe('defensive');
    expect(r.trailing.mentality).toBe('attacking');
    expect(r.trailing.tempo).toBe('fast');
  });
  it('responds to the current opposing tactical instructions',()=>{
    const r=oppositionIdentity('manager-42',undefined,'4-3-3',[],[],{line:'high'});
    expect(r.opening.onWin).toBe('counter');
    expect(r.opening.passing).toBe('direct');
  });
});
