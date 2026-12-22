/* Team instructions in three phases: in possession, in transition and out of possession. Each trades
   something, and many react to what the opponent does (a counter-attack punishes a high line; direct balls
   beat a high press; patient build-up struggles against a low block). Computer-run sides change theirs with
   the score. */

export interface Instructions {
  buildUpRoute?: 'mixed' | 'central' | 'wide' | 'direct';
  distributionTarget?: 'mixed' | 'centre-backs' | 'wide-defenders' | 'forward';
  counterRoute?: 'mixed' | 'central' | 'wide';
  blockStructure?: 'balanced' | 'compact' | 'layered';
  timeWasting?: 'urgent' | 'mixed' | 'slow';
  defWidth?: 'narrow' | 'mixed' | 'wide';
  distribution?: 'short' | 'mixed' | 'long';
  crossing?: 'low' | 'mixed' | 'high';
  overlap?: 'hold' | 'mixed' | 'overlap';
  creativity?: 'disciplined' | 'mixed' | 'expressive';
  mentality: 'very defensive' | 'defensive' | 'cautious' | 'balanced' | 'positive' | 'attacking' | 'very attacking';
  // in possession
  passing: 'short' | 'mixed' | 'direct';
  tempo: 'slow' | 'normal' | 'fast';
  width: 'narrow' | 'normal' | 'wide';
  approach: 'middle' | 'mixed' | 'flanks';
  finalThird: 'patient' | 'mixed' | 'shoot';
  // in transition
  onLoss: 'counterpress' | 'mixed' | 'regroup';
  onWin: 'counter' | 'mixed' | 'hold';
  // out of possession
  block: 'low' | 'mid' | 'high';
  line: 'deep' | 'normal' | 'high';
  press: 'low' | 'medium' | 'high';
  tackling: 'stay' | 'normal' | 'hard';
  offside: 'off' | 'on';
}
export const DEFAULT_INSTRUCTIONS: Instructions = {
  buildUpRoute:'mixed', distributionTarget:'mixed', counterRoute:'mixed', blockStructure:'balanced',
  timeWasting: 'mixed',
  defWidth: 'mixed',
  distribution: 'mixed',
  crossing: 'mixed',
  overlap: 'mixed',
  creativity: 'mixed',
  mentality: 'balanced', passing: 'mixed', tempo: 'normal', width: 'normal', approach: 'mixed', finalThird: 'mixed',
  onLoss: 'mixed', onWin: 'mixed', block: 'mid', line: 'normal', press: 'medium', tackling: 'normal', offside: 'off',
};
/** Fills in settings missing from older saves. */
export const withDefaults = (i?: Partial<Instructions>): Instructions => ({ ...DEFAULT_INSTRUCTIONS, ...(i ?? {}) });

