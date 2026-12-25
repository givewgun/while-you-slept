import { OUT, outside, hourOf } from '../src/god/outside.js';
import { BIG, dreamBig } from '../src/god/big.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.js';
import { ITCHES } from '../src/life/genome.js';
import { POWERS, use } from '../src/god/powers.js';
import { ODD } from '../src/story/odd.js';
import { run, clean } from './helpers.js';

test('every power works or politely declines', () => { const s = run('pow', 1800, 'cheese'); for (let r = 0; r < 12; r++) for (const p of POWERS) { s.w.z = 1e9; const q = r % 3 ? s.anyCity() : s.rng.int(0, s.geo.provs.length - 1), sp = s.w.species.filter(x => x.pop)[r % 5]; use(s, p.k, q, { sp: sp?.id, itch: ITCHES[r % ITCHES.length] }); s.step(); } clean(s); });
test('answering the knock', () => { for (const how of ['roll', 'speak']) { const s = run('knock', 2500, 'email'); s.w.lucid = 100; s.knocking(); assert.ok(s.w.knock); s.answer(how); assert.equal(s.w.knock, null); for (let i = 0; i < 300; i++) s.step(); clean(s); } });
test('the hand works in a world with no empty land', () => { const s = run('full', 2600, 'milk'), { w } = s; for (const v of w.pv) if (v.own < 0 && v.pop > 0) v.pop = 0; const a = w.polities.find(p => !p.died); s.geo.provs.forEach(p => { if (p.land && w.pv[p.id].own < 0) { w.pv[p.id].own = a.id; w.pv[p.id].cul = a.cul; w.pv[p.id].pop = 5; a.provs.push(p.id); } }); w.z = 1e9; assert.notEqual(s.use('hand', a.cap), null); for (let i = 0; i < 100; i++) s.step(); clean(s); });
test('every big dream can be had once, and the cat keeps moving', () => { const s = run('big', 2700, 'cheese'), { w } = s; for (const b of BIG) { w.z = 1e6; const id = dreamBig(s, b.k); assert.notEqual(id, null, b.k); assert.equal(dreamBig(s, b.k), null); for (let i = 0; i < 60; i++) s.step(); } for (let i = 0; i < 900; i++) { if (w.knock) s.answer('roll'); s.step(); } assert.ok(w.cat.laps > 0); clean(s); assert.equal(new Sim(null, { save: s.save() }).w.cat.name, w.cat.name); });
test('every anomaly can happen', () => { const s = run('odd', 2600, 'cheese'); let n = 0; for (const o of ODD) if (o.when(s)) { const id = o.run(s); if (id !== null) n++; for (let i = 0; i < 5; i++) s.step(); } assert.ok(n > 10); clean(s); });
test('the room leaks into the dream, but not too often', () => { const s = run('room', 1500, 'milk'); for (const k in OUT) { assert.notEqual(outside(s, k), null, k); assert.equal(outside(s, k), null, k); } clean(s); assert.deepEqual(hourOf(new Date(2026, 11, 26, 8, 0)), ['feast', 'dawn']); assert.equal(outside(new Sim('young', { snack: 'milk' }), 'wide'), null); });
