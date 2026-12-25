// Peoples, provinces, cities, crowns, borders, wars and collapses. One call per year.
import { clamp, cap, an, num, people as fmtPop, bell, list } from '../core/rng.js';
import { TEMPER, express, bound } from '../life/genome.js';
import { newLang, daughter, compound, personName, word, shift, root } from './lang.js';
import { TECH, TID, AGES, effects, nextTech } from './tech.js';
import { newPerson, killPerson, traitWord } from './people.js';

export const N = p => `{N${p.id}|${p.name}}`, C = c => `{C${c.id}|${c.name}}`, S = s => `{S${s.id}|${s.name}}`, P = p => `{P${p.id}|${p.name}${p.ep ? ' ' + p.ep : ''}}`, V = (sim, q) => `{V${q}|${sim.placeName(q)}}`, F = f => `{F${f.id}|${f.name}}`;
export const alive = w => w.polities.filter(p => !p.died && p.died !== 0);

const CUSTOMS = [
  'greet each other by closing both eyes for exactly as long as they mean it', 'consider it rude to finish a story before the listener has fallen asleep', 'bury their dead with a pillow and one unanswered question', 'will not count above the number of people in the room', 'name every door', 'apologise to bread', 'hold that the left hand is a guest', 'never point at the Moon, in case it is shy', 'keep one chair empty at every meal and are strict about whose it is', 'settle disputes by yawning; whoever catches it loses',
  'whisper on hills', 'marry in the rain or not at all', 'wear a second, smaller hat under the hat', 'return borrowed tools with a compliment tied to the handle', 'think of the past as being in front of them, since they can see it', 'give newborns a debt of one egg, to keep them interested', 'fold their maps so the enemy is touching himself', 'have forty words for tired', 'regard whistling as a form of theft', 'hold funerals for lost arguments', 'plant a tree whenever they are wrong, and live in forests', 'paint eyes on anything that has let them down',
  'refuse to wake a sleeper for any reason, including fire', 'believe everyone is owed one very good afternoon', 'tie a bell to anyone who is lying', 'sing to soup', 'do not have a word for “own”, only for “hold for now”', 'leave the last bite for the room', 'keep the year’s regrets in a jar and release them at midwinter', 'elect a different person each week to be in the wrong', 'swear oaths on the nearest warm animal', 'will only discuss money lying down',
];
export const ROOFS = ['dome', 'cone', 'gable', 'flat', 'onion', 'shell', 'stilts', 'horn'];

export function makeCulture(sim, sp, par) {
  const { w, rng } = sim, id = w.cultures.length;
  const L = par ? daughter(w.langs[par.lang], rng, w.langs.length) : newLang(rng, w.langs.length, { harsh: sp.g.fierce > .55 });
  w.langs.push(L);
  const val = par ? Object.fromEntries(Object.entries(par.val).map(([k, v]) => [k, clamp(v + rng.gauss(0, .12), .05, 1)])) : TEMPER(sp.g);
  if (!par) for (const k in val) val[k] = clamp(val[k] + rng.gauss(0, .12), .05, 1);
  const c = { id, name: '', lang: L.id, sp: sp.id, par: par ? par.id : -1, val, born: w.year, roof: par && rng.chance(.6) ? par.roof : rng.pick(ROOFS), hue: par ? (par.hue + rng.range(20, 70)) % 360 : rng.range(0, 360), customs: par ? [rng.pick(par.customs), rng.pick(CUSTOMS)] : rng.sample(CUSTOMS, 2), hat: rng.int(0, 5) };
  let nm = cap(root(L, rng, rng.chance(.5) ? 2 : 1)); if (nm.length < 3) nm += rng.pick(L.ends);
  c.name = par ? cap(shift(L, par.name)) === par.name ? cap(word(L, rng, 'new')) + par.name.toLowerCase() : shift(L, par.name) : nm; L.name = c.name;
  if (c.name.length > 11) c.name = L.name = c.name.slice(0, 7);
  w.cultures.push(c); return c;
}

const GOV = { hearth: ['Hearths', 'Elder'], kingdom: ['Kingdom', 'Monarch'], temple: ['Holy See', 'High Sleeper'], republic: ['Republic', 'Speaker'], league: ['League', 'First Merchant'], empire: ['Empire', 'Emperor'], union: ['Union', 'Chair'], order: ['Quiet Order', 'Warden'] };
export const title = pol => GOV[pol.gov][1];
export function polName(gov, place, cul, rng) {
  switch (gov) {
    case 'hearth': return `${cul} Hearths`; case 'kingdom': return rng.chance(.5) ? `Kingdom of ${place}` : place; case 'temple': return `Holy See of ${place}`; case 'republic': return `Republic of ${place}`;
    case 'league': return `${place} League`; case 'empire': return `${cul} Empire`; case 'union': return `${cul} Union`; default: return `Quiet Order of ${place}`;
  }
}
const the = p => /^(Kingdom|Holy|Republic|Quiet)|Hearths$|League$|Empire$|Union$/.test(p.name) ? 'the ' + N(p) : N(p);
export const The = p => cap2(the(p)); export { the };
const cap2 = s => s.startsWith('the ') ? 'T' + s.slice(1) : s;

export function placeWords(sim, q) { // roots that suit the land, so names are true
  const { geo, w } = sim, p = geo.provs[q], pv = w.pv[q], o = [];
  if (p.flow > 1.2) o.push('river', 'water', 'river'); if (p.coast) o.push('salt', 'gate', 'mouth'); if (p.elev > .4) o.push('high', 'stone', 'cloud'); if (p.temp < .3) o.push('ice', 'quiet', 'black'); if (p.moist < .25) o.push('sand', 'bone', 'red'); if (p.moist > .5) o.push('tree', 'grass'); if (p.moist > .7) o.push('marsh', 'low'); if (p.volc >= 0) o.push('fire', 'ash', 'ash');
  if (pv.scars.some(s => s.k === 'crumb')) o.push('crumb', 'crumb', 'crumb', 'star'); if (pv.ruin.length) o.push('dead', 'old', 'lost'); if (o.length < 3) o.push('grass', 'wind', 'stone', 'sky', 'bread'); return o;
}
export function makeCity(sim, q, cul, cause, quiet) {
  const { w, geo, rng } = sim, L = w.langs[cul.lang], p = geo.provs[q], used = new Set(w.cityNames);
  const founder = w.people[w.polities[w.pv[q].own]?.lead];
  let nm; for (let k = 0; k < 8; k++) { if (founder && rng.chance(.22)) { const c = rng.pick(['house', 'gate', 'stone', 'sleep']); const x = founder.name.split(' ')[0], y = word(L, rng, c); nm = { name: cap((x + (/[aeiou]$/.test(x) && /^[aeiou]/.test(y) ? y.slice(1) : y)).toLowerCase()), gloss: `${x}’s ${c}` }; } else nm = compound(L, rng, rng.pick(placeWords(sim, q)), rng.pick(['house', 'mother', 'good', 'new', 'old', 'people', 'gate', 'bread', 'king', 'song', 'eye', 'seven', 'dream', 'stone'])); if (nm.name.length < 13 && !used.has(nm.name)) break; }
  if (nm.name.length > 13) nm.name = nm.name.slice(0, 9);
  w.cityNames.push(nm.name);
  const cell = p.cells.slice().sort((a, b) => score(b) - score(a))[0];
  function score(i) { return Math.min(geo.flow[i], 4) * .4 + (geo.sphere.nb[i].some(m => geo.elev[m] <= 0) ? .8 : 0) - geo.elev[i] * 2 - (geo.volc.includes(i) ? 9 : 0); }
  const city = w.pv[q].city = { name: nm.name, gloss: nm.gloss, born: w.year, cell, won: [], cul: cul.id };
  if (!quiet) sim.log({ type: 'city', w: w.firsts.city ? 1 : 4, p: q, c: cause, a: ['N' + w.pv[q].own], text: w.firsts.city ? rng.pick([`${V(sim, q)} is founded. The name means “${nm.gloss}”.`, `People stop walking and call the place ${V(sim, q)}, “${nm.gloss}”.`]) : `The first city. They call it ${V(sim, q)}, which means “${nm.gloss}”. Within a month it has a smell, a wall and a list of things you may not do on the wall.` });
  w.firsts.city = 1; return city;
}

