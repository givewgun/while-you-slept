// Once in a long while two countries that are at war stop for an afternoon and play a game. You are the wind.
import { alive, the, V, peace } from '../culture/civ.js'; import { word } from '../culture/lang.js'; import { cap, clamp } from '../core/rng.js';
export const RULES = {
  goose: { t: 'The ball is a goose. It has been told, and it is not happy.' }, two: { t: 'There are two balls, so that nobody feels left out.' }, moon: { t: 'Nobody may come down until they are ready.' },
  square: { t: 'The ball is square, out of respect.' }, grow: { t: 'The ball gets a little bigger every time somebody touches it.' }, swap: { t: 'Every fifteen seconds they change their minds about whose goal is whose.' } };
export const LONG = 45; // seconds
const one = p => !p.died && !/s$/.test(p.name); // the early ones are called things like the Hearths, and do not field a team
export function yearMatch(sim) {
  const { w, rng } = sim, m = w.match; if (m && !m.done) { const gone = w.polities[m.a].died || w.polities[m.b].died; if (gone) { m.done = 1; return; } if (w.knock) m.until = Math.max(m.until || 0, w.year + 15); /* one visitor at a time */ else if (w.year > (m.until ||= m.y + 30)) alone(sim); return; }
  if (w.year % 3 || w.knock || (w.trial && !w.trial.done) || w.year < 300 || (m && w.year - m.y < 450)) return; const W = w.wars.filter(W => w.year - W.since >= 3 && one(w.polities[W.a]) && one(w.polities[W.b]))[0]; let a, b;
  if (W && rng.chance(.22)) { a = w.polities[W.a]; b = w.polities[W.b]; } else if ((!m || w.year - m.y > 900) && rng.chance(.02)) { const L = alive(w).filter(one).sort((x, y) => y.pop - x.pop).slice(0, 5); if (L.length < 2) return; [a, b] = rng.sample(L, 2); } else return;
  const L = w.langs[w.cultures[a.cul].lang] ?? w.langs[0], raw = word(L, rng, 'game'), name = cap(typeof raw === 'string' ? raw : raw.w || raw.word || 'Ball'), war = !!(W && a.id === W.a);
  const ev = sim.log({ type: 'match', w: 5, p: b.cap, c: war ? W.last ?? W.ev : null, a: ['N' + a.id, 'N' + b.id], text: sim.tell(war ? 'truce' : 'match', { n: the(a), N: cap(the(a)), m: the(b), M: cap(the(b)), g: name, v: V(sim, b.cap) }) });
  w.match = { y: w.year, a: a.id, b: b.id, p: b.cap, ev, name, war, rule: rng.pick(Object.keys(RULES)), done: 0 };
}
export const alone = sim => { const { rng } = sim; return settle(sim, rng.int(0, 3), rng.int(0, 3), 0); }; // nobody at the window
export function settle(sim, sa, sb, breath) { // how it ended, and what that does. The best thing that can happen is a draw
  const { w } = sim, m = w.match; if (!m || m.done) return null; m.done = 1; m.sa = sa; m.sb = sb; const a = w.polities[m.a], b = w.polities[m.b], draw = sa === sb, win = sa > sb ? a : b, lose = win === a ? b : a, hi = Math.max(sa, sb), lo = Math.min(sa, sb);
  const o = { n: the(win), N: cap(the(win)), m: the(lose), M: cap(the(lose)), g: m.name, s: hi === 0 ? 'nothing each' : draw ? `${hi} each` : `${hi} to ${lo || 'nothing'}`, v: V(sim, m.p) }, ev = sim.log({ type: 'played', w: 5, p: m.p, c: m.ev, a: ['N' + a.id, 'N' + b.id], text: sim.tell(draw ? 'drawn' : 'won', o) });
  if (draw) { for (const p of [a, b]) { p.stab = clamp(p.stab + .2); p.golden = Math.max(p.golden, 0) + 20; } w.calm = Math.max(w.calm || 0, w.year + 30); w.lucid = Math.max(0, w.lucid - 8); } else { win.golden = Math.max(win.golden, 0) + 25; win.stab = clamp(win.stab + .15); lose.stab = clamp(lose.stab - .06); }
  const W = w.wars.find(W => (W.a === a.id && W.b === b.id) || (W.a === b.id && W.b === a.id)); if (W) peace(sim, W, w.polities[W.a], w.polities[W.b], ev); a.rel[b.id] = b.rel[a.id] = draw ? .7 : .1;
  if (breath > .25) { sim.act('snore', m.p, ev, false, 'the wind took an interest in the game'); w.z += 250 + w.year * .5; } return ev;
}
// The game itself. A field 1000 long; y is up from the grass. Knows nothing about pictures
export const GOAL = 150, FIELD = 1000;
export class Play {
  constructor(rule, rnd = Math.random) { this.rule = rule; this.rnd = rnd; this.t = 0; this.sa = this.sb = 0; this.air = 1; this.used = 0; this.flip = 0; this.wait = .9; this.last = null; this.kids = [0, 1].flatMap(side => [170, 300, 430].map((d, i) => ({ side, i, x: side ? FIELD - d : d, home: side ? FIELD - d : d, y: 0, vx: 0, vy: 0, cool: 0, face: side ? -1 : 1 }))); this.serve(); }
  serve() { this.balls = Array.from({ length: this.rule === 'two' ? 2 : 1 }, (_, i) => ({ x: FIELD / 2 + (i ? 60 : 0) - (this.rule === 'two' ? 30 : 0), y: 260, vx: (this.rnd() - .5) * 120, vy: 60, r: 19, spin: 0, flap: 1 + this.rnd() })); }
  get over() { return this.t >= LONG; }
  // wind: { x, y } where you are breathing out, or null. Returns what happened, for the noises
  step(dt, wind) {
    const out = []; if (this.over) return out; if (this.wait > 0) { this.wait -= dt; return out; } this.t += dt; const low = this.rule === 'moon', g = low ? 210 : 560, was = this.flip; this.flip = this.rule === 'swap' ? Math.floor(this.t / 15) % 2 : 0; if (was !== this.flip) out.push('swap');
    const blow = wind && this.air > 0; if (blow) { this.air = Math.max(0, this.air - dt * .3); this.used += dt; } else this.air = Math.min(1, this.air + dt * .16); this.blowing = !!blow;
    for (const b of this.balls) {
      if (blow) { const dx = b.x - wind.x, dy = b.y - wind.y, d = Math.hypot(dx, dy) || 1, f = 1500 * Math.exp(-d / 260); b.vx += dx / d * f * dt; b.vy += dy / d * f * dt; }
      if (this.rule === 'goose' && (b.flap -= dt) < 0) { b.flap = 1.1 + this.rnd() * 1.8; b.vy = Math.max(b.vy, 0) + 110 + this.rnd() * 130; b.vx += (this.rnd() - .5) * 420; out.push('honk'); }
      b.vy -= g * dt * (this.rule === 'goose' ? .85 : 1); b.vx *= 1 - .16 * dt; b.vy *= 1 - .12 * dt; b.vx = clamp(b.vx, -780, 780); b.vy = clamp(b.vy, -700, 560); b.x += b.vx * dt; b.y += b.vy * dt; b.spin += b.vx * dt / b.r;
      if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * .66; b.vx *= .9; if (this.rule === 'square' && b.vy > 40) { b.vx += (this.rnd() - .5) * 340; b.vy += this.rnd() * 130; } if (b.vy > 90) out.push('bounce'); }
      if (b.y > 470 - b.r) { b.y = 470 - b.r; b.vy = -Math.abs(b.vy) * .5; }
      const L = b.x < b.r + 6, R = b.x > FIELD - b.r - 6; if (L || R) { if (b.y < GOAL) { const own = (L ? 0 : 1) ^ this.flip; if (own) this.sa++; else this.sb++; this.last = own ? 0 : 1; out.push('goal'); this.wait = 1.5; for (const k of this.kids) k.cheer = k.side === this.last ? 1.5 : 0; this.serve(); return out; } b.x = L ? b.r + 6 : FIELD - b.r - 6; b.vx = -b.vx * .7; }
    }
    for (const k of this.kids) { // the nearest on each side runs at the ball, the others hang about
      k.cool -= dt; k.cheer = Math.max(0, (k.cheer || 0) - dt); const b = this.balls.reduce((p, q) => (Math.abs(q.x - k.x) < Math.abs(p.x - k.x) ? q : p)), mate = this.kids.filter(q => q.side === k.side), first = mate.every(q => q === k || Math.abs(q.x - b.x) >= Math.abs(k.x - b.x)), dir = (k.side ? -1 : 1) * (this.flip ? -1 : 1), to = first ? b.x - dir * 16 : (this.flip ? FIELD - k.home : k.home) + (b.x - FIELD / 2) * .35, d = to - k.x, sp = first ? 172 : 105;
      k.vx += (clamp(d * 4, -sp, sp) - k.vx) * Math.min(1, dt * 6); k.x = clamp(k.x + k.vx * dt, 24, FIELD - 24); if (Math.abs(k.vx) > 14) k.face = Math.sign(k.vx); if (k.y > 0 || k.vy > 0) { k.vy -= g * dt; k.y += k.vy * dt; if (k.y <= 0) { k.y = 0; k.vy = 0; } } else if (first && Math.abs(b.x - k.x) < 70 && b.y > 95 && b.y < 230 && this.rnd() < dt * 5) k.vy = low ? 230 : 330;
      if (k.cool <= 0 && Math.abs(b.x - k.x) < 36 + b.r * .5 && b.y < k.y + 92 && b.y + b.r > k.y) { k.cool = .45; k.hit = .25; b.vx = dir * (270 + this.rnd() * 400) + (this.rnd() - .5) * 200; b.vy = 90 + this.rnd() * 250; if (this.rule === 'grow') b.r = Math.min(62, b.r + 3); out.push('kick'); } k.hit = Math.max(0, (k.hit || 0) - dt); }
    return out;
  }
}
