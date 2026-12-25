// Big dreams. Each can be had once a night, costs a great deal of sleep, and is never quite over.
import { clamp, cap, num, people as fmtPop } from '../core/rng.js';
import { V, P, the, alive, peace } from '../culture/civ.js';

export const BIG = [
  { k: 'cat', n: 'Let the cat in', d: 'It has been scratching at the door since midnight. It will want to lie on something.', cost: 9000 },
  { k: 'pillow', n: 'Turn the pillow over', d: 'The cold side is lovely. North becomes south, and everybody has the wrong coat.', cost: 6000 },
  { k: 'someone', n: 'Remember somebody', d: 'The best known of the dead comes back, a little younger, and wants to know what happened.', cost: 12000 },
  { k: 'sock', n: 'Find the other sock', d: 'It was in the bed all along. It is the size of a country, and warm.', cost: 15000 },
  { k: 'everyone', n: 'Dream of everyone at once', d: 'All of them, the living and the dead, for one evening. There is a very long table.', cost: 30000 },
];
export const bigCost = (w, k) => Math.round(BIG.find(b => b.k === k).cost * (w.mods.cost ?? 1));
export const bigOpen = w => w.epoch === 'years' && (w.z >= 4000 || Object.keys(w.big || {}).length > 0);
const busiest = (sim, f = () => true) => sim.w.pv.map((v, i) => [v.pop, i]).filter(x => x[0] > 0 && sim.geo.provs[x[1]].land && f(x[1])).sort((a, b) => b[0] - a[0]);

