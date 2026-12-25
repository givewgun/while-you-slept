// Somebody, in particular. Notable people, what they want, and what it costs everyone else.
import { clamp, cap, num, an } from '../core/rng.js';
import { personName, compound, word } from './lang.js';
import { P, F, V, S, C, N, the, The, declare, peace, learn, title, whenOf, secede, neighbours, settle } from './civ.js';
import { TID, TECH, nextTech } from './tech.js';
import { foundFaith, schism, convert } from './faith.js';
import { nightmareSlain } from '../story/monsters.js';

const TRAITS = ['brave', 'cruel', 'curious', 'devout', 'vain', 'patient', 'greedy', 'gentle', 'suspicious', 'melancholy', 'lazy', 'stubborn', 'sleepless', 'witty', 'lonely', 'punctual', 'tall', 'forgetful', 'loud', 'lucky'];
const DAILY = { brave: 'brave in a way that worries friends', cruel: 'cruel, and tidy about it', curious: 'curious about the wrong things', devout: 'devout before breakfast', vain: 'fond of mirrors', patient: 'patient as a hill', greedy: 'never quite full', gentle: 'gentle with animals and furniture', suspicious: 'suspicious of soup', melancholy: 'at home in bad weather', lazy: 'lazy, and good at it', stubborn: 'stubborn as a door', sleepless: 'unable to sleep', witty: 'funny, though rarely at the right time', lonely: 'lonely in crowds', punctual: 'alarmingly punctual', tall: 'taller than necessary', forgetful: 'forgetful of names, including one', loud: 'audible from the next province', lucky: 'lucky, so far' };
export const traitWord = p => DAILY[p.traits[0]] || p.traits[0];
const EP = { ruler: ['the Damp', 'the Reasonable', 'the Unasked', 'the Upright', 'Twice-Crowned', 'the Late', 'the Loud', 'Half-Asleep', 'the Well-Fed', 'of the Long Lunch', 'the Unready', 'the Brief'], prophet: ['the Barefoot', 'Who Heard', 'the Drowsy', 'of the Pillow', 'the Hoarse', 'Eyes-Shut'], general: ['the Hammer', 'Ironbreakfast', 'the Third Horse', 'Who Did Not Duck', 'the Punctual', 'Left-Handed'], inventor: ['the Singed', 'Nine-Fingers', 'of the Shed', 'the Distracted', 'the Insufferable'], poet: ['the Unpaid', 'Ink-Sleeve', 'the Sighing', 'of the Fourth Verse', 'the Quoted'], explorer: ['Farfoot', 'Salt-Beard', 'the Lost', 'Wrong-Way', 'Who Came Back'], heretic: ['the Awake', 'Who Asked', 'the Unblinking', 'the Inconvenient'], lover: ['the Tender', 'of the Balcony', 'Who Waited'], fool: ['the Fool', 'the Honest Fool', 'the Bell'], slayer: ['Nightmare’s-Bane', 'the Unfrightened', 'the Bitten'] };
export const ROLE = { ruler: 'ruler', prophet: 'prophet', general: 'general', inventor: 'inventor', poet: 'poet', explorer: 'explorer', heretic: 'heretic', lover: 'lover', fool: 'fool', slayer: 'monster-slayer', exile: 'exile' };

export function newPerson(sim, { role, pol, prov, par = null, quiet }) {
  const { w, rng } = sim, cul = w.cultures[(w.pv[prov]?.cul ?? -1) >= 0 ? w.pv[prov].cul : pol.cul], val = cul.val, sp = w.species[cul.sp], L = w.langs[cul.lang];
  role = role || rng.weighted(['prophet', 'general', 'inventor', 'poet', 'explorer', 'heretic', 'lover', 'fool'], r => ({ prophet: val.piety * 1.2, general: val.valor, inventor: val.wonder * 1.3, poet: .5 + val.gloom, explorer: pol.fx.sail ? 1 : .4, heretic: val.wonder * (pol.faith >= 0 ? .8 : .1), lover: .6, fool: .25 })[r]);
  const span = 45 + sp.g.size * 70 + sp.g.shell * 40, p = { id: w.people.length, name: personName(L, rng), ep: '', born: w.year - rng.int(16, 32), role, pol: pol.id, cul: cul.id, sp: sp.id, traits: rng.sample(TRAITS, 2), skill: rng.next(), par: par ? par.id : -1, foes: [], love: -1, deeds: [], fame: 0, prov, fth: w.pv[prov]?.fth ?? -1, life: span * rng.range(.75, 1.35), look: rng.int(0, 1e6) };
  if (par) { p.born = Math.max(par.born + 16, w.year - 45); p.born = Math.min(p.born, w.year - 5); if (rng.chance(.3)) p.name = par.name + ' ' + rng.pick(['the Younger', 'Again', 'the Other']); if (rng.chance(.5)) p.traits[0] = rng.pick(par.traits); }
  if (!/ /.test(p.name) && rng.chance(role === 'ruler' ? .4 : .55)) p.ep = rng.pick(EP[role] || EP.fool);
  w.people.push(p); return p;
}
export function killPerson(sim, p, how, cause, weight = 0, line) {
  const { w } = sim; if (p.died) return; p.died = w.year; p.how = how; const age = w.year - p.born;
  if (weight || line) p.deathEv = sim.log({ type: 'death', w: weight || 1, p: p.prov, c: cause, a: ['P' + p.id], text: line || `${P(p)} dies ${how}, aged ${num(age)}.` }); return p.deathEv;
}
const LAST = ['Last words: “Is it morning?”', 'Last words were disputed, then sold.', 'The dog waited by the gate until spring.', 'It rained, which had been requested.', 'Everybody agreed it was a good soup.', 'The bed was kept exactly as it was.', 'Some of the debts were forgiven.', 'The hat is on display.', ''];

