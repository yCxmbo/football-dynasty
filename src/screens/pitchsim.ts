/* A continuous picture of a live match for the pitch view.

   The match engine decides everything (it plays minute by minute and reports events, not positions). This module only
   animates it: 22 players move all the time with real speeds and acceleration, the shapes slide with the ball, the
   nearest defenders press and cover, and the ball is dribbled, passed, intercepted and tackled for. Who keeps the ball
   follows the engine's possession share. Goals, saves and chances from the engine play out as a scripted attack that
   ends the way the engine said; the picture never puts the ball in the net on its own and never takes a shot unless the
   engine reported one, so its attacks break down at the box instead.

   Units are metres on a 105 x 68 pitch; home attacks towards x = 105. */

import { FORMATION_LAYOUT, type Formation } from '../engine/match';

export type Side = 'home' | 'away';
export const PITCH_L = 105, PITCH_W = 68;
const GOAL_HALF = 3.66; // half the goal mouth

export interface SimPlayer { id: string; side: Side; slot: number; gk: boolean; x: number; y: number; vx: number; vy: number; phase: number }
export interface SimTeam { ids: Array<string | null | undefined>; formation: Formation; defFormation?: Formation }
export type ScriptKind = 'goal' | 'save' | 'wide';
export interface Flash { kind: ScriptKind | 'goalkick'; id: number }

interface Flight { kind: 'pass' | 'shot'; fx: number; fy: number; tx: number; ty: number; t: number; dur: number; peak: number; to: string | null; out?: ScriptKind }
interface Script { kind: ScriptKind; side: Side; shooter?: string; stage: 'build' | 'shot' | 'after'; timer: number }

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
const other = (s: Side): Side => (s === 'home' ? 'away' : 'home');
const dir = (s: Side) => (s === 'home' ? 1 : -1);
/** Distance from a side's own goal line. */
const depthOf = (s: Side, x: number) => (s === 'home' ? x : PITCH_L - x);
const xOf = (s: Side, u: number) => (s === 'home' ? u : PITCH_L - u);