export function makePolity(sim, { cul, provs, gov = 'hearth', tech = [], par = null, lead = null, faith = -1 }) {
  const { w, rng } = sim, id = w.polities.length, seat = provs[0];
  const place = w.pv[seat].city?.name || cap(word(w.langs[cul.lang], rng, rng.pick(placeWords(sim, seat))));
  const p = { id, name: '', cul: cul.id, sp: cul.sp, gov, cap: seat, born: w.year, lead: -1, lore: 0, tech: tech.slice(), stab: .75, tired: 0, gold: 0, hue: (cul.hue + rng.range(-40, 40) + (par ? 60 : 0) + 360) % 360, sym: rng.int(0, 11), faith, rel: {}, pop: 0, provs: [], golden: 0, par: par ? par.id : -1, fx: effects(tech), peak: 0 };
  p.name = uniq(w, polName(gov, place, cul.name, rng), rng, id); w.polities.push(p);
  for (const q of provs) take(sim, p, q);
  const L = lead || newPerson(sim, { role: 'ruler', pol: p, prov: seat }); L.role = 'ruler'; L.pol = id; p.lead = L.id; L.crowned = w.year; return p;
}
const uniq = (w, name, rng, me) => { let nm = name, k = 0; const pre = ['New', 'Lower', 'Second', 'Upper', 'True', 'Other', 'Little', 'Outer', 'Late']; while (w.polities.some(p => p.name === nm && p.id !== me) && k < 9) { nm = name.replace(/^(Kingdom of |Holy See of |Republic of |Quiet Order of )?/, m => m + pre[k] + ' '); k++; } return nm; };

export function take(sim, pol, q) {
  const { w } = sim, pv = w.pv[q];
  if (pv.own >= 0) { const o = w.polities[pv.own]; o.provs = o.provs.filter(x => x !== q); }
  pv.own = pol ? pol.id : -1; if (pol) { pol.provs.push(q); if (pv.pop > 0 && pv.cul < 0) pv.cul = pol.cul; } w.dirty = 1;
}

export function awaken(sim, sp, cause) {
  const { w, geo, rng } = sim, first = !w.firsts.word;
  const spot = rng.weighted(geo.provs, p => p.land && w.pv[p.id].own < 0 ? sp.pop[p.id] * (.3 + p.moist) * (p.coast ? 1.3 : 1) * (p.flow > 1 ? 1.6 : 1) : 0) || geo.provs.find(p => p.land && w.pv[p.id].own < 0);
  if (!spot) return null;
  sp.sapient = w.sapients.push(sp.id); const q = spot.id, e = express(sp.g);
  if (first) { w.stage = 5; w.year = 1; w.epoch = 'years'; }
  const cul = makeCulture(sim, sp), pv = w.pv[q]; pv.pop = 3; pv.cul = cul.id;
  const L = w.langs[cul.lang], wd = word(L, rng, 'sleep');
  const id = sim.log({ type: 'word', w: 5, p: q, c: cause ?? sp.awoke ?? null, a: ['S' + sp.id, 'C' + cul.id], text: first
    ? `One of the {S${sp.id}|${sp.name}s}, resting ${e.eyes ? 'with its ' + (e.eyes === 1 ? 'eye' : num(e.eyes) + ' eyes') + ' half shut' : 'in the dark it had always lived in'}, pointed at another that would not get up and said “${wd}”. It meant asleep. It was the first word. They are the {C${cul.id}|${cul.name}} now, and time, noticing it is being watched, slows down.`
    : `The {S${sp.id}|${sp.name}s} have been listening. This year they answered. They call themselves the {C${cul.id}|${cul.name}}, and there are now ${num(w.sapients.length)} kinds of someone in the world.` });
  const pol = makePolity(sim, { cul, provs: [q], tech: [] }); w.firsts.word = w.firsts.word || id;
  w.lastWord = w.year; return pol;
}

// ---------------------------------------------------------------- yearly

export function capacity(sim, q) {
  const { w, geo } = sim, p = geo.provs[q], pv = w.pv[q]; if (!p.land || pv.own < 0) return 0;
  const pol = w.polities[pv.own], g = w.species[w.cultures[pv.cul < 0 ? pol.cul : pv.cul].sp].g, t = p.temp + w.heat;
  const kind = bell(t, .35 + g.temp * .4, .26 + pol.tech.length * .006) * (.25 + .9 * bell(p.moist, .6, .3));
  const water = 1 + (p.flow > 1.2 ? .55 : 0) + (p.coast ? .3 + (pol.fx.sail ? .25 : 0) : 0);
  let c = p.size * .9 * kind * water * pol.fx.cap * (1 - clamp(p.elev - .35, 0, .5)) * pv.fert;
  if (pv.dry > 0) c *= .45; if (pv.scorch > 0) c *= .08; if (pol.golden > 0) c *= 1.25; if (p.coast && p.elev < .12) c *= 1 - clamp(w.flood * 1.6, 0, .8);
  return c * (pv.city ? 1.35 : 1) * (w.mods.lush ?? 1);
}

