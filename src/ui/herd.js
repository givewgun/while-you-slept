// Who walks along your eyelids: some of the animals you made, and some of the people you will not quite remember.
import { living } from '../life/ecology.js'; import { cap } from '../core/rng.js'; import { bodyOf, wearOf } from './journal.js';
const tidy = g => { const o = {}; for (const k in g) o[k] = typeof g[k] === 'number' ? Math.round(g[k] * 1000) / 1000 : g[k]; return o; };
export function herd(sim) {
  const { w } = sim, from = cap(w.seed), all = living(w).filter(s => !s.sapient && s.g.size > .02), kinds = new Set(), beasts = [];
  for (const s of all.sort((a, b) => (b.g.legs > .9) - (a.g.legs > .9) || b.g.size - a.g.size)) { if (kinds.has(s.noun) && beasts.length > 2) continue; kinds.add(s.noun); beasts.push({ g: tidy(s.g), seed: s.id, n: cap(s.name), t: `You made it up. It lived in ${from}.`, fish: s.g.legs < .7 }); if (beasts.length === 6) break; }
  const folk = (w.people || []).filter(p => w.species[p.sp]).sort((a, b) => b.fame - a.fame).slice(0, 5).map(p => ({ g: tidy(bodyOf(sim, w.species[p.sp], p.look)), wear: wearOf(sim, p), seed: p.id % 997, n: p.name + (p.ep ? ' ' + p.ep : ''), t: p.died ? `Died ${p.how || 'quietly'}, in the year ${p.died.toLocaleString('en-US')} of ${from}.` : `Alive in ${from} when you last looked.` }));
  return beasts.length + folk.length > 2 ? { from, all: [...beasts, ...folk] } : null;
}
