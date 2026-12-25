import test from 'node:test'; import assert from 'node:assert/strict'; import { Sim } from '../src/sim.js'; import { RNG } from '../src/core/rng.js'; import { blank, letLoose, tidyName, canMake, makeCost } from '../src/god/mine.js';
const go = s => { if (s.w.stage === 2) s.use('itch', 0); if (s.w.knock) s.answer('roll'); s.step(); };
test('you can make an animal up at any age of the world, and somebody notices later', () => {
  let found = 0; for (const [sd, until] of [['clay', 0], ['dough', 0], ['putty', 900], ['wax', 1500]]) { const s = new Sim(sd, { snack: 'cheese' }), { w } = s, r = new RNG(4); assert.ok(!canMake(w)); s.use('drool', 0); let i = 0; while ((w.stage < 4 || w.year < until) && i++ < 4000) go(s); assert.ok(canMake(w)); const n = w.species.length, id = letLoose(s, blank(() => r.next()), 'The {S1|big} mistake'), a = w.species[id]; assert.equal(w.species.length, n + 1); assert.equal(a.par, -1); assert.equal(a.name, 'Sbig mistake'); assert.ok(a.pop.some(x => x > 0)); assert.ok(makeCost(w) > 0);
    for (i = 0; i < 2400; i++) go(s); if (a.found) found++; for (const e of w.events) if (e.type === 'mine') assert.ok(!/undefined|\$[a-zA-Z]|\b(a|an|the) the\b/i.test(e.text), e.text); const back = new Sim(sd, { save: s.save() }); assert.equal(back.w.species[id].mine, 1); go(back); }
  assert.ok(found >= 2, found + ' found');
});
test('names are cleaned', () => { assert.equal(tidyName('  a  $Big| <b>dog</b> 9'), 'Big bdog/b'); assert.equal(tidyName('{}|'), ''); });