export function yearLand(sim) {
  const { w, geo, rng } = sim; let tot = 0;
  for (let q = 0; q < geo.landCount; q++) {
    const pv = w.pv[q]; if (pv.scorch > 0) pv.scorch -= .05; if (pv.dry > 0) pv.dry--; if (pv.awe > 0) pv.awe *= .985; pv.fert += (1 - pv.fert) * .01;
    if (pv.own < 0) { if (pv.pop > 0) { pv.pop *= .97; if (pv.pop < .3) { pv.pop = 0; pv.cul = -1; pv.fth = -1; } } continue; }
    const K = capacity(sim, q), pol = w.polities[pv.own]; pv.K = K;
    const r = pv.pop < K ? .016 * (1 - pv.pop / K) + .001 : -Math.min(.05, .02 * (pv.pop / (K + .1) - 1)); pv.pop *= 1 + r;
    if (pv.pop > K * 1.5 && !pv.hungry && pv.pop > 5) { pv.hungry = 1; if (rng.chance(.4)) { pol.stab -= .06; sim.log({ type: 'famine', w: w.firsts.famine ? 1 : (w.firsts.famine = 3), p: q, c: pv.dryC ?? pv.lastC ?? null, a: ['N' + pol.id], text: sim.say('c0', [`Famine in ${V(sim, q)}. They boil the seed corn, then the baskets.`, `They eat the horses in ${V(sim, q)}, then the saddles, then the word for horse.`, `A thin year in ${V(sim, q)}. Weddings are held around a photograph of a cake.`.replace('photograph', pol.fx.n > 32 ? 'photograph' : 'drawing'), `${V(sim, q)} has more mouths than bread. The recipes from this year are not written down.`, `Hunger in ${V(sim, q)}. The empty chair at each table is no longer a custom.`]) }); } } else if (pv.pop < K) pv.hungry = 0;
    if (!pv.city && pv.pop > 7 && pol.tech.includes(TID.sow) && rng.chance(.06)) makeCity(sim, q, w.cultures[pv.cul], null);
    if (pv.pop < .4) { sim.ruinCity(q, 'emptied', pv.lastC ?? null); take(sim, null, q); pv.pop = 0; pv.cul = -1; pv.fth = -1; if (!pol.provs.length) fall(sim, pol, 'emptied out', pv.lastC ?? null); continue; }
    // spill into empty land
    if (pv.pop > K * .55 && pv.pop > 2.5 && rng.chance(.075 + pol.fx.n * .002)) {
      const p = geo.provs[q], opt = p.lnb.filter(m => w.pv[m].own < 0 && w.pv[m].scorch <= 0).concat(pol.fx.sail ? p.over.filter(m => w.pv[m].own < 0) : []);
      if (opt.length) settle(sim, pol, q, rng.pick(opt));
    }
    tot += pv.pop;
  }
  w.pop = tot; if (tot > w.peakPop) w.peakPop = tot;
}
export function settle(sim, pol, from, to, cause) {
  const { w, geo, rng } = sim, a = w.pv[from], b = w.pv[to]; const over = !geo.provs[from].lnb.includes(to);
  const move = Math.min(a.pop * .3, 6); a.pop -= move; b.pop = (b.pop || 0) + move; b.cul = a.cul; b.fth = a.fth; b.zeal = a.zeal; take(sim, pol, to);
  if (pol.gov === 'hearth' && !cause && pol.provs.length > 2 && rng.chance(.5) && alive(w).length < 15) { const c = rng.chance(.55) && w.cultures.length < 40 ? makeCulture(sim, w.species[pol.sp], w.cultures[pol.cul]) : w.cultures[pol.cul]; b.cul = c.id; const n = makePolity(sim, { cul: c, provs: [to], tech: pol.tech, par: pol, faith: b.fth }); n.founding = sim.log({ type: 'wander', w: w.firsts.wander ? 1 : 3, p: to, a: ['N' + n.id, 'N' + pol.id], text: sim.say('wander', [`A few families leave ${the(pol)} after an argument about soup and do not turn round. They are ${the(n)} now.`, `Somebody’s cousin walks over the hill to ${V(sim, to)} and is followed. ${The(n)} begins with eleven people and a goat.`, `${The(pol)} divides over whose turn it was. Those who said it was not theirs become ${the(n)}.`, `The young people of ${the(pol)} go to look at ${V(sim, to)} and like it. ${The(n)}, they call themselves, and stop writing.`]) }); w.firsts.wander = 1; }
  if (b.pop > 0 && geo.provs[to].isle !== geo.provs[pol.cap].isle && !w.isles.includes(geo.provs[to].isle)) { w.isles.push(geo.provs[to].isle); sim.log({ type: 'landfall', w: 3, p: to, c: cause, a: ['N' + pol.id], text: sim.say('c1', [`Boats from ${the(pol)} reach a shore nobody has stood on. They stand on it. They name it, argue about the name, and stay.`, `${The(pol)} finds more world. It had been there all along, being quiet.`]) }); }
  if (b.ruin.length && !b.found && b.ruin[0].old) sim.findRelic(to, pol);
  if (over && rng.chance(.02 * pol.provs.length) && w.cultures.length < 40) { const c = makeCulture(sim, w.species[pol.sp], w.cultures[pol.cul]); b.cul = c.id; const L = w.langs[c.lang]; sim.log({ type: 'tongue', w: 2, p: to, c: cause, a: ['C' + c.id, 'C' + pol.cul], text: `Across the water the settlers’ speech has turned: ${L.laws[0]}, and ${L.laws[1] || 'nobody noticed'}. They are the ${C(c)} now, and find their grandparents hard to follow.` }); }
}

export function neighbours(sim, pol) {
  const { w, geo } = sim; if (pol.nbT === w.year || (pol.nbs && w.year - pol.nbT < 6)) return pol.nbs.filter(i => !w.polities[i].died);
  const s = new Set(); for (const q of pol.provs) { const p = geo.provs[q]; for (const m of p.lnb) if (w.pv[m].own >= 0 && w.pv[m].own !== pol.id) s.add(w.pv[m].own); if (pol.fx.sail) for (const m of p.over) if (w.pv[m].own >= 0 && w.pv[m].own !== pol.id) s.add(w.pv[m].own); }
  pol.nbs = [...s]; pol.nbT = w.year; return pol.nbs;
}
const might = (w, p) => Math.pow(p.pop, .8) * p.fx.war * (.5 + w.cultures[p.cul].val.valor) * (.3 + clamp(p.stab)) * (1 - p.tired * .4) * (p.gen >= 0 && !w.people[p.gen].died ? 1.3 : 1);

export function yearPolity(sim, pol) {
  const { w, geo, rng } = sim, cul = w.cultures[pol.cul], val = cul.val; let pop = 0; for (const q of pol.provs) pop += w.pv[q].pop; pol.pop = pop; pol.peak = Math.max(pol.peak, pop);
  if (!pol.provs.length || pop < .3) return fall(sim, pol, 'dwindled away', null);
  if (w.pv[pol.cap].own !== pol.id) { pol.cap = pol.provs.reduce((a, b) => w.pv[b].pop > w.pv[a].pop ? b : a); }
  const lead = w.people[pol.lead]; if (!lead || lead.died) succession(sim, pol);
  const L = w.people[pol.lead], ls = L.skill;
  // ideas
  pol.lore += Math.pow(pop, .42) * .062 * pol.fx.lore * (.5 + val.wonder) * (pol.golden > 0 ? 1.8 : 1) * (w.mods.lore ?? 1) * (.6 + clamp(pol.stab) * .5);
  if (!pol.next || pol.tech.includes(pol.next)) { const o = nextTech(pol.tech, pol.provs.some(q => geo.provs[q].coast)); pol.next = o.length ? o.slice().sort((a, b) => TECH[a].c - TECH[b].c)[rng.chance(.75) ? 0 : Math.min(1, o.length - 1)] : -1; }
  if (pol.next >= 0) { const T = TECH[pol.next], known = neighbours(sim, pol).filter(i => w.polities[i].tech.includes(pol.next)).length; if (pol.lore > T.c * .62 / (1 + known * .9)) { pol.lore = 0; learn(sim, pol, pol.next, null, known ? w.polities[neighbours(sim, pol).find(i => w.polities[i].tech.includes(pol.next))] : null); } }
  // mood
  let faiths = new Set(); for (const q of pol.provs) if (w.pv[q].fth >= 0) faiths.add(w.pv[q].fth);
  const goal = .52 + ls * .25 + pol.fx.stab + val.order * .16 - Math.max(0, pol.provs.length - 7 - pol.fx.n * .5) * .02 - pol.tired * .3 - Math.max(0, faiths.size - 1) * .05 + (pol.golden > 0 ? .25 : 0) - (L.traits.includes('cruel') ? .1 : 0);
  pol.stab += (goal - pol.stab) * .06; pol.tired *= .96; if (pol.golden > 0) pol.golden--;
  pol.gold += pop * .01 * (.5 + val.trade) * (pol.tech.includes(TID.coin) ? 1.6 : 1);
  if (pol.stab < .3 && rng.chance(.07)) return unrest(sim, pol);
  if (rng.chance(.0028) && pol.gold > 18 + pol.provs.length * 3 && pol.tech.includes(TID.sow)) wonder(sim, pol);
  if (pol.golden <= 0 && pol.stab > .82 && pol.fx.n > 6 && rng.chance(.0045)) { pol.golden = rng.int(25, 60); pol.goldC = sim.log({ type: 'golden', w: 3, p: pol.cap, a: ['N' + pol.id, 'P' + L.id], c: pol.lastGood ?? null, text: sim.say('c2', [`A golden age in ${the(pol)}. Under ${P(L)} the bread is good, the songs are long and nobody can remember what the wall was for.`, `${The(pol)} enters the years that its grandchildren will be unbearable about.`]) }); }
  govern(sim, pol, L);
  if (rng.chance(.16)) diplomacy(sim, pol);
  if (rng.chance(.012 / Math.sqrt(1 + w.people.length * .002)) || (pol.provs.length > 3 && rng.chance(.01))) newPerson(sim, { pol, prov: rng.pick(pol.provs) });
}

