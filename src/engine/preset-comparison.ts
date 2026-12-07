import { instructionEffects } from './instructions';
import { presetTactic, type StylePreset } from './tactics';
import { roleMovement } from './role-movement';
export function presetProfile(preset: StylePreset, opponent?: StylePreset) {
  const t=presetTactic(preset), other=opponent ? presetTactic(opponent).instr : undefined;
  const e=instructionEffects(t.instr,other), movement=roleMovement(t.roles);
  return {
    attack:e.atk*movement.attack,
    defence:e.def*movement.transitionDefence,
    midfield:e.mid*movement.midfield,
    pressure:e.oppMid,
    fatigue:e.fatigue,
    corners:e.corners,
    fouls:e.fouls,
    tempo:e.chaos,
  };
}
export function comparePresets(a:StylePreset,b:StylePreset,opponent?:StylePreset) {
  const left=presetProfile(a,opponent),right=presetProfile(b,opponent);
  return {left,right};
}