export type Phase = 'In possession' | 'In transition' | 'Out of possession' | 'Mentality';
type Key = keyof Instructions;
export interface InstructionOption { key: Key; label: string; phase: Phase; options: Array<{ value: string; label: string; desc: string }> }
export const INSTRUCTION_OPTIONS: InstructionOption[] = [
  { key:'buildUpRoute',phase:'In possession',label:'Build-up route',options:[{value:'mixed',label:'Mixed',desc:'No special emphasis.'},{value:'central',label:'Central progression',desc:'Build through central supporting players. Skilled outlets resist the press; poor support invites turnovers.'},{value:'wide',label:'Wide progression',desc:'Use deep wide outlets to advance around a central press, trading central control for width.'},{value:'direct',label:'Bypass midfield',desc:'Use advanced receivers to bypass pressure, sacrificing some possession control.'}] },
  { key:'distributionTarget',phase:'In transition',label:'Goalkeeper distribution target',options:[{value:'mixed',label:'Mixed',desc:'No special emphasis.'},{value:'centre-backs',label:'Centre-backs',desc:'Find available centre-backs; short distribution needs composure under pressure.'},{value:'wide-defenders',label:'Wide defenders',desc:'Distribute to full-backs or wing-backs when available.'},{value:'forward',label:'Advanced receiver',desc:'Find an advanced outlet with aerial ability and control, particularly against a high press.'}] },
  { key:'counterRoute',phase:'In transition',label:'Counterattack route',options:[{value:'mixed',label:'Mixed',desc:'No special emphasis.'},{value:'central',label:'Central runners',desc:'When counterattacking, use quick advanced central players to exploit space behind the line.'},{value:'wide',label:'Wide runners',desc:'When counterattacking, use quick advanced wide players to stretch the recovering defence.'}] },
  { key:'blockStructure',phase:'Out of possession',label:'Defensive block structure',options:[{value:'balanced',label:'Balanced',desc:'No special emphasis.'},{value:'compact',label:'Compact block',desc:'Use nearby deeper central cover to resist central progression, but concede wider space and initiative.'},{value:'layered',label:'Layered block',desc:'Use screening midfielders and a deeper line for support; weak screens expose gaps against direct play.'}] },
  { key: 'timeWasting', phase: 'In possession', label: 'Time management', options: [{ value: 'urgent', label: 'Urgent', desc: 'Increase urgency and exposure.' }, { value: 'mixed', label: 'Mixed', desc: 'No special emphasis.' }, { value: 'slow', label: 'Slow', desc: 'Reduce the pace and attacking threat.' }] },
  { key: 'defWidth', phase: 'Out of possession', label: 'Defensive width', options: [{ value: 'narrow', label: 'Narrow', desc: 'Protect central areas, concede wide space.' }, { value: 'mixed', label: 'Mixed', desc: 'No special emphasis.' }, { value: 'wide', label: 'Wide', desc: 'Protect wide areas, concede central space.' }] },
  { key: 'distribution', phase: 'In transition', label: 'Goalkeeper distribution', options: [{ value: 'short', label: 'Short', desc: 'Build from the back, vulnerable to pressure.' }, { value: 'mixed', label: 'Mixed', desc: 'No special emphasis.' }, { value: 'long', label: 'Long', desc: 'Bypass pressure at the cost of possession.' }] },
  { key: 'crossing', phase: 'In possession', label: 'Crossing style', options: [{ value: 'low', label: 'Low', desc: 'Low deliveries against high defensive lines.' }, { value: 'mixed', label: 'Mixed', desc: 'No special emphasis.' }, { value: 'high', label: 'High', desc: 'Aerial deliveries against deep blocks.' }] },
  { key: 'overlap', phase: 'In possession', label: 'Overlapping runs', options: [{ value: 'hold', label: 'Hold', desc: 'Keep supporting players behind the ball.' }, { value: 'mixed', label: 'Mixed', desc: 'No special emphasis.' }, { value: 'overlap', label: 'Overlap', desc: 'Commit supporting players wide, leaving space behind.' }] },
  { key: 'creativity', phase: 'In possession', label: 'Creative freedom', options: [{ value: 'disciplined', label: 'Disciplined', desc: 'Keep the shape and reduce risk.' }, { value: 'mixed', label: 'Mixed', desc: 'No special emphasis.' }, { value: 'expressive', label: 'Expressive', desc: 'Encourage invention at the cost of control.' }] },
  { key: 'mentality', phase: 'Mentality', label: 'Mentality', options: [
    { value: 'very defensive', label: 'Very defensive', desc: 'Everyone behind the ball: very hard to break down, almost no threat. For seeing out a result.' },
    { value: 'defensive', label: 'Defensive', desc: 'Safety first: hard to break down, few chances made.' },
    { value: 'cautious', label: 'Cautious', desc: 'A little more careful than usual.' },
    { value: 'balanced', label: 'Balanced', desc: 'No particular bias.' },
    { value: 'positive', label: 'Positive', desc: 'Front foot: a few more men forward.' },
    { value: 'attacking', label: 'Attacking', desc: 'Throw men forward: more chances, more exposed.' },
    { value: 'very attacking', label: 'Very attacking', desc: 'All-out attack: the most chances, wide open at the back. For chasing a game.' } ] },
  { key: 'passing', phase: 'In possession', label: 'Passing', options: [
    { value: 'short', label: 'Short', desc: 'Keep the ball: stronger in midfield, fewer chances; risky against a high press.' },
    { value: 'mixed', label: 'Mixed', desc: 'Short or long as the moment needs.' },
    { value: 'direct', label: 'Direct', desc: 'Go long early: more chaos, and it beats a high press.' } ] },
  { key: 'tempo', phase: 'In possession', label: 'Tempo', options: [
    { value: 'slow', label: 'Slow', desc: 'Patient: fewer chances at both ends.' },
    { value: 'normal', label: 'Normal', desc: 'A mix of patience and speed.' },
    { value: 'fast', label: 'Fast', desc: 'Quick: more chances at both ends, more tiring. Punishes a high line.' } ] },
  { key: 'width', phase: 'In possession', label: 'Width', options: [
    { value: 'narrow', label: 'Narrow', desc: 'Crowd the middle: stronger midfield, fewer corners.' },
    { value: 'normal', label: 'Normal', desc: 'Use the whole pitch.' },
    { value: 'wide', label: 'Wide', desc: 'Stretch them: more crosses and corners, a thinner midfield.' } ] },
  { key: 'approach', phase: 'In possession', label: 'Attack through', options: [
    { value: 'middle', label: 'Middle', desc: 'Through the centre: good against a wide defence.' },
    { value: 'mixed', label: 'Mixed', desc: 'Wherever the space is.' },
    { value: 'flanks', label: 'Flanks', desc: 'Down the wings: good against a narrow defence, feeds a target forward.' } ] },
  { key: 'finalThird', phase: 'In possession', label: 'Final third', options: [
    { value: 'patient', label: 'Work it into the box', desc: 'Better chances, fewer of them; frustrating against a low block.' },
    { value: 'mixed', label: 'Mixed', desc: 'Shoot when it is on.' },
    { value: 'shoot', label: 'Shoot on sight', desc: 'More shots from range: useful against a low block.' } ] },
  { key: 'onLoss', phase: 'In transition', label: 'When the ball is lost', options: [
    { value: 'counterpress', label: 'Counter-press', desc: 'Win it straight back: smothers their counter, tiring.' },
    { value: 'mixed', label: 'Mixed', desc: 'Press when close, otherwise drop.' },
    { value: 'regroup', label: 'Regroup', desc: 'Get back into shape: solid, but gives them time.' } ] },
  { key: 'onWin', phase: 'In transition', label: 'When the ball is won', options: [
    { value: 'counter', label: 'Counter', desc: 'Break at speed: deadly against a high line or an attacking side.' },
    { value: 'mixed', label: 'Mixed', desc: 'Counter when it is on.' },
    { value: 'hold', label: 'Hold shape', desc: 'Keep the ball and build again: steadier, fewer quick chances.' } ] },
  { key: 'block', phase: 'Out of possession', label: 'Line of engagement', options: [
    { value: 'low', label: 'Low block', desc: 'Defend the box: very solid, hands them midfield.' },
    { value: 'mid', label: 'Mid block', desc: 'Engage around halfway.' },
    { value: 'high', label: 'High block', desc: 'Engage high: squeezes their midfield, tiring, leaves space behind.' } ] },
  { key: 'line', phase: 'Out of possession', label: 'Defensive line', options: [
    { value: 'deep', label: 'Deep', desc: 'Protect the box: solid, but it invites pressure.' },
    { value: 'normal', label: 'Normal', desc: 'A standard line.' },
    { value: 'high', label: 'High', desc: 'Squeeze the pitch: helps the midfield, exposed to fast play and counters.' } ] },
  { key: 'press', phase: 'Out of possession', label: 'Pressing', options: [
    { value: 'low', label: 'Low', desc: 'Sit off: a little more solid, saves the legs.' },
    { value: 'medium', label: 'Medium', desc: 'Press in the right moments.' },
    { value: 'high', label: 'High', desc: 'Hunt the ball: their midfield struggles, but your players tire and foul more.' } ] },
  { key: 'tackling', phase: 'Out of possession', label: 'Tackling', options: [
    { value: 'stay', label: 'Stay on feet', desc: 'Fewer fouls and cards, wins the ball back less.' },
    { value: 'normal', label: 'Normal', desc: 'Tackle when it is right.' },
    { value: 'hard', label: 'Get stuck in', desc: 'Wins more ball, gives away more fouls and cards.' } ] },
  { key: 'offside', phase: 'Out of possession', label: 'Offside trap', options: [
    { value: 'off', label: 'Off', desc: 'Track runners back.' },
    { value: 'on', label: 'On', desc: 'Step up together: catches runners, but fast direct teams can beat it.' } ] },
];
export const PHASES: Phase[] = ['Mentality', 'In possession', 'In transition', 'Out of possession'];

