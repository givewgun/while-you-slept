import test from 'node:test';
import assert from 'node:assert/strict';
import { SNACKS } from '../src/sim.js';
import { run, clean } from './helpers.js';

for (const sn of SNACKS) test(`a night on ${sn.n.toLowerCase()} reaches people and reads cleanly`, () => { const s = run('q' + sn.k, 3500, sn.k); assert.equal(s.w.epoch, 'years'); assert.ok(s.w.cultures.length); clean(s); for (const v of s.w.pv) assert.ok(v.pop >= 0 && isFinite(v.pop)); });