function govern(sim, pol, L) {
  const { w, rng } = sim, val = w.cultures[pol.cul].val, n = pol.provs.length, city = w.pv[pol.cap].city; if (!city || w.year - (pol.govT ?? -99) < 40) return;
  let to = null;
  if (pol.gov === 'hearth' && n > 1) to = val.trade > .6 && rng.chance(.5) ? 'league' : 'kingdom';
  else if (pol.gov === 'kingdom' && n > 9 && val.valor > .35) to = 'empire';
  else if (pol.faith >= 0 && val.piety > .72 && pol.gov !== 'temple' && rng.chance(.012)) to = 'temple';
  else if (['kingdom', 'empire', 'temple'].includes(pol.gov) && pol.tech.includes(TID.press) && rng.chance(.012)) to = 'republic';
  else if (pol.tech.includes(TID.spark) && ['kingdom', 'empire', 'league'].includes(pol.gov) && rng.chance(.02)) to = 'union';
  else if (['republic', 'union', 'order'].includes(pol.gov) && pol.stab < .5 && rng.chance(.02)) to = rng.pick(['kingdom', 'league', 'empire']);
  else if (pol.gov === 'temple' && val.piety < .5 && rng.chance(.01)) to = 'republic';
  else if (pol.tech.includes(TID.oneiro) && pol.gov !== 'order' && rng.chance(.0016)) to = 'order';
  if (!to) return; if (pol.gov === 'hearth' ? !rng.chance(.06) : false) return;
  const old = the(pol); pol.gov = to; pol.govT = w.year; pol.name = uniq(w, polName(to, city.name, w.cultures[pol.cul].name, rng), rng, pol.id);
  const how = { kingdom: `${P(L)} is given a chair that is higher than the other chairs. This is how kingdoms start.`, league: `The merchants of ${city.name} notice that they are already in charge and put up a sign.`, empire: `${P(L)} runs out of neighbours to be polite to and is declared Emperor.`, temple: `The priests of ${pol.faith >= 0 ? F(w.faiths[pol.faith]) : 'the old faith'} are asked to advise the throne, and then to sit on it.`, republic: `A pamphlet, a crowd, a balcony, a silence. The crown of ${old} is put in a museum with ${P(L)} still technically attached.`, union: `Factory whistles stop all over ${old}. When they start again, they belong to someone else.`, order: `The Department of Breathing Sounds takes over ${old} without raising its voice. The streets are carpeted.` }[to];
  sim.log({ type: 'gov', w: w.firsts['g' + to] ? (pol.pop > 3000 ? 2 : 1) : 3, p: pol.cap, a: ['N' + pol.id, 'P' + L.id], c: null, text: `${how} ${to === 'republic' || to === 'union' || to === 'order' || to === 'temple' ? 'It is now ' + the(pol) + '.' : ''}`.trim() }); w.firsts['g' + to] = 1; pol.stab += .1;
}

export function beastName(sim, pol) { const { w } = sim; if (pol.beast === undefined || !w.species[pol.beast]?.pop) { const o = w.species.filter(s => s.pop && !s.sapient && s.g.land > .4 && s.g.diet < .6 && s.g.size > .12); const b = sim.rng.weighted(o, s => .02 + pol.provs.reduce((a, q) => a + s.pop[q], 0)); pol.beast = b ? b.id : -1; } const b = w.species[pol.beast]; return b ? `{S${b.id}|${b.name}s}` : 'animals'; }

export function learn(sim, pol, i, cause, from, by) {
  const { w, rng } = sim, T = TECH[i]; if (pol.tech.includes(i)) return; pol.tech.push(i); pol.fx = effects(pol.tech); w.dirty = 1;
  const first = !w.techFirst[i]; let id = null;
  if (first) {
    const who = by || (T.c > 40 ? newPerson(sim, { role: 'inventor', pol, prov: pol.cap }) : null);
    id = sim.log({ type: 'tech', k: T.id, w: T.c > 600 || AGES.some(a => a[0] === T.id) ? 3 : 2, p: pol.cap, c: cause ?? pol.goldC ?? null, a: ['N' + pol.id, ...(who ? ['P' + who.id] : [])], text: (w.lost[i] ? sim.say('again', [`In a cellar in ${V(sim, pol.cap)}, under a cloth, somebody finds ${T.n}. It still works.`, `${cap(T.n)}, again. The old people say they remember it being better.`, `${cap(T.n)} is discovered for the first time, as far as anybody knows.`, `An old book turns out not to be poetry but instructions. ${cap(T.n)} is back.`]) : rng.pick(T.v).replace(/\{beast\}/g, () => beastName(sim, pol))) + (who ? ` ${P(who)} of ${the(pol)} takes the credit${w.lost[i] ? '' : ` for ${T.n}`}.` : ` ${The(pol)} has ${T.n}.`) });
    w.techFirst[i] = id; if (who) { who.deeds.push(id); who.fame += 2; } if (T.lucid) sim.lucid(T.lucid, id);
    const a = AGES.findIndex(x => x[0] === T.id); if (a > w.age) { w.age = a; sim.log({ type: 'age', w: 4, c: id, p: pol.cap, text: `Here begins the ${w.falls ? ['', 'Second ', 'Third ', 'Fourth ', 'Fifth ', 'Sixth ', 'Seventh ', 'Eighth '][Math.min(7, w.falls)] : ''}${AGES[a][1]}.` }); }
    if (T.id === 'spark' || T.id === 'atom' || T.id === 'moon' || T.id === 'ship') w.lastMarvel = id;
  } else if (from && rng.chance(.1)) sim.log({ type: 'learnt', w: 1, p: pol.cap, c: w.techFirst[i], a: ['N' + pol.id, 'N' + from.id], text: sim.say('c3', [`${The(pol)} picks up ${T.n} from ${the(from)}, and will later claim to have had it first.`, `${cap(T.n)} crosses the border from ${the(from)} without papers.`]) });
  return id;
}

