// The first small thing, played by hand. The soup below never touches the dream: it only counts what you did, and settleCell() tells the dream about it.
import { clamp, num, list, fork } from '../core/rng.js';
import { living, speciate } from '../life/ecology.js';
import { express } from '../life/genome.js';
import { alive, V, the } from '../culture/civ.js';
import { TID } from '../culture/tech.js';

export const LONG = 90, NEED = [0, 16, 46, 92]; // seconds at most, and how full you are at each size
const GIRTH = [13, 21, 32], STILL = [9, 13, 18], TAU = Math.PI * 2;

// what you did most of -> what the young are born with. Gentler than an itch: it was only a drop of water
export const TASTE = {
  green: { n: 'a liking for greens', k: 'greens', f: g => { g.diet -= .15; g.breed += .12; } },
  beast: { n: 'more mouth than before', k: 'mouth', f: g => { g.fierce += .15; g.diet += .25; g.mouth += .3; } },
  crumb: { n: 'a good appetite', k: 'appetite', f: g => { g.size += .1; } },
  fled: { n: 'an eye for the way out', k: 'exits', f: g => { g.eyes += 1; g.fins += .3; } },
  eaten: { n: 'a thicker skin', k: 'skin', f: g => { g.shell += .3; } },
  little: { n: 'a great deal of patience', k: 'patience', f: g => { g.social += .15; g.size -= .02; } },
};
const WORTH = { green: 1, beast: 2, crumb: 2.2, fled: 1.5, eaten: 3 };