/** A small seeded random generator, so tests can replay a run. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class PitchSim {
  players = new Map<string, SimPlayer>();
  ball = { x: PITCH_L / 2, y: PITCH_W / 2, h: 0, vx: 0, vy: 0 };
  owner: string | null = null;
  /** The side that had the ball last (shapes keep attacking while it's loose). */
  inPossession: Side = 'home';
  flash: Flash | null = null;
  /** True while a scripted goal is being shown, until the restart. */
  scoring = false;
  time = 0;
  private flight: Flight | null = null;
  private script: Script | null = null;
  private queued: Script | null = null;
  private decide = 0.6;
  private restart = 0; // seconds of a pause before a kickoff or goal kick
  private restartSide: Side = 'home';
  private restartKind: 'kickoff' | 'goalkick' = 'kickoff';
  private flashes = 0;
  private teams: Record<Side, SimTeam> = { home: { ids: [], formation: '4-4-2' }, away: { ids: [], formation: '4-4-2' } };
  /** The home side's share of possession, 0–1. */
  homeShare = 0.5;

  constructor(private rand: () => number = Math.random) {}

  /** Keeps the players in step with the elevens (substitutions, red cards, formation changes). */
  sync(home: SimTeam, away: SimTeam, homeShare: number) {
    this.teams = { home, away };
    this.homeShare = clamp(homeShare, 0.2, 0.8);
    const keep = new Set<string>();
    for (const side of ['home', 'away'] as const) {
      this.teams[side].ids.forEach((id, slot) => {
        if (!id) return;
        keep.add(id);
        const p = this.players.get(id);
        if (p) { p.slot = slot; p.gk = slot === 0; p.side = side; return; }
        const a = this.kickoffSpot(side, slot);
        // a substitute comes on from the touchline nearest his position
        const fresh = this.players.size >= 2;
        this.players.set(id, { id, side, slot, gk: slot === 0, x: a.x, y: fresh ? (a.y < PITCH_W / 2 ? 0.5 : PITCH_W - 0.5) : a.y, vx: 0, vy: 0, phase: this.rand() * Math.PI * 2 });
      });
    }
    for (const id of [...this.players.keys()]) if (!keep.has(id)) {
      this.players.delete(id);
      if (this.owner === id) this.owner = null;
      if (this.flight?.to === id) this.flight.to = null;
    }
  }

  /** Lines both teams up in their own halves with `side` to kick off. */
  kickoff(side: Side) {
    for (const p of this.players.values()) { const a = this.kickoffSpot(p.side, p.slot); p.x = a.x; p.y = a.y; p.vx = 0; p.vy = 0; }
    const taker = this.forward(side, PITCH_L / 2, PITCH_W / 2);
    this.flight = null; this.script = null; this.scoring = false; this.restart = 0;
    this.ball = { x: PITCH_L / 2, y: PITCH_W / 2, h: 0, vx: 0, vy: 0 };
    if (taker) { taker.x = PITCH_L / 2 - dir(side) * 0.6; taker.y = PITCH_W / 2; }
    this.owner = taker?.id ?? null;
    this.inPossession = side;
    this.decide = 0.5;
  }

  /** An engine event to show: the attacking side and how it ended. */
  event(kind: ScriptKind, side: Side) {
    const s: Script = { kind, side, stage: 'build', timer: 0 };
    if (!this.script && this.restart <= 0) this.begin(s);
    else if (!this.queued || kind === 'goal' || this.queued.kind !== 'goal') this.queued = s; // a goal is never dropped for a lesser moment
  }

  /** Advances the picture by `dt` seconds of match time. */
  step(dt: number) {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    if (this.restart > 0) {
      this.restart -= dt;
      this.moveAll(dt, true);
      if (this.restart <= 0) {
        if (this.restartKind === 'kickoff') this.kickoff(this.restartSide); else this.goalKick(this.restartSide);
        if (this.queued) { const q = this.queued; this.queued = null; this.begin(q); }
      }
      return;
    }
    this.runScript(dt);
    this.moveAll(dt, false);
    this.moveBall(dt);
    if (!this.script) { this.tackles(dt); this.decideCarrier(dt); }
  }

  // ---------------------------------------------------------------------------------------------- shape and movement

  private layout(side: Side, attacking: boolean) {
    const t = this.teams[side];
    const f = attacking ? t.formation : t.defFormation ?? t.formation;
    return FORMATION_LAYOUT[f] ?? FORMATION_LAYOUT['4-4-2'];
  }

  private kickoffSpot(side: Side, slot: number) {
    const [lx, ly] = this.layout(side, true)[slot] ?? [50, 50];
    const d = (100 - ly) / 100;
    const u = slot === 0 ? 2.5 : Math.min(PITCH_L / 2 - 1.5, 4 + d * 50);
    const v = (side === 'home' ? lx : 100 - lx) / 100 * PITCH_W;
    return { x: xOf(side, u), y: v };
  }

  /** Where a player wants to stand right now if he has no job: his slot, moved with the ball and the phase of play. */
  private anchor(p: SimPlayer) {
    const attacking = this.inPossession === p.side;
    const [lx, ly] = this.layout(p.side, attacking)[p.slot] ?? [50, 50];
    const d = (100 - ly) / 100;
    const bu = depthOf(p.side, this.ball.x);
    let u: number, v = (p.side === 'home' ? lx : 100 - lx) / 100 * PITCH_W;
    if (p.gk) {
      u = clamp(2 + (bu - 25) * 0.07, 1.5, 10);
      v = PITCH_W / 2 + (this.ball.y - PITCH_W / 2) * 0.18;
      return { x: xOf(p.side, u), y: v };
    }
    if (attacking) {
      u = clamp(18 + d * 46 + (bu - 50) * 0.62, 8, 99);
      if (d > 0.55) u = Math.max(u, Math.min(PITCH_L - 9, bu + (d - 0.45) * 32)); // forwards run beyond the ball
      v = PITCH_W / 2 + (v - PITCH_W / 2) * 1.1;
      v += (this.ball.y - v) * 0.18;
    } else {
      u = clamp(12 + d * 36 + (bu - 50) * 0.58, 7, 92);
      v = PITCH_W / 2 + (v - PITCH_W / 2) * 0.85;
      v += (this.ball.y - v) * 0.35;
    }
    // nobody stands still: a slow drift around the spot
    u += Math.sin(this.time * 0.7 + p.phase) * 1.6;
    v += Math.cos(this.time * 0.55 + p.phase * 1.3) * 2.2;
    return { x: xOf(p.side, u), y: clamp(v, 1.5, PITCH_W - 1.5) };
  }

  private moveAll(dt: number, walking: boolean) {
    const target = this.ballTarget();
    // defenders' jobs: the nearest presses the ball, the next covers between it and goal
    const def = other(this.inPossession);
    const chasers = [...this.players.values()].filter((p) => p.side === def && !p.gk)
      .sort((a, b) => dist(a.x, a.y, target.x, target.y) - dist(b.x, b.y, target.x, target.y));
    const presser = this.script && this.script.stage !== 'build' ? undefined : chasers[0];
    const cover = chasers[1];
    const loose = !this.owner && !this.flight;
    const nearest: Partial<Record<Side, SimPlayer>> = {};
    if (loose) for (const s of ['home', 'away'] as const) nearest[s] = [...this.players.values()].filter((p) => p.side === s && !p.gk).sort((a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y))[0];

    for (const p of this.players.values()) {
      let tx: number, ty: number, speed = 4.2;
      if (walking) { const a = this.restartKind === 'kickoff' ? this.kickoffSpot(p.side, p.slot) : this.anchor(p); tx = a.x; ty = a.y; speed = 2.6; }
      else if (p.id === this.owner) {
        // the carrier runs at goal, weaving a little
        const gx = p.side === 'home' ? PITCH_L : 0;
        tx = p.x + dir(p.side) * 8; ty = p.y + (PITCH_W / 2 - p.y) * 0.12 + Math.sin(this.time * 1.3 + p.phase) * 3;
        if (Math.abs(gx - p.x) < 12) tx = p.x; // don't dribble into the goal
        speed = this.script?.shooter === p.id ? 7 : 5.8;
      } else if (this.flight?.to === p.id) { tx = this.flight.tx; ty = this.flight.ty; speed = 6.8; }
      else if (this.script?.shooter === p.id && this.script.stage === 'build') { const b = this.boxSpot(p.side); tx = b.x; ty = b.y; speed = 7; }
      else if (p.gk && this.flight?.kind === 'shot' && p.side !== this.inPossession) { tx = p.x; ty = this.flight.out === 'save' ? this.flight.ty : clamp(this.flight.ty, PITCH_W / 2 - 3, PITCH_W / 2 + 3); speed = 6; }
      else if (loose && nearest[p.side] === p) { tx = this.ball.x; ty = this.ball.y; speed = 6.5; }
      else if (p === presser) { tx = target.x; ty = target.y; speed = 5.4; }
      else if (p === cover) { const gx = xOf(p.side, 0); tx = target.x + (gx - target.x) * 0.3; ty = target.y + (PITCH_W / 2 - target.y) * 0.3; speed = 5.2; }
      else { const a = this.anchor(p); tx = a.x; ty = a.y; const far = dist(p.x, p.y, tx, ty); speed = far > 12 ? 6 : far > 5 ? 4.6 : 2.6; }

      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
      const want = Math.min(speed, d * 1.8); // ease into the spot
      const k = Math.min(1, dt * 4.5);
      p.vx += (dx / d * want - p.vx) * k;
      p.vy += (dy / d * want - p.vy) * k;
      p.x = clamp(p.x + p.vx * dt, 0.5, PITCH_L - 0.5);
      p.y = clamp(p.y + p.vy * dt, 0.5, PITCH_W - 0.5);
    }
  }

  private ballTarget() {
    if (this.flight) return { x: this.flight.tx, y: this.flight.ty };
    return { x: this.ball.x, y: this.ball.y };
  }

  private boxSpot(side: Side) { return { x: xOf(side, PITCH_L - 15), y: PITCH_W / 2 + Math.sin(this.time * 0.9) * 6 }; }

  private teammates(p: SimPlayer) { return [...this.players.values()].filter((q) => q.side === p.side && q.id !== p.id); }
  private opponents(side: Side) { return [...this.players.values()].filter((q) => q.side !== side); }
  private forward(side: Side, x: number, y: number) {
    const own = [...this.players.values()].filter((p) => p.side === side && !p.gk);
    return own.sort((a, b) => depthOf(side, b.x) - depthOf(side, a.x) - (dist(b.x, b.y, x, y) - dist(a.x, a.y, x, y)) * 0.05)[0];
  }
  private share(side: Side) { return side === 'home' ? this.homeShare : 1 - this.homeShare; }

  // ---------------------------------------------------------------------------------------------- the ball

  private moveBall(dt: number) {
    const f = this.flight;
    if (f) {
      f.t += dt;
      const s = Math.min(1, f.t / f.dur);
      this.ball.x = f.fx + (f.tx - f.fx) * s;
      this.ball.y = f.fy + (f.ty - f.fy) * s;
      this.ball.h = f.peak * 4 * s * (1 - s);
      if (s >= 1) this.land(f);
      return;
    }
    this.ball.h = 0;
    const o = this.owner ? this.players.get(this.owner) : undefined;
    if (o) { this.ball.x = clamp(o.x + dir(o.side) * 0.8, 0, PITCH_L); this.ball.y = o.y + 0.4; this.inPossession = o.side; return; }
    // loose: it rolls and slows; the first man to it has it
    this.ball.x = clamp(this.ball.x + this.ball.vx * dt, 0.5, PITCH_L - 0.5);
    this.ball.y = clamp(this.ball.y + this.ball.vy * dt, 0.5, PITCH_W - 0.5);
    this.ball.vx *= 1 - Math.min(1, dt * 1.4); this.ball.vy *= 1 - Math.min(1, dt * 1.4);
    let best: SimPlayer | undefined, bd = 1.3;
    for (const p of this.players.values()) { const d = dist(p.x, p.y, this.ball.x, this.ball.y); if (d < bd) { bd = d; best = p; } }
    if (best) this.give(best);
  }

  private give(p: SimPlayer) { this.owner = p.id; this.inPossession = p.side; this.flight = null; this.decide = 0.4 + this.rand() * 0.6; }

  private land(f: Flight) {
    this.flight = null;
    if (f.kind === 'shot') {
      const att = this.inPossession, def = other(att);
      if (f.out === 'goal') { this.ball.vx = 0; this.ball.vy = 0; this.owner = null; this.after('kickoff', def, 2.2); return; }
      if (f.out === 'save') { const gk = [...this.players.values()].find((p) => p.side === def && p.gk); if (gk) { this.give(gk); this.decide = 1.2; } this.endScript(); return; }
      this.owner = null; this.ball.vx = dir(att) * 4; this.after('goalkick', def, 1.4); return;
    }
    const to = f.to ? this.players.get(f.to) : undefined;
    if (to && dist(to.x, to.y, f.tx, f.ty) < 3) { this.give(to); return; }
    this.owner = null; this.ball.vx = (f.tx - f.fx) / f.dur * 0.25; this.ball.vy = (f.ty - f.fy) / f.dur * 0.25;
  }

  private after(kind: 'kickoff' | 'goalkick', side: Side, secs: number) {
    this.restartKind = kind; this.restartSide = side; this.restart = secs;
    if (kind === 'goalkick') { this.flash = { kind: 'goalkick', id: ++this.flashes }; this.endScript(); }
  }

  private goalKick(side: Side) {
    const gk = [...this.players.values()].find((p) => p.side === side && p.gk);
    this.flight = null;
    if (gk) { gk.x = xOf(side, 5); gk.y = PITCH_W / 2 + (this.rand() - 0.5) * 8; this.give(gk); this.decide = 0.8; }
    else this.owner = null;
    this.scoring = false;
  }

  private pass(from: SimPlayer, to: SimPlayer, opts: { safe?: boolean } = {}) {
    // lead the receiver a little
    const tx = clamp(to.x + to.vx * 0.5 + dir(to.side) * 1.5, 1, PITCH_L - 1), ty = clamp(to.y + to.vy * 0.5, 1, PITCH_W - 1);
    const d = dist(from.x, from.y, tx, ty);
    let rx = tx, ry = ty, receiver: SimPlayer = to;
    if (!opts.safe) {
      let ok = 0.86 + this.share(from.side) * 0.14;
      if (depthOf(from.side, tx) > PITCH_L - 18) ok *= 0.55; // balls into the box are mostly cleared: the engine decides the shots
      if (d > 30) ok *= 0.85;
      if (this.rand() > ok) {
        // cut out by the defender nearest the line of the pass
        let best: SimPlayer | undefined, bd = Infinity, bs = 0.5;
        for (const q of this.opponents(from.side)) {
          if (q.gk) continue;
          const s = clamp(((q.x - from.x) * (tx - from.x) + (q.y - from.y) * (ty - from.y)) / (d * d || 1), 0.25, 0.95);
          const e = dist(q.x, q.y, from.x + (tx - from.x) * s, from.y + (ty - from.y) * s);
          if (e < bd) { bd = e; best = q; bs = s; }
        }
        if (best) { receiver = best; rx = from.x + (tx - from.x) * bs; ry = from.y + (ty - from.y) * bs; }
      }
    }
    const len = dist(from.x, from.y, rx, ry);
    this.owner = null;
    this.flight = { kind: 'pass', fx: this.ball.x, fy: this.ball.y, tx: rx, ty: ry, t: 0, dur: 0.2 + len / 17, peak: len > 26 ? 2.2 + len / 30 : 0.15, to: receiver.id };
  }

  private shoot(p: SimPlayer, out: ScriptKind) {
    const gx = p.side === 'home' ? PITCH_L : 0;
    const side = this.rand() < 0.5 ? -1 : 1;
    const ty = out === 'wide' ? PITCH_W / 2 + side * (GOAL_HALF + 1.5 + this.rand() * 4) : PITCH_W / 2 + side * this.rand() * (GOAL_HALF - 0.8);
    const tx = out === 'goal' ? gx + dir(p.side) * 1.2 : out === 'save' ? gx - dir(p.side) * 1.5 : gx + dir(p.side) * 2.5;
    const len = dist(p.x, p.y, tx, ty);
    this.owner = null;
    this.flight = { kind: 'shot', fx: this.ball.x, fy: this.ball.y, tx, ty, t: 0, dur: 0.15 + len / 28, peak: out === 'wide' && this.rand() < 0.5 ? 2.5 : 0.6, to: null, out };
    if (out === 'goal') { this.flash = { kind: 'goal', id: ++this.flashes }; this.scoring = true; }
    else this.flash = { kind: out, id: ++this.flashes };
    if (this.script) this.script.stage = 'shot';
  }

  // ---------------------------------------------------------------------------------------------- open play

  private tackles(dt: number) {
    const c = this.owner ? this.players.get(this.owner) : undefined;
    if (!c || this.flight) return;
    const rate = 0.05 + (1 - this.share(c.side)) * 0.35;
    for (const q of this.opponents(c.side)) {
      if (q.gk || dist(q.x, q.y, c.x, c.y) > 1.4) continue;
      if (this.rand() < rate * dt) { this.give(q); this.decide = 0.6; return; }
    }
  }

  private decideCarrier(dt: number) {
    const c = this.owner ? this.players.get(this.owner) : undefined;
    if (!c || this.flight) return;
    this.decide -= dt;
    if (this.decide > 0) return;
    const press = Math.min(...this.opponents(c.side).map((q) => dist(q.x, q.y, c.x, c.y)));
    const deep = depthOf(c.side, c.x);
    if (!c.gk && press > 5 && deep < PITCH_L - 25 && this.rand() < 0.6) { this.decide = 0.5 + this.rand() * 0.6; return; } // space: keep going
    const mates = this.teammates(c).filter((q) => !q.gk || deep < 30);
    let best: SimPlayer | undefined, bs = -Infinity;
    for (const q of mates) {
      const d = dist(c.x, c.y, q.x, q.y);
      if (d < 5 || d > 48) continue;
      const open = Math.min(10, ...this.opponents(c.side).map((o) => dist(o.x, o.y, q.x, q.y)));
      const gain = clamp(depthOf(c.side, q.x) - deep, -15, 25);
      const s = gain * (c.gk ? 0.2 : 0.85) + open * 0.9 - Math.abs(d - 18) * 0.12 + this.rand() * 5;
      if (s > bs) { bs = s; best = q; }
    }
    if (best) this.pass(c, best); else this.decide = 0.4;
  }

  // ---------------------------------------------------------------------------------------------- scripted moments

  private begin(s: Script) {
    this.script = s;
    const own = this.owner ? this.players.get(this.owner) : undefined;
    if (!own || own.side !== s.side) {
      // the attacking side wins the ball back where it is
      const near = [...this.players.values()].filter((p) => p.side === s.side && !p.gk).sort((a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y))[0];
      if (near) { this.flight = null; this.give(near); this.ball.x = near.x; this.ball.y = near.y; }
    }
    s.shooter = this.forward(s.side, xOf(s.side, PITCH_L - 15), PITCH_W / 2)?.id;
    this.decide = 0.25;
  }

  private endScript() {
    this.script = null;
    if (this.queued && this.restart <= 0) { const q = this.queued; this.queued = null; this.begin(q); }
  }

  private runScript(dt: number) {
    const s = this.script;
    if (!s || s.stage !== 'build') return;
    s.timer += dt;
    const shooter = s.shooter ? this.players.get(s.shooter) : undefined;
    if (!shooter) { this.endScript(); return; }
    if (this.flight) return;
    const c = this.owner ? this.players.get(this.owner) : undefined;
    if (!c || c.side !== s.side) { this.begin(s); return; }
    if (c.id === shooter.id) {
      const range = PITCH_L - depthOf(c.side, c.x);
      if (range < 20 || s.timer > 3.5) this.shoot(c, s.kind);
      return;
    }
    this.decide -= dt;
    if (this.decide > 0) return;
    const range = PITCH_L - depthOf(shooter.side, shooter.x);
    // one or two quick passes, then the final ball to the shooter once he's near the box
    if (range < 30 || s.timer > 1.6) this.pass(c, shooter, { safe: true });
    else {
      const link = this.teammates(c).filter((q) => !q.gk && q.id !== shooter.id && depthOf(c.side, q.x) > depthOf(c.side, c.x)).sort((a, b) => depthOf(c.side, b.x) - depthOf(c.side, a.x))[0];
      this.pass(c, link ?? shooter, { safe: true });
    }
    this.decide = 0.3;
  }
}

/** True for engine 'chance' events that describe a shot (some describe a change of approach or late drama). */
export const isShotChance = (text: string) => !/throw caution|shut up shop|steadier shape|Late drama/i.test(text);