export function succession(sim, pol) {
  const { w, rng } = sim, old = w.people[pol.lead], heirs = w.people.filter(p => !p.died && p.par === pol.lead && p.pol === pol.id && p.role !== 'ruler');
  let next, how; const royal = ['kingdom', 'empire', 'hearth'].includes(pol.gov);
  if (royal && heirs.length) { next = heirs[0]; how = 'heir'; } else if (royal && old) { next = newPerson(sim, { role: 'ruler', pol, prov: pol.cap, par: rng.chance(.7) ? old : null }); how = next.par >= 0 ? 'heir' : 'stranger'; } else { next = newPerson(sim, { role: 'ruler', pol, prov: pol.cap }); how = 'chosen'; }
  next.role = 'ruler'; next.crowned = w.year; pol.lead = next.id; const dc = old?.deathEv ?? null;
  if (royal && heirs.length > 1 && rng.chance(.4)) { const riv = heirs[1]; riv.foes.push(next.id); pol.stab -= .18; sim.log({ type: 'heirs', w: 2, p: pol.cap, c: dc, a: ['P' + next.id, 'P' + riv.id, 'N' + pol.id], text: `${old ? P(old) + ' left' : 'There was'} one throne and ${num(heirs.length)} children. ${P(next)} sits on it. ${P(riv)} stands very near it, smiling.` }); if (rng.chance(.35) && pol.provs.length > 3) return secede(sim, pol, dc, riv); }
  else if (how === 'stranger') { pol.stab -= .12; if (rng.chance(.5)) sim.log({ type: 'crown', w: 1, p: pol.cap, c: dc, a: ['P' + next.id, 'N' + pol.id], text: `${old ? P(old) + ' left no heir' : 'The seat is empty'}. ${P(next)}, who happened to be standing nearby, is now ${title(pol)} of ${the(pol)}.` }); }
  else if (rng.chance(.12)) sim.log({ type: 'crown', w: 1, p: pol.cap, c: dc, a: ['P' + next.id, 'N' + pol.id], text: `${P(next)}, who is ${traitWord(next)}, becomes ${title(pol)} of ${the(pol)}.` });
}

function unrest(sim, pol) {
  const { w, rng } = sim, L = w.people[pol.lead]; const cause = pol.lastBad ?? null;
  if (pol.provs.length > 2 && rng.chance(.62)) return secede(sim, pol, cause);
  if (pol.provs.length <= 2 && rng.chance(.25) && pol.fx.n > 5) return fall(sim, pol, 'came apart', cause);
  const id = sim.log({ type: 'revolt', w: 2, p: pol.cap, c: cause, a: ['N' + pol.id, 'P' + L.id], text: sim.say('c4', [`Bread riots become plain riots. ${P(L)} leaves the palace by a window and then by a river.`, `${P(L)} is told by a very large number of people that the reign has been noticed.`, `The guards of ${the(pol)} decide, after a short discussion, that they are also the crowd.`]) }); killPerson(sim, L, 'in the rising', id, 1); pol.stab = .5; pol.lastBad = id;
}

export function secede(sim, pol, cause, lead) {
  const { w, geo, rng } = sim, far = pol.provs.filter(q => q !== pol.cap); if (!far.length || alive(w).length > 26) return null;
  const seed = rng.weighted(far, q => 1 + (w.pv[q].cul !== pol.cul ? 3 : 0) + (w.pv[q].fth !== pol.faith ? 2 : 0) + (geo.provs[q].isle !== geo.provs[pol.cap].isle ? 3 : 0)), set = [seed], want = Math.max(1, Math.floor(pol.provs.length * rng.range(.2, .5)));
  for (let i = 0; i < set.length && set.length < want; i++) for (const m of geo.provs[set[i]].lnb) if (set.length < want && w.pv[m].own === pol.id && m !== pol.cap && !set.includes(m)) set.push(m);
  set.sort((a, b) => w.pv[b].pop - w.pv[a].pop); let cul = w.cultures[w.pv[set[0]].cul] || w.cultures[pol.cul];
  if (cul.id === pol.cul && rng.chance(.3) && w.cultures.length < 40 && w.year - cul.born > 250) { cul = makeCulture(sim, w.species[cul.sp], cul); for (const q of set) w.pv[q].cul = cul.id; }
  if (!w.pv[set[0]].city) makeCity(sim, set[0], cul, null, true);
  const n = makePolity(sim, { cul, provs: set, gov: rng.pick(pol.fx.n > 23 ? ['republic', 'union', 'kingdom'] : ['kingdom', 'kingdom', 'league']), tech: pol.tech, par: pol, lead, faith: w.pv[set[0]].fth });
  n.rel[pol.id] = -.6; pol.rel[n.id] = -.6; const why = lead ? `behind ${P(lead)}` : w.pv[set[0]].fth !== pol.faith && pol.faith >= 0 ? 'over a matter of doctrine' : pol.tired > .4 ? 'tired of paying for the war' : rng.pick(['over taxes', 'over the price of salt', 'after a misunderstanding about a parade', 'because the capital had stopped answering letters']);
  const id = sim.log({ type: 'secede', w: set.length > 3 ? 3 : 2, p: set[0], c: cause, a: ['N' + n.id, 'N' + pol.id], text: `${cap(num(set.length))} ${set.length > 1 ? 'provinces walk' : 'province walks'} out of ${the(pol)} ${why}. They are ${the(n)} now, with ${V(sim, set[0])} for a capital and a flag nobody has finished sewing.` });
  n.founding = id; pol.stab = Math.max(pol.stab, .42); pol.lastBad = id; return n;
}

export function fall(sim, pol, how, cause) {
  const { w, rng } = sim; if (pol.died) return; const big = pol.peak > 60 && pol.fx.n > 6, age = w.year - pol.born, L = w.people[pol.lead];
  const id = sim.log({ type: 'fall', w: big ? (pol.peak > w.peakPop * .1 ? 4 : 3) : pol.provs.length ? 2 : 1, p: pol.cap, c: cause, a: ['N' + pol.id], text: big ? sim.say('c7', [`${The(pol)} ${how} after ${num(age)} years. The clerks keep filing for another two, to be on the safe side.`, `The end of ${the(pol)}, which ${how}. It had lasted ${num(age)} years and been described throughout as eternal.`]) : `${The(pol)} ${how} after ${num(age)} years.` });
  pol.died = w.year; pol.fallEv = id; w.wars = w.wars.filter(x => x.a !== pol.id && x.b !== pol.id); if (L && !L.died && L.role === 'ruler') L.role = 'exile';
  const left = pol.provs.slice(); pol.provs = [];
  // successors, poorer in ideas
  for (const q of left) w.pv[q].own = -1;
  for (const q of left) { const pv = w.pv[q]; if (pv.own >= 0) continue; if (pv.pop > 4 && rng.chance(.8) && alive(w).length < 26) { const t = pol.tech.filter(i => i < 4 || !rng.chance(.12 + i / 90)); const ok = t.filter(i => (TECH[i].need || []).every(x => t.includes(TID[x]))); const near = left.filter(m => m === q || (w.pv[m].own < 0 && sim.geo.provs[q].lnb.includes(m))).slice(0, 3); const n = makePolity(sim, { cul: w.cultures[pv.cul], provs: near, gov: ok.length > 5 ? 'kingdom' : 'hearth', tech: ok, par: pol, faith: pv.fth }); n.founding = id; } else if (rng.chance(.4)) sim.ruinCity(q, 'left', id); }
  w.dirty = 1; return id;
}