export function dreamBig(sim, k) {
  const { w, geo, rng } = sim, c = bigCost(w, k); w.big = w.big || {}; if (w.epoch !== 'years' || w.big[k] || w.z < c) return null; const id = DO[k](sim); if (id === null) return null; w.z -= c; w.big[k] = w.year; w.used++; w.dirty = 1; return id;
}
const DO = {
  cat(sim) {
    const { w, rng } = sim, L = busiest(sim); if (!L.length) return null; const q = L[Math.min(L.length - 1, rng.int(0, 3))][1]; const name = rng.pick(['Mister Biscuit', 'Her Majesty', 'Pudding', 'The Management', 'Small Gravel', 'Mrs. Tuesday', 'Admiral Toast', 'Beans']);
    w.cat = { p: q, from: q, since: w.year, name, hue: rng.pick([28, 34, 24, 40, 18]), laps: 0, off: 0 }; const id = sim.log({ type: 'cat', w: 5, p: q, text: `The door was not shut properly. Something the size of a weather system comes in, walks twice round ${V(sim, q)}, treads it flat with great concentration, and lies down. It is ${name}. It is your cat. Nobody down there has been told.` }); w.cat.ev = id; w.pv[q].awe += 4; sim.act('hand', q, id, false, 'the Cat lay down'); sim.lucid(3, id); return id;
  },
  pillow(sim) {
    const { w, geo } = sim; w.flips = (w.flips || 0) + 1; w.heat = -w.heat - .02; for (const p of geo.provs) if (p.land) { const v = w.pv[p.id]; v.dry = 0; if (Math.abs(p.temp - .5) > .3) { v.pop *= .85; } v.awe = (v.awe || 0) + .6; } const id = sim.log({ type: 'pillow', w: 5, text: 'You turn the pillow over. The oceans go up one side and come down the other. When everything has stopped rolling, the sun rises on the left, the birds set off in the wrong direction with complete confidence, and it is, everyone agrees, so much nicer on this side.' }); sim.act('snore', sim.anyCity(), id, false, 'the Pillow was turned'); sim.lucid(-10); return id;
  },
  someone(sim) {
    const { w } = sim, dead = w.people.filter(p => p.died && p.fame > 0).sort((a, b) => b.fame - a.fame)[0]; if (!dead) return null; const pol = w.polities[dead.pol].died || w.polities[dead.pol].died === 0 ? alive(w).sort((a, b) => b.pop - a.pop)[0] : w.polities[dead.pol]; if (!pol) return null; const gone = w.year - dead.died, was = dead.how;
    const id = sim.log({ type: 'someone', w: 5, p: pol.cap, c: dead.deathEv ?? null, a: ['P' + dead.id, 'N' + pol.id], text: `You remember ${P(dead)}, and that is enough. ${cap(num(gone))} years after dying ${was || 'once already'}, ${dead.name} walks into ${V(sim, pol.cap)} in the wrong clothes, asks for soup, and is told what it costs now.` }); dead.died = 0; delete dead.died; delete dead.how; dead.born = w.year - 30; dead.life = 75; dead.prov = pol.cap; dead.pol = pol.id; dead.fame += 10; dead.deeds.push(id); dead.back = gone; w.pv[pol.cap].awe += 2; sim.lucid(4, id); return id;
  },
  sock(sim) {
    const { w, geo, rng } = sim, L = busiest(sim); if (!L.length) return null; const q = L.at(-1)[1], cold = geo.provs.filter(p => p.land && w.pv[p.id].pop > 0).sort((a, b) => a.temp - b.temp)[0].id, own = w.pv[cold].own, pol = own >= 0 ? w.polities[own] : null; const id = sim.log({ type: 'sock', w: 5, p: cold, a: pol ? ['N' + pol.id] : [], text: `You find the other sock. It comes down over ${V(sim, cold)} like an evening, and the wind stops. Whole towns move into the toe. After two thousand years of coats, people there take off their coats.` });
    for (const x of [cold, ...geo.provs[cold].nb]) if (geo.provs[x].land && w.pv[x].pop > 0) { w.pv[x].pop *= 1.6; w.pv[x].dry = 0; w.pv[x].hungry = 0; } if (pol) pol.golden = Math.max(pol.golden || 0, 40); w.sock = cold; sim.act('hand', cold, id, false, 'the Sock came down'); return id;
  },
  everyone(sim) {
    const { w } = sim, dead = w.people.filter(p => p.died).length, foes = w.people.filter(p => p.foes?.length)[0], love = w.people.filter(p => p.love >= 0 && p.died).sort((a, b) => b.fame - a.fame)[0]; const n = w.wars.length; for (const W of w.wars.slice()) peace(sim, W, w.polities[W.a], w.polities[W.b], null); w.calm = w.year + 60; for (const p of alive(w)) { p.stab = clamp(p.stab + .4); for (const o of Object.keys(p.rel)) p.rel[o] = Math.max(p.rel[o], .3); }
    const c = w.big?.cat !== undefined && w.cat ? ` ${w.cat.name} is under it.` : ''; const id = sim.log({ type: 'everyone', w: 5, text: `One evening there is a table. It starts in one country and ends in another, and everybody who has ever been in this dream is sitting at it, ${num(dead)} of the dead among them, passing things.${foes ? ` ${P(foes)} and ${P(w.people[foes.foes[0]])} have been put next to each other, and it is fine.` : ''}${love ? ` ${P(love)} looks up, and there is ${P(w.people[love.love])}.` : ''}${c} At the head there is an empty chair, very large, with a blanket on it. In the morning there are only the crumbs. ${n ? 'Nobody can remember what the war was for.' : 'Nobody clears them away.'}` }); sim.lucid(-30); return id;
  },
};

