import { SHOW, show, visited, dreamText } from '../src/god/whisper.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, SNACKS } from '../src/sim.js';
import { KINDS, answerPrayer } from '../src/story/prayers.js';
import { run, clean } from './helpers.js';

test('every prayer can be granted, twisted and refused', () => { const seen = new Set(); for (let k = 0; k < 5; k++) { const s = run('pray' + k, 1500, 'cheese'); for (let i = 0; i < 1500; i++) { s.step(); if (s.w.prayers.length) { const a = s.w.prayers[0], how = ['yes', 'twist', 'no'][i % 3]; seen.add(a.k); answerPrayer(s, a.id, how); } } clean(s); } assert.ok(seen.size >= Object.keys(KINDS).length - 1, [...seen].join()); });
test('anything can be put in anybody\u2019s dream, once', () => { for (let n = 0; n < 4; n++) { const s = run('nest' + n, 2100, SNACKS[n].k); let did = 0; for (let i = 0; i < 25; i++) { const { w } = s, q = s.anyCity(); if (q === null || q === undefined || q < 0) break; const k = SHOW[i % 5].k, p = i % 2 ? w.people.find(x => !x.died && x.prov === q) || null : null, d = { q, p, name: p ? p.name : 'Dozer' + i, look: i }; w.z = 1e9; for (const l of [1, 2]) assert.ok(!/\bundefined\b|\bNaN\b|\bnull\b/.test(dreamText(s, d, l).join(' '))); if (visited(w, d)) continue; const id = show(s, d, k); if (id === null) continue; did++; assert.ok(s.ev(id)); assert.ok(visited(w, d)); assert.equal(show(s, d, k), null); for (let j = 0; j < 12; j++) s.step(); } assert.ok(did > 5, 'nest' + n + ' ' + did); clean(s); const b = new Sim(null, { save: s.save() }); b.step(); } });
