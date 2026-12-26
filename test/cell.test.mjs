import test from 'node:test'; import assert from 'node:assert/strict'; import { Sim, plain } from '../src/sim.js'; import { run, clean } from './helpers.js';
import { Soup, instinct, settleCell, tidyOut, tasteOf, canCell, cellNews, told, LONG, TASTE } from '../src/god/cell.js';
const swim = (seed, o, mind = instinct) => { const s = new Soup(seed, o), late = Array(7).fill({ x: 0, y: 0 }); while (!s.over) { late.push(mind(s)); s.tick(1 / 30, late.shift()); } return s; } /* a quarter of a second behind, like a person */, still = () => ({ x: 0, y: 0 });
const meal = { green: 14, beast: 9, crumb: 2, fled: 3, eaten: 1, step: 2, split: true };

test('the soup can be won by something without a brain, takes about a minute, and always ends', () => {
  for (const o of [{}, { box: { w: 250, h: 120 } }, { calm: true, box: { w: 150, h: 170 } }]) { let split = 0, sum = 0; for (let i = 0; i < 12; i++) { const s = swim('s' + i, o); split += s.split; sum += s.t; if (process.env.SHOW) console.log(s.t.toFixed(0), JSON.stringify(s.did)); assert.ok(s.t <= LONG + 1 && s.things.every(x => Number.isFinite(x.x + x.y))); } if (process.env.SHOW) console.log(JSON.stringify(o), split + ' of 12 split,', (sum / 12).toFixed(0) + ' s'); assert.ok(split >= 6, split + ' of 12'); assert.ok(sum / 12 > 35, 'too short ' + sum / 12); }
  const lazy = swim('lazy', {}, still); assert.ok(lazy.over && !lazy.split); assert.deepEqual(swim('twice').outcome(), swim('twice').outcome());
});
test('what you did is told to the dream once, exactly, and the same way every time', () => {
  const young = () => { const s = run('pond', 120); return s; }, a = young(), b = young(); assert.ok(canCell(a.w) && cellNews(a.w), a.w.stage + ' ' + a.w.deep); const n = a.w.species.length, id = settleCell(a, meal); settleCell(b, meal); assert.equal(a.save(), b.save());
  const e = a.ev(id), life = a.w.events.find(x => x.type === 'life'), kid = a.w.species[n]; assert.equal(e.c, life.id); assert.match(plain(e.text), /You eat 14 greens, nine neighbours and two crumbs of toast, get away three times, and are eaten once\./); assert.equal(a.w.species.length, n + 1); assert.equal(a.ev(kid.ev).c, id); assert.ok(kid.pop); assert.equal(settleCell(a, meal), null); assert.ok(!cellNews(a.w));
  const c = new Sim(null, { save: a.save() }), d = new Sim(null, { save: b.save() }); for (let i = 0; i < 300; i++) { c.step(); d.step(); } assert.ok(c.w.cell.ev === id); assert.ok(c.save() === d.save()); clean(c);
});
test('an old world remembers it, and it comes up again later', () => {
  let habits = 0, lenses = 0; for (const [i, seed] of ['brine', 'broth', 'stock'].entries()) { const s = run(seed, 1500 + i * 300), { w } = s; assert.ok(canCell(w) && !cellNews(w)); const id = settleCell(s, { ...meal, beast: i * 9, split: i === 1 }); assert.match(plain(s.ev(id).text), /million years ago/); for (let k = 0; k < 2600; k++) { if (w.knock) s.answer('roll'); s.step(); } const L = w.events.filter(e => e.type === 'cell' && e.id !== id); for (const e of L) assert.equal(e.c, id); habits += L.length > 0; lenses += L.length > 1; clean(s); }
  assert.ok(habits >= 2, habits + ' habits, ' + lenses + ' lenses');
});
test('a world that never played is not touched, and nonsense is measured first', () => {
  const s = run('dry', 1200); assert.equal(s.w.cell, undefined); assert.deepEqual(tidyOut({ green: 'x', beast: -4, crumb: 1e9, split: 1 }), { green: 0, beast: 0, crumb: 99, fled: 0, eaten: 0, step: 0, split: true }); assert.equal(tasteOf(tidyOut({})), 'little'); assert.equal(tasteOf(tidyOut({ green: 9, eaten: 1 })), 'green'); assert.ok(!canCell(new Sim('rock', {}).w));
  for (const k in TASTE) assert.ok(TASTE[k].n && TASTE[k].f); assert.equal(told(tidyOut({})), 'You eat nothing at all, and are eaten by nobody.');
});
