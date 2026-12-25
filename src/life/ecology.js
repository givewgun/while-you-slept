// Who eats whom, where, and what they turn into because of it.
import { bell, clamp, cap , pl } from '../core/rng.js';
import { firstGenome, mutate, nameSpecies, nounFor, adjFor, express, form, bound } from './genome.js';

const MAXLIVE = 30;
export const living = w => w.species.filter(s => s.pop);

export function suit(g, p, w) {
  const water = !p.land, L = g.land;
  const med = water ? 1 - clamp((L - .3) * 2.4) : (p.coast ? clamp((L - .12) * 3.2) : clamp((L - .3) * 2.6));
  if (med <= 0) return 0;
  const t = p.temp + w.heat, tw = .13 + g.fur * .03 + g.shell * .03 + g.size * .04;
  return med * bell(t, g.temp, tw) * (water ? 1 : bell(p.moist, g.moist, .24)) * (g.wings > .45 ? 1.08 : 1);
}

function register(w, s) { s.id = w.species.length; w.species.push(s); return s; }

export function seedLife(sim, prov, cause) {
  const { w, geo, rng } = sim, g = firstGenome(rng), n = geo.provs.length;
  g.temp = clamp(geo.provs[prov].temp + w.heat, .2, 1);
  const s = register(w, { name: nameSpecies(g, rng), noun: '', par: -1, born: w.deep, g, pop: new Float32Array(n), tot: 0, peak: 0 });
  s.noun = s.name.split(' ').pop(); s.pop[prov] = .4;
  w.firsts.life = 1;
  sim.log({ type: 'life', w: 5, p: prov, c: cause, a: ['S' + s.id], text: `In the warm shallows something that had been chemistry decided to be a {S${s.id}|${s.name}}. ${w.silences ? "It has no idea what happened to the last lot." : "Nobody saw. There was nobody."}` });
  return s;
}

export function speciate(sim, par, prov, { itch, cause, amt = 1, shareAll } = {}) {
  const { w, geo, rng } = sim, p = geo.provs[prov], n = geo.provs.length;
  let g = mutate(par.g, rng, { temp: p.temp + w.heat, moist: p.moist, land: p.land, shore: !p.land && p.coast }, amt * (w.mods.mutation ?? 1), w.mods);
  if (itch) { g = { ...par.g }; itch.f(g); bound(g); }
  const same = form(g) === form(par.g), noun = same || rng.chance(.25) ? par.noun : nounFor(g, rng);
  const used = new Set(w.species.map(s => s.name));
  let name; for (let k = 0; k < 8; k++) { name = nameSpecies(g, rng, noun, [par.name.split(' ')[0].toLowerCase()]); if (!used.has(name)) break; }
  if (used.has(name)) name = cap(adjFor(g, rng, name.toLowerCase().split(' ')) + ' ' + name.toLowerCase());
  const s = register(w, { name, noun, par: par.id, born: w.deep, g, pop: new Float32Array(n), tot: 0, peak: 0 });
  if (itch) s.itched = itch.k;
  // the split: the daughter takes the neighbourhood, the parent keeps the rest
  for (const q of [prov, ...p.nb]) { const take = par.pop[q] * (q === prov ? .7 : shareAll ? .6 : .25); par.pop[q] -= take; s.pop[q] = take * (suit(g, geo.provs[q], w) > .1 ? 1 : 0); }
  s.pop[prov] = Math.max(s.pop[prov], .15);
  sim.firsts(s, prov, cause);
  return s;
}

export function extinct(sim, s, why, cause) {
  const { w } = sim; s.died = w.deep; s.pop = null; s.why = why;
  const big = s.peak > 14 || s.sapient;
  if (big) sim.log({ type: 'extinct', w: s.peak > 34 ? 3 : 2, a: ['S' + s.id], c: cause ?? w.lastDoom ?? null, text: sim.say('e190', [
    `The last {S${s.id}|${s.name}} died ${why}. It had no way of knowing it was the last, though it had noticed the quiet.`,
    `There were no more {S${s.id}|${pl(s.name)}} after this. They went ${why}.`,
    `{S${s.id}|${pl(s.name)}} ended ${why}, having been a perfectly good idea for ${s.died - s.born} million years.`]) });
}

