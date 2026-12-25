// A creature is a handful of numbers. Everything else (name, body, voice, temper) is read off them.
import { clamp, cap } from '../core/rng.js';

export const GENES = ['size', 'seg', 'legs', 'arms', 'wings', 'fins', 'eyes', 'heads', 'mouth', 'tail', 'horn', 'shell', 'fur', 'neck', 'hue', 'hue2', 'sat', 'lit', 'patt', 'glow', 'brain', 'social', 'fierce', 'breed', 'temp', 'moist', 'land', 'diet'];
// counts are stored as real numbers and rounded when expressed, so half a leg can be inherited
const RANGE = { size: [.02, 1], seg: [1, 6], legs: [0, 5], arms: [0, 2], eyes: [0, 7], heads: [1, 3], hue: [0, 360], hue2: [0, 360], patt: [0, 4.99], temp: [0, 1.05], moist: [0, 1] };

export const bound = g => { for (const k of GENES) { if (k === 'hue' || k === 'hue2') { g[k] = ((g[k] % 360) + 360) % 360; continue; } const r = RANGE[k] || [0, 1]; g[k] = clamp(g[k], r[0], r[1]); } return g; };

export function firstGenome(rng) {
  return bound({
    size: .03, seg: 1, legs: 0, arms: 0, wings: 0, fins: rng.range(0, .3), eyes: 0, heads: 1, mouth: rng.next() * .5, tail: rng.next() * .6, horn: 0, shell: 0, fur: 0, neck: 0,
    hue: rng.range(0, 360), hue2: rng.range(0, 360), sat: rng.range(.35, .8), lit: rng.range(.45, .7), patt: 0, glow: rng.chance(.3) ? .5 : 0,
    brain: 0, social: rng.next() * .3, fierce: rng.next() * .3, breed: .8, temp: rng.range(.55, .8), moist: .9, land: 0, diet: 0,
  });
}

export function mutate(g, rng, env, amt = 1, mods = {}) {
  const c = { ...g }, j = (k, s) => { if (rng.chance(.55)) c[k] += rng.gauss(0, s * amt); };
  j('size', .09); j('seg', .6); j('fins', .16); j('mouth', .16); j('tail', .16); j('neck', .12);
  j('hue', 26); j('hue2', 40); j('sat', .1); j('lit', .08); j('social', .11); j('fierce', .11); j('breed', .08); j('diet', .2);
  if (rng.chance(.4)) c.patt = rng.range(0, 5);
  c.size += rng.range(0, .075) * amt; // a slow tendency to get larger, until something falls out of the sky
  if (rng.chance(.4)) c.eyes += rng.pick([1, 2, 1, -1]) * (c.eyes < 2 ? 1 : .7);
  if (rng.chance(.12)) c.glow = rng.next(); else if (rng.chance(.3)) c.glow *= .5;
  if (rng.chance(.22)) c.horn += rng.gauss(.12, .2); if (rng.chance(.2)) c.shell += rng.gauss(.1, .25); if (rng.chance(.3)) c.fur += rng.gauss(c.land > .5 ? .14 : -.1, .2);
  if (rng.chance(.018 * amt)) c.heads += 1;
  c.brain += rng.gauss(.042, .04) * amt * (1 + c.social + (c.arms > .6 ? .7 : 0)) * (c.size > .12 ? 1 : .4) * (mods.brain ?? 1);
  if (env) {
    c.temp += (env.temp - c.temp) * rng.range(.3, .8); c.moist += (env.moist - c.moist) * rng.range(.2, .7);
    if (env.shore) c.land += rng.range(.05, .4); else if (env.land) c.land += rng.range(.1, .5); else c.land -= rng.range(0, .3);
  }
  if (c.land > .35) { c.legs += rng.range(0, 1.3); c.fins -= rng.next() * .3; } else c.legs += rng.gauss(0, .25);
  if (c.land > .5 && rng.chance(.16)) c.arms += rng.range(.4, 1.1); if (c.land > .5 && c.size < .45 && rng.chance(.1)) c.wings += rng.range(.3, .7);
  if (c.size > .6) c.wings *= .5;
  if (c.legs > 4.2 && rng.chance(.5)) c.legs -= 1;
  return bound(c);
}