// one drop of warm water, in units of its own. `box` is half of what can be seen of it
export class Soup {
  constructor(seed, { calm = false, box = { w: 130, h: 150 } } = {}) {
    this.r = fork('soup', seed); this.calm = calm; this.box = box; this.R = 1300; this.t = 0; this.full = 0; this.step = 0; this.over = false; this.split = false; this.safe = 1.5;
    this.did = { green: 0, beast: 0, crumb: 0, fled: 0, eaten: 0 }; this.me = { x: 0, y: 0, vx: 0, vy: 0, r: (calm ? STILL : GIRTH)[0], a: 0 }; this.things = []; this.news = []; this.stock(true);
  }
  crowd() { const { box: b, me, calm } = this, L = Math.hypot(b.w, b.h) + me.r * 8; return Math.round(calm ? clamp(b.w * b.h * 4 / (me.r * me.r * 40), 12, 24) : clamp(L * L * Math.PI / (me.r * me.r * 55), 18, 46)); }
  stock(first) { // what drifts away behind you comes back in front, sized to suit
    const { r, me, box: b, calm } = this, far = Math.hypot(b.w, b.h); if (!calm) this.things = this.things.filter(o => Math.hypot(o.x - me.x, o.y - me.y) < far + me.r * 14);
    for (let tries = 0; this.things.length < this.crowd() && tries < 80; tries++) {
      const a = r.next() * TAU, d = first ? r.range(me.r * 7, far + me.r * 8) : r.range(far + me.r * 2.5, far + me.r * 9); let x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d;
      if (calm) { x = r.range(-.92, .92) * b.w; y = r.range(-.9, .9) * b.h; if (Math.hypot(x - me.x, y - me.y) < me.r * 6) continue; } else if (Math.hypot(x, y) > this.R - me.r * 2) continue;
      const big = this.things.filter(o => o.kind === 'beast' && o.r > me.r * 1.15).length, k = r.next(), kind = k < .56 ? 'green' : k < .63 ? 'crumb' : 'beast';
      const large = kind === 'beast' && r.chance(.4) && big < (calm ? 1 + (this.step > 0) : 4) && this.t + (first ? 0 : 9) > 4, size = kind === 'green' ? r.range(.32, .5) : kind === 'crumb' ? r.range(.4, .6) : large ? r.range(1.35, 2.1) : r.chance(.2) ? r.range(.9, 1.1) : r.range(.45, .75);
      this.things.push({ kind, x, y, vx: 0, vy: 0, r: me.r * size, a: r.next() * TAU, k: r.next() * 1e4 | 0, born: this.t, tired: 0, hunt: 0 });
    }
  }
  tell(k, x, y) { this.news.push({ k, x, y }); }
  eats(o) { return o.kind !== 'beast' || o.r < this.me.r * .85; }
  fears(o) { return o.kind === 'beast' && o.r > this.me.r * 1.15; }
  tick(dt, want) { // want: { x, y }, no longer than 1
    if (this.over) return; const { me, r, calm, did, box: b } = this, u = me.r, pace = calm ? .6 : 1; this.t += dt; this.safe -= dt;
    const top = u * (calm ? 6 : 8), q = 1 - Math.exp(-dt * 5); me.vx += (want.x * top - me.vx) * q; me.vy += (want.y * top - me.vy) * q; me.x += me.vx * dt; me.y += me.vy * dt; if (Math.hypot(want.x, want.y) > .1) me.a = Math.atan2(me.vy, me.vx);
    if (calm) { me.x = clamp(me.x, -b.w + u, b.w - u); me.y = clamp(me.y, -b.h + u, b.h - u); } else { const d = Math.hypot(me.x, me.y), m = this.R - u; if (d > m) { me.x *= m / d; me.y *= m / d; } }
    for (const o of this.things) {
      const dx = me.x - o.x, dy = me.y - o.y, d = Math.hypot(dx, dy) || 1; let vx = Math.cos(o.a) * u * .5, vy = Math.sin(o.a) * u * .5;
      if (o.kind === 'green') { vx *= .3; vy *= .3; } else if (o.kind === 'crumb') { vx = 0; vy = u * .7; }
      else {
        o.tired -= dt; if (r.chance(dt * .7)) o.a += r.range(-1.2, 1.2); vx *= 3; vy *= 3;
        if (this.fears(o)) {
          if (o.hunt > 0) { o.hunt -= dt; o.a = Math.atan2(dy, dx); vx = dx / d * u * 5.4; vy = dy / d * u * 5.4; if (o.hunt <= 0 || d > u * 11) { o.hunt = 0; o.tired = 7; did.fled++; this.tell('fled', o.x, o.y); } }
          else if (o.tired <= 0 && this.safe <= 0 && d < u * (calm ? 3.5 : 5.5) + o.r) { o.hunt = 2.6; this.tell('hunt', o.x, o.y); }
        } else if (o.hunt > 0) o.hunt = 0; else if (this.eats(o) && d < u * 4.6) { o.a = Math.atan2(-dy, -dx); vx = -dx / d * u * 4.4; vy = -dy / d * u * 4.4; }
      }
      if (o.kind !== 'beast' && d < u * 2.6) { vx = dx / d * u * 6; vy = dy / d * u * 6; } // you breathe in
      const p = 1 - Math.exp(-dt * (o.kind === 'beast' ? 4 : 9)); o.vx += (vx * pace - o.vx) * p; o.vy += (vy * pace - o.vy) * p; o.x += o.vx * dt; o.y += o.vy * dt;
      if (calm) { if (Math.abs(o.x) > b.w * .96 || Math.abs(o.y) > b.h * .96) { o.a = Math.atan2(-o.y, -o.x); o.x = clamp(o.x, -b.w * .96, b.w * .96); if (o.kind === 'crumb' && o.y > 0) o.y = -b.h * .95; o.y = clamp(o.y, -b.h * .96, b.h * .96); } } else if (Math.hypot(o.x, o.y) > this.R - o.r) { const m = (this.R - o.r) / Math.hypot(o.x, o.y); o.x *= m; o.y *= m; o.a += 2; }
      if (this.eats(o)) { if (d < u * 1.1 + o.r * .5) { o.gone = 1; did[o.kind]++; this.full += { green: 1, beast: 3, crumb: 4 }[o.kind]; this.tell(o.kind, o.x, o.y); } }
      else if (this.fears(o)) { if (d < o.r * .85 + u * .25 && this.safe <= 0) { did.eaten++; this.safe = calm ? 4 : 2.6; o.hunt = 0; o.tired = 6; this.full = Math.max(NEED[this.step], this.full - 5); me.x += dx / d * o.r * 1.5; me.y += dy / d * o.r * 1.5; me.vx = dx / d * top * 1.4; me.vy = dy / d * top * 1.4; this.tell('eaten', o.x, o.y); } }
      else if (d < u + o.r) { const s = (u + o.r - d) / d; me.x += dx * s; me.y += dy * s; } // a cousin. You bump, and say nothing
    }
    this.things = this.things.filter(o => !o.gone); if (this.step < 2 && this.full >= NEED[this.step + 1]) { this.step++; me.r = (calm ? STILL : GIRTH)[this.step]; this.safe = Math.max(this.safe, 1.2); this.tell('grow', me.x, me.y); }
    if (this.full >= NEED[3]) { this.split = true; this.end(); } else if (this.t >= LONG) this.end(); this.stock();
  }
  end() { if (!this.over) { this.over = true; this.tell('end', this.me.x, this.me.y); } }
  outcome() { return { ...this.did, step: this.step, split: this.split }; }
}
// how a small thing decides. It swims like this by itself until you take over
export function instinct(s) {
  const { me } = s, u = me.r; let x = 0, y = 0, best = null, bv = 0; for (const o of s.things) { const dx = o.x - me.x, dy = o.y - me.y, d = Math.hypot(dx, dy) || 1; if (s.fears(o)) { const near = o.r + u * (o.hunt > 0 ? 7 : 4); if (d < near) { x -= dx / d * 2; y -= dy / d * 2; } } else if (s.eats(o)) { const v = { green: 1, beast: 1.4, crumb: 3 }[o.kind] / (d + u * 2); if (v > bv) { bv = v; best = [dx / d, dy / d]; } } }
  if (best) { x += best[0]; y += best[1]; } const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l };
}