// The cat, once let in, does as it likes.
const apart = (geo, a, b) => { const p = geo.provs[a].pos, q = geo.provs[b].pos; return 1 - (p[0] * q[0] + p[1] * q[1] + p[2] * q[2]); }; // 0 is here, 2 is the far side of the world
// Another one. It is not yours. at: 0 arrived, 1 staring, 2 nearer, 3 they have fought, 4 friends
function yearOther(sim) {
  const { w, geo, rng } = sim, c = w.cat; let o = w.cat2; const say = (pool, p, ww, cause) => sim.log({ type: 'cat', w: ww, p, c: cause, text: sim.tell(pool, { c: c.name, C: cap(c.name), d: o.name, D: cap(o.name), a: V(sim, p), b: V(sim, c.p) }) });
  if (!o) { if (w.year - w.big.cat < 220 || !rng.chance(.01)) return; const L = busiest(sim, q => apart(geo, q, c.p) > .9); if (!L.length) return; o = w.cat2 = { p: L[0][1], name: rng.pick(['Next Door', 'The Lodger', 'Oh No', 'Also Beans', 'Whoever This Is']), hue: rng.pick([262, 205, 330]), since: w.year, at: 0 }; o.ev = say('cat2come', o.p, 5, c.ev); w.pv[o.p].awe += 3; sim.lucid(3, o.ev); return; }
  if (o.at === 4) { if (apart(geo, o.p, c.p) > .09 && w.year - c.since > 6) { const nb = geo.provs[c.p].nb.filter(q => geo.provs[q].land); o.p = nb.length ? nb[w.year % nb.length] : c.p; if (rng.chance(.4)) say('cat2follow', o.p, 2, o.ev); } if (w.year % 10 === 0) w.lucid = Math.max(0, w.lucid - .6); return; }
  if (w.year - o.since < 35 || !rng.chance(.03)) return; o.since = w.year; o.at++;
  if (o.at === 1) o.ev = say('cat2stare', o.p, 4, o.ev);
  else if (o.at === 2) { const L = busiest(sim, q => q !== c.p && q !== o.p).sort((a, b) => apart(geo, a[1], c.p) - apart(geo, b[1], c.p)); if (L.length) o.p = L[Math.min(3, L.length - 1)][1]; o.ev = say('cat2near', o.p, 3, o.ev); }
  else if (o.at === 3) { for (const q of new Set([o.p, c.p])) w.pv[q].pop *= .9; o.ev = say('cat2fight', o.p, 5, o.ev); sim.lucid(6, o.ev); w.dirty = 1; }
  else { const nb = geo.provs[c.p].nb.filter(q => geo.provs[q].land); o.p = nb.length ? rng.pick(nb) : c.p; o.ev = say('cat2friends', o.p, 5, o.ev); w.lucid = Math.max(0, w.lucid - 10); w.calm = Math.max(w.calm || 0, w.year + 25); }
}
export function yearCat(sim) {
  if (sim.w.cat) yearOther(sim);
  const { w, geo, rng } = sim, c = w.cat; if (!c) return; const v = w.pv[c.p]; v.awe = Math.min(8, (v.awe || 0) + .02); if (w.year % 10 === 0) w.lucid = Math.max(0, w.lucid - .8); if (w.year - c.since < 30 || !rng.chance(.02)) return;
  if (rng.chance(.62)) { const L = busiest(sim, q => q !== c.p); if (!L.length) return; const q = rng.chance(.5) ? L[0][1] : L[rng.int(0, Math.min(14, L.length - 1))][1]; c.from = c.p; c.p = q; c.since = w.year; c.laps++; const id = sim.log({ type: 'cat', w: 3, p: q, c: c.ev, text: sim.tell('catmove', { c: c.name, C: cap(c.name), a: V(sim, c.from), b: V(sim, q) }) }); w.pv[q].awe += 2; if (rng.chance(.3)) sim.act('hand', q, id, false, 'the Cat lay down'); return; }
  const near = geo.provs[c.p].nb.filter(q => w.pv[q].pop > 1), q = near.length ? rng.pick(near) : c.p, d = w.pv[q].pop * .06; w.pv[q].pop -= d; c.off++; sim.log({ type: 'cat', w: 3, p: q, c: c.ev, text: sim.tell('catpush', { c: c.name, C: cap(c.name), a: V(sim, q), n: fmtPop(d) }) });
}
