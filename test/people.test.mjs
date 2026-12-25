import { SHOW, show, visited, dreamText } from '../src/god/whisper.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, SNACKS } from '../src/sim.js';
import { KINDS, answerPrayer } from '../src/story/prayers.js';
import { run, clean } from './helpers.js';

test('every prayer can be granted, twisted and refused', () => { const seen = new Set(); for (let k = 0; k < 5; k++) { const s = run('pray' + k, 1500, 'cheese'); for (let i = 0; i < 1500; i++) { s.step(); if (s.w.prayers.length) { const a = s.w.prayers[0], how = ['yes', 'twist', 'no'][i % 3]; seen.add(a.k); answerPrayer(s, a.id, how); } } clean(s); } assert.ok(seen.size >= Object.keys(KINDS).length - 1, [...seen].join()); });
test('anything can be put in anybody\u2019s dream, once', () => { for (let n = 0; n < 4; n++) { const s = run('nest' + n, 2100, SNACKS[n].k); let did = 0; for (let i = 0; i < 25; i++) { const { w } = s, q = s.anyCity(); if (q === null || q === undefined || q < 0) break; const k = SHOW[i % 5].k, p = i % 2 ? w.people.find(x => !x.died && x.prov === q) || null : null, d = { q, p, name: p ? p.name : 'Dozer' + i, look: i }; w.z = 1e9; for (const l of [1, 2]) assert.ok(!/\bundefined\b|\bNaN\b|\bnull\b/.test(dreamText(s, d, l).join(' '))); if (visited(w, d)) continue; const id = show(s, d, k); if (id === null) continue; did++; assert.ok(s.ev(id)); assert.ok(visited(w, d)); assert.equal(show(s, d, k), null); for (let j = 0; j < 12; j++) s.step(); } assert.ok(did > 5, 'nest' + n + ' ' + did); clean(s); const b = new Sim(null, { save: s.save() }); b.step(); } });

test('every nation has an anthem that can be sung, and singing changes nothing', async () => {
  const { anthem } = await import('../src/story/anthem.js'), { Sim } = await import('../src/sim.js'); const s = new Sim('choir', { snack: 'cheese' }); s.use('drool', 0); for (let i = 0; i < 2000; i++) { if (s.w.stage === 2) s.use('itch', 0); if (s.w.knock) s.answer('roll'); s.step(); }
  const before = s.save(); let sung = 0; assert.ok(s.w.polities.length > 3);
  for (const p of s.w.polities) { const a = anthem(s, p); assert.equal(a.lines.length, 6); for (const l of a.lines) { assert.ok(l.english && !/undefined|\$|NaN/.test(l.english + l.words.join(' '))); if (l.ev !== null) assert.ok(s.ev(l.ev).a.includes('N' + p.id)); } assert.equal(a.silent, p.gov === 'order'); assert.equal(a.notes.length === 0, a.silent); let end = 0; for (const n of a.notes) { assert.ok(n.len > 0 && n.at >= end - 1e-9 && n.m > 40 && n.m < 97); end = n.at + n.len; } sung += a.notes.length; }
  assert.ok(sung > 50); assert.equal(s.save(), before); assert.deepEqual(anthem(s, s.w.polities[0]).notes, anthem(s, s.w.polities[0]).notes);
});

test('rulers write to each other only while they rule, and only about what happened', async () => {
  const { letters, pairs } = await import('../src/story/letters.js'); let n = 0; for (const seed of ['post', 'stamp']) { const s = new Sim(seed, { snack: 'cheese' }); s.use('drool', 0); for (let i = 0; i < 2300; i++) { if (s.w.stage === 2) s.use('itch', 0); if (s.w.knock) s.answer('roll'); s.step(); }
    const before = s.save(); for (const p of s.w.polities) for (const j of pairs(s, p.id)) { const L = letters(s, p.id, j); assert.deepEqual(L.letters, letters(s, j, p.id).letters); let y = -1; for (const l of L.letters) { n++; assert.ok(l.y >= y); y = l.y; const a = s.w.people[l.by], b = s.w.people[l.dear]; assert.ok(a.pol === l.from && b.pol === l.to && a.crowned <= l.y && (!a.died || a.died >= l.y)); assert.ok(s.ev(l.ev).a.includes('N' + l.from) && s.ev(l.ev).a.includes('N' + l.to)); assert.ok(!/undefined|\$|\{|NaN/.test(l.text + l.ps + l.end + (l.reply?.text || ''))); } } assert.equal(s.save(), before); }
  assert.ok(n > 20, 'only ' + n + ' letters');
});

test('every paper has a cartoon with a caption', async () => {
  const { toon } = await import('../src/ui/toon.js'), { paper, hasPress } = await import('../src/story/paper.js'), { Sim } = await import('../src/sim.js'); const s = new Sim('inky', { snack: 'cheese' }); s.use('drool', 0); let n = 0; const seen = new Set();
  for (let i = 0; i < 2600; i++) { if (s.w.stage === 2) s.use('itch', 0); if (s.w.knock) s.answer('roll'); s.step(); if (i % 260 === 0 && s.w.stage > 4) { s.w.z = 1e5; try { s.use(["crumb", "drool", "twitch"][i / 260 % 3], 3); } catch {} } if (i % 60) continue; const q = s.w.polities.filter(p => !p.died).map(p => p.cap).find(q => hasPress(s, q)); if (q === undefined) continue; const P = paper(s, q); n++; seen.add(P.toon.k); assert.ok(P.toon.cap.startsWith('“')); assert.ok(toon(P.toon.k, P.hue).endsWith('</svg>')); for (const x of P.stories) assert.ok(!/undefined|\$[a-z]/.test(x.head), x.head); } assert.ok(n > 3 && seen.size > 1, n + ' ' + [...seen]);
});

test('sentences get their articles right', async () => {
  const { Sim } = await import('../src/sim.js'); const s = new Sim('nod', { snack: 'cheese' }); s.use('drool', 0); for (let i = 0; i < 2200; i++) { if (s.w.stage === 2) s.use('itch', 0); if (s.w.knock) s.answer('roll'); s.step(); }
  for (const e of s.w.events) { const t = e.text.replace(/\{\w+\|([^}]*)\}/g, '$1'); assert.ok(!/\ba (?!uni|use|usu|eu|one\b|once)[aeiou]|\b(\w+) \1 \1\b|\bthe the\b|Again Again/i.test(t), t); }
});