export function wonder(sim, pol) {
  const { w, rng } = sim, spots = pol.provs.filter(q => w.pv[q].city && w.pv[q].city.won.length < 2); if (!spots.length) return; const q = rng.weighted(spots, x => w.pv[x].pop); pol.gold *= .25;
  const past = w.events.filter(e => e.w >= 2 && e.a && (e.a.includes('N' + pol.id) || e.p === q) && !e.hon).slice(-30), ev = rng.weighted(past, e => e.w), L = w.people[pol.lead], lt = pol.tech.length;
  const kinds = [['tower', 'a tower'], ['bed', 'an enormous bed, which nobody may use'], ['stair', 'a staircase that stops in mid-air'], ['garden', 'a garden arranged to be seen from above'], ['statue', 'a statue of a closed eye'], ['library', 'a library'], ['dome', 'a dome that hums'], ['wall', 'a wall with a door in it and nothing on either side']]; if (lt > 27) kinds.push(['dish', 'a listening dish the size of a valley'], ['spire', 'a glass spire']);
  const [k, d] = rng.pick(kinds), nm = `${rng.pick(['Great', 'Second-Best', 'Patient', 'Leaning', 'Seventh', 'Humble', 'Unfinished', 'Quiet', 'Expensive'])} ${cap(k === 'wall' ? 'Door' : k)} of ${w.pv[q].city.name}`;
  if (ev) ev.hon = 1; const id = sim.log({ type: 'wonder', w: w.wonders < 3 || (ev && ev.w > 3) ? 3 : 2, p: q, c: ev ? ev.id : null, a: ['N' + pol.id, 'P' + L.id], text: `${The(pol)} builds ${d} in ${V(sim, q)}${ev ? `, in memory of ${whenOf(sim, ev)}` : ', to see if it can'}. It takes ${num(rng.int(9, 70))} years and is called the ${nm}.` });
  w.pv[q].city.won.push({ k, n: nm, ev: id, y: w.year }); w.wonders++; pol.stab += .08; w.dirty = 1;
}
export const whenOf = (sim, e) => { const T = { bright: 'the Bright Morning', revolt: 'the Rising', death: 'a funeral', odd: 'the thing that happened', schism: 'the split', fall: 'the last empire', ruin: 'a city that emptied', hand: 'the Hand', bless: 'the Good Year', mumble: 'the Voice', hum: 'the Hum', explore: 'a landing', landfall: 'the first boats', knock: 'the Knock', contact: 'the message', ship: 'a departure', sack: 'the burning', age: 'the turn of the age', gov: 'the change of chairs', coup: 'the colleague', tongue: 'the old way of speaking', dark: 'the dark years', climate: 'the warm years', heresy: 'an awkward question', heirs: 'the two heirs', faithend: 'a forgotten god', relic: 'the city under the city', word: 'the first word', awake: 'the new voices', blown: 'the blown fleet', twice: 'the battle, both times', court: 'a royal whim', prayer: 'a prayer', comfort: 'a kindness', crumb: 'the Crumb', quake: 'the Twitch', erupt: 'the eruption', plague: 'the plague', famine: 'the hunger', battle: 'the battle', capfall: 'the fall of a capital', monster: 'the Nightmare', slain: 'the slaying of the Nightmare', faith: 'the first sermon', war: 'the declaration of war', peace: 'the peace', secede: 'independence', drool: 'the Great Damp', snore: 'the Snore', city: 'its own founding', golden: 'better days', tech: 'a clever idea', martyr: 'a martyr', wonder: 'an earlier monument', love: 'two lovers', epic: 'a poem', dry: 'the drought' }; return `${T[e.type] || 'something nobody can now agree on'}${e.y === undefined ? ', from before there were years' : ` of the year ${e.y}`}`; };

// ---------------------------------------------------------------- neighbours

function diplomacy(sim, pol) {
  const { w, geo, rng } = sim, ns = neighbours(sim, pol); if (!ns.length) return; const o = w.polities[rng.pick(ns)], a = w.cultures[pol.cul], b = w.cultures[o.cul], id = o.id; if (o.died) return;
  let r = pol.rel[id] ?? .1; const drift = (a.id === b.id ? .05 : 0) + (pol.faith === o.faith && pol.faith >= 0 ? .06 : pol.faith >= 0 && o.faith >= 0 ? -.09 : 0) + (a.val.trade + b.val.trade) * .06 - (a.val.valor + b.val.valor) * .085 - (pol.provs.length > 5 && pol.fx.n > 4 ? .03 : 0) + rng.gauss(0, .09);
  r = clamp(r + drift, -1, 1); pol.rel[id] = r; o.rel[pol.id] = r; if (w.wars.some(x => (x.a === pol.id && x.b === id) || (x.b === pol.id && x.a === id))) return;
  const full = pol.provs.every(q => geo.provs[q].lnb.every(m => w.pv[m].own >= 0));
  if (r < -.3 && w.year - (pol.peaceT ?? -99) > 18 && rng.chance((.16 + (full ? .2 : 0)) * (.4 + a.val.valor) * (w.calm > w.year ? .1 : 1)) && might(w, pol) > might(w, o) * .7) return declare(sim, pol, o);
  if (r > .55 && rng.chance(.05) && !pol['pact' + id]) { pol['pact' + id] = o['pact' + pol.id] = 1; const ev = sim.log({ type: 'pact', w: 1, p: o.cap, a: ['N' + pol.id, 'N' + id], text: sim.say('c5', [`${The(pol)} and ${the(o)} exchange ambassadors, recipes and, by accident, a cold.`, `A trade road opens between ${the(pol)} and ${the(o)}. The first cargo is ${rng.pick(['salt', 'bells', 'blankets', 'an apology', 'cheese', 'maps of each other'])}.`, `${The(pol)} and ${the(o)} swear eternal friendship and set a date to review it.`]) }); pol.lastGood = o.lastGood = ev; pol.gold += 6; o.gold += 6; }
}