export interface InstructionEffects { atk: number; def: number; mid: number; oppMid: number; fatigue: number; corners: number; fouls: number; chaos: number }

/** Multipliers from one side's instructions, reacting to the opponent's. */
export function instructionEffects(mine?: Partial<Instructions>, theirs?: Partial<Instructions>): InstructionEffects {
  const i = withDefaults(mine), o = withDefaults(theirs);
  const e: InstructionEffects = { atk: 1, def: 1, mid: 1, oppMid: 1, fatigue: 1, corners: 1, fouls: 1, chaos: 1 };
  const MENT: Record<Instructions['mentality'], [number, number]> = { 'very defensive': [0.88, 1.09], defensive: [0.93, 1.06], cautious: [0.965, 1.03], balanced: [1, 1], positive: [1.03, 0.975], attacking: [1.06, 0.95], 'very attacking': [1.1, 0.9] };
  e.atk *= MENT[i.mentality][0]; e.def *= MENT[i.mentality][1];
  // in possession
  if (i.passing === 'short') { e.mid *= 1.03; e.chaos *= 0.96; if (o.press === 'high' || o.block === 'high') e.mid *= 0.975; }
  else if (i.passing === 'direct') { e.mid *= 0.98; e.chaos *= 1.04; if (o.press === 'high' || o.block === 'high') e.atk *= 1.025; }
  if (i.tempo === 'fast') { e.atk *= 1.03; e.def *= 0.98; e.fatigue *= 1.1; e.chaos *= 1.05; } else if (i.tempo === 'slow') { e.atk *= 0.97; e.def *= 1.02; e.chaos *= 0.94; }
  if (i.width === 'wide') { e.corners *= 1.35; e.mid *= 0.98; } else if (i.width === 'narrow') { e.mid *= 1.03; e.corners *= 0.75; }
  if (i.approach === 'flanks') { e.corners *= 1.15; if (o.width === 'narrow') e.atk *= 1.025; } else if (i.approach === 'middle') { e.corners *= 0.9; e.mid *= 1.01; if (o.width === 'wide') e.atk *= 1.025; }
  if (i.finalThird === 'patient') { e.chaos *= 0.96; e.atk *= o.block === 'low' ? 0.98 : 1.015; } else if (i.finalThird === 'shoot') { e.chaos *= 1.03; e.atk *= o.block === 'low' ? 1.02 : 0.99; }
  // in transition
  if (i.onLoss === 'counterpress') { e.oppMid *= 0.98; e.fatigue *= 1.1; if (o.onWin === 'counter') e.def *= 1.02; } else if (i.onLoss === 'regroup') { e.def *= 1.02; e.atk *= 0.99; }
  if (i.onWin === 'counter') {
    let c = 1.01;
    if (o.line === 'high') c *= 1.03;
    if (o.mentality === 'attacking' || o.mentality === 'positive' || o.mentality === 'very attacking') c *= 1.02;
    if (o.onLoss === 'counterpress') c *= 0.98;
    e.atk *= c; e.chaos *= 1.02;
  } else if (i.onWin === 'hold') { e.mid *= 1.02; e.atk *= 0.985; e.chaos *= 0.97; }
  // out of possession
  if (i.block === 'low') { e.def *= 1.04; e.oppMid *= 1.03; e.atk *= 0.97; } else if (i.block === 'high') { e.oppMid *= 0.97; e.def *= 0.985; e.fatigue *= 1.08; }
  if (i.line === 'high') { e.mid *= 1.02; e.def *= o.tempo === 'fast' || o.onWin === 'counter' ? 0.94 : 0.97; } else if (i.line === 'deep') { e.def *= 1.04; e.atk *= 0.97; e.oppMid *= 1.02; }
  if (i.press === 'high') { e.oppMid *= 0.96; e.fatigue *= 1.3; e.fouls *= 1.15; } else if (i.press === 'low') { e.oppMid *= 1.02; e.def *= 1.02; e.fatigue *= 0.85; }
  if (i.tackling === 'hard') { e.oppMid *= 0.985; e.fouls *= 1.3; } else if (i.tackling === 'stay') { e.fouls *= 0.8; e.def *= 0.99; }
  if (i.offside === 'on') e.def *= o.passing === 'direct' || o.tempo === 'fast' ? 0.97 : 1.015;
  // Coordinated team instructions matter more than isolated choices. Keep these
  // small: the underlying attack/defence ratio is raised to a power in the match engine.
  if (i.passing === 'short' && i.tempo === 'slow' && o.press === 'high' && o.block === 'high') e.mid *= 0.97;
  if (i.passing === 'direct' && i.onWin === 'counter' && o.line === 'high') e.atk *= 1.02;
  if (i.width === 'wide' && i.approach === 'flanks' && o.width === 'narrow') e.atk *= 1.02;
  if (i.onLoss === 'counterpress' && i.press === 'high' && o.passing === 'short') { e.oppMid *= 0.985; e.fatigue *= 1.035; }
  // A high engagement line with a deep defence leaves space between the lines.
  // Patient central build-up can use that space, unlike direct balls over the top.
  if (o.block === 'high' && o.line === 'deep' && i.approach === 'middle' && i.passing === 'short') e.atk *= 1.025;
  // Optional instructions are neutral for legacy saves. Keep effects modest.
  if (i.creativity === 'expressive') { e.atk *= 1.025; e.mid *= 0.985; e.chaos *= 1.025; }
  if (i.creativity === 'disciplined') { e.atk *= 0.985; e.mid *= 1.015; }
  if (i.overlap === 'overlap') { e.corners *= 1.12; e.def *= 0.98; e.fatigue *= 1.04; }
  if (i.overlap === 'hold') { e.def *= 1.015; e.corners *= 0.92; }
  if (i.crossing === 'low' && o.line === 'high') e.atk *= 1.015;
  if (i.crossing === 'high' && o.block === 'low') e.corners *= 1.1;
  if (i.distribution === 'short') e.mid *= o.press === 'high' ? 0.98 : 1.015;
  if (i.distribution === 'long') { e.mid *= 0.985; if (o.press === 'high') e.atk *= 1.02; }
  if (i.defWidth === 'narrow') e.def *= o.approach === 'flanks' ? 0.975 : 1.015;
  if (i.defWidth === 'wide') e.def *= o.approach === 'middle' ? 0.975 : 1.015;
  if (i.timeWasting === 'slow') { e.chaos *= 0.94; e.atk *= 0.975; }
  if (i.timeWasting === 'urgent') { e.chaos *= 1.04; e.def *= 0.985; e.fatigue *= 1.03; }
  return e;
}

