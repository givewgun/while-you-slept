// The people in your dream have dreams. You can look, and you can put something in one before it ends.
import { clamp, cap, fork, num } from '../core/rng.js';
import { V, N, P, the, The, alive, learn, peace, settle } from '../culture/civ.js';
import { nextTech, TECH } from '../culture/tech.js';

export const SHOW = [
  { k: 'idea', n: 'A machine', d: 'Something with a handle. They will wake up wanting a pencil.', cost: 150 },
  { k: 'heart', n: 'The other side', d: 'Supper with somebody they are supposed to hate.', cost: 140 },
  { k: 'far', n: 'Somewhere far away', d: 'A beach nobody has stood on. They may go and look for it.', cost: 130 },
  { k: 'you', n: 'Yourself', d: 'All of you, at once. They will certainly mention it.', cost: 90 },
  { k: 'rest', n: 'Nothing', d: 'Let one person have one good night. You will both sleep better.', cost: 0 },
];
export const showCost = (w, k) => Math.round(SHOW.find(s => s.k === k).cost * (1 + w.age * .9 + w.year / 900) * Math.pow(1.3, w.heatOf.show || 0) * (w.mods.cost ?? 1));
const keyOf = d => d.p ? 'P' + d.p.id : d.q + ':' + d.name;
export const visited = (w, d) => { const y = w.seen?.[keyOf(d)]; return y !== undefined && w.year - y < 60; };

// d: { q, name, p (or null), look }
export function show(sim, d, k) {
  const { w, geo, rng } = sim, pv = w.pv[d.q], pol = pv.own >= 0 ? w.polities[pv.own] : null, cost = showCost(w, k); if (!pol || pol.died || w.z < cost || visited(w, d)) return null;
  const war = w.wars.find(x => x.a === pol.id || x.b === pol.id); let p = d.p && !d.p.died ? d.p : null;
  if (!p && k !== 'rest') { p = sim.newPerson({ role: { idea: 'inventor', heart: 'lover', far: 'explorer', you: 'prophet' }[k], pol, prov: d.q }); p.name = d.name; p.look = d.look ?? p.look; }
  w.z -= cost; (w.seen || (w.seen = {}))[keyOf(d)] = w.year; const ks = Object.keys(w.seen); if (ks.length > 40) delete w.seen[ks[0]]; w.used++; if (k !== 'rest') w.heatOf.show = (w.heatOf.show || 0) + 1;
  const who = p ? P(p) : d.name, a = [...(p ? ['P' + p.id] : []), 'N' + pol.id], log = (text, weight = 3) => sim.log({ type: 'show', w: weight, p: d.q, a, text }); let id;
  if (k === 'rest') { sim.lucid(-4); pv.awe += .2; return log(sim.tell('showrest', { p: who, v: V(sim, d.q) }), 2); }
  if (k === 'idea') { const o = nextTech(pol.tech, true).sort((x, y) => TECH[x].c - TECH[y].c)[0]; id = log(sim.tell('showidea', { p: who, v: V(sim, d.q) })); if (o === undefined) pol.golden = Math.max(pol.golden || 0, 12); else learn(sim, pol, o, id, null, p); p.skill = 1; }
  if (k === 'heart') {
    const foe = war ? w.polities[war.a === pol.id ? war.b : war.a] : alive(w).filter(x => x.id !== pol.id).sort((x, y) => (pol.rel[x.id] ?? 0) - (pol.rel[y.id] ?? 0))[0]; id = log(foe ? sim.tell('showheart', { p: who, v: V(sim, d.q), n: the(foe) }) : `${who} dreams of supper with the enemy, and wakes up remembering that there is no enemy. It is a relief, and also the food was good.`);
    if (foe) { pol.rel[foe.id] = foe.rel[pol.id] = clamp((pol.rel[foe.id] ?? 0) + .7, -1, 1); if (war) peace(sim, war, w.polities[war.a], w.polities[war.b], id); }
  }
  if (k === 'far') {
    const own = pol.provs.filter(q => w.pv[q].pop > 1), isl = new Set(own.map(q => geo.provs[q].isle)), free = geo.provs.filter(x => x.land && w.pv[x.id].own < 0 && x.temp + w.heat > .14 && x.temp + w.heat < .95 && !(w.pv[x.id].scorch > 0)), far = free.filter(x => !isl.has(x.isle)), to = far.length ? rng.pick(far) : free.length ? rng.pick(free) : null;
    id = log(sim.tell('showfar', { p: who, v: V(sim, d.q), n: the(pol) })); if (to && own.length) { const from = own.includes(d.q) ? d.q : own[0]; settle(sim, pol, from, to.id, id); p.prov = to.id; p.deeds.push(sim.log({ type: 'land', w: 3, p: to.id, c: id, a: ['P' + p.id, 'N' + pol.id], text: sim.tell('showland', { p: who, v: V(sim, to.id), y: num(rng.int(3, 19)) }) })); w.dirty = 1; } else p.deeds.push(sim.log({ type: 'land', w: 2, p: d.q, c: id, a, text: `${who} walks until there is no more world, sits down on the end of it, and comes home. “It was full,” ${who} says.` }));
  }
  if (k === 'you') { p.skill = 1; id = log(sim.tell('showyou', { p: who, v: V(sim, d.q) }), 4); pv.awe += 1.2; sim.act('mumble', d.q, id, false, 'the great Eye looked into a dream'); sim.ACT.prophet(sim, p, pol); }
  p.deeds.push(id); p.fame += 2; sim.lucid({ idea: 2, heart: 1.4, far: 1.4, you: 9 }[k], id); return id;
}