export const express = g => ({ seg: Math.round(g.seg), legs: Math.round(g.legs), arms: Math.round(g.arms), eyes: Math.round(g.eyes), heads: Math.round(g.heads), wings: g.wings > .45, patt: Math.floor(g.patt) });

const HUES = [[14, 'russet'], [38, 'amber'], [62, 'mustard'], [92, 'moss'], [150, 'fern'], [178, 'verdigris'], [205, 'slate'], [240, 'ink'], [275, 'plum'], [310, 'heather'], [340, 'blush'], [361, 'russet']];
export const hueWord = h => HUES.find(x => h <= x[0])[1];

const NOUN = {
  mote: ['mote', 'wriggle', 'speck', 'dab', 'squirm', 'jot', 'blip', 'smidge'],
  swim: ['gulper', 'drifter', 'mump', 'flounce', 'dace', 'wallow', 'sprat', 'bream', 'loach', 'gudgeon', 'glum'],
  worm: ['noodler', 'slitherkin', 'lollop', 'ribbon', 'ooze', 'sidle', 'lob'],
  crawl: ['scuttler', 'trundle', 'pattercake', 'skitter', 'clatter', 'nib', 'tickler'],
  walk: ['dawdler', 'ambler', 'mumbler', 'plod', 'snuffle', 'gallumph', 'trotter', 'loper', 'humbug', 'grumble', 'wobbler'],
  fly: ['flitter', 'gust', 'swoop', 'dither', 'whiffle', 'flusterer', 'kite'],
  grab: ['fumbler', 'fidget', 'meddler', 'pilferer', 'tinker', 'clutch', 'rummager'],
  hunt: ['gnasher', 'lurk', 'snatch', 'skulker', 'reaver', 'prowl', 'champer'],
  huge: ['behemoth', 'lummox', 'bulk', 'colossal', 'boulderback', 'slab'],
};
export function form(g) {
  const e = express(g);
  if (g.size < .1) return 'mote'; if (g.size > .78) return 'huge'; if (g.diet > .66 && g.fierce > .4) return 'hunt';
  if (e.wings) return 'fly'; if (g.land < .4) return e.legs > 1 ? 'crawl' : 'swim'; if (e.arms) return 'grab'; if (e.legs === 0) return 'worm'; return e.legs > 2 ? 'crawl' : 'walk';
}
export const nounFor = (g, rng) => rng.pick(NOUN[form(g)]);
export function adjFor(g, rng, avoid = []) {
  const e = express(g), o = [];
  const add = (w, ...a) => { for (let i = 0; i < w; i++) o.push(...a); };
  add(1, hueWord(g.hue), hueWord(g.hue));
  if (g.glow > .4) add(2, 'lantern', 'lamplit', 'glowing'); if (g.horn > .4) add(2, 'horned', 'antlered', 'crowned'); if (g.shell > .45) add(2, 'armoured', 'plated', 'shingled');
  if (g.fur > .5) add(2, 'woolly', 'shaggy', 'tufted'); if (g.neck > .5) add(2, 'long-necked', 'craning'); if (e.heads > 1) add(5, e.heads === 2 ? 'two-headed' : 'three-headed', 'argumentative');
  if (e.eyes === 0) add(2, 'blind', 'eyeless'); if (e.eyes === 1) add(3, 'one-eyed', 'winking'); if (e.eyes > 4) add(3, 'many-eyed', 'watchful');
  if (e.patt === 1) add(1, 'spotted', 'freckled'); if (e.patt === 2) add(1, 'striped', 'pyjama'); if (e.patt === 3) add(1, 'banded'); if (e.patt === 4) add(1, 'marbled');
  if (g.social > .65) add(1, 'gregarious', 'murmuring'); if (g.social < .2) add(1, 'solitary', 'sulking'); if (g.fierce > .7) add(1, 'spiteful', 'quarrelsome'); if (g.fierce < .15) add(1, 'meek', 'apologetic');
  if (g.brain > .5) add(1, 'pondering', 'canny'); if (g.brain < .04 && g.size > .2) add(1, 'vacant'); if (g.temp < .25) add(1, 'frost', 'winter'); if (g.temp > .85) add(1, 'ember', 'scorch');
  if (g.moist < .25) add(1, 'dust', 'thirsty'); if (g.size < .2) add(1, 'lesser', 'pocket'); if (g.size > .6) add(1, 'greater', 'ponderous');
  if (g.legs > 3.5) add(1, 'many-legged'); if (g.tail > .75) add(1, 'whip-tailed', 'bottlebrush');
  const p = o.filter(x => !avoid.includes(x)); return rng.pick(p.length ? p : o);
}
export const nameSpecies = (g, rng, noun, avoid) => { const a = adjFor(g, rng, avoid); return cap(a + ' ' + (noun || nounFor(g, rng))); };

