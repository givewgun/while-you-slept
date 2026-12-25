// An animal that you make up yourself. It has no parents, and one day somebody down there notices.
import { alive, the, P, V } from '../culture/civ.js'; import { hasPress } from '../story/paper.js'; import { suit } from '../life/ecology.js'; import { bound, nameSpecies, GENES } from '../life/genome.js'; import { cap } from '../core/rng.js'; import { an } from '../core/rng.js';
export const PARTS = [
  { k: 'legs', n: 'Legs', min: 0, max: 5, step: 1 }, { k: 'arms', n: 'Arms', min: 0, max: 2, step: 1 }, { k: 'eyes', n: 'Eyes', min: 0, max: 7, step: 1 }, { k: 'heads', n: 'Heads', min: 1, max: 3, step: 1 },
  { k: 'size', n: 'Size', min: .14, max: 1, step: .02 }, { k: 'seg', n: 'Length', min: 1, max: 6, step: 1 }, { k: 'neck', n: 'Neck', min: 0, max: 1, step: .05 }, { k: 'mouth', n: 'Mouth', min: 0, max: 1, step: .05 },
  { k: 'tail', n: 'Tail', min: 0, max: 1, step: .05 }, { k: 'horn', n: 'Horns', min: 0, max: 1, step: .05 }, { k: 'shell', n: 'Shell', min: 0, max: 1, step: .05 }, { k: 'fur', n: 'Fluff', min: 0, max: 1, step: .05 },
  { k: 'wings', n: 'Wings', min: 0, max: 1, step: 1 }, { k: 'glow', n: 'Glow', min: 0, max: 1, step: .05 }, { k: 'hue', n: 'Colour', min: 0, max: 359, step: 3 }, { k: 'patt', n: 'Pattern', min: 0, max: 4, step: 1 } ];
export const HOMES = [['sea', 'In the sea', 0], ['shore', 'On the shore', .45], ['land', 'On land', .9]]; export const FOODS = [['plants', 'Plants', .1, .15], ['all', 'Whatever is there', .5, .4], ['others', 'Other animals', .9, .85]];
export const blank = r => { const g = { size: .5, seg: 2, legs: 2, arms: 0, wings: 0, fins: .5, eyes: 2, heads: 1, mouth: .5, tail: .5, horn: 0, shell: 0, fur: .2, neck: .3, hue: 0, hue2: 0, sat: .66, lit: .6, patt: 1, glow: 0, brain: .16, social: .5, fierce: .4, breed: .75, temp: .6, moist: .6, land: .9, diet: .5 }; return jumble(g, r); };
export function jumble(g, r) { for (const p of PARTS) if (p.k !== 'heads' && p.k !== 'wings') { const n = Math.round((p.max - p.min) / p.step), u = ['horn', 'shell', 'glow', 'neck'].includes(p.k) ? r() * r() : r(); g[p.k] = +(p.min + Math.round(u * n) * p.step).toFixed(3); } g.heads = r() < .16 ? 2 : r() < .04 ? 3 : 1; g.wings = r() < .22 ? 1 : 0; g.hue2 = (g.hue + 60 + r() * 200) % 360; const h = HOMES[Math.floor(r() * 3)], f = FOODS[Math.floor(r() * 3)]; g.land = h[2]; g.diet = f[2]; g.fierce = f[3]; if (h[0] !== 'sea' && !g.legs && !g.wings) g.legs = 1; return g; }
export const suggest = (g, r) => nameSpecies({ ...g }, r); // r is a view-only RNG
export const makeCost = w => ((w.made || 0) === 0 ? 0 : Math.round((w.epoch === 'years' ? 900 : 60) * 3 ** (w.made - 1)));
export const canMake = w => w.stage >= 4 && (w.made || 0) < 5 && w.z >= makeCost(w);
export const tidyName = s => cap(String(s || '').replace(/[{}|$<>\d]/g, '').replace(/\s+/g, ' ').trim().replace(/^(the|an?) /i, '').slice(0, 28).trim().toLowerCase());
export function letLoose(sim, g0, name) {
  const { w, geo, rng } = sim; if (!canMake(w)) return null; const g = {}; for (const k of GENES) g[k] = Number.isFinite(+g0[k]) ? +g0[k] : 0; bound(g); const sea = g.land < .35, shore = !sea && g.land < .6;
  const spots = geo.provs.map((p, i) => i).filter(i => (sea ? !geo.provs[i].land : geo.provs[i].land && (!shore || geo.provs[i].coast))); const pool = spots.length ? spots : geo.provs.map((p, i) => i), full = q => w.species.reduce((a, s) => a + (s.pop?.[q] || 0), 0), q = rng.sample(pool, Math.min(9, pool.length)).map(q => [q, geo.provs[q].temp > .25 && geo.provs[q].temp < .9 ? full(q) : 99 + full(q)]).sort((a, b) => a[1] - b[1])[0][0];
  g.temp = Math.min(1, Math.max(0, geo.provs[q].temp + w.heat)); g.moist = geo.provs[q].moist; bound(g); let nm = tidyName(name); if (nm.length < 2 || w.species.some(s => s.name === nm)) nm = nameSpecies(g, rng); w.z -= makeCost(w); w.made = (w.made || 0) + 1; w.used++;
  const s = { id: w.species.length, name: nm, noun: nm.split(' ').pop().toLowerCase(), par: -1, born: w.deep, g, pop: new Float32Array(geo.provs.length), tot: 0, peak: 0, mine: 1 }; w.species.push(s); s.pop[q] = 1.4; for (const n of geo.provs[q].nb) if (suit(g, geo.provs[n], w) > .15) s.pop[n] = .5;
  const id = sim.log({ type: 'mine', w: 5, p: q, a: ['S' + s.id], text: sim.tell(w.epoch === 'years' ? 'mineyears' : 'mine', { s: `{S${s.id}|${s.name}}`, a: an(`{S${s.id}|${s.name}}`), A: cap(an(`{S${s.id}|${s.name}}`)), v: V(sim, q) }) }); s.mineEv = id; if (w.epoch !== 'years') sim.firsts(s, q, id); w.dirty = 1; return s.id;
}
export function yearMine(sim) { // and afterwards
  const { w, rng } = sim; if (!w.made || w.year % 4) return;
  for (const s of w.species) { if (!s.mine) continue; const S = `{S${s.id}|${s.name}}`;
    if (s.sapient && !s.told) { s.told = 1; const q = sim.anyCity(); sim.log({ type: 'mine', w: 5, p: q, c: s.mineEv, a: ['S' + s.id], text: sim.tell('minewakes', { s: S }) }); sim.lucid(6, s.mineEv); }
    else if (!s.found && w.year > 400 && rng.chance(.012)) { const room = alive(w).filter(p => hasPress(sim, p.cap)); if (!room.length) return; const pol = rng.pick(room), p = sim.newPerson({ role: 'inventor', pol, prov: pol.cap }); s.found = 1; const id = sim.log({ type: 'mine', w: 4, p: pol.cap, c: s.mineEv, a: ['S' + s.id, 'P' + p.id, 'N' + pol.id], text: sim.tell(s.pop ? 'minefound' : 'minebones', { s: S, p: P(p), v: V(sim, pol.cap), n: the(pol) }) }); sim.lucid(5, id); return; } }
}