export function ecoTick(sim, dt = 1) {
  const { w, geo, rng } = sim, P = geo.provs, n = P.length, live = living(w);
  if (!live.length) return;
  const gs = live.map(s => s.g);
  for (let q = 0; q < n; q++) {
    const pv = w.pv[q], p = P[q];
    const lush = p.land ? clamp(p.moist * 1.15) * clamp((p.temp + w.heat) * 1.7) : .55 + (p.coast ? .35 : 0);
    const cap0 = lush * (pv.scorch > 0 ? .12 : 1) * (p.land && !w.greened ? .0 : 1);
    pv.plant += (cap0 - pv.plant) * .2 * dt; if (pv.scorch > 0) pv.scorch -= dt;
    let herbW = 0, carnW = 0, prey = 0; const act = [];
    for (let k = 0; k < live.length; k++) {
      const x = live[k].pop[q]; if (x <= .004) { live[k].pop[q] = 0; continue; }
      const g = gs[k], S = suit(g, p, w), fit = S * (.75 + g.brain * .3 + g.breed * .15 + (w.fad === live[k].id ? .3 : 0));
      const meat = clamp((g.diet - .4) * 2.5); act.push([k, x, S, fit * fit * x, meat, g]);
      herbW += fit * fit * x * (1 - meat); carnW += fit * fit * x * meat * (.5 + g.fierce); prey += x * (1 - meat);
    }
    for (const [k, x, S, f, meat, g] of act) {
      const s = live[k], Kh = pv.plant * f * (1 - meat) / (herbW || 1), Kc = prey * .3 * f * meat * (.5 + g.fierce) / (carnW || 1);
      const K = (Kh + Kc) * (S > .05 ? 1 : .1) / (.55 + g.size * .6), r = .1 + g.breed * .22;
      let y = x + r * x * (1 - x / (K + .002)) * dt; if (y > x * 1.6) y = x * 1.6; if (y < x * .55) y = x * .55;
      s.pop[q] = y < .006 ? 0 : y;
      if (y > .06 && rng.chance(.24 * dt)) { const m = P[q].nb[Math.floor(rng.next() * P[q].nb.length)]; if (s.pop[m] < .02 && suit(g, P[m], w) > .14 && (!P[m].land || w.greened || w.stage < 3)) { s.pop[m] += .03; s.pop[q] -= .03; } }
    }
  }
  for (const s of live) {
    let t = 0, r = 0; for (let q = 0; q < n; q++) { t += s.pop[q]; if (s.pop[q] > 0) r++; }
    s.tot = t; s.range = r; s.peak = Math.max(s.peak, r);
    if (t < .02 && !s.sapient) extinct(sim, s, w.doomT > w.deep - 6 ? w.doomWhy : rng.pick(['of competition', 'slowly, then all at once', 'of a change in the weather', 'when something better at it moved in', 'of being delicious']));
  }
}

export function evolve(sim) {
  const { w, geo, rng } = sim, live = living(w); if (!live.length) return;
  const room = 1 - live.length / MAXLIVE, rate = (.55 + (w.deep - w.lastDoomT < 40 ? .5 : 0)) * (w.mods.mutation ?? 1);
  if (room > 0 && rng.chance(rate * room + .02)) {
    const s = rng.weighted(live, x => x.sapient ? 0 : Math.sqrt(x.range) * (1 + x.g.brain * 2 + x.g.size + x.g.land * .4) * (1 + Math.max(0, x.born - w.deep + 60) / 60) * (w.deep - x.born > 6 ? 1 : .2));
    if (s) {
      const q = rng.weighted(geo.provs, p => s.pop[p.id] > .02 ? (1.15 - suit(s.g, p, w)) * (p.coast ? 1.8 : 1) : 0);
      if (q) speciate(sim, s, q.id);
    }
  }
  if (live.length > MAXLIVE - 9) { const s = rng.weighted(live, x => x.sapient ? 0 : 1 / (x.tot + .05)); if (s && rng.chance(.16)) { extinct(sim, s, 'quietly, at the edge of its range'); } }
}

export const traitLine = g => {
  const e = express(g), o = [];
  o.push(g.land < .35 ? 'lives in water' : g.land < .6 ? 'lives at the water’s edge' : e.wings ? 'lives in the air' : 'lives on land');
  o.push(g.diet > .7 ? 'eats animals' : g.diet > .4 ? 'eats anything' : 'eats plants');
  if (e.legs) o.push(`${e.legs * 2} legs`); if (e.arms) o.push(`${e.arms * 2} hands`); o.push(e.eyes === 1 ? 'one eye' : e.eyes ? `${e.eyes} eyes` : 'no eyes'); if (e.heads > 1) o.push(`${e.heads} heads`);
  return o;
};