// What an itch can do. The player picks one of three.
export const ITCHES = [
  { k: 'legs', n: 'More legs', d: 'Two more. For emphasis.', f: g => { g.legs += 1; g.land += .15; } },
  { k: 'fins', n: 'Somewhere to be', d: 'Bigger fins, and an opinion about which way is forward.', f: g => { g.fins = 1; g.size += .06; g.land -= .1; } },
  { k: 'arms', n: 'Hands', d: 'Something to fidget with. Fidgeting leads to tools.', f: g => { g.arms += 1; g.brain += .05; } },
  { k: 'wings', n: 'Wings', d: 'They will leave the ground and be smug about it.', f: g => { g.wings = 1; g.size = Math.min(g.size, .45); } },
  { k: 'brain', n: 'Worry', d: 'A bigger brain, and all that comes with it.', f: g => { g.brain += .16; } },
  { k: 'social', n: 'Company', d: 'They will not want to be alone again.', f: g => { g.social += .3; } },
  { k: 'fierce', n: 'Teeth', d: 'More of them, and further forward.', f: g => { g.fierce += .3; g.diet += .4; g.mouth = 1; } },
  { k: 'glow', n: 'A small lamp', d: 'Bioluminescence. Good for reading.', f: g => { g.glow = 1; } },
  { k: 'eyes', n: 'Another eye', d: 'Placed wherever there is room.', f: g => { g.eyes += 1; } },
  { k: 'heads', n: 'A second opinion', d: 'One more head.', f: g => { g.heads += 1; g.brain += .06; } },
  { k: 'horn', n: 'Headgear', d: 'Horns. Purely decorative, until spring.', f: g => { g.horn = Math.max(.75, g.horn + .3); } },
  { k: 'shell', n: 'A lid', d: 'Armour. Slower, calmer, harder to eat.', f: g => { g.shell = Math.max(.7, g.shell + .3); } },
  { k: 'fur', n: 'A blanket of its own', d: 'Fur. It gets cold in here.', f: g => { g.fur = 1; g.temp -= .15; } },
  { k: 'size', n: 'Ambition', d: 'Much larger.', f: g => { g.size += .22; } },
  { k: 'tiny', n: 'Humility', d: 'Much smaller, and many more of them.', f: g => { g.size -= .2; g.breed += .2; } },
  { k: 'shore', n: 'Restlessness', d: 'Sea things look at the land. Land things look back.', f: g => { g.land += g.land < .5 ? .5 : -.5; if (g.land > .5) g.legs = Math.max(g.legs, 2); else g.fins = .8; } },
  { k: 'stripes', n: 'Pyjamas', d: 'Stripes, like yours.', f: g => { g.patt = 2.5; g.hue2 = g.hue + 150; } },
];

export const TEMPER = g => ({ // starting disposition of a people, read off the animal they used to be
  valor: clamp(.25 + g.fierce * .6), piety: clamp(.35 + g.social * .3), wonder: clamp(.25 + g.brain * .4 + (g.eyes > 2 ? .12 : 0)),
  trade: clamp(.25 + g.arms * .15 + g.social * .2), gloom: clamp(.2 + (1 - g.lit) * .5 + (g.temp < .4 ? .15 : 0)), order: clamp(.3 + g.shell * .3 + (g.patt < 1 ? .1 : 0)),
});
