import { scene, captions } from '../src/story/film.js';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { LINES } from '../src/story/lines.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js';
import { goldberg } from '../src/world/sphere.js';
import { use } from '../src/god/powers.js';
import { TECH, TID } from '../src/culture/tech.js';
import { run, clean } from './helpers.js';

test('the sphere is closed: neighbours are mutual', () => { const g = goldberg(20); assert.equal(g.n, 4002); assert.equal(g.nb.filter(x => x.length === 5).length, 12); for (let i = 0; i < g.n; i++) for (const m of g.nb[i]) assert.ok(g.nb[m].includes(i)); });
test('same seed, same dream', () => { assert.equal(run('twin', 1400, 'milk').save(), run('twin', 1400, 'milk').save()); });
test('a saved dream resumes exactly', () => { const a = run('nap', 1300, 'email'), b = new Sim(null, { save: a.save() }), c = new Sim(null, { save: a.save() }); for (let i = 0; i < 500; i++) { b.step(); c.step(); } assert.equal(b.save(), c.save()); assert.ok(b.w.year > a.w.year); });
test('technology requirements all exist', () => { for (const t of TECH) for (const n of t.need || []) assert.ok(n in TID, n); });
test('nobody has to wait for ever for people', () => { for (let n = 0; n < 6; n++) { const s = new Sim('wait' + n, { snack: 'book' }); s.use('drool', 0); let i = 0; for (; i < 3200 && s.w.epoch !== 'years'; i++) { if (s.w.stage === 2) s.use('itch', 0); s.step(); } assert.equal(s.w.epoch, 'years', 'wait' + n); } });
test('every line in the pools only asks for things the pool is given', () => { for (const [k, pool] of Object.entries(LINES)) { assert.ok(pool.length > 1, k); assert.equal(new Set(pool).size, pool.length, 'a repeated line in ' + k); for (const l of pool) { assert.equal(typeof l, 'string', k); assert.ok(!/undefined|\u2014/.test(l), l); } } });
test('the night that comes with the game still opens', () => { const f = JSON.parse(fs.readFileSync(new URL('../src/night.json', import.meta.url))); const s = new Sim(null, { save: gunzipSync(Buffer.from(f.gz, 'base64')).toString() }); assert.equal(s.w.epoch, 'years'); const y = s.w.year; for (let i = 0; i < 200; i++) s.step(); assert.ok(s.w.year > y); clean(s); });
test('if everything dies, it can begin again', () => { const s = run('silence', 200, 'milk'); for (const x of s.w.species) if (x.pop) { x.pop = null; x.died = s.w.deep; } s.step(); assert.equal(s.w.stage, 2); assert.equal(s.w.silences, 1); s.use('itch', 0); for (let i = 0; i < 40; i++) s.step(); assert.ok(s.w.stage >= 3); assert.ok(s.w.species.some(x => x.pop)); clean(s); });
test('the night can be watched again', () => { const s = run('film', 2200, 'milk'), { w } = s; assert.ok(w.film.length > 8 && w.film.length < 220); const last = w.film.at(-1), sc = scene(s, w.film.length - 1); assert.equal(sc.w.year, last[0]); const held = sc.w.pv.filter(v => v.own >= 0).length, now = w.pv.filter(v => v.own >= 0).length; assert.ok(Math.abs(held - now) < now * .35, `${held} ${now}`); assert.ok(scene(s, 1).w.pv.filter(v => v.own >= 0).length < held); assert.equal(captions(s).length, w.film.length); const b = new Sim(null, { save: s.save() }); assert.equal(scene(b, 3).w.pv.length, w.pv.length); });

test('things turn up on the bedside table, once each', async () => {
  const { THINGS, turnedUp, found } = await import('../src/ui/bedside.js'); assert.equal(new Set(THINGS.map(x => x.k)).size, THINGS.length); for (const x of THINGS) assert.ok(x.n && x.t && x.hint && x.svg.startsWith('<svg')); const s = new Sim('drawerful', { snack: 'cheese' }), meta = {}; assert.equal(turnedUp(s.w, meta).length, 0); s.use('drool', 0);
  for (let i = 0; i < 2600; i++) { if (s.w.stage === 2) s.use('itch', 0); if (s.w.knock) s.answer('roll'); s.step(); if (i % 25 === 0) for (const x of turnedUp(s.w, meta)) { assert.ok(!meta.table?.[x.k]); meta.table = { ...meta.table, [x.k]: 1 }; } } assert.ok(found(meta).length >= 3, Object.keys(meta.table || {}).join());
});
