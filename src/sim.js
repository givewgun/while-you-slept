// The dream itself: one object of state (w), one step function, no knowledge of any screen.
import { yearCell } from './god/cell.js'; import { yearTrial } from './god/trial.js'; import { yearMine } from './god/mine.js'; import { yearKin } from './story/kin.js'; import { yearSigns } from './story/signs.js'; import { yearCall } from './story/call.js'; import { yearGuest } from './story/guest.js'; import { yearMatch } from './god/match.js';
import { LINES } from './story/lines.js';
import { more } from './story/more.js';
import { RNG, fork, clamp, cap, num, people as fmtPop, list , pl } from './core/rng.js';
import { makeGeo } from './world/geo.js';
import { shoot } from './story/film.js';
import { yearCat } from './god/big.js';
import { ecoTick, evolve, living, suit, speciate } from './life/ecology.js';
import { express, ITCHES, bound } from './life/genome.js';
import * as civ from './culture/civ.js';
import { V, P, S, N, C, F, the, The } from './culture/civ.js';
import { newPerson, killPerson, yearPeople, ACTS } from './culture/people.js';
import { yearFaith, believers } from './culture/faith.js';
import { yearMonsters, spawnNightmare } from './story/monsters.js';
import { yearOdd } from './story/odd.js';
import { yearPrayers } from './story/prayers.js';
import { yearSpace } from './story/space.js';
import { use, POWERS, costOf } from './god/powers.js';
import { TID, AGES } from './culture/tech.js';

export const VERSION = 1;
// What you had before bed decides what kind of night it is.
export const SNACKS = [
  { k: 'cheese', n: 'Cheese', d: 'A strange night. Odd things happen twice as often and evolution shows off.', mods: { odd: 2.4, mutation: 1.35 } },
  { k: 'milk', n: 'Warm milk', d: 'A gentle night. Green land, slow tempers, long peace.', mods: { lush: 1.25, peace: 1 }, geo: { wet: .1 } },
  { k: 'email', n: 'One last email', d: 'An anxious night. Clever creatures, short fuses, many meetings.', mods: { brain: 1.5, lore: 1.25, anger: 1 } },
  { k: 'curry', n: 'A very hot curry', d: 'A hot night. Deserts, volcanoes, glorious colours.', mods: { mutation: 1.2 }, geo: { heat: .09, rough: 1.25 } },
  { k: 'icecream', n: 'Ice cream', d: 'A cold night. White poles, furry everything, small warm cities.', mods: { lush: 1.05 }, geo: { heat: -.12 } },
  { k: 'water', n: 'Too much water', d: 'You will regret this around four. A world of islands.', mods: {}, geo: { water: .8, plates: 18, wet: .12 } },
  { k: 'book', n: 'Half a chapter', d: 'You fell asleep on page 212. Everyone here has read too much and writes it all down.', mods: { lore: 1.15, poets: 1 } },
];
const BED = { a: ['Cold', 'Left', 'Further', 'Crumpled', 'Sunday', 'Unsaid', 'Half-Remembered', 'Upper', 'Lost', 'Borrowed', 'Patient', 'Lower', 'Wrong', 'Tucked-In', 'Ticklish', 'Second', 'Nameless', 'Creased', 'Warm', 'Sideways', 'Quilted', 'Yawning', 'Smaller', 'Slept-On', 'Forgotten', 'Inner'], l: ['Knee', 'Elbow', 'Shoulder', 'Hem', 'Fold', 'Tuft', 'Corner', 'Crease', 'Heel', 'Button', 'Seam', 'Pillow', 'Ankle', 'Bolster', 'Eyebrow', 'Mattress', 'Sock', 'Nape'], s: ['Deep', 'Shallows', 'Basin', 'Bay', 'Drift', 'Sulk', 'Gulf', 'Dribble', 'Sound', 'Undertow', 'Hollow', 'Puddle'] };