// What they were dreaming before you came in. Three short sentences, from what is on their mind.
export function dreamText(sim, d, level) {
  const { w } = sim, r = fork('nest', w.seed, d.q, d.name, level, Math.floor(w.year / 20)), pv = w.pv[d.q], pol = pv.own >= 0 ? w.polities[pv.own] : null, lead = pol && w.people[pol.lead], war = pol && w.wars.some(x => x.a === pol.id || x.b === pol.id), n = d.name, here = sim.placeName(d.q);
  if (level === 2) return r.pick([['Food.', 'Food, and it is glad to see you.', 'Everyone is here. Everyone is warm. Nobody is lunch.'], ['Running, but nicely.', 'The grass goes on in every direction, including up.', 'Something large is watching, and it is all right.'], ['The burrow has another room in it.', 'It was there all along.', 'It is full of fruit.']]);
  const worry = []; if (pv.hungry > .1) worry.push('There is soup, but it is on the other side of a sheet of glass, and the glass is also hungry.'); if (war) worry.push('The enemy has come over the hill in great numbers, wearing the faces of old teachers.'); if (pv.dry > 0) worry.push('It is raining. Everybody is standing in it with their mouths open, and nobody wants to be the first to wake up.'); if (w.monsters.some(m => m.p === d.q)) worry.push('Something with too many teeth is at the door, asking whether this is a bad time.'); if (d.p?.love >= 0) worry.push(`${w.people[d.p.love].name} is here, forty feet tall, and does not seem to have noticed.`); if (d.p?.foes?.length) worry.push(`${w.people[d.p.foes[0]].name} apologises, at length, in public, in the wrong hat.`); if (pv.scorch > .3) worry.push('The house is still there. All the rooms are in the right order.');
  if (lead && lead !== d.p) worry.push(`${lead.name} has come to dinner. There is one chair, and it is a goat.`); if (pol?.golden > 0) worry.push('The bread has risen so far that people are moving into it.');
  const odd = ['The stairs go down into the sea, politely.', `It is ${here}, but the streets are in alphabetical order.`, 'There is an exam. It is about soup. Everybody else has brought a spoon.', 'Both shoes are left shoes, and they are proud of it.', 'The house has another room in it. It has always been there, and it has been waiting.', 'All the teeth have come out, and are getting on very well by themselves.', 'Everybody can fly, but it is considered rude.', 'The bread is speaking, and has a point.', `Somebody is reading out a list of everything ${n} has ever lost. It is in good order.`];
  const eye = ['Overhead there is an eye the size of the weather, nearly shut.', `In the sky an eye opens a little, and ${n}, who has manners, waves.`, 'There is an eye where the moon goes. It seems tired.'];
  return [worry.length ? r.pick(worry) : r.pick(odd), r.pick(odd.slice(0, 9)), r.pick(eye)].filter((x, i, l) => l.indexOf(x) === i);
}
