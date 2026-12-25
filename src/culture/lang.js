// Languages with sounds, roots, compounds and drift. Every place name means something.
import { RNG, cap } from '../core/rng.js';

const ONSETS = { stop: ['p', 't', 'k', 'b', 'd', 'g'], soft: ['m', 'n', 'l', 'r', 'w', 'y'], hiss: ['s', 'sh', 'z', 'f', 'v', 'th', 'h'], odd: ['kh', 'ts', 'q', 'ny', 'hw', 'dr', 'kr', 'tl', 'gl', 'sk', 'br', 'ch'] };
const VOW = [['a', 'i', 'u'], ['a', 'e', 'i', 'o', 'u'], ['a', 'e', 'o', 'ae'], ['a', 'o', 'u', 'ö', 'i'], ['a', 'e', 'i', 'o', 'u', 'ai', 'ou'], ['e', 'i', 'a', 'ei', 'o'], ['a', 'u', 'aa', 'oo', 'i']];
const CODAS = [['', '', '', 'n'], ['', '', 'n', 'r', 'l'], ['', 'm', 'sh', 'k', 't'], ['', '', '', ''], ['', 'l', 'th', 'n', 's'], ['', 'r', 'rk', 'g', 'n'], ['', '', 'm', 'ng', 'p']];

export const CONCEPTS = ['stone', 'river', 'mother', 'sleep', 'sky', 'salt', 'bone', 'fire', 'wind', 'old', 'red', 'high', 'low', 'good', 'dead', 'house', 'water', 'grass', 'tree', 'sand', 'ice', 'bread', 'song', 'eye', 'hand', 'moon', 'ash', 'marsh', 'gate', 'new', 'lost', 'seven', 'king', 'mouth', 'cloud', 'dream', 'people', 'black', 'quiet', 'crumb', 'star', 'iron'];

const LAWS = [
  [/p/g, 'f', 'p softened to f'], [/k(?!h)/g, 'kh', 'k became breathy'], [/t(?![hls])/g, 'th', 't became a lisp'], [/b/g, 'v', 'b loosened to v'], [/d/g, 'z', 'd began to buzz'],
  [/s(?![hk])/g, 'h', 's wore away to h'], [/a(?!a)/g, 'o', 'a rounded into o'], [/u(?!u)/g, 'ü', 'u moved to the front of the mouth'], [/e/g, 'i', 'e rose to i'], [/o(?!o)/g, 'u', 'o sank to u'], [/i(?!i)/g, 'e', 'i opened to e'], [/u(?!u)/g, 'o', 'u opened to o'],
  [/r/g, 'l', 'r and l were declared the same'], [/([aeiou])n$/g, '$1', 'final n was dropped'], [/^h/g, '', 'opening h was abandoned'], [/w/g, 'v', 'w sharpened to v'], [/g/g, 'y', 'g melted into y'], [/([aeiouöü])$/g, '', 'final vowels fell off'],
  [/sh/g, 's', 'sh was simplified'], [/ü/g, 'i', 'ü was given up as too much effort'], [/ö/g, 'e', 'ö relaxed into e'], [/kh/g, 'k', 'the breath went out of kh'], [/th/g, 'd', 'th thickened to d'], [/z/g, 's', 'z stopped buzzing'], [/v/g, 'b', 'v closed to b'], [/f/g, 'h', 'f blew away to h'], [/m$/g, 'n', 'final m closed to n'],
];

export function newLang(rng, id, mood = {}) {
  const c = [];
  const take = (set, a, b) => c.push(...rng.sample(set, rng.int(a, b)));
  take(ONSETS.stop, mood.harsh ? 4 : 2, mood.harsh ? 6 : 4); take(ONSETS.soft, mood.harsh ? 2 : 3, mood.harsh ? 3 : 6); take(ONSETS.hiss, 1, 4); if (rng.chance(.7)) take(ONSETS.odd, 1, 3);
  return { id, par: -1, c, v: rng.pick(VOW), k: rng.pick(CODAS), lone: rng.chance(.5), glue: rng.pick(['', '', '', '-', 'a', "'", 'i']), headFirst: rng.chance(.35), lex: {}, laws: [], ends: Array.from({ length: 4 }, () => rng.pick(['a', 'e', 'i', 'o', 'u', 'en', 'ar', 'is', 'el', 'um', 'ai', 'ek', 'ot', 'un', 'ir'])), glyph: rng.int(1, 1e9), name: '' };
}

export const syl = (L, rng, first) => (first && L.lone && rng.chance(.25) ? '' : rng.pick(L.c)) + rng.pick(L.v) + (rng.chance(.5) ? rng.pick(L.k) : '');
const tidy = s => s.replace(/(.)\1\1+/g, '$1$1').replace(/([aeiouöü]{2})[aeiouöü]+/g, '$1').replace(/hh/g, 'h').replace(/([bcdfghjklmnpqrstvwxyz])\1([bcdfghjklmnpqrstvwxyz])/g, '$1$2').replace(/^(.)\1(?=[^aeiou])/, '$1').replace(/([^aeiouöü]{3})[^aeiouöü]+/g, '$1');
const RUDE = /(fuk|fuck|shit|cunt|nig+[aeu]|fag|kike|rape|cok$|dik$|puss|tit[s]?$|coon|spic|nazi|paki|jap$|twat|wank|slut|kum$|cum$|anus|penis)/i;