export function yearPeople(sim) {
  const { w, rng } = sim, live = w.people.filter(p => !p.died); w.livePeople = live.length;
  for (const p of live) {
    const age = w.year - p.born, pol = w.polities[p.pol];
    if (age > p.life && rng.chance(.12)) { const big = p.fame >= 4 || (p.role === 'ruler' && pol.pop > 40 && rng.chance(.3)); killPerson(sim, p, 'in bed', p.deeds.at(-1) ?? null, big ? 2 : 0, big ? `${P(p)}, ${ROLE[p.role]}, dies in bed at ${num(age)}. ${rng.pick(LAST)}`.trim() : null); continue; }
    if (p.role === 'ruler' || p.role === 'exile') { if (p.role === 'ruler' && rng.chance(.012) && live.length < 60) newPerson(sim, { role: rng.pick(['general', 'poet', 'explorer', 'lover', 'heretic']), pol, prov: pol.cap, par: p }); if (rng.chance(.012)) court(sim, p, pol); continue; }
    if (pol.died) { if (rng.chance(.3)) { const o = w.pv[p.prov].own; if (o >= 0) p.pol = o; else p.life -= 5; } continue; }
    if (age > 18 && rng.chance(.05)) (ACT[p.role] || ACT.fool)(sim, p, pol);
  }
}

function court(sim, p, pol) {
  const { w, rng } = sim, t = p.traits; if (p.deeds.length > 5) return;
  const o = [];
  if (t.includes('vain')) o.push(`${P(p)} orders every statue in ${the(pol)} to be given ${an(rng.pick(['kinder', 'larger', 'younger']))} face. The sculptors charge by the smile.`);
  if (t.includes('cruel')) o.push(`${P(p)} bans yawning in ${V(sim, pol.cap)}. The penalty is worse than tiredness.`);
  if (t.includes('sleepless')) o.push(`${P(p)} has not slept in forty nights and rules ${the(pol)} from a chair by the window, asking the sky how it manages.`);
  if (t.includes('gentle')) o.push(`${P(p)} pardons everyone in the prisons of ${V(sim, pol.cap)}, then goes back for the rats.`);
  if (t.includes('greedy')) o.push(`${P(p)} introduces a tax on shadows. ${The(pol)} becomes a nation of early risers.`);
  if (t.includes('curious')) o.push(`${P(p)} digs a hole in the palace garden to see what is under everything. It is still open.`);
  if (t.includes('forgetful')) o.push(`${P(p)} signs the same treaty twice, with different neighbours.`);
  if (t.includes('melancholy')) o.push(`${P(p)} moves the capital’s festivals to November.`);
  if (t.includes('suspicious')) o.push(`${P(p)} appoints a taster for the food, then a taster for the taster. By winter the court is mostly tasters.`);
  if (t.includes('punctual')) o.push(`${P(p)} has a bell installed in ${V(sim, pol.cap)} that rings when it is time to be sorry.`);
  if (!o.length) return; const id = sim.log({ type: 'court', w: 1, p: pol.cap, a: ['P' + p.id, 'N' + pol.id], text: rng.pick(o) }); p.deeds.push(id); p.fame++; if (t.includes('cruel') || t.includes('greedy')) pol.stab -= .06; else pol.stab += .03;
}

