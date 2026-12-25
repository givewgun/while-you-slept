import test from 'node:test'; import assert from 'node:assert/strict'; import { Sim } from '../src/sim.js'; import { dreamBig } from '../src/god/big.js';
test('a second cat turns up, and in the end they make friends', () => {
  let friends = 0; for (const sd of ['tabby', 'tortoiseshell']) {
    const s = new Sim(sd, { snack: 'cheese' }), w = s.w; s.use('drool', 0); let i = 0; const go = () => { if (w.stage === 2) s.use('itch', 0); if (w.knock) s.answer('roll'); s.step(); }; while (w.year < 700 && i++ < 4000) go(); w.z = 1e9; const id = dreamBig(s, 'cat'); assert.ok(id !== null, sd); assert.ok(!w.cat2);
    for (i = 0; i < 1500; i++) { go(); if (w.cat2) assert.ok(s.geo.provs[w.cat2.p]); } assert.ok(w.cat2, 'came'); const ev = w.events.filter(e => e.type === 'cat' && e.text.includes(w.cat2.name)); assert.ok(ev.length); for (const e of ev) assert.ok(!/undefined|\$[a-zA-Z]/.test(e.text), e.text); if (w.cat2.at === 4) friends++; const back = new Sim(sd, { save: s.save() }); assert.deepEqual(back.w.cat2, w.cat2);
  } assert.ok(friends > 0);
});