/** How a computer-run side sets up: react to the scoreline, time remaining and relative strength. */
export function aiInstructions(minute: number, goalDiff: number, strengthRatio: number, opponentInstructions?: Partial<Instructions>): Instructions {
  const chase = { ...DEFAULT_INSTRUCTIONS, mentality: 'attacking' as const, press: 'high' as const, tempo: 'fast' as const, width: 'wide' as const, line: 'high' as const, passing: 'direct' as const, block: 'high' as const };
  const allIn = { ...chase, mentality: 'very attacking' as const };
  const protect = { ...DEFAULT_INSTRUCTIONS, mentality: 'defensive' as const, press: 'low' as const, tempo: 'slow' as const, width: 'narrow' as const, line: 'deep' as const, block: 'low' as const, onWin: 'hold' as const };
  const shutUpShop = { ...protect, mentality: 'very defensive' as const };

  // First choose the game-state plan, then make small matchup-specific adjustments.
  let plan: Instructions;
  if (minute >= 80 && goalDiff < 0) plan = allIn;
  else if (minute >= 85 && goalDiff > 0) plan = shutUpShop;
  else if (minute >= 60 && goalDiff <= -2) plan = allIn;
  else if (minute >= 60 && goalDiff < 0) plan = chase;
  else if (minute >= 70 && goalDiff >= 2) plan = protect;
  else if (minute >= 75 && goalDiff > 0) plan = protect;
  else if (minute >= 80 && goalDiff === 0 && strengthRatio > 1.1) plan = { ...DEFAULT_INSTRUCTIONS, mentality: 'positive', press: 'high', tempo: 'fast', onLoss: 'counterpress' };
  else if (minute >= 80 && goalDiff === 0 && strengthRatio < 0.9) plan = { ...DEFAULT_INSTRUCTIONS, mentality: 'cautious', line: 'deep', block: 'low', onWin: 'counter' };
  else if (strengthRatio < 0.9) plan = { ...DEFAULT_INSTRUCTIONS, mentality: 'cautious', line: 'deep', block: 'low', onWin: 'counter' };
  else if (strengthRatio > 1.1) plan = { ...DEFAULT_INSTRUCTIONS, mentality: 'positive', press: 'high', passing: 'short', onLoss: 'counterpress' };
  else plan = DEFAULT_INSTRUCTIONS;

  const opponent = withDefaults(opponentInstructions);
  const adapted = { ...plan };
  // Attack the space an opponent leaves: go around a narrow shape and over/through a high line.
  if (opponent.width === 'narrow' && plan.mentality !== 'very defensive' && plan.mentality !== 'defensive') {
    adapted.approach = 'flanks';
    adapted.width = 'wide';
  }
  if (opponent.line === 'high') {
    adapted.passing = 'direct';
    adapted.onWin = 'counter';
    if (plan.mentality !== 'very defensive') adapted.tempo = 'fast';
  }
  // Be patient against a passive press, but use quicker/direct distribution against an aggressive one.
  if (opponent.press === 'high' && plan.mentality !== 'very defensive') adapted.passing = 'direct';
  if (opponent.block === 'low' && plan.mentality !== 'very attacking' && plan.mentality !== 'very defensive') adapted.finalThird = 'shoot';

  // Respect the threat of quick transitions: a high line is an invitation to a direct counter.
  if ((opponent.onWin === 'counter' || opponent.tempo === 'fast' || opponent.passing === 'direct') &&
      plan.mentality !== 'very attacking') {
    adapted.line = 'deep';
    if (plan.mentality !== 'attacking') adapted.block = 'low';
  }
  // Protect the channels against teams committed to width and crossing.
  if ((opponent.width === 'wide' || opponent.approach === 'flanks') &&
      plan.mentality !== 'very attacking') {
    adapted.block = 'low';
    if (plan.mentality !== 'attacking') adapted.line = 'deep';
  }
  // Press a patient build-up only when it is safe to step up. Do not abandon a deep,
  // compact shape against a side that is also threatening counters or stretching the pitch.
  if (opponent.passing === 'short' && opponent.tempo === 'slow' &&
      opponent.onWin !== 'counter' && opponent.width !== 'wide' && opponent.approach !== 'flanks' &&
      plan.mentality !== 'very defensive' && plan.mentality !== 'defensive') {
    adapted.press = 'high';
    adapted.block = 'high';
  }
  return adapted;
}

