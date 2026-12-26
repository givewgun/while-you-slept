// Nightmares. Yours, and now theirs.
import { cap, num, an } from '../core/rng.js';
import { more } from './more.js';
import { bound } from '../life/genome.js';
import { P, V, the, The, N } from '../culture/civ.js';

const FIRST = ['Mister', 'Auntie', 'Old', 'The', 'Little', 'Sweet', 'Uncle', 'Doctor', 'Baby'], LAST = ['Teeth', 'Longarms', 'Underbed', 'Knuckles', 'Drip', 'Nobody', 'Stairs', 'Wet Hair', 'Second Mouth', 'Wardrobe', 'Exam', 'Crooked', 'Late-for-School', 'No Trousers', 'Hum', 'Too Many Elbows'];
export function spawnNightmare(sim, prov, cause) {
  const { w, rng } = sim, r = (a, b) => rng.range(a, b);
  const g = bound({ size: 1, seg: r(2, 6), legs: r(0, 5), arms: r(0, 2.4), wings: rng.chance(.25) ? 1 : 0, fins: r(0, 1), eyes: r(1, 7), heads: rng.chance(.4) ? r(1.6, 3) : 1, mouth: 1, tail: r(0, 1), horn: r(.3, 1), shell: r(0, .8), fur: r(0, .8), neck: r(0, 1), hue: r(260, 360), hue2: r(0, 360), sat: .5, lit: r(.2, .35), patt: r(0, 5), glow: 1, brain: .3, social: 0, fierce: 1, breed: 0, temp: .5, moist: .5, land: 1, diet: 1 });
  const m = { id: w.monsterN++, name: `${rng.pick(FIRST)} ${rng.pick(LAST)}`, g, p: prov, born: w.year, ate: 0, hard: r(.3, .9), last: cause }; w.monsters.push(m); w.beasts.push({ id: m.id, name: m.name, g, born: w.year });
  m.ev = sim.log({ type: 'monster', w: 3, p: prov, c: cause, a: ['M' + m.id], text: sim.say('m210', [`Something with ${num(Math.round(g.eyes))} ${Math.round(g.eyes) === 1 ? 'eye' : 'eyes'} climbs out of a well in ${V(sim, prov)}. You know it. It is {M${m.id}|${m.name}}, and you had hoped it only happened to you.`, `{M${m.id}|${m.name}} is seen in ${V(sim, prov)}, standing very still in a field, facing the houses.`, ...more('monster', { m: `{M${m.id}|${m.name}}`, v: V(sim, prov), e: `${num(Math.round(g.eyes))} ${Math.round(g.eyes) === 1 ? 'eye' : 'eyes'}` })]) }); m.last = m.ev; return m;
}
export function yearMonsters(sim) {
  const { w, rng } = sim; for (const m of w.monsters.slice()) {
    const pv = w.pv[m.p]; if (pv.pop > 0) { const d = pv.pop * .05; pv.pop -= d; m.ate += d; if (pv.own >= 0) w.polities[pv.own].stab -= .012; pv.awe += .02; }
    if (rng.chance(.14)) { const o = w.geoNb(m.p); if (o.length) { m.p = rng.weighted(o, q => 1 + w.pv[q].pop) ?? m.p; if (w.pv[m.p].pop > 8 && rng.chance(.2)) m.last = sim.log({ type: 'prowl', w: 1, p: m.p, c: m.last, a: ['M' + m.id], text: sim.say('m211', [`{M${m.id}|${m.name}} reaches ${V(sim, m.p)}. The town pretends to be out.`, `In ${V(sim, m.p)} they leave a cow for {M${m.id}|${m.name}}. It leaves the cow and takes the gate.`, `{M${m.id}|${m.name}} sits outside ${V(sim, m.p)} all winter, breathing.`, ...more('prowl', { m: `{M${m.id}|${m.name}}`, v: V(sim, m.p) })]) }); } }
    const own = w.pv[m.p].own; if (own >= 0 && rng.chance(.035)) { const pol = w.polities[own], h = w.people.filter(x => !x.died && x.pol === own && x.role !== 'ruler'), p = h.length && rng.chance(.6) ? rng.pick(h) : sim.newPerson({ role: 'slayer', pol, prov: m.p }); nightmareSlain(sim, m, p, pol); }
    else if (w.year - m.born > 160) { w.monsters = w.monsters.filter(x => x !== m); sim.log({ type: 'fade', w: 1, p: m.p, c: m.last, a: ['M' + m.id], text: `{M${m.id}|${m.name}} is not seen this year. You must have started dreaming about something else.` }); }
  }
}
export function nightmareSlain(sim, m, p, pol) {
  const { w, rng } = sim; const odds = .35 + p.skill * .3 + pol.fx.n * .012 + (p.traits.includes('brave') ? .15 : 0) + (p.traits.includes('lucky') ? .1 : 0) - m.hard * .35;
  if (rng.chance(odds)) { w.monsters = w.monsters.filter(x => x !== m); const id = sim.log({ type: 'slain', w: 3, p: m.p, c: m.last, a: ['P' + p.id, 'M' + m.id, 'N' + pol.id], text: sim.say('m212', [`${P(p)} faces {M${m.id}|${m.name}} at ${V(sim, m.p)} and, instead of running, asks what it wants. It wants to be told it was only a dream. It is told.`, `${P(p)} kills {M${m.id}|${m.name}} with ${rng.pick(['a bread knife', 'a bell', 'a borrowed ladder', 'the sentence it was most afraid of', 'patience and a pit'])}. The bones take a village to move and are still there.`, `${P(p)} turns on a lamp. {M${m.id}|${m.name}} turns out to have been a coat on a chair. ${The(pol)} gives ${P(p).replace(/\|.*\}/, '|them}')} the chair.`]) }); p.role = p.role === 'ruler' ? 'ruler' : 'slayer'; p.deeds.push(id); p.fame += 5; w.pv[m.p].scars.push({ k: 'bones', y: w.year, m: m.id }); pol.stab += .1; pol.lastGood = id; w.slain++; return true; }
  const id = sim.killPerson(p, 'eaten', m.last, 2, `${P(p)} goes out to meet {M${m.id}|${m.name}}. ${rng.pick(['The boots are returned.', 'It is quick, by the standards of these things.', 'There is a statue, facing the other way.'])}`); m.last = id; m.ate += .1; return false;
}