const WORK = [['The Ballad of', 'ballad'], ['Against', 'pamphlet'], ['Notes Towards', 'unfinished book'], ['A Short History of', 'nine-volume history'], ['Lullaby for', 'lullaby'], ['Seven Letters to', 'book of letters'], ['The Trial of', 'play'], ['On', 'treatise']];
const ACT = {
  prophet(sim, p, pol) {
    const { w, rng } = sim, pv = w.pv[p.prov], f = w.faiths[p.fth];
    const act = w.acts.filter(a => a.p === p.prov || w.geoNb(p.prov).includes(a.p) || pol.provs.includes(a.p)).at(-1);
    if (!p.founded && act && (!f || !act.used || rng.chance(.15)) && w.faiths.filter(x => x.foll > 0).length < 12) return foundFaith(sim, p, pol, act);
    if (f && !p.founded && f.size > 5 && rng.chance(.16) && w.faiths.filter(x => x.foll > 0).length < 12) return schism(sim, p, pol, f);
    if (f) { const near = w.geoNb(p.prov).filter(q => w.pv[q].pop > 0 && w.pv[q].fth !== f.id); if (near.length) { const q = rng.pick(near), o = w.pv[q].own; p.prov = q; if (rng.chance(.55)) { convert(sim, q, f, .8); if (rng.chance(.25)) { const id = sim.log({ type: 'preach', w: 1, p: q, c: f.ev, a: ['P' + p.id, 'F' + f.id], text: sim.say('p210', [`${P(p)} walks into ${V(sim, q)} and preaches ${F(f)} until the inn runs out of chairs.`, `${V(sim, q)} hears ${P(p)} out, mostly for the soup, and wakes up belonging to ${F(f)}.`]) }); p.deeds.push(id); p.fame++; } }
      else if (o >= 0 && w.polities[o].faith !== f.id && rng.chance(.35)) { const id = killPerson(sim, p, 'for it', f.ev, 2, `${P(p)} preaches ${F(f)} in ${V(sim, q)}, where they do not hold with it. The execution is well attended. So is the anniversary.`); f.martyrs.push(p.id); w.pv[q].zeal = 0; convert(sim, q, f, .5); w.events.at(-1).type = 'martyr'; p.deeds.push(id); p.fame += 3; } } }
  },
  general(sim, p, pol) {
    const { w, rng } = sim, L = w.people[pol.lead]; if (sim.w.monsters.length && rng.chance(.3)) { const m = w.monsters.find(m => pol.provs.includes(m.p)); if (m) return ACT.slayer(sim, p, pol, m); }
    if (p.fame > 2 && pol.stab < .55 && rng.chance(.3) && L && !L.died) { const id = sim.log({ type: 'coup', w: 2, p: pol.cap, c: p.deeds.at(-1) ?? null, a: ['P' + p.id, 'P' + L.id, 'N' + pol.id], text: `${P(p)} returns from the frontier with the army and an idea. ${P(L)} is retired, in the permanent sense. ${The(pol)} is asked to clap.` }); killPerson(sim, L, 'by a colleague', id); p.role = 'ruler'; pol.lead = p.id; pol.gen = -1; p.fame += 2; p.deeds.push(id); pol.stab = .55; pol.lastBad = id; }
  },
  inventor(sim, p, pol) {
    const { w, rng } = sim; const o = nextTech(pol.tech, true); if (rng.chance(.3) && o.length) { const i = o.sort((a, b) => TECH[a].c - TECH[b].c)[0]; if (pol.lore > TECH[i].c * .3) { pol.lore = 0; return void learn(sim, pol, i, p.deeds.at(-1) ?? null, null, p); } }
    if (p.fame < 5 && rng.chance(.4)) { const id = sim.log({ type: 'gadget', w: 1, p: p.prov, a: ['P' + p.id], text: `${P(p)} of ${V(sim, p.prov)} ${rng.pick(['builds a machine for buttering the other side.', 'proves that the world is round, then spends a year being unable to stand on it comfortably.', 'invents a bell that rings before it is struck. It is confiscated.', 'measures the distance to the horizon and is told it has moved.', 'constructs a mechanical ' + (sim.beast1(pol)) + ' that eats, sleeps and resents.', 'trains a small wind to turn pages.', 'finds a way to store Sunday.', 'patents the corner.', 'weighs a shadow. It is heavier at night.', 'builds a boat for travelling along the ground, slowly, with a door.', 'invents a chair for people who are about to leave.'])}` }); p.deeds.push(id); p.fame++; if (rng.chance(.25)) killPerson(sim, p, 'of a successful experiment', id, 1); }
  },
  poet(sim, p, pol) {
    const { w, rng } = sim, cul = w.cultures[pol.cul]; const past = w.events.filter(e => e.w >= 2 && !e.sung && (pol.provs.includes(e.p) || e.a?.includes('N' + pol.id))).slice(-24), e = rng.weighted(past, x => x.w * x.w); if (!e || p.works > 2) return; p.works = (p.works || 0) + 1; e.sung = 1;
    const who = e.a?.find(x => x[0] === 'P'), wp = who && w.people[+who.slice(1)], subj = wp && rng.chance(.6) ? wp.name : ({ crumb: 'the Crumb', famine: 'an Empty Jar', battle: 'a Small War', war: 'a Large War', plague: 'the Coughing Year', erupt: 'the Hot Hill', love: 'Two Fools', faith: 'the First Sermon', monster: 'the Thing at the Edge of the Field', capfall: 'a Gate Left Open', secede: 'a New Flag', wonder: 'a Tall Thing', fall: 'a Late Empire', golden: 'Better Bread', city: 'a Wall', drool: 'the Great Damp', snore: 'the Long Wind', martyr: 'the Wrong Person', tech: 'a Clever Idea', dry: 'Rain, Absent' }[e.type] || rng.pick(['a Closed Eye', 'Nothing in Particular', 'My Mother’s Hat', 'the Year ' + (e.y ?? 'Before Years')]));
    const [pre, kind] = rng.pick(WORK), id0 = w.works.length, ttl = `${pre} ${subj}`; const wk = { id: id0, title: ttl, kind, by: p.id, about: e.id, y: w.year, pol: pol.id, lang: cul.lang, seed: rng.int(1, 1e9) }; w.works.push(wk);
    wk.ev = sim.log({ type: 'epic', w: 2, p: p.prov, c: e.id, a: ['P' + p.id, 'W' + id0], text: sim.say('p211', [`${P(p)} writes {W${id0}|${ttl}}, ${an(kind)} about ${whenOf(sim, e)}. Everyone who was there says it was not like that. Everyone else learns it by heart.`, `{W${id0}|${ttl}}, ${an(kind)} by ${P(p)}, is performed in ${V(sim, p.prov)}. Grown adults weep, some of them for the right reasons.`, `${P(p)} finishes {W${id0}|${ttl}} and is paid in turnips. It will outlast the city.`]) }); p.deeds.push(wk.ev); p.fame += 2;
    if (rng.chance(.12)) { const L = w.people[pol.lead]; const b = sim.log({ type: 'ban', w: 1, p: pol.cap, c: wk.ev, a: ['P' + L.id, 'W' + id0], text: `${P(L)} bans {W${id0}|${ttl}}. Demand triples.` }); pol.stab -= .05; pol.lastBad = b; }
  },
  explorer(sim, p, pol) {
    const { w, geo, rng } = sim, from = pol.provs.filter(q => geo.provs[q].coast); const empty = geo.provs.filter(x => x.land && w.pv[x.id].own < 0 && w.pv[x.id].scorch <= 0 && x.temp + w.heat > .15);
    if (from.length && pol.fx.sail && empty.length && rng.chance(.5)) { const t = pol.fx.ocean ? rng.pick(empty) : empty.find(x => from.some(q => geo.provs[q].over.includes(x.id))); if (t) { if (rng.chance(.22)) { return void killPerson(sim, p, 'at sea', null, 2, `${P(p)} sails for the edge of the map from ${V(sim, from[0])} and is not seen again. ${rng.pick(['The parrot comes back.', 'Every year someone lights a lamp.', 'The map is updated to include the disappearance.'])}`); } const src = rng.pick(from), id = sim.log({ type: 'explore', w: 2, p: t.id, a: ['P' + p.id, 'N' + pol.id], text: `${P(p)} sails until the food is mostly opinions, and finds ${V(sim, t.id)}. ${rng.pick(['There is a beach. There is a long silence. Someone plants a flag in a crab.', 'The locals are birds and give nothing away.', 'It smells of rain and of not having been owned.'])}` }); p.deeds.push(id); p.fame += 2; p.prov = t.id; settle(sim, pol, src, t.id, id); return; } }
    const ns = neighbours(sim, pol); if (ns.length && rng.chance(.4)) { const o = w.polities[rng.pick(ns)], cu = w.cultures[o.cul]; const id = sim.log({ type: 'travel', w: 1, p: o.cap, a: ['P' + p.id, 'N' + o.id], text: `${P(p)} travels through ${the(o)} and reports that the people there ${rng.pick(cu.customs)}. Nobody at home believes a word.` }); p.deeds.push(id); p.fame++; pol.rel[o.id] = o.rel[pol.id] = clamp((pol.rel[o.id] ?? 0) + .2, -1, 1); }
  },
  heretic(sim, p, pol) {
    const { w, rng } = sim, f = w.faiths[pol.faith], L = w.people[pol.lead];
    const say = rng.pick(['that the horizon is a hem', 'that nobody can remember how any journey began', 'that clocks only behave when watched', 'that the same stranger has been in the back of every painting for three hundred years', 'that they once woke up, briefly, and it was a bedroom', 'that rain falls hardest on whatever was just mentioned', 'that all doors, traced far enough, are the same door', 'that the stars are breathing, and in time with one another']);
    const id = sim.log({ type: 'heresy', w: 2, p: p.prov, c: w.lastOdd ?? null, a: ['P' + p.id, 'N' + pol.id], text: `${P(p)} claims ${say}. ${rng.pick(['It is laughed at, then written down, then locked up.', 'Three people stop sleeping.', 'The harbour is crowded that night with people checking.'])}` }); sim.lucid(1.6, id); p.deeds.push(id); p.fame += 2;
    if (f && w.cultures[pol.cul].val.piety > .45 && rng.chance(.3)) killPerson(sim, p, 'on a very small fire', id, 2, `${The(pol)} burns ${P(p)} for saying so. ${L ? P(L) : 'The court'} cannot look at the horizon afterwards.`);
  },
  lover(sim, p, pol) {
    const { w, rng } = sim; if (p.love >= 0) { const q = w.people[p.love]; if (q.died && rng.chance(.4)) killPerson(sim, p, 'of what the physicians call a draught', q.deathEv ?? null, 1); return; }
    const o = w.people.filter(x => !x.died && x.id !== p.id && x.love < 0 && x.pol !== p.pol && !w.polities[x.pol].died && w.year - x.born < 60 && neighbours(sim, pol).includes(x.pol)); if (!o.length) return; const q = rng.pick(o), po = w.polities[q.pol]; p.love = q.id; q.love = p.id; const W = w.wars.find(x => (x.a === pol.id && x.b === po.id) || (x.b === pol.id && x.a === po.id));
    const id = sim.log({ type: 'love', w: W ? 3 : 2, p: p.prov, c: W ? W.last : null, a: ['P' + p.id, 'P' + q.id, 'N' + pol.id, 'N' + po.id], text: W ? `${P(p)} of ${the(pol)} and ${P(q)} of ${the(po)} fall in love in the middle of ${W.n}, across a river, by shouting.` : `${P(p)} meets ${P(q)} of ${the(po)} at ${rng.pick(['a funeral neither had been invited to', 'a dispute about a fence', 'low tide', 'the wrong wedding'])}. The letters are later collected, and later still, taxed.` }); p.deeds.push(id); q.deeds.push(id); p.fame += 2; q.fame += 2;
    if (W) { if (rng.chance(.5)) { const e = peace(sim, W, w.polities[W.a], w.polities[W.b], id); p.deeds.push(e); } else { const e = killPerson(sim, q, 'crossing the river', id, 2, `${P(q)} tries to swim to ${P(p)} at night and is taken for a spy. The war goes on. The river is renamed.`); } } else if (rng.chance(.25)) { pol.rel[po.id] = po.rel[pol.id] = -.7; const e = declare(sim, pol, po, id, [`the War of ${p.name} and ${q.name}`, `because ${P(p)} did not come home`, id]); if (e) p.deeds.push(e); } else pol.rel[po.id] = po.rel[pol.id] = .8;
  },
  slayer(sim, p, pol, m) { const { w, rng } = sim; m = m || w.monsters.find(m => pol.provs.includes(m.p)); if (m) nightmareSlain(sim, m, p, pol); },
  fool(sim, p, pol) {
    const { w, rng } = sim, L = w.people[pol.lead]; if (p.fame > 4 || !L) return; const id = sim.log({ type: 'fool', w: 1, p: pol.cap, a: ['P' + p.id, 'P' + L.id], text: sim.say('p212', [`${P(p)} tells ${P(L)} the truth, with bells on. It is allowed because of the bells.`, `${P(p)} lies down in the middle of ${V(sim, pol.cap)} and asks everyone to keep it down, someone is sleeping. The laugh takes a moment to arrive.`, `${P(p)} is asked to guess the king’s weight and answers in regrets.`]) }); p.deeds.push(id); p.fame++; sim.lucid(.4, id);
  },
};
export const ACTS = ACT;