/** Match evidence available to the computer manager at a tactical review. */
export interface TacticalFeedback {
  minute: number;
  goalDiff: number;
  xgFor: number;
  xgAgainst: number;
  shotsFor: number;
  shotsAgainst: number;
  condition: number;
  players: number;
  opponentPlayers: number;
}

/** Adjust the game-state plan conservatively, without reacting to a single chance. */
export function adaptToMatch(plan: Instructions, f: TacticalFeedback): Instructions {
  const next = { ...plan };
  const chasing = f.goalDiff < 0 && f.minute >= 60;
  if (f.players < f.opponentPlayers && !chasing) {
    next.line = 'deep';
    next.block = 'low';
    next.onLoss = 'regroup';
    next.press = 'medium';
    next.onWin = 'counter';
  }
  if (f.minute >= 45 && f.xgAgainst - f.xgFor >= 0.8 && f.shotsAgainst >= f.shotsFor + 4 && !chasing) {
    next.line = 'deep';
    next.onLoss = 'regroup';
    next.block = 'low';
  }
  // A team struggling to create shots can take more initiative, but not while protecting a lead.
  if (f.minute >= 45 && f.goalDiff <= 0 && f.players >= f.opponentPlayers &&
      f.shotsFor <= 3 && f.xgFor < 0.4 && !chasing) {
    next.tempo = 'normal';
    next.finalThird = 'shoot';
    if (next.mentality === 'balanced' || next.mentality === 'cautious') next.mentality = 'positive';
  }
  // Preserve late comeback urgency, but avoid exhausting a tired side with a double press.
  if (f.condition < 65) {
    if (next.press === 'high') next.press = 'medium';
    if (next.onLoss === 'counterpress') next.onLoss = 'mixed';
    if (!chasing && next.tempo === 'fast') next.tempo = 'normal';
  }
  return next;
}

export const describeInstructions = (i: Instructions) =>
  INSTRUCTION_OPTIONS.map((o) => `${o.label}: ${o.options.find((x) => x.value === i[o.key])?.label}`).join(' · ');
