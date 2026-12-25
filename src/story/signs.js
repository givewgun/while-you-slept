// Shapes in the sky. You join the stars up, and everybody down there says what it is, and no two of them agree.
import { alive, the, P, V } from '../culture/civ.js'; import { fork } from '../core/rng.js';
export const MOST = 7, COUNT = 72;
const NAMES = {
  line: ['the Ladder', 'the Queue', 'the Long Spoon', 'the Fishing Rod', 'the Straight Answer', 'the Shelf', 'the Shortcut'],
  corner: ['the Slice', 'the Tent', 'the Paper Hat', 'the Sail', 'the Awkward Corner', 'the Beak'],
  ring: ['the Pond', 'the Biscuit', 'the Lid', 'the Pie', 'the Yawn', 'the Hole in the Sock', 'the Island'],
  bends: ['the Stairs', 'the Bad Road', 'the Snake With News', 'the Long Way Round', 'the Saw', 'the Goat’s Idea', 'the Signature'],
  tall: ['the Chimney', 'the Tall Cousin', 'the Kettle', 'the Lamp', 'the Giraffe (Whatever That Is)', 'the Umbrella'],
  wide: ['the Boat', 'the Bed', 'the Sleeping Dog', 'the Moustache', 'the Bridge', 'the Table'],
  knot: ['the Knot', 'the Dropped Knitting', 'Two People Arguing', 'the Thinking Spider', 'the Mistake', 'the Plait'] };
const tidy = t => t.replace(/([.?!] |“)(\{\w+\|)?the /g, (m, a, b) => a + (b || '') + 'The '); // names begin with a small “the”
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export function looksLike(g) { // what a line through these points could be taken for
  const n = g.length, X = g.map(p => p[0]), Y = g.map(p => p[1]), W = Math.max(...X) - Math.min(...X), H = Math.max(...Y) - Math.min(...Y), shut = n > 3 && g[0][0] === g[n - 1][0] && g[0][1] === g[n - 1][1]; let cross = 0;
  for (let i = 0; i < n - 1; i++) for (let j = i + 2; j < n - 1; j++) { if (shut && i === 0 && j === n - 2) continue; if (side(g[i], g[i + 1], g[j]) * side(g[i], g[i + 1], g[j + 1]) < 0 && side(g[j], g[j + 1], g[i]) * side(g[j], g[j + 1], g[i + 1]) < 0) cross++; }
  const o = []; if (cross) o.push('knot'); if (shut) o.push(n === 4 ? 'corner' : 'ring'); else if (n <= 3) o.push('line'); else o.push('bends'); if (H > W * 1.4) o.push('tall'); if (W > H * 1.4) o.push('wide'); return o;
}
export const calls = (w, s, cul) => { const k = looksLike(s.g), r = fork('sign', w.seed, s.id, cul), bag = k.flatMap(x => NAMES[x]); return r.pick(bag); };
export function drawSign(sim, idx, g) { // idx: which stars, g: where they are, from 0 to 1
  const { w } = sim; w.signs ||= []; if (idx.length < 3 || w.signs.length >= MOST) return null; const s = { id: w.signN = (w.signN || 0) + 1, s: idx, g, y: w.year, d: w.deep }; w.signs.push(s); if (w.epoch !== 'years') { sim.log({ type: 'sign', w: 4, p: -1, text: sim.tell('signdeep') }); s.ev = w.events.at(-1).id; return s; } name(sim, s); return s;
}
function pair(w, s, rng) { const L = alive(w); if (!L.length) return null; const a = rng.pick(L), x = calls(w, s, a.cul), b = L.find(p => calls(w, s, p.cul) !== x); return { a, x, b, z: b && calls(w, s, b.cul) }; }
function name(sim, s) { const { w, rng } = sim, q = pair(w, s, rng); if (!q) return; s.named = 1; const { a, b, x, z } = q; s.ev = sim.log({ type: 'sign', w: 4, p: a.cap, c: s.ev ?? null, a: b ? ['N' + a.id, 'N' + b.id] : ['N' + a.id], text: tidy(b ? sim.tell('sign', { v: V(sim, a.cap), n: the(a), x, m: the(b), z }) : sim.tell('signone', { v: V(sim, a.cap), n: the(a), x })) }); sim.lucid(3, s.ev); }
export function rubOut(sim, id) { const { w } = sim, s = w.signs?.find(s => s.id === id); if (!s) return; w.signs = w.signs.filter(x => x !== s); const L = alive(w); if (w.epoch !== 'years' || !L.length) return; const a = sim.rng.pick(L); return sim.log({ type: 'sign', w: 3, p: a.cap, c: s.ev, a: ['N' + a.id], text: tidy(sim.tell('signgone', { v: V(sim, a.cap), x: calls(w, s, a.cul) })) }); }
export function yearSigns(sim) {
  const { w, rng } = sim; if (!w.signs?.length) return; const un = w.signs.find(s => !s.named); if (un) { if (w.year > 30 && rng.chance(.06)) name(sim, un); return; } if (!rng.chance(.012)) return;
  const s = rng.pick(w.signs), q = pair(w, s, rng); if (!q) return; const { a, b, x, z } = q, who = w.people.filter(p => !p.died && p.pol === a.id && p.id !== a.lead), k = rng.pick(['born', 'sail', b ? 'row' : 'sail', 'shop']);
  if (k === 'born' && who.length) { const p = rng.pick(who); const id = sim.log({ type: 'sign', w: 2, p: p.prov, c: s.ev, a: ['P' + p.id], text: sim.tell('signborn', { p: P(p), x }) }); p.deeds.push(id); return; }
  if (k === 'row') { sim.log({ type: 'sign', w: 3, p: a.cap, c: s.ev, a: ['N' + a.id, 'N' + b.id], text: sim.tell('signrow', { n: the(a), m: the(b), x, z }) }); return; }
  sim.log({ type: 'sign', w: 2, p: a.cap, c: s.ev, a: ['N' + a.id], text: sim.tell(k === 'shop' ? 'signshop' : 'signsail', { v: V(sim, a.cap), x }) });
}