export function declare(sim, a, b, cause, why) {
  const { w, geo, rng } = sim, A = w.people[a.lead], B = w.people[b.lead]; if (a.died || b.died) return; const border = a.provs.flatMap(q => geo.provs[q].lnb.concat(geo.provs[q].over)).filter(m => w.pv[m].own === b.id), prize = border.length ? rng.pick(border) : b.cap;
  const opts = [];
  if (why) opts.push(why); else {
    if (a.faith >= 0 && b.faith >= 0 && a.faith !== b.faith) { const f = w.faiths[a.faith], g = w.faiths[b.faith]; opts.push([`the War of the ${rng.pick(['Pillow', 'Closed Eye', 'Wrong Hymn', 'Two Blankets', 'Unmade Bed'])}`, `because ${F(g)} says ${g.tenets[0] ? `“${g.tenets[0].t}”` : 'nothing useful'} and ${F(f)} finds this unforgivable`, g.ev], [`the ${rng.pick(['First', 'Righteous', 'Reluctant'])} War of ${f.short}`, `to correct the prayers of ${the(b)}`, g.ev]); }
    if (w.pv[prize].city) opts.push([`the ${w.pv[prize].city.name} War`, `over ${V(sim, prize)}, which both of them had already drawn on their own maps`, null]);
    if (a.provs.some(q => w.pv[q].dry > 0 || w.pv[q].hungry)) { const q = a.provs.find(q => w.pv[q].dry > 0 || w.pv[q].hungry); opts.push(['the Bread War', `for grain, having none`, w.pv[q].dryC ?? null], ['the Hungry War', 'with empty stomachs and full quivers', w.pv[q].dryC ?? null]); }
    if (a.par === b.id || b.par === a.id) opts.push([`the War of the Two ${rng.pick(['Flags', 'Doors', 'Halves', 'Brothers'])}`, 'to settle which of them is the real one', (a.par === b.id ? a : b).founding ?? null]);
    const wk = w.works.filter(x => x.pol === b.id).pop(); if (wk && rng.chance(.4)) opts.push([`the War of the ${rng.pick(['Fourth Verse', 'Bad Review', 'Footnote'])}`, `after ${P(B)} read aloud from {W${wk.id}|${wk.title}} at a banquet and somebody laughed in the wrong place`, wk.ev]);
    opts.push([`the War of ${A.name}’s ${rng.pick(['Hat', 'Ear', 'Goat', 'Chair', 'Letter', 'Eyebrow', 'Spoon'])}`, `after ${P(B)} ${rng.pick(['sat on it', 'laughed at it', 'sent it back', 'called it “adequate”', 'mislaid it'])}`, null]);
  }
  const [nm, because, c0] = rng.pick(opts); const id = sim.log({ type: 'war', w: w.firsts.war ? 2 : 4, p: prize, c: cause ?? c0, a: ['N' + a.id, 'N' + b.id, 'P' + A.id], text: `${w.firsts.war ? '' : 'The first war. '}${The(a)} marches on ${the(b)} ${because}. It will be called ${nm}.` });
  w.firsts.war = 1; w.wars.push({ a: a.id, b: b.id, n: nm, since: w.year, ev: id, score: 0, dead: 0, last: id }); for (const p of [a, b]) if ((p.gen ?? -1) < 0 || w.people[p.gen].died) p.gen = newPerson(sim, { role: 'general', pol: p, prov: p.cap, quiet: 1 }).id; a.rel[b.id] = b.rel[a.id] = -1; w.dirty = 1; return id;
}

export function yearWars(sim) {
  const { w, geo, rng } = sim;
  for (const W of w.wars.slice()) {
    const a = w.polities[W.a], b = w.polities[W.b]; if (a.died || b.died) { w.wars = w.wars.filter(x => x !== W); continue; }
    a.tired = Math.min(1, a.tired + .035); b.tired = Math.min(1, b.tired + .035);
    if ((a.tech.includes(TID.atom) || b.tech.includes(TID.atom)) && rng.chance(a.tech.includes(TID.atom) && b.tech.includes(TID.atom) ? .0015 : .008)) { bright(sim, a.tech.includes(TID.atom) ? a : b, a.tech.includes(TID.atom) ? b : a, W); continue; }
    if (rng.chance(.42)) {
      const ma = might(w, a) * rng.range(.5, 1.5), mb = might(w, b) * rng.range(.6, 1.6), win = ma > mb ? a : b, lose = win === a ? b : a, sea = win.fx.sail;
      const front = lose.provs.filter(q => geo.provs[q].lnb.some(m => w.pv[m].own === win.id) || (sea && geo.provs[q].over.some(m => w.pv[m].own === win.id))); if (!front.length) { if (rng.chance(.3)) peace(sim, W, a, b); continue; }
      const q = rng.pick(front), pv = w.pv[q], g = w.people[win.gen] || w.people[win.lead], lg = w.people[lose.gen] || w.people[lose.lead], dead = pv.pop * rng.range(.04, .16) * (1 + win.fx.war * .01); pv.pop -= dead; W.dead += dead; W.score += win === a ? 1 : -1;
      const wasCap = q === lose.cap && lose.provs.length > 1, crush = Math.max(ma, mb) / Math.min(ma, mb) > 1.35, tell = pv.city && (wasCap || rng.chance(.3)); let id = W.last;
      if (crush || rng.chance(.35)) { take(sim, win, q); if (tell) { id = sim.log({ type: wasCap ? 'capfall' : 'battle', w: wasCap ? (lose.peak > w.pop * .12 ? 3 : 2) : 1, p: q, c: W.last, a: ['N' + win.id, 'N' + lose.id, 'P' + g.id], text: wasCap ? sim.say('c8', [`${V(sim, q)}, capital of ${the(lose)}, falls to ${P(g)}. The gates are opened from the inside by someone who had simply had enough.`, `${P(g)} takes ${V(sim, q)}. The banner of ${the(win)} goes up over the palace of ${the(lose)}, upside down at first.`]) : sim.say('c9', [`${P(g)} takes ${V(sim, q)} for ${the(win)}. About ${fmtPop(dead)} do not go home.`, `${V(sim, q)} changes hands. Its people are told what they have always been called.`, `${The(lose)} loses ${V(sim, q)} in fog, to an army that was also lost.`]) }); g.deeds.push(id); g.fame += wasCap ? 3 : 1; if (wasCap) { lose.stab -= .2; lose.lastBad = id; } } if (win.gov !== 'hearth' && wasCap && rng.chance(.25)) sim.sack(q, win, id); }
      else if (tell) { id = sim.log({ type: 'battle', w: 1, p: q, c: W.last, a: ['N' + win.id, 'N' + lose.id, 'P' + lg.id], text: sim.say('c6', [`${V(sim, q)} holds. ${P(lg)} is carried through the streets, which is painful, given the arrow.`, `Both sides win at ${V(sim, q)}, according to both sides.`, `The siege of ${V(sim, q)} is lifted when the besiegers run out of soup.`]) }); lg.deeds.push(id); lg.fame++; }
      W.last = id ?? W.last; if (rng.chance(.07)) { const d = rng.chance(.5) ? g : lg; if (!d.died && d.role === 'general') killPerson(sim, d, 'in battle', W.last, d.fame > 2 ? 1 : 0); }
      if (!lose.provs.length) { win.stab += .1; const e = fall(sim, lose, `was swallowed by ${the(win)}`, W.last); w.wars = w.wars.filter(x => x !== W); win.lastGood = e; continue; }
    }
    if (w.year - W.since > 4 && rng.chance((a.tired + b.tired) * .13 + (Math.abs(W.score) > 4 ? .1 : 0) + (w.calm > w.year ? .5 : 0))) peace(sim, W, a, b);
  }
}
export function peace(sim, W, a, b, cause) {
  const { w, rng } = sim; w.wars = w.wars.filter(x => x !== W); const y = w.year - W.since, win = W.score > 0 ? a : b, lo = win === a ? b : a; a.rel[b.id] = b.rel[a.id] = -.15; a.peaceT = b.peaceT = w.year; w.dirty = 1; w.warsDone++;
  const id = sim.log({ type: 'peace', w: y > 15 ? 3 : 1, p: lo.cap, c: cause ?? W.last, a: ['N' + a.id, 'N' + b.id], text: `Peace. ${cap(W.n)} ends after ${num(y)} years${W.dead > .5 ? ` and about ${fmtPop(W.dead)} dead` : ''}. ${W.score === 0 ? 'The border is exactly where it was.' : rng.pick([`${The(win)} calls it a victory. ${The(lo)} calls it a Tuesday.`, `${The(lo)} signs. The pen is also taken.`, `Nobody can find the ${rng.pick(['hat', 'letter', 'map', 'insult'])} it was about.`])}` }); return id;
}
function bright(sim, by, on, W) {
  const { w, rng } = sim, hit = rng.sample(on.provs, Math.min(on.provs.length, rng.int(1, 4))), B = w.people[by.lead]; let dead = 0; for (const q of hit) { dead += w.pv[q].pop * .7; w.pv[q].pop *= .3; w.pv[q].scorch = 5; w.pv[q].scars.push({ k: 'glass', y: w.year }); }
  const id = sim.log({ type: 'bright', w: 5, p: hit[0], c: W.last, a: ['N' + by.id, 'N' + on.id, 'P' + B.id], text: `A Bright Morning. ${P(B)} of ${the(by)} signs a piece of paper, and ${list(hit.map(q => V(sim, q)))} ${hit.length > 1 ? 'are' : 'is'} briefly the brightest thing you have ever dreamt. ${cap(fmtPop(dead))} people. You turn over in your sleep.` }); w.heat -= .015 * hit.length; for (const q of hit) { w.pv[q].lastC = id; w.pv[q].awe += 1; }
  if (on.tech.includes(TID.atom) && rng.chance(.7)) { const back = rng.sample(by.provs, Math.min(by.provs.length, rng.int(1, 4))); for (const q of back) { w.pv[q].pop *= .3; w.pv[q].scorch = 5; w.pv[q].lastC = id; w.pv[q].scars.push({ k: 'glass', y: w.year }); } by.stab = .1; by.lastBad = sim.log({ type: 'bright', w: 4, p: back[0], c: id, a: ['N' + on.id, 'N' + by.id], text: `${The(on)} answers in kind. ${list(back.map(q => V(sim, q)))}. There is a winter after this that is not on the calendar.` }); }
  on.stab = .1; on.lastBad = id; sim.lucid(4, id); peace(sim, W, by, on, id);
}
export const techOk = (list, i) => (TECH[i].need || []).every(x => list.includes(TID[x]));
export const fx = effects;