export class Sim {
  constructor(seed, opt = {}) {
    if (opt.save) { this.load(opt.save); return; }
    const snack = SNACKS.find(s => s.k === opt.snack) || SNACKS[0];
    this.rng = new RNG('w' + seed);
    this.w = {
      v: VERSION, seed: String(seed), snack: snack.k, mods: { ...snack.mods, ...(opt.mods || {}) }, geoOpt: snack.geo || {}, night: opt.night || 1,
      t: 0, stage: 0, seaFill: 0, epoch: 'deep', deep: 0, year: 0, heat: 0, push: 0, carbon: 0, flood: 0,
      z: 0, zAll: 0, lucid: 0, lucidMax: 0, used: 0, heatOf: {}, greened: 0,
      species: [], sapients: [], langs: [], cultures: [], polities: [], faiths: [], people: [], works: [], events: [], acts: [], wars: [], monsters: [], beasts: [], monsterN: 0,
      said: {}, lost: {}, falls: 0, cityNames: [], isles: [], techFirst: {}, firsts: {}, flags: {}, oddSeen: {}, craters: [], erupt: [], prayers: [], prayN: 0, stars: [], ships: [],
      age: -1, pop: 0, peakPop: 0, wonders: 0, warsDone: 0, slain: 0, oddN: 0, evN: 0, lastOddT: 0, lastDoomT: -99, doomT: -99, moons: 1, calm: 0, bless: 0, granted: 0, ignored: 0, twisted: 0, keepsake: opt.keepsake || null, livePeople: 0,
    };
    this.build();
    this.w.pv = this.geo.provs.map(() => ({ plant: 0, scorch: 0, own: -1, pop: 0, cul: -1, fth: -1, zeal: 0, city: null, ruin: [], awe: 0, scars: [], fert: 1, dry: 0 }));
    if (opt.keepsake) this.bury(opt.keepsake);
  }
  build() {
    const { w } = this; this.geo = makeGeo(w.seed, w.geoOpt); const lnb = this.geo.provs.map(p => p.land ? p.lnb : []);
    Object.defineProperty(w, 'geoNb', { value: q => lnb[q] || [], enumerable: false });
    this.ACT = ACTS; const r = fork('names', w.seed), used = new Set();
    this.regions = this.geo.provs.map(p => { let s; for (let k = 0; k < 20; k++) { s = `the ${r.pick(BED.a)} ${r.pick(p.land ? BED.l : BED.s)}`; if (!used.has(s)) break; } used.add(s); return s; });
    this.evIx = new Map(w.events.map(e => [e.id, e])); this.fresh = [];
  }
  // ---- helpers the story modules lean on
  placeName(q) { return this.w.pv[q]?.city?.name || this.regions[q] || 'nowhere'; }
  // choose a line, preferring ones this world has heard least
  say(key, arr) { const { w } = this, u = w.said[key] || (w.said[key] = []); let m = Infinity; arr.forEach((_, i) => { m = Math.min(m, u[i] || 0); }); const o = arr.map((_, i) => i).filter(i => (u[i] || 0) === m), i = this.rng.pick(o); u[i] = (u[i] || 0) + 1; return arr[i]; }
  tell(k, o) { const t = this.say('~' + k, LINES[k]); return o ? t.replace(/\$([a-zA-Z])/g, (_, c) => o[c]) : t; }
  ev(id) { return this.evIx.get(id); }
  log({ type, text, w: weight = 1, p = -1, c = null, a = [], k }) {
    text = text.replace(/\b([Aa]) (?=(?:\{\w+\|)?(?!uni|use|usu|eu|one\b|once)[aeiou])/gi, '$1n ').replace(/\b(one) years\b/gi, '$1 year').replace(/\bno years\b/g, 'less than a year').replace(/\bNo years\b/g, 'Less than a year').replace(/([.?!][”’]? )(\{\w+\|)the /g, '$1$2The '); // names and numbers are not known when the sentences are written
    const { w } = this, id = w.evN++; if (c !== null && c !== undefined && !this.evIx.has(c)) c = null;
    text = capText(text); const e = { id, type, text, w: weight, p, c: c ?? null, a, t: w.t }; if (k) e.k = k; if (w.epoch === 'years') e.y = w.year; else e.d = w.deep;
    w.events.push(e); this.evIx.set(id, e); this.fresh.push(e); if (this.fresh.length > 400) this.fresh.splice(0, 200); if (weight >= 3) w.z += weight * weight * (1 + w.age * .6); return id;
  }
  act(k, p, ev, bad, d) { const { w } = this; w.acts.push({ k, p, ev, bad: !!bad, d, y: w.year }); if (w.acts.length > 40) w.acts.shift(); if (w.pv[p]) w.pv[p].awe += .6; }
  lucid(x, c) { const { w } = this; if (w.epoch !== 'years') return; w.lucid = clamp(w.lucid + x * (w.mods.lucid ?? 1) / (1 + (w.accords || 0) * .35), 0, 100); if (w.lucid > w.lucidMax) w.lucidMax = w.lucid; w.lucidC = c; }
  newPerson(o) { return newPerson(this, o); }
  killPerson(...a) { return killPerson(this, ...a); }
  awaken(sp, c) { return civ.awaken(this, sp, c); }
  anyCity() { const { w, rng } = this, p = rng.weighted(this.geo.provs, p => p.land ? w.pv[p.id].pop : 0); return p ? p.id : 0; }
  anyCityQuiet() { const { w } = this; let k = Math.random() * w.pop; for (let q = 0; q < w.pv.length; q++) { k -= w.pv[q].pop || 0; if (k <= 0) return q; } return 0; } // for the screen only: never touches the dream's dice
  beast1(pol) { const m = /^\{S(\d+)\|/.exec(civ.beastName(this, pol)); return m ? this.w.species[m[1]].name.toLowerCase() : 'animal'; }
  ruinCity(q, how, cause) { const { w } = this, pv = w.pv[q]; if (!pv.city) return; pv.ruin.push({ n: pv.city.name, g: pv.city.gloss, y: w.year, how, won: pv.city.won.map(x => x.n) }); if (pv.city.won.length || w.year - pv.city.born > 150) this.log({ type: 'ruin', w: 2, p: q, c: cause, text: `{V${q}|${pv.city.name}} is empty. ${this.tell('ruin')}` }); pv.city = null; w.dirty = 1; }
  sack(q, pol, cause) { const { w, rng } = this, pv = w.pv[q]; if (!pv.city) return; const won = pv.city.won.pop(); pv.pop *= .7; this.log({ type: 'sack', w: 2, p: q, c: cause, a: ['N' + pol.id], text: won ? `The soldiers of ${the(pol)} pull down the ${won.n}. It takes longer than building it did, and nobody sings.` : `${V(this, q)} burns for six days. ${this.tell('burn')}` }); }
  bury(k) { const { w, geo, rng } = this, q = rng.weighted(geo.provs, p => p.land ? p.moist + .1 : 0).id; w.pv[q].ruin.push({ n: k.name, g: k.gloss, old: 1, note: k.note, y: 0 }); w.relic = q; }
  findRelic(q, pol) { const { w } = this, pv = w.pv[q], r = pv.ruin[0]; pv.found = 1; const p = this.newPerson({ role: 'explorer', pol, prov: q }); const id = this.log({ type: 'relic', w: 4, p: q, a: ['P' + p.id, 'N' + pol.id], text: `Digging a well in ${V(this, q)}, ${P(p)} hits a roof. Under it is a street, and under the street a sign: ${r.n}. The city is older than the ground it is in. ${r.note || ''} Nobody has ever heard of it. You have.` }); p.deeds.push(id); p.fame += 4; this.lucid(8, id); this.act('odd', q, id, false, `${r.n} was dug up`); }
  doom(cause, why, zone, chill) { const { w } = this; w.lastDoomT = w.doomT = w.deep; w.doomWhy = why; w.lastDoom = cause; w.heat -= chill; for (const q of zone) w.pv[q].scorch = Math.max(w.pv[q].scorch, 6 + this.rng.next() * 8); for (const s of living(w)) { const k = clamp(1 - s.g.size * .9 - (s.g.diet > .6 ? .25 : 0) + (s.g.shell > .5 ? .2 : 0) + (s.g.land < .4 ? .25 : 0), .04, 1); for (let q = 0; q < s.pop.length; q++) s.pop[q] *= k * (zone.includes(q) ? .25 : .8); } }
  firsts(s, prov, cause) {
    const { w, geo, rng } = this, e = express(s.g), f = w.firsts, id = 'S' + s.id, nm = `{S${s.id}|${s.name}}`; let t = null, wt = 3; const go = (k, text) => { if (!t && !f[k]) { f[k] = 1; t = text; } };
    if (s.g.land > .5 && geo.provs[prov].coast) go('land', `A ${nm} drags itself up the beach at ${V(this, prov)}, regrets it, and does it again the next day.`);
    if (e.eyes) go('eye', `The first eye. It belongs to the ${nm}, and the first thing it sees is another ${s.name}. Both are disappointed.`);
    if (e.legs) go('legs', `Legs. The ${nm} has them and is not sure they are finished.`);
    if (e.wings) go('wings', `The ${nm} falls off something and does not arrive.`);
    if (s.g.diet > .66) go('teeth', `The ${nm} looks at its neighbour and has an idea. This is how eating each other begins.`);
    if (e.heads > 1) go('heads', `The ${nm} is born with a second head. They disagree at once.`);
    if (s.g.glow > .5 && s.g.size > .06) go('glow', `In the deep, a ${nm} switches itself on.`);
    if (e.arms) go('hands', `The ${nm} has hands. It picks up a stone, puts it down, and picks it up again. You can feel this one mattering.`);
    if (s.g.size > .8) go('huge', `The ${nm} is now the largest thing that has ever lived, and moves like somebody carrying a piano.`);
    if (s.g.brain > .4) go('thought', `The ${nm} has begun to look at the horizon as if it owed it money.`);
    if (!t && s.par < 0) return; if (!t) { wt = 1; const par = w.species[s.par]; t = rng.pick([`Some {S${par.id}|${pl(par.name)}} in ${V(this, prov)} stop looking like the others. Call them {S${s.id}|${pl(s.name)}}.`, `The ${nm} parts ways with the {S${par.id}|${par.name}}, on good terms.`, `A new thing in ${V(this, prov)}: the ${nm}.`, ...more('species', { n: nm, m: `{S${s.id}|${pl(s.name)}}`, q: `{S${par.id}|${par.name}}`, o: `{S${par.id}|${pl(par.name)}}`, v: V(this, prov) })]); }
    s.ev = this.log({ type: 'species', w: wt, p: prov, c: cause ?? (w.deep - w.lastDoomT < 40 ? w.lastDoom : null), a: [id], text: t });
  }
  use(k, prov, opt) { return use(this, k, prov, opt); }

  // ---- time
  step() {
    const { w, rng } = this; w.t++;
    if (w.epoch === 'deep') this.deepTick(); else this.yearTick();
    const inc = this.income(); w.z += inc; w.zAll += inc; if (w.t % 40 === 0) for (const k in w.heatOf) w.heatOf[k] = Math.max(0, w.heatOf[k] - .34);
  }
  income() { const { w } = this; if (w.stage < 1) return .25; let z = .3; if (w.stage >= 3) z += living(w).length * .035; if (w.epoch === 'years') z += Math.pow(w.pop, .45) * .13 + Math.pow(believers(w), .4) * .12 + w.works.length * .01 + w.wonders * .02; return z * (w.mods.z ?? 1) * (w.stutter ? 2 : 1); }
  deepTick() {
    const { w, geo, rng } = this;
    if (w.stage === 0) { if (w.t > 240) this.use('drool', 0, { free: 1 }); return; }
    if (w.stage === 1) { w.seaFill = Math.min(1, w.seaFill + .03); if (w.seaFill >= 1) { w.stage = 2; w.wetT = w.t; } return; }
    if (w.stage === 2) { if (w.t - w.wetT > 240) this.use('itch', 0, { free: 1 }); return; }
    w.deep++; w.heat += ((w.push + Math.sin(w.deep / 47) * .035) - w.heat) * .06; w.push *= .985;
    ecoTick(this); evolve(this);
    if (!living(w).length) { w.stage = 2; w.wetT = w.t - 150; w.silences = (w.silences || 0) + 1; this.log({ type: 'silence', w: 5, c: w.lastDoom ?? null, text: w.silences > 1 ? 'And quiet again. The waves come in, and nobody counts them.' : 'The last of them stops, mid-morning, in a rock pool. Nobody notices, because that was everybody. The dream goes on for a while with the lights on and nobody in it. Then you feel an itch.' }); return; }
    if (!w.greened && w.deep > 28) { w.greened = 1; w.stage = Math.max(w.stage, 4); this.log({ type: 'green', w: 4, text: `Something ${this.flora().word} creeps out of the sea and starts to cover the land. It wants nothing from anyone. It is the happiest thing you will dream all night.` }); }
    if (w.deep > 60 && rng.chance(.0035)) { const q = rng.pick(geo.provs).id; rng.chance(.5) ? this.use('crumb', q, { free: 1 }) : this.eruptAge(); }
    if (w.deep > 130 && w.deep % 3 === 0) this.checkMinds(); if (w.deep > 480 && w.deep % 70 === 0) this.stir();
  }
  flora() { const r = fork('flora', this.w.seed), h = r.pick([95, 120, 150, 75, 172, 285, 330, 18, 48, 210]); return { hue: h, word: h < 30 || h > 320 ? 'red' : h < 60 ? 'gold' : h < 140 ? 'green' : h < 190 ? 'blue-green' : h < 250 ? 'blue' : 'violet' }; }
  eruptAge() { const { w, geo } = this; const v = geo.provs.filter(p => p.volc >= 0); if (!v.length) return; const q = this.rng.pick(v); w.erupt.push({ c: q.volc, t: w.t }); const id = this.log({ type: 'erupt', w: 4, p: q.id, text: `You grind your teeth for a million years. Every mountain that can catch fire does, beginning with ${V(this, q.id)}.` }); this.doom(id, 'in the years of ash', geo.provs.filter(p => p.land && this.rng.chance(.35)).map(p => p.id), -.08); }
  stir() { // a dream does not wait for ever for somebody to be in it: the likeliest animal is brought on a little
    const { w, geo, rng } = this, all = living(w).filter(s => !s.sapient); if (!all.length) return; const s = all.sort((a, b) => this.promise(b) - this.promise(a))[0], g = s.g, q = s.pop.reduce((b, x, i) => x > s.pop[b] ? i : b, 0); const v = V(this, q), nm = `{S${s.id}|${pl(s.name)}}`; let text;
    if (g.land <= .5) { g.land = Math.min(1, g.land + .3); g.legs = Math.max(g.legs, 1.2); text = `The ${nm} have been spending longer and longer on the beach at ${v}. They say nothing about it, being animals.`; if (g.land > .5) for (const p of geo.provs) if (p.land && p.coast && s.pop[q] > 0 && rng.chance(.3)) s.pop[p.id] = Math.max(s.pop[p.id], .3); }
    else { g.brain = Math.min(1, g.brain + .13); g.social = Math.min(1, g.social + .1); g.size = Math.max(.2, g.size); g.arms = Math.max(g.arms, w.deep > 800 ? 1 : g.arms); text = this.tell('stir', { s: nm, v, z: `{S${s.id}|${s.name}}` }); }
    if (!s.awoke) s.awoke = this.log({ type: 'stir', w: 3, p: q, a: ['S' + s.id], text }); else this.log({ type: 'stir', w: 2, p: q, c: s.awoke, a: ['S' + s.id], text });
    if (w.deep > 1150) { g.land = Math.max(g.land, .8); g.legs = Math.max(1, g.legs); g.brain = Math.max(g.brain, .7); this.awaken(s, s.awoke); }
  }
  promise(s) { return s.g.brain * 1.4 + s.g.social * .5 + (s.g.arms > .5 ? .35 : 0) + (s.g.land > .45 ? .6 : 0) + (s.g.size > .12 ? .2 : 0) + Math.min(.3, s.range * .02); }
  checkMinds(p = .06) {
    const { w, rng } = this; if (w.sapients.length >= 3) return; const need = w.deep > 900 ? .3 : w.deep > 600 ? .45 : .6;
    const c = living(w).filter(s => !s.sapient && s.g.brain > need && s.g.land > .45 && s.g.social > .3 && s.range > 2 && s.g.size > .12); if (!c.length) return; const s = rng.weighted(c, x => x.g.brain * x.g.social * (x.g.arms > .5 ? 2 : .6)); if (rng.chance(p * (s.g.arms > .5 ? 1.5 : .5))) this.awaken(s, s.awoke ?? null);
  }
  yearTick() {
    const { w, geo, rng } = this; w.year++; if (w.stutter) w.stutter--;
    w.heat += ((w.push + Math.sin(w.year / 190) * .03 + w.carbon) - w.heat) * .03; w.push *= .992; w.flood = clamp((w.carbon - .03) * 6 + (w.heat > .06 ? (w.heat - .06) * 3 : 0), 0, 1);
    let smoke = 0; for (const p of w.polities) if (!p.died) smoke += p.fx.smoke * p.pop; w.carbon = clamp(w.carbon + (smoke > 0 ? Math.sqrt(smoke) * 1.1e-5 : Math.sqrt(-smoke) * -2e-5) - w.carbon * .0008, 0, .22);
    if (w.carbon > .06 && !w.flags.warmed) { w.flags.warmed = 1; this.log({ type: 'climate', w: 4, c: w.techFirst[TID.steam] ?? null, text: (w.flags.warmN = (w.flags.warmN || 0) + 1) > 1 ? this.tell('climate2') : 'The weather is no longer you. It takes you a moment to work out what you are looking at: they are doing it, with chimneys. The sea is a little higher up the beach.' }); } if (w.carbon < .025) w.flags.warmed = 0;
    if (w.year % 10 === 0) { ecoTick(this, 1); if (rng.chance(.05)) evolve(this); }
    if (w.year % 5 === 0 && w.sapients.length < 3 && w.year - w.lastWord > 350) this.checkMinds(.004);
    civ.yearLand(this); for (const p of w.polities) if (!p.died) civ.yearPolity(this, p);
    if (w.year % 5 === 0 || w.wars.length) civ.yearWars(this); yearPeople(this); yearFaith(this); yearMonsters(this); this.nature(); yearOdd(this); yearCat(this); yearTrial(this); yearMatch(this); yearMine(this); yearKin(this); yearSigns(this); yearCall(this); yearGuest(this); yearCell(this); if (w.year % (w.filmStep || 20) === 0) shoot(this); civ.yearTongues(this); civ.yearFragile(this); yearPrayers(this); yearSpace(this);
    if (!civ.alive(w).length) this.again(); this.census();
    if (w.year % 25 === 0) { if (w.pop < w.pop50 * .55 && w.pop50 > 30) { this.log({ type: 'dark', w: 4, c: w.events.filter(e => e.w >= 3).at(-1)?.id ?? null, text: `A dark age. There were ${fmtPop(w.pop50)} people and now there are ${fmtPop(w.pop)}. ${this.tell('dark')}` }); w.pop50 = w.pop; } else w.pop50 = Math.max(w.pop, (w.pop50 || 0) * .85); this.prune(); }
    w.lucid = clamp(w.lucid - .018 + (civ.alive(w).some(p => p.tech.includes(TID.oneiro)) ? .055 : 0), 0, 100); // slow leak: people get used to things
    this.knocking();
  }
  census() { // who held how much of the world, thinned out as the night gets longer
    const { w } = this, H = w.hist || (w.hist = []), gap = w.histGap || (w.histGap = 10); if (w.year % gap) return; H.push({ y: w.year, p: w.polities.filter(p => !p.died && p.pop > .05).map(p => [p.id, Math.round(p.pop * 10) / 10]) }); if (H.length > 160) { w.hist = H.filter((_, i) => i % 2 === 0); w.histGap = gap * 2; }
  }
  again() { const { w, geo } = this, sp = w.species[w.sapients[0]]; const c = living(w).filter(s => s.g.land > .45).sort((a, b) => b.g.brain - a.g.brain)[0]; const s = c && !c.sapient ? c : sp; if (!s.pop) { s.pop = new Float32Array(geo.provs.length); s.pop[geo.provs.find(p => p.land && p.temp > .4)?.id ?? 0] = 1; } if (!s.sapient) { s.g.brain = .8; this.awaken(s, w.events.at(-1)?.id); } else { const q = geo.provs.filter(p => p.land && p.temp + w.heat > .3 && p.moist > .25), at = this.rng.pick(q.length ? q : geo.provs.filter(p => p.land)).id, cul = w.cultures.at(-1); w.pv[at].pop = 3; w.pv[at].cul = cul.id; w.pv[at].scorch = 0; const id = this.log({ type: 'again', w: 5, p: at, text: `Everyone is gone. It is quiet for a long time. Then a door opens in ${V(this, at)} and three families come up out of the cellar, squinting, and begin again with fire.` }); civ.makePolity(this, { cul, provs: [at], tech: [] }).founding = id; } }
  nature() {
    const { w, geo, rng } = this, landq = () => rng.int(0, geo.landCount - 1);
    if (rng.chance(.02)) { const q = this.rng.weighted(geo.provs, p => p.land ? 1.1 - p.moist : 0).id, z = [q, ...geo.provs[q].lnb.filter(() => rng.chance(.7))], y = rng.int(4, 12); const pop = z.reduce((s, x) => s + w.pv[x].pop, 0); if (pop > 3) { const id = this.log({ type: 'dry', w: pop > 60 ? 2 : 1, p: q, a: w.pv[q].own >= 0 ? ['N' + w.pv[q].own] : [], text: this.tell('dry', { v: V(this, q) }) }); for (const x of z) { w.pv[x].dry = y; w.pv[x].dryC = id; w.pv[x].lastC = id; } this.pray('dry', q, id); } }
    if (rng.chance(.006)) { const v = geo.provs.filter(p => p.volc >= 0 && p.land); if (v.length) this.use('twitch', rng.pick(v).id, { free: 1 }); }
    if (rng.chance(.0022 * Math.min(3, .5 + w.pop / 400)) && w.pop > 30) this.plague();
    if (rng.chance(.006)) { const k = rng.pick(['snore', 'snore', 'drool', 'crumb', 'mumble', 'night', 'cold', 'warm']); const q = rng.chance(.6) ? this.anyCity() : landq(); if (w.monsters.length < 3 || k !== 'night') this.use(k, q, { free: 1 }); }
    if (rng.chance(.004)) { const q = this.anyCity(); const id = this.log({ type: 'sky', w: 1, p: q, text: this.say('s101', [`An eclipse over ${V(this, q)}. You had put your arm across your face.`, `A comet. In ${V(this, q)} it is thought to be an omen, though of what is put to a vote.`, `The stars over ${V(this, q)} twinkle in an order that nearly spells something.`, ...more('sky', { v: V(this, q) })]) }); w.lastOdd = id; }
  }
  plague() {
    const { w, geo, rng } = this, q0 = this.anyCity(); let front = [q0], z = new Set(front), dead = 0; const n = rng.int(5, 26), bad = rng.range(.12, .42), med = [235, 900];
    while (z.size < n && front.length) { const q = front.shift(); for (const m of geo.provs[q].lnb.concat(rng.chance(.4) ? geo.provs[q].over : [])) if (!z.has(m) && w.pv[m].pop > 1 && rng.chance(.7)) { z.add(m); front.push(m); } }
    const nm = `the ${rng.pick(['Yawning', 'Grey', 'Whispering', 'Counting', 'Dancing', 'Polite', 'Spotted', 'Falling', 'Backwards', 'Blue', 'Giggling'])} ${rng.pick(['Sickness', 'Cough', 'Fever', 'Sleep', 'Itch', 'Pox'])}`; const id0 = w.evN; const pols = new Set();
    for (const q of z) { const pv = w.pv[q], o = w.polities[pv.own], k = o ? (o.tech.includes(TID.germ) ? .15 : o.tech.includes(TID.heal) ? .6 : 1) : 1, d = pv.pop * bad * k * rng.range(.5, 1.2); pv.pop -= d; dead += d; pv.zeal = clamp(pv.zeal + .2); if (o) pols.add(o); }
    const id = this.log({ type: 'plague', w: dead > Math.max(40, w.pop * .012) ? 4 : dead > 40 ? 3 : 2, p: q0, a: [...pols].slice(0, 4).map(o => 'N' + o.id), text: `${cap(nm)} starts in ${V(this, q0)} and visits ${num(z.size)} province${z.size > 1 ? 's' : ''}. ${cap(fmtPop(dead))} die. ${this.tell('plague')}` }); for (const o of pols) { o.stab -= .1; o.lastBad = id; } for (const q of z) w.pv[q].lastC = id; this.pray('plague', q0, id); return id;
  }
  pray(k, q, ev) { this.prayAbout = { k, q, ev }; }
  // ---- they know
  knocking() {
    const { w, rng } = this; if (!w.knock && w.lucid >= 100) { const pol = civ.alive(w).sort((a, b) => b.fx.n - a.fx.n || b.pop - a.pop)[0]; if (!pol) return; const p = this.newPerson({ role: rng.chance(.5) ? 'heretic' : 'prophet', pol, prov: pol.cap }); const id = this.log({ type: 'knock', w: 5, p: pol.cap, c: w.lucidC ?? null, a: ['P' + p.id, 'N' + pol.id], text: this.tell('knock', { v: V(this, pol.cap), p: P(p), n: the(pol) }) }); p.fame += 10; p.deeds.push(id); w.knock = { y: w.year, ev: id, p: p.id, n: pol.id }; w.knocks = (w.knocks || 0) + 1; }
    else if (w.knock && w.year - w.knock.y > (w.patience || 90)) { const c = {}; for (const f of w.faiths) if (f.foll > 0) c[f.st] = (c[f.st] || 0) + f.foll; const st = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || 'lull'; this.log({ type: 'accord', w: 5, c: w.knock.ev, p: w.polities[w.knock.n].cap, text: { lull: 'You do not answer. After long debate they decide not to knock again. There is a law now, in every country, and it is the only law that every country has: speak softly after dark. The whole world takes turns to sing.', wake: 'You do not answer. They ring every bell there is, for a year. You frown, and roll your head, and dream a little louder. When the ropes wear out they go home, and teach their children bell-ringing.', feed: 'You do not answer. They conclude that you are hungry and build a loaf nine miles long. It goes stale, but the idea was a good one, and nobody has starved since.', join: 'You do not answer, so they come to find you. On one night, by agreement, everybody in the world goes to bed at the same time. You feel somebody very small take hold of your finger.' }[st] }); w.lucid = 55; w.knock = null; w.accords = (w.accords || 0) + 1; for (const p of civ.alive(w)) { p.stab = clamp(p.stab + .2); } }
  }
  answer(kind) { // 'roll' forgets, 'speak' replies. Waking is the end of the world and belongs to the night, not the dream.
    const { w, rng, geo } = this; const k = w.knock; if (kind === 'roll') { const id = this.log({ type: 'forget', w: 5, c: k?.ev ?? null, text: this.tell('forget') }); for (const e of w.events) if (e.y > w.year - 110 && e.id !== id && rng.chance(.6)) e.fog = 1; for (const p of civ.alive(w)) { p.tech = p.tech.filter(i => i !== TID.oneiro && !(i > TID.doubt && rng.chance(.3))); p.tech = p.tech.filter(i => civ.techOk(p.tech, i)); p.fx = civ.fx(p.tech); p.next = undefined; } w.lucid = 12; w.knock = null; w.dirty = 1; return id; }
    if (kind === 'speak') { const say = rng.pick(['“Oh. Hello.”', '“Five more minutes.”', '“You’re doing very well.”', '“Is everyone all right?”']); const id = this.log({ type: 'speak', w: 5, c: k?.ev ?? null, p: k ? w.polities[k.n].cap : -1, a: k ? ['P' + k.p] : [], text: `You say, without waking, ${say} Every radio, well, shell and sleeping child in the world says it with you. People put down what they are carrying. Then they sit, and it is a long while before anyone goes back to work, and when they do they are kinder about it.` }); for (const p of civ.alive(w)) { p.golden = 60; p.stab = 1; p.goldC = id; } for (const W of w.wars.slice()) civ.peace(this, W, w.polities[W.a], w.polities[W.b], id); w.lucid = 70; w.knock = null; w.spoke = (w.spoke || 0) + 1; this.act('mumble', this.anyCity(), id, false, `the Sleeper said ${say}`); return id; }
  }
  prune() { // keep history readable: small old events that caused nothing are allowed to be forgotten
    const { w } = this; if (w.events.length < 2600) return; const used = new Set(); for (const e of w.events) if (e.c !== null) used.add(e.c); for (const p of w.people) for (const d of p.deeds) if (p.fame > 3) used.add(d); for (const a of w.acts) used.add(a.ev); const old = w.year - 300; let cut = w.events.length - 2000;
    w.events = w.events.filter(e => { if (cut > 0 && e.w <= (e.y < old - 1200 ? 2 : 1) && e.y < old && !used.has(e.id)) { cut--; return false; } return true; }); if (cut > 400) w.events = w.events.filter(e => { if (cut > 400 && e.w <= 2 && e.y < old) { cut--; return false; } return true; }); this.evIx = new Map(w.events.map(e => [e.id, e])); for (const e of w.events) if (e.c !== null && !this.evIx.has(e.c)) e.c = null;
    // nobodies fade
    for (const p of w.people) if (p.died && w.year - p.died > 400 && p.fame < 2 && p.deeds.length > 1) p.deeds = p.deeds.slice(0, 1);
  }
  // ---- memory
  save() { const r = x => Math.round(x * 1000) / 1000; const w = { ...this.w, dirty: undefined, rng: this.rng.s }; w.species = w.species.map(s => { const pop = s.pop ? [] : null; if (pop) s.pop.forEach((x, i) => { if (r(x) > 0) pop.push(i, r(x)); }); const g = {}; for (const k in s.g) g[k] = r(s.g[k]); return { ...s, g, pop, tot: r(s.tot) }; }); w.pv = w.pv.map(v => ({ ...v, plant: r(v.plant), pop: r(v.pop), zeal: r(v.zeal), awe: r(v.awe), fert: r(v.fert), scorch: r(v.scorch), K: undefined })); w.polities = w.polities.map(p => ({ ...p, fx: undefined, nbs: undefined, nbT: undefined, rel: p.died ? {} : Object.fromEntries(Object.entries(p.rel).filter(([i]) => !this.w.polities[i].died).map(([i, x]) => [i, r(x)])), lore: r(p.lore), gold: r(p.gold), stab: r(p.stab), pop: r(p.pop) })); return JSON.stringify(w); }
  load(s) { const w = typeof s === 'string' ? JSON.parse(s) : s; this.rng = new RNG(0); this.rng.s = w.rng; this.w = w; this.build(); const n = this.geo.provs.length; for (const s2 of w.species) if (s2.pop) { const a = new Float32Array(n); for (let i = 0; i < s2.pop.length; i += 2) a[s2.pop[i]] = s2.pop[i + 1]; s2.pop = a; } for (const p of w.polities) p.fx = civ.fx(p.tech); w.dirty = 1; }
}
const capText = t => t.replace(/^(\{[A-Z]\d+\|)?([a-zà-ÿ])/, (_, a, b) => (a || '') + b.toUpperCase());
export const plain = t => t.replace(/\{[A-Z]\d+\|([^}]*)\}/g, '$1');
export const when = e => e.y !== undefined ? `Year ${e.y.toLocaleString('en-US')}` : e.d ? `${e.d} million years in` : 'Before anything';