// ---- and what comes of it
const whole = (x, m) => Math.round(clamp(Number.isFinite(+x) ? +x : 0, 0, m));
export const tidyOut = o => ({ green: whole(o?.green, 200), beast: whole(o?.beast, 99), crumb: whole(o?.crumb, 99), fled: whole(o?.fled, 99), eaten: whole(o?.eaten, 50), step: whole(o?.step, 2), split: !!o?.split });
export function tasteOf(o) { const c = Object.entries(WORTH).map(([k, v]) => [k, o[k] * v]).sort((a, b) => b[1] - a[1])[0]; return c[1] < 3 ? 'little' : c[0]; }
export const firstOne = w => w.species.findLast(s => s.par < 0 && !s.mine) || null;
export const canCell = w => w.stage >= 3 && !!firstOne(w);
export const cellNews = w => canCell(w) && !w.cell && !w.cellNo && w.epoch === 'deep' && w.deep - firstOne(w).born < 260; // while it is still news
function heir(w, root) { // the nearest thing to it still alive that is not somebody
  const deep = s => { let n = 0; for (; s && s !== root; s = s.par >= 0 ? w.species[s.par] : null) n++; return s ? n : -1; };
  return living(w).filter(s => !s.sapient).map(s => [deep(s), s]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || b[1].tot - a[1].tot)[0]?.[1] || null;
}
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : num(n) + ' times';
export function told(o, past) { // "You eat nine greens and a neighbour, and are eaten twice."
  const food = [o.green && `${num(o.green)} green${o.green > 1 ? 's' : ''}`, o.beast && `${num(o.beast)} neighbour${o.beast > 1 ? 's' : ''}`, o.crumb && `${num(o.crumb)} crumb${o.crumb > 1 ? 's' : ''} of toast`].filter(Boolean);
  const did = [`${past ? 'ate' : 'eat'} ${food.length ? list(food) : 'nothing at all'}`, o.fled && `${past ? 'got' : 'get'} away ${times(o.fled)}`].filter(Boolean), last = o.eaten ? `${past ? 'were' : 'are'} eaten ${times(o.eaten)}` : `${past ? 'were' : 'are'} eaten by nobody`;
  return `You ${did.join(', ')}, and ${last}.`;
}
export function settleCell(sim, out) { // the first time counts. After that it is only a nice thing to remember
  const { w, geo } = sim, root = firstOne(w); if (!canCell(w) || w.cell) return null; const o = tidyOut(out), k = tasteOf(o), T = TASTE[k], sp = heir(w, root), life = w.events.find(e => e.type === 'life' && e.a?.includes('S' + root.id)), now = w.epoch === 'deep' && w.deep - root.born < 260;
  const q = sp ? sp.pop.reduce((b, x, i) => x > sp.pop[b] ? i : b, 0) : life?.p >= 0 ? life.p : geo.provs.find(p => !p.land).id, R = `{S${root.id}|${root.name}}`, ago = w.deep - root.born;
  const end = o.split ? (now ? 'By the end there are two of you, and no agreement about which was first.' : 'By the end there were two of you, and no agreement about which was first.') : now ? 'Then the tide goes out, and takes the drop with it.' : 'Then the tide went out, and took the drop with it.';
  const open = now ? sim.say('cellnow', [`For the length of one tide the ${R} is you.`, `There is one drop of warm water with anybody in it, and for one tide the ${R} in it is you.`]) : sim.say('cellthen', [`You turn over and remember being small. It was ${num(ago)} million years ago, and the ${R} was you.`, `It comes back to you that ${num(ago)} million years ago, for one tide, you were a ${R}.`]);
  const after = !sp ? 'Nobody else is left who remembers it.' : now ? `The young have ${T.n}.` : `In ${V(sim, q)} some {S${sp.id}|${sp.name}} young are born with ${T.n}, as if they remembered too.`;
  const id = sim.log({ type: 'cell', w: 4, p: q, c: life?.id ?? null, a: ['S' + root.id, ...(sp && sp !== root ? ['S' + sp.id] : [])], text: `${open} ${told(o, !now)} ${end} ${after}` });
  w.cell = { ...o, ev: id, k, y: w.year, sp: root.id }; w.used++; if (sp) { sp.pop[q] = Math.max(sp.pop[q], .5); const kid = speciate(sim, sp, q, { itch: { k: T.k, f: T.f }, cause: id, shareAll: 1 }); kid.pop[q] = Math.max(kid.pop[q], .6); w.cell.kid = kid.id; } w.dirty = 1; return id;
}
const HABIT = { // what people do because of it, and which way it leans them
  green: ['trade', ['In $v nobody will take the last leaf off a dish. It is thought to belong to whoever comes next. Nobody can say who told them this.', 'Children in $v are taught to eat their greens first. Asked why, their parents say that it is how things are done, which is truer than they know.']],
  beast: ['valor', ['In $v it is bad manners to turn your back on somebody who is chewing. The rule is older than the word for manners.', 'The people of $v count their guests twice, once on the way in and once after dinner. It has always been done.']],
  crumb: ['piety', ['In $v they put a crumb on the windowsill every night, and look up. In the morning it is gone, on account of the birds, and they feel that somebody has noticed.', 'In $v anything that falls off a table is held to have been sent. They wait a moment, and then they eat it.']],
  fled: ['wonder', ['No room in $v has only one door. The builders do not know why they do it. They only know that they would not sleep there.', 'In $v people like to sit where they can see the way out. There is a shortage of corners.']],
  eaten: ['gloom', ['In $v they say “it could be worse, you could be lunch”. Nobody has been lunch there for a very long time.', 'The people of $v wear one more coat than the weather asks for. It makes them feel less edible, though nobody puts it like that.']],
  little: ['order', ['In $v they are very good at waiting. There is a queue there with nothing at the front of it.', 'When something goes wrong in $v they sit quite still until it has finished. It has worked so far, by which they mean for ever.']],
};
export function yearCell(sim) { // it surfaces twice: as a habit, and then down a lens
  const { w, rng } = sim, c = w.cell; if (!c || c.told >= 2 || w.year % 5) return; const n = c.told || 0; if (w.year < 150 || w.year - (n ? c.toldY : c.y) < (n ? 100 : 60) || !rng.chance(.04)) return;
  const pols = alive(w).filter(p => p.pop > .5 && w.pv[p.cap]?.city && (!n || p.tech.includes(TID.lens))); if (!pols.length) return; const pol = rng.pick(pols), v = V(sim, pol.cap), fill = t => t.replaceAll('$v', v).replaceAll('$n', the(pol)); let id;
  if (!n) { const [val, L] = HABIT[c.k] || HABIT.little, cul = w.cultures[pol.cul]; if (cul?.val) cul.val[val] = clamp(cul.val[val] + .06); id = sim.log({ type: 'cell', w: 3, p: pol.cap, c: c.ev, a: ['N' + pol.id], text: fill(sim.say('cellhabit' + c.k, L)) }); }
  else { id = sim.log({ type: 'cell', w: 3, p: pol.cap, c: c.ev, a: ['N' + pol.id], text: fill(sim.say('celllens', ['Somebody in $v puts a drop of pond water under a lens, and finds it full of small things having lunch. One of them seems to be looking for the way out. For a moment it all feels very familiar.', 'A lens grinder in $v looks into a drop of water for an hour, and then goes home and is very kind to everybody. “We were all in there,” is the only explanation given.'])) }); sim.lucid(3, id); }
  c.told = n + 1; c.toldY = w.year;
}
export const cellBody = (g0, step, did) => { // what you look like by now: an eye, then a tail, then whatever you have been having
  const g = { ...g0, size: .03, eyes: Math.max(step, Math.min(2, express(g0).eyes)), tail: step ? Math.max(.6, g0.tail) : .1, fins: Math.max(g0.fins, step * .3), glow: g0.glow }; if (step > 1 && did) { if (did.beast * 2 > did.green) g.mouth = 1; } return g;
};