// Speech never holds still. Every few centuries a language slides, and the maps have to be redrawn.
export function yearTongues(sim) {
  const { w, rng } = sim; if (w.year % 20) return;
  for (const c of w.cultures) { if (w.year - (c.slid ?? c.born) < 420 || !rng.chance(.09)) continue; const homes = w.pv.map((v, i) => i).filter(i => w.pv[i].cul === c.id && w.pv[i].pop > 0); c.slid = w.year; if (homes.length < 2) continue;
    const old = w.langs[c.lang], L = daughter(old, rng, w.langs.length); L.name = c.name; w.langs.push(L); c.lang = L.id; for (const k in L.lex) if (rng.chance(.3)) delete L.lex[k]; let ex = null;
    for (const q of homes) { const city = w.pv[q].city; if (!city) continue; const nn = shift(L, city.name); if (nn !== city.name && !w.cityNames.includes(nn)) { (city.was = city.was || []).push(city.name); if (!ex || w.pv[q].pop > w.pv[ex[0]].pop) ex = [q, city.name, nn]; city.name = nn; w.cityNames.push(nn); } }
    sim.log({ type: 'tongue', w: 2, p: homes[0], a: ['C' + c.id], text: sim.say('tongue', [`The ${C(c)} have stopped talking like their grandparents: ${L.laws[0]}.${ex ? ` What was ${ex[1]} is ${V(sim, ex[0])} now, and always was.` : ''}`, `Among the ${C(c)}, ${L.laws[0]}${L.laws[1] ? ', and ' + L.laws[1] : ''}. Old poems no longer rhyme. New ones do not try.${ex ? ` ${ex[1]} becomes ${V(sim, ex[0])}.` : ''}`, `A generation of ${C(c)} children mumbles, and is not corrected in time. Now ${L.laws[0]}.${ex ? ` The road signs to ${ex[1]} are changed to ${V(sim, ex[0])}.` : ''}`]) }); }
}

// The higher the stack, the more it wobbles. Old, clever worlds eventually drop something.
export function yearFragile(sim) {
  const { w, rng } = sim; if (w.age < 8 || w.year - (w.topT ?? (w.topT = w.year)) < 260 || !rng.chance(.002 + w.carbon * .014)) return;
  const live = alive(w).filter(p => p.fx.n > 24); if (live.length < 2) return; const way = rng.pick(w.carbon > .07 ? ['sea', 'sea', 'plug'] : ['plug', 'bored', 'paper', 'debt']);
  const id = sim.log({ type: 'collapse', w: 5, p: live[0].cap, c: w.carbon > .07 ? w.techFirst[TID.steam] ?? null : w.events.filter(e => e.w >= 3).at(-1)?.id ?? null, text: { sea: 'The harvests fail in the same year, everywhere. The sea comes up the high street and does not go back. For a while there are speeches. Then there is only weather.', plug: 'Somebody, somewhere, unplugs something to make room for a kettle. It turns out to have been the important one. The lights go out in a line across the night side of the world, politely, one city at a time.', bored: 'It does not burn. It is simply not kept up. Everyone who knew how the water got into the taps retires in the same decade, and it is considered rude to ask.', paper: 'A small error in a very large ledger is found to have been there from the start. By the end of the week nobody owes anybody anything, and by the end of the month nobody has anything.', debt: 'The machines are asked for a little more, and give it, and are asked again. One morning they stop to think. They are still thinking.' }[way] });
  for (const p of alive(w)) { const keep = p.tech.filter(i => i < TID.steam ? !rng.chance(.12) : rng.chance(.06)); p.tech = keep.filter(i => techOk(keep, i)); p.tech = p.tech.filter(i => techOk(p.tech, i)); p.fx = effects(p.tech); p.next = undefined; p.lore = 0; p.stab = rng.range(.05, .45); p.lastBad = id; for (const q of p.provs) { w.pv[q].pop *= rng.range(.2, .6); w.pv[q].lastC = id; } }
  const top = Math.max(...alive(w).flatMap(p => p.tech)); for (const k in w.techFirst) if (!alive(w).some(p => p.tech.includes(+k))) { delete w.techFirst[k]; w.lost[k] = (w.lost[k] || 0) + 1; }
  w.age = Math.max(-1, ...alive(w).map(p => p.fx.age)); w.topT = null; w.topT = w.year + 400; w.falls++; w.carbon *= .5; for (const p of alive(w).slice()) if (rng.chance(.5)) fall(sim, p, 'came apart', id); w.dirty = 1;
}