export function root(L, rng, n = 1) {
  for (let k = 0; k < 12; k++) { let s = ''; for (let i = 0; i < n; i++) s += syl(L, rng, i === 0); s = tidy(s); if (s.length > 1 && !RUDE.test(s)) return s; }
  return 'ama';
}
export function word(L, rng, concept) {
  if (!L.lex[concept]) { const used = new Set(Object.values(L.lex)); let r; for (let k = 0; k < 8; k++) { r = root(L, rng, rng.chance(.45) ? 2 : 1); if (!used.has(r)) break; } L.lex[concept] = r; }
  return L.lex[concept];
}
export function compound(L, rng, a, b) { // -> { name, gloss }
  let x = word(L, rng, a), y = b ? word(L, rng, b) : '';
  if (b && L.headFirst) [x, y] = [y, x];
  let s = tidy(b ? x + (L.glue === '-' || L.glue === "'" ? (x.length + y.length > 8 ? '' : L.glue) : /[aeiouöü]$/.test(x) || /^[aeiouöü]/.test(y) ? '' : L.glue) + y : x);
  if (RUDE.test(s) || s.length < 3) s = tidy(s + rng.pick(L.ends));
  s = s.replace(/^[-']+|[-']+$/g, '');
  return { name: s.split('-').map(cap).join('-'), gloss: b ? `${a}-${b}` : a };
}
const PLAIN = /^(the|and|but|her|him|his|she|they|them|you|your|our|its|for|not|was|are|has|had|who|why|how|this|that|then|than|with|from|here|there|one|two|too|also|all|any|none|some|yes|now|out|off|god|lord|soup)$/i;
export function personName(L, rng) {
  for (let k = 0; k < 10; k++) { let s = root(L, rng, rng.chance(.6) ? 2 : 1); if (rng.chance(.55) || s.length < 3) s = s.replace(/[aeiouöü]+$/, '') + rng.pick(L.ends); s = tidy(s); if (s.length > 2 && s.length < 10 && !RUDE.test(s) && !PLAIN.test(s)) return cap(s); }
  return cap(root(L, rng, 2));
}
function pickLaws(rng, words, n) { const heavy = words.join('').replace(/[^öü]/g, '').length > words.length * .5, ok = LAWS.filter(l => (!words.length || words.filter(x => x.search(l[0]) >= 0).length > words.length * .12) && !(heavy && /[öü]/.test(l[1]))); return rng.sample(ok.length ? ok : LAWS, n); }
export function daughter(L, rng, id) {
  const n = rng.int(2, 3), words = Object.values(L.lex), laws = pickLaws(rng, words, n), ap = s => { let t = s; for (const [re, to] of laws) t = t.replace(re, to); t = tidy(t); return t.length > 1 && !RUDE.test(t) ? t : s; };
  const D = { ...L, id, par: L.id, lex: {}, laws: laws.map(l => l[2]), c: [...new Set(L.c.map(ap))], v: [...new Set(L.v.map(ap))], ends: L.ends.map(ap), glyph: L.glyph + rng.int(1, 9), name: '' };
  for (const k in L.lex) D.lex[k] = ap(L.lex[k]);
  D.map = laws.map(l => LAWS.indexOf(l)); return D;
}
export const shift = (D, name) => { let t = name.toLowerCase(); for (const i of D.map || []) t = t.replace(LAWS[i][0], LAWS[i][1]); t = tidy(t).replace(/^[-']+|[-']+$/g, ''); return t.length > 2 && !RUDE.test(t) ? t.split('-').map(cap).join('-') : name; };

// A script: each letter becomes a few strokes on a small grid. Returns SVG path data per letter.
export function glyphs(L, text, size = 18) {
  const style = new RNG(L.glyph), round = style.chance(.5), bar = style.chance(.35), dots = style.chance(.4), out = [];
  let x = 0;
  for (const ch of text.toLowerCase().replace(/[^a-zöü]/g, '')) {
    const r = new RNG(L.glyph * 31 + ch.charCodeAt(0) * 977), pt = () => [r.int(0, 2) / 2, r.int(0, 2) / 2]; let d = '', p = pt();
    const X = v => (x + v * size * .62).toFixed(1), Y = v => (v * size + 2).toFixed(1);
    d += `M${X(p[0])} ${Y(p[1])}`;
    for (let i = 0, n = r.int(2, 3); i < n; i++) { let q; do q = pt(); while (q[0] === p[0] && q[1] === p[1]); d += round && r.chance(.6) ? `Q${X(r.next())} ${Y(r.next())} ${X(q[0])} ${Y(q[1])}` : `L${X(q[0])} ${Y(q[1])}`; p = q; }
    if (dots && r.chance(.4)) { const a = r.next(), b = r.next(); d += `M${X(a)} ${Y(b)}h.1`; }
    if (bar) d += `M${X(-.15)} ${Y(0)}L${X(1.15)} ${Y(0)}`;
    out.push(d); x += size * .92;
  }
  return { d: out.join(''), w: x + 2, h: size + 4 };
}
