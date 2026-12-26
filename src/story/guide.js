// A pocket guide to the animals, by somebody who lives among them. Every fact in it is read off the genome, the family tree or the food web.
// w.guide = { by, met: { species id: [year, province, field note] } }. It is only ever written by the player tapping things, and never touches sim.rng.
import { express, hueWord } from '../life/genome.js'; import { living } from '../life/ecology.js'; import { bodyScale } from '../ui/creature.js';
import { fork, clamp, cap, num, list, an } from '../core/rng.js';

export const PATT = ['plain', 'spotted', 'striped', 'banded', 'marbled'];
const low = s => s[0].toLowerCase() + s.slice(1), the = s => `the ${low(s.name)}`;
const book = w => w.guide ||= { by: -1, met: {} };
const wild = (w, s) => !!s.pop && !(s.sapient && w.epoch === 'years'); // once they have towns they are the readers

// ---- what can be seen of it. This follows what drawCreature draws, which is not everything in the genome.
export function shown(g) {
  const e = express(g), swim = g.land < .4; if (g.size < .1) return { mote: true, swim, eyes: Math.min(3, e.eyes), heads: 1, legs: 0, arms: 0, wings: false, horn: false, shell: false, fur: false, tail: g.tail > .3, fins: false, neck: false, patt: 0, glow: g.glow > .4, teeth: false, pea: false };
  const upright = e.arms > 0 && g.brain > .52 && !swim; return { mote: false, swim, upright, eyes: e.eyes, heads: Math.max(1, e.heads), legs: swim ? 0 : upright ? Math.min(2, Math.max(1, e.legs)) : e.legs, arms: e.arms, wings: e.wings, horn: g.horn > .3, shell: g.shell > .42, fur: g.fur > .42, tail: g.tail > .15 || swim, fins: g.fins > .35 && (swim || g.land < .7), neck: g.neck > .5, patt: e.patt, glow: g.glow > .4, teeth: g.mouth > .66, pea: g.mouth < .22 };
}
const LABEL = {
  heads: (v, r) => v.heads > 2 ? 'Three heads. They vote.' : r.pick(['Two heads. Ask both.', 'Two heads, not speaking']),
  eyes: (v, r) => !v.eyes ? (v.mote ? null : r.pick(['No eyes. Three dots.', 'No eyes. Hums.'])) : v.eyes === 1 ? r.pick(['One eye. It is on you.', 'One eye, well used', 'One eye. Winks, or blinks.']) : v.eyes === 2 ? r.pick(['Two eyes, half shut', 'Two eyes. Heavy lids.', 'Two eyes, always tired', 'Two eyes, not on you']) : `${cap(num(v.eyes))} eyes. ${r.pick(['They take turns.', 'One is asleep.'])}`,
  wings: (v, r) => r.pick(['Wings. They do work.', 'Wings, folded badly']), horn: (v, r, g) => g.horn > .7 ? 'Antlers. Do not hang hats.' : r.pick(['Horns. Not a handle.', 'Horns, for show']),
  arms: v => `${cap(num(v.arms * 2))} hands. Mind your buttons.`, shell: (v, r) => r.pick(['Shell. Knock first.', 'Shell. Somebody is in.']), glow: (v, r) => r.pick(['Lit from inside', 'Glows. Good to read by.']),
  legs: v => `${cap(num(v.legs * 2))} legs${v.legs > 2 ? '. I counted twice.' : v.legs === 1 ? ', both in use' : ', one per corner'}`, neck: () => 'Neck. It goes on a bit.', teeth: (v, r) => r.pick(['Teeth. Not a smile.', 'Teeth, all at the front']), pea: (v, r) => r.pick(['Mouth, about pea-sized', 'Mouth. Mostly for “oh”.', 'Small mouth. Eats slowly.']),
  fins: () => 'Fin. This way up.', tail: (v, r, g) => v.mote ? 'Tail. Never still.' : g.tail > .75 && !v.swim ? 'Tail, with a pompom' : v.swim ? r.pick(['Tail. The engine.', 'Tail. Steers, in theory.', 'Tail, for leaving with']) : r.pick(['Tail. Follows it about.', 'Tail']), fur: (v, r) => r.pick(['Fur. It comes off on you.', 'Fluff, to the skin']),
  patt: (v, r) => r.pick({ 1: ['Spots. Not a disease.', 'Spots. They do not come off.'], 2: ['Stripes, like pyjamas', 'Seven stripes'], 3: ['Three broad bands', 'Bands, like a jumper'], 4: ['Marbled, like endpaper', 'Marbling. Never the same.'] }[v.patt]), hairs: (v, r, g) => `${cap(num(5 + Math.round(g.fins * 9)))} small hairs, waving`,
};
const FACE = ['heads', 'horn', 'eyes', 'neck', 'teeth', 'pea'], ORDER = ['heads', 'wings', 'horn', 'shell', 'arms', 'glow', 'eyes', 'neck', 'teeth', 'legs', 'pea', 'hairs', 'patt', 'fins', 'tail', 'fur'];
export function labels(sim, s, most = 5) { // [part, words], the oddest parts first
  const v = shown(s.g), r = fork('label', sim.w.seed, s.id), has = k => k === 'eyes' ? true : k === 'heads' ? v.heads > 1 : k === 'hairs' ? v.mote : k === 'patt' ? v.patt > 0 : k === 'legs' || k === 'arms' ? v[k] > 0 : v[k];
  let up = most > 9 ? 0 : 1; return ORDER.filter(has).map(k => [k, LABEL[k](v, r, s.g)]).filter(x => x[1] && !(up && FACE.includes(x[0]) && up++ > most / 2)).slice(0, most); // not all of them about the face
}

// ---- how big, in people. The same sums as the close view uses, so the picture and the page agree.
export function lengthOf(g) {
  const v = shown(g), S = 105 * bodyScale(g); if (v.mote) return S * 2.2 * (.2 + g.size * 1.2); const hr = (.115 + g.brain * .075) * (v.heads > 1 ? .86 : 1), nk = .05 + g.neck * .34 + (v.heads > 1 ? .08 : 0);
  return S * (v.upright ? 1.05 : .42 + Math.round(g.seg) * .085 + (v.legs || v.swim && express(g).legs ? 0 : .28) + (v.tail ? .12 + g.tail * .42 : 0) + .07 + nk * .42 + hr);
}
export const tallOf = sp => 1.05 * 96 * (.82 + (sp?.g.size ?? .4) * .5);
export const inPeople = k => k < .16 ? 'about the size of a hand' : k < .29 ? 'a quarter of a person' : k < .41 ? 'a third of a person' : k < .58 ? 'half a person' : k < .71 ? 'two thirds of a person' : k < .88 ? 'three quarters of a person' : k < 1.18 ? 'one person' : k < 1.75 ? 'one and a half people' : `${num(Math.round(k))} people`;
const times = k => k < 1.75 ? 'half as long again as it is' : k < 2.5 ? 'twice as long as it is' : `${num(Math.round(k))} times as long as it is`;

// ---- who eats whom, by the same rule as the ecology: meat goes by appetite, plants by the rest of it, and both must be in the same place
const meat = g => clamp((g.diet - .4) * 2.5), meet2 = (a, b) => { let t = 0; for (let q = 0; q < a.pop.length; q++) if (a.pop[q] > .004 && b.pop[q] > .004) t += a.pop[q] * b.pop[q]; return t; };
export function web(sim, s) {
  const m = meat(s.g), L = s.pop ? living(sim.w) : [], top = (f) => L.filter(o => o !== s).map(o => [o, f(o)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0].id);
  return { plants: m < 1, meat: m > 0, eats: m > 0 ? top(o => (1 - meat(o.g)) * meet2(s, o)) : [], self: m > 0 && m < 1, eaten: m < 1 ? top(o => meat(o.g) * (.5 + o.g.fierce) * meet2(o, s)) : [] };
}
const said = (sim, ids, n = 3) => list(ids.slice(0, n).map(i => the(sim.w.species[i])));

// ---- the nearest relative, and how to tell them apart
const line = (w, s) => { const o = []; while (s && !o.includes(s.id)) { o.push(s.id); s = w.species[s.par]; } return o; };
export function kinOf(sim, s) {
  const { w } = sim, A = line(w, s), d = o => { const B = line(w, o), k = A.findIndex(i => B.includes(i)); return k < 0 ? 99 : k + B.indexOf(A[k]); };
  const L = living(w).filter(o => o !== s && wild(w, o)).map(o => [o, d(o)]).filter(x => x[1] < 99).sort((a, b) => a[1] - b[1] || lengthOf(a[0].g) - lengthOf(b[0].g)); return L[0]?.[0] || null;
}
export function apart(a, b) { // sentences about what `a` has and `b` has not; only what can be seen
  const x = shown(a.g), y = shown(b.g), o = [], B = the(b), n = (k, one, more) => k === 1 ? 'one ' + one : `${num(k)} ${more}`, yes = (k, w) => { if (x[k] !== y[k]) o.push(x[k] ? `This one has ${w}. ${cap(B)} has not` : `${cap(B)} has ${w}. This one has not`); };
  if (x.heads !== y.heads) o.push(`This one has ${n(x.heads, 'head', 'heads')} and ${B} has ${num(y.heads)}`); yes('wings', 'wings'); if (x.legs !== y.legs) o.push(`This one has ${n(x.legs * 2, 'leg', 'legs')} and ${B} has ${num(y.legs * 2).replace('no', 'none')}`); if (x.arms !== y.arms) o.push(`This one has ${n(x.arms * 2, 'hand', 'hands')} and ${B} has ${num(y.arms * 2).replace('no', 'none')}`);
  yes('horn', 'horns'); yes('shell', 'a shell'); if (x.eyes !== y.eyes) o.push(`This one has ${n(x.eyes, 'eye', 'eyes')} and ${B} has ${num(y.eyes).replace('no', 'none')}`); yes('glow', 'a light in it'); if (x.patt !== y.patt && !x.mote && !y.mote) o.push(`This one is ${PATT[x.patt]} and ${B} is ${PATT[y.patt]}`);
  const k = lengthOf(a.g) / lengthOf(b.g); if (k > 1.35 || k < .74) o.push(`This is the ${k > 1 ? 'larger' : 'smaller'} one, which helps if they are standing together`); if (hueWord(a.g.hue) !== hueWord(b.g.hue)) o.push(`This one is more ${hueWord(a.g.hue)} and ${B} is more ${hueWord(b.g.hue)}, if the light is good`); return o;
}

// ---- one field note each: [key, how particular it is, when it is true, what was seen]
const NOTES = [
  ['mine', 9, c => c.s.mine, () => 'I can find no ancestors for it, no cousins, and no reason. It appears to have been somebody’s idea.'],
  ['nostop', 9, c => c.v.wings && !c.e.legs, () => 'It can fly and it has no legs, so it can start but not stop. I have seen it try. It goes round again.'],
  ['heads3', 9, c => c.v.heads > 2, () => 'Two of the heads voted to go left. The third has asked for its objection to be written down, and I have done so.'],
  ['heads', 8, c => c.v.heads === 2, () => 'I gave a biscuit to one of the heads. The other has not spoken to it since Tuesday.'],
  ['walks', 7, c => c.v.wings && c.e.legs, () => 'It can fly. I watched it walk four miles to the lake.'],
  ['buttons', 7, c => c.v.arms > 0, c => `It has ${num(c.v.arms * 2)} hands. I sat down beside it with nine buttons and stood up with ${num(9 - c.v.arms * 2)}.`],
  ['bigger', 8, c => c.big, c => `It eats ${the(c.big)}, which is ${times(c.bigk)}. I watched for an hour, and I still cannot say where it puts it.`],
  ['glow', 7, c => c.v.glow, () => 'It glows. I was able to write this whole note by the light of it, until it got up and lef'],
  ['eyes', 7, c => c.v.eyes > 2, c => `It sleeps with ${num(c.v.eyes - 1)} of its eyes shut. I met the other one at twenty to four in the morning.`],
  ['eye1', 6, c => c.v.eyes === 1, () => 'With one eye it cannot judge distance. It has been about to reach me for an hour.'],
  ['trap', 7, c => c.g.brain > .4, () => 'I left a biscuit in a trap. In the morning the biscuit was gone, and in the trap there was a smaller trap.'],
  ['stuck', 7, c => c.v.horn, () => 'The horns are for fighting. I saw a fight. They got stuck together, and had to go about as one animal until Thursday.'],
  ['knock', 7, c => c.v.shell, () => 'When it is frightened it goes into its shell. I knocked. After some time, it knocked.'],
  ['hill', 8, c => c.g.size > .75, () => 'I took it for a hill and had my lunch on it. It waited until I had finished.'],
  ['blindland', 6, c => !c.v.eyes && !c.v.mote && !c.v.swim, () => 'It walked into my chair eleven times. Then I moved the chair, and it spent the afternoon looking for it.'],
  ['blindsea', 6, c => !c.v.eyes && !c.v.mote && c.v.swim, () => 'It has no eyes, and swam into my boat eleven times. When I rowed away it came to look for the boat.'],
  ['news', 6, c => c.v.legs > 2, c => `I dropped a pan. The front legs left at once. It took four seconds for the news to reach the other ${num(c.v.legs * 2 - 2)}.`],
  ['ring', 6, c => !c.e.legs && !c.v.swim && !c.v.wings && !c.v.mote, () => 'I followed its trail for a mile and a half. It went round my tent, and so did I.'],
  ['neck', 6, c => c.v.neck, () => 'It put its head into my tent to see what I was drawing. The rest of it was in the next field.'],
  ['tail', 5, c => c.v.tail && c.g.tail > .7 && !c.v.mote, () => 'The tail came past first. I had drawn it in full, with care, before I learnt that there was more.'],
  ['glass', 5, c => c.v.mote, () => 'I kept one in a glass of water beside the bed. I was thirsty in the night. I have a different one now.'],
  ['same', 5, c => c.range > 30, () => 'It is everywhere I have been. I have started to think that it is the same one.'],
  ['only', 5, c => c.range === 1 && c.place, c => `It lives in ${c.place} and nowhere else. I asked it why. It looked round, I think for the first time.`],
  ['self', 5, c => c.web.self, () => 'It is not above eating its own kind. They are all very polite to one another, from a distance of exactly one mouth.'],
  ['melon', 5, c => c.v.pea && c.web.plants && !c.v.mote && !c.v.swim, () => 'It had just started on a melon when I arrived in March. When I left, in June, it was getting on well.'],
  ['smile', 5, c => c.v.teeth, () => 'It smiled at me the whole time I was there. It cannot help it. That is how the teeth are arranged.'],
  ['short', 5, c => c.g.fierce > .55, () => 'It has a temper. This note used to be longer.'],
  ['room', 4, c => c.g.fierce < .15 && !c.v.swim && !c.v.mote, () => 'I trod on it by mistake. It moved over, to make room.'],
  ['still', 4, c => c.web.eaten.length > 0 && c.g.brain < .4, c => `When ${the(c.w.species[c.web.eaten[0]])} comes, it keeps perfectly still. ${cap(the(c.w.species[c.web.eaten[0]]))} has noticed that this makes it easier.`],
  ['field', 4, c => c.g.size > .5 && !c.web.meat && !c.v.swim, () => 'It eats a field from one end to the other. By then the first end has grown back. I think it knows.'],
  ['stripes', 4, c => c.v.patt === 2, () => 'I counted seven stripes. I asked a colleague to count them as well. We are no longer colleagues.'],
  ['spots', 4, c => c.v.patt === 1, () => 'It has thirteen spots on the side that it was willing to show me.'],
  ['mirror', 4, c => c.g.brain < .08 && c.v.eyes > 0 && c.g.size > .2 && !c.v.swim, () => 'I showed it a mirror. It looked behind the mirror. Then it sat down to wait for the other one to come out.'],
  ['deciding', 4, c => c.g.land >= .4 && c.g.land < .6, () => 'It lives half in the water and half out of it. I was with it for a week, and it had not decided.'],
  ['draw', 4, c => c.g.breed > .8, () => 'There were four of them when I began this drawing. There are eleven now, and two of them are in it.'],
  ['told', 3, c => c.v.swim && c.g.social > .4, () => 'One came up, looked at my boat, and went down again. It must have told the others, because nobody else came up.'],
  ['crowd', 3, c => c.g.social > .6, () => 'I counted forty-one of them. One of them seemed to be counting me.'],
  ['alone', 3, c => c.g.social < .2 && c.v.legs > 0, () => 'It likes to be alone, so I left. It followed me for two miles, to make sure.'],
  ['ink', 3, c => c.g.temp < .3 && !c.v.swim, () => 'It was cold enough there to freeze the ink. The end of this note was written in soup.'],
  ['noon', 3, c => c.g.temp > .85 && !c.v.swim, () => 'It lies down at noon and gets up at six. I tried this for a day, and then for the rest of the month.'],
  ['legs2', 2, c => c.v.legs === 1, () => 'It has two legs and uses both of them, which is more than can be said for my assistant.'],
  ['under', 2, c => c.v.swim && !c.v.mote, () => 'I drew this one under water. The pencil worked very well. I should have brought something for the breathing.'],
  ['wet', 1, c => c.v.swim, () => 'Nothing makes it hurry. I have shown it my watch.'],
  ['plans', 6, c => c.v.swim && c.e.legs > 0, c => `It has ${num(c.e.legs * 2)} legs and lives in the water. I believe that it is making plans.`],
  ['hiding', 4, c => c.v.swim && !c.web.meat && !c.v.mote, () => 'It eats weed. It ate the weed that I was hiding behind.'],
  ['line', 2, c => c.v.swim && !c.v.mote, () => 'I put out a biscuit on a line. It took the biscuit, and later the line, and then it waited to see what else I had.'],
  ['shy', 4, c => c.v.fins && c.v.swim && c.g.fierce < .5, () => 'A fin came towards me across the bay for most of a morning. On the other end of it was something very shy.'],
  ['most', 4, c => c.v.eyes > 3, c => `It has ${num(c.v.eyes)} eyes. I looked it in most of them.`],
  ['old', 3, c => c.w.deep - c.s.born > 100, c => `There have been some of these for ${num(c.w.deep - c.s.born)} million years. I told one that I was in a hurry. It did not know the word.`],
  ['new', 5, c => c.w.deep - c.s.born < 12, c => `It is quite a new animal, and has not yet settled on a way of ${c.v.swim ? 'turning round' : 'sitting down'}.`],
  ['tried', 4, c => !c.web.eaten.length, () => 'Nothing eats it. I had the reason from somebody who had tried.'],
  ['bands', 4, c => c.v.patt === 3, () => 'The three bands are there to confuse its enemies. I was confused for some time before I saw that it had gone.'],
  ['marbled', 4, c => c.v.patt === 4, () => 'No two of them are marbled alike. I have drawn the wrong one.'],
  ['sheds', 5, c => c.v.fur, () => 'It sheds. I came home a year ago, and it is still shedding.'],
  ['looked', 0, () => true, () => 'It looked at me, and I looked at it, and one of us wrote it down.'],
];
const best = s => s.pop.reduce((b, x, i) => x > s.pop[b] ? i : b, 0);
function about(sim, s) { const { w } = sim, W = web(sim, s), len = lengthOf(s.g), big = W.eats.map(i => w.species[i]).filter(o => lengthOf(o.g) > len * 1.4).sort((a, b) => lengthOf(b.g) - lengthOf(a.g))[0]; let range = 0; for (const x of s.pop || []) if (x > .004) range++; return { w, s, g: s.g, v: shown(s.g), e: express(s.g), web: W, big, bigk: big ? lengthOf(big.g) / len : 0, range, place: s.pop ? sim.placeName(best(s)) : '' }; }
function choose(sim, s) { // the most particular thing that is true of it, and that has not been said of another
  const c = about(sim, s), used = Object.values(book(sim.w).met).map(m => m[2]), r = fork('note', sim.w.seed, s.id); return NOTES.filter(n => n[2](c)).map(n => [n[0], n[1] + r.next() * 2 - used.filter(k => k === n[0]).length * 10]).sort((a, b) => b[1] - a[1])[0][0];
}
export function noteFor(sim, s) { // what was true on the day may not be true now. If so, something else is
  const c = about(sim, s), k = sim.w.guide?.met?.[s.id]?.[2], n = NOTES.find(n => n[0] === k && n[2](c)) || NOTES.find(n => n[0] === choose(sim, s)); return n[3](c);
}

// ---- meeting them
export function meet(sim, s, q) { // true the first time
  const { w } = sim; if (!s || !wild(w, s)) return false; const b = book(w); if (b.met[s.id]) return false; b.met[s.id] = [w.epoch === 'years' ? w.year : -1, q, choose(sim, s)]; return true;
}
export function haunt(sim, s) { // somewhere it can really be tapped: the close view only has room for the commonest few
  const { w, geo } = sim; if (!s.pop) return -1; const L = living(w).filter(o => wild(w, o)); let b = -1, m = 0; for (let q = 0; q < s.pop.length; q++) { const x = s.pop[q]; if (x <= .03 || x <= m) continue; let over = 0; for (const o of L) if (o !== s && o.pop[q] >= x) over++; if (over < (geo.provs[q].land ? 7 : 9)) { b = q; m = x; } } return b;
}
export function clue(sim, s, q) {
  const v = shown(s.g), at = sim.placeName(q), wet = !sim.geo.provs[q].land; return `${cap(at)} is the place to try. ${v.wings && s.g.size < .5 && !wet ? 'Look up.' : wet ? (v.mote ? 'It is under the water, and it is small.' : 'It is under the water, going past.') : v.mote || s.g.size < .2 ? 'Look near the ground. It is small.' : s.g.size > .7 ? 'You will not need to look hard.' : 'Look behind the bushes.'}`;
}

// ---- the ones that are gone, put together by somebody who never saw one. [part, true when, what the author made of it, what it was]
const GUESS = [
  ['wings', v => v.wings, 'Sails. It must have had a crew.', () => 'Those were wings. It got about very well.'], ['heads', v => v.heads > 1, 'A second skull. Its lunch.', v => `It had ${num(v.heads)} heads. Neither of them was lunch.`.replace('Neither', v.heads > 2 ? 'None' : 'Neither')],
  ['shell', v => v.shell, 'A bath. It died in it.', () => 'That was a shell. It lived in it.'], ['horn', v => v.horn, 'A spike. Fits the nose best.', () => 'There were two of them, and they went on the top.'], ['arms', v => v.arms > 0, 'Spare feet, for wet days', v => `Those were hands. It had ${num(v.arms * 2)}, and was always fiddling with something.`],
  ['eyes', v => v.eyes > 2, 'Holes. Probably woodworm.', v => `It had ${num(v.eyes)} eyes, and there was no woodworm.`], ['legs', v => v.legs > 2, 'I had legs left over', v => `It had ${num(v.legs * 2)} legs, and used them all.`], ['eyes', v => !v.eyes, 'No holes for eyes. I drilled two.', () => 'It had no eyes. It had managed.'],
  ['neck', v => v.neck, 'A spare tail, for the front', () => 'That was the neck. It could see over hedges.'], ['fins', v => v.fins, ['A comb. It kept it on its back.', 'Railings, to stop things sliding off'], () => 'That was a fin. It told it which way was up.'],
  ['tail', (v, g) => v.tail && g.tail > .55, 'The neck. Head not yet found.', () => 'That was the tail. The head was at the other end, where it is.'], ['legs', (v, g) => !express(g).legs, ['Legs missing. Still digging.', 'Legs not found. Have asked the neighbours.', 'I have left room for the legs', 'The legs must have walked off'], (v, i) => ['There never were any legs.', 'It had no legs, and had not thought of them.', 'It got by without legs.', 'No legs. That was rather the point of it.'][i % 4]], ['spine', () => true, ['Back, possibly front', 'Ribs, or a basket', 'One bone short here', 'This took eleven weeks'], () => 'It was quite a plain animal, and good at it.'],
];
export function guesses(s) { const v = shown(s.g), o = []; for (const x of GUESS) if (x[1](v, s.g) && !o.some(y => y[0] === x[0]) && o.length < 3) o.push([x[0], Array.isArray(x[2]) ? x[2][s.id % x[2].length] : x[2], x[3](v, s.id)]); return o; }
function fossils(sim) { // half a dozen, as unlike one another as possible, and big enough to dig up
  const { w } = sim, met = w.guide?.met || {}, kinds = {}; for (const s of w.species) { if (s.pop || s.sapient || met[s.id] || s.g.size < .12 || s.died === undefined) continue; const v = shown(s.g), k = v.wings ? 'fly' : v.heads > 1 ? 'heads' : v.swim ? 'swim' : v.arms ? 'arms' : v.legs > 2 ? 'many' : v.legs ? 'legs' : 'slide', n = guesses(s).length * 4 + Math.sqrt(s.peak); if (!kinds[k] || n > kinds[k][1]) kinds[k] = [s, n]; } return Object.values(kinds).map(x => x[0]).sort((a, b) => a.born - b.born).slice(0, 6);
}

// ---- the book
const SHELF = [['swim', 'Things that swim'], ['legs', 'Things with legs'], ['slide', 'Things without'], ['fly', 'Things that fly'], ['gone', 'Things that are gone']];
const shelfOf = g => { const v = shown(g); return v.wings ? 'fly' : v.swim ? 'swim' : express(g).legs ? 'legs' : 'slide'; };
export function entries(sim) { // every page there is: animals you have met, animals you have not, and bones
  const { w } = sim, met = w.guide?.met || {}, o = []; for (const s of w.species) { if (met[s.id]) o.push({ s, kind: 'met', part: shelfOf(s.g) }); else if (wild(w, s)) { const q = haunt(sim, s); if (q >= 0) o.push({ s, kind: 'missing', part: shelfOf(s.g), q }); } }
  fossils(sim).forEach((s, i) => o.push({ s, i, kind: 'bones', part: 'gone' })); const at = SHELF.map(x => x[0]); return o.sort((a, b) => at.indexOf(a.part) - at.indexOf(b.part) || a.s.id - b.s.id).map((e, i) => ({ ...e, n: i + 1, head: SHELF.find(x => x[0] === e.part)[1] }));
}
export const tally = L => ({ met: L.filter(e => e.kind === 'met').length, left: L.filter(e => e.kind === 'missing').length, bones: L.filter(e => e.kind === 'bones').length });

export function author(sim) { // a real one if there is one. Once somebody has the job they keep it
  const { w } = sim, b = book(w); if (w.epoch !== 'years') return null; if (w.people[b.by]) return w.people[b.by]; const rank = { explorer: 3, inventor: 3, poet: 2, heretic: 1 }, P = w.people.filter(p => !p.died && !p.guest && w.species[p.sp] && rank[p.role]).sort((a, c) => rank[c.role] * 4 + c.fame - rank[a.role] * 4 - a.fame || a.id - c.id)[0]; b.by = P ? P.id : -1; return P || null;
}
const PREFACE = { brave: 'I have stood closer to these animals than I needed to. Where a page is short, that is why.', cruel: 'No animal was hurt in the making of this book, although several were described unkindly.', curious: 'I had gone out to study moss, and I looked up.', devout: 'They were all put here for a reason. In each case I have tried to guess it.', vain: 'The person drawn beside each animal, for size, is the author, on a good day.', patient: 'Each drawing took as long as the animal did.', greedy: 'I have not tasted any of them. I should like that to be noted.', gentle: 'Please put them back where you found them.', suspicious: 'Several of these animals knew that I was coming. I should like to know how.', melancholy: 'Most of them were leaving as I arrived.', lazy: 'I have described only the ones that came to me.', stubborn: 'Where the animal and this book do not agree, the animal is wrong.', sleepless: 'Most of this was written at night. They are awake as well. Nobody tells you that.', witty: 'The jokes are mine. The animals were quite serious.', lonely: 'They are good company, on the whole. Most of them stayed until the end of the drawing.', punctual: 'Every one of them was late.', tall: 'The person drawn for size is the author, who is taller than most people. Please allow for it.', forgetful: 'There was one more, a very fine one. It had a sort of.', loud: 'I saw very few of these animals up close, and none of them twice.', lucky: 'I have been bitten only by the small ones.', 'far from home': 'We do not have any of these where I come from.' };
export function front(sim) {
  const { w } = sim, p = author(sim), pol = p && w.polities[p.pol], world = cap(w.seed), name = p && p.name + (p.ep ? ' ' + p.ep : ''); return { title: 'What Is That?', sub: `A pocket guide to the creatures of ${world}, with their footprints`, p, by: p ? `by ${name}, ${an(p.role)} in ${sim.placeName(p.prov)}` : 'by nobody in particular', pre: p ? PREFACE[p.traits[0]] || PREFACE[p.traits[1]] || 'I have drawn what I saw. I did not see everything.' : w.epoch === 'years' ? 'The author would rather not be named, because of what is said about the geese.' : 'There is nobody to write a book yet. It was beside the bed, and it is in your handwriting.', after: p?.died ? `The author died in year ${p.died.toLocaleString('en-US')}. The pencil has been passed on.` : null, of: pol ? pol.name : null };
}

const REMAINS = [
  y => `It lasted for ${y} million years. I have had it on the table since the spring, and there are five bones over.`,
  y => `It was here for ${y} million years. My landlady would like to know how much longer it is going to be in the bath.`,
  y => `I put this together in an afternoon. It had ${y} million years, and might have left a drawing.`,
  y => `There are ${y} million years of these in the cliff. Most of the good ones are holding gates open.`,
  y => `It lasted ${y} million years, and the dog had it for ten minutes. Some of the drawing is guesswork.`,
  y => `I showed this to an expert. The expert asked which way up it was. After ${y} million years I do not think that it matters.`,
];
export function facts(sim, e) { // the words on one page
  const { w } = sim, { s } = e, v = shown(s.g), ex = express(s.g), p = author(sim), k = lengthOf(s.g) / tallOf(p ? w.species[p.sp] : null), long = v.upright ? 'tall' : v.mote ? 'across' : 'long', o = { name: s.name, k };
  o.size = k < .16 ? `${cap(inPeople(k))}` : `${cap(inPeople(k))} ${long}`; const claw = s.g.fierce > .5, wetfeet = v.swim && ex.legs > 0;
  o.foot = wetfeet ? `None in the water. ${cap(num(ex.legs * 2))} legs, tucked in` : v.swim ? 'None. A damp patch' : v.mote ? 'None. Bring a lens' : !v.legs ? (v.wings ? 'None. It does not land' : 'One, very long') : v.legs === 1 ? `In pairs${claw ? ', with claws' : ''}` : `${cap(num(v.legs * 2))} at a time${claw ? ', with claws' : ''}`;
  const kin = kinOf(sim, s); if (e.kind === 'missing') { const n = v.legs ? `${num(v.legs * 2)} legs` : v.wings ? 'wings' : v.swim ? 'a wet back' : 'no legs at all'; o.title = `${cap(an(s.noun || low(s.name).split(' ').pop()))}, of some sort`; o.rumour = fork('rumour', w.seed, s.id).pick(w.epoch !== 'years' ? [`Nobody has seen it. There is nobody. It has ${n}, all the same.`, `Something went past in the dark, with ${n}.`, `You dreamt this one while you were turning over. You remember ${n}, and that it was in no hurry.`, `There is a gap here, with ${n}.`] : [`Reported by three people, who agree only about ${v.eyes === 1 ? 'the eye' : n}.`, `Described to me by a man who had just run a long way. He mentioned ${n}.`, `I have the shape of it, from behind, leaving. It had ${n}.`, `Everybody in the village has seen one. Nobody in the village will come with me. It has ${n}.`, `I heard it go past the tent. It sounded like ${n}.`, `There is one on a plate in my grandmother’s kitchen, with ${n}. The painter had not seen it either.`]); o.clue = clue(sim, s, e.q); return o; }
  if (e.kind === 'bones') {
    const at = w.events.find(x => x.id === s.ev)?.p ?? w.events.find(x => x.a?.includes('S' + s.id) && x.p >= 0)?.p ?? -1; o.q = at; o.where = at >= 0 ? `Dug up in ${sim.placeName(at)}` : 'Dug up somewhere wet'; o.eats = v.teeth || s.g.diet > .66 ? 'Other animals, to judge by the teeth' : s.g.diet > .4 ? 'Anything. There was a spoon near it' : 'Plants. The teeth are flat, and bored'; const why = s.why || 'quietly'; o.eaten = /delicious/.test(why) ? 'Everybody, it seems. It died of being delicious' : `Nothing now. It died ${why}`; const y = Math.max(1, s.died - s.born); o.kin = kin ? `The nearest thing to it still alive is ${the(kin)}, which has never heard of it.` : 'It has no relatives left to ask.'; o.note = REMAINS[(e.i ?? s.id) % REMAINS.length](num(y)); o.truth = guesses(s).map(x => x[2]).slice(0, 2).join(' '); return o;
  }
  const W = web(sim, s), m = w.guide.met[s.id]; o.q = s.pop ? best(s) : m[1]; o.where = s.pop ? `${cap(sim.placeName(o.q))}${about(sim, s).range > 1 ? `, and ${num(about(sim, s).range - 1)} other ${about(sim, s).range === 2 ? 'place' : 'places'}` : ', and nowhere else'}` : `It used to live round ${sim.placeName(m[1])}`;
  const own = W.self ? (W.eats.length ? 'its own relations' : null) : null, plants = s.g.land < .4 ? 'weed' : 'plants', diet = [W.plants ? plants : null, ...W.eats.slice(0, 2).map(i => the(w.species[i])), own].filter(Boolean); o.eats = s.pop ? cap(list(diet.length ? diet : ['animals, when there are any'])) : cap(W.plants ? plants : 'other animals') + ', when it was here'; o.eaten = s.pop ? W.eaten.length ? cap(said(sim, W.eaten, 2)) + (W.eaten.length > 2 ? `, and ${num(W.eaten.length - 2)} more` : '') : 'Nothing. It has got used to this' : `Nothing now. It died ${s.why || 'quietly'}`;
  const d = kin ? apart(s, kin) : []; o.kin = !kin ? 'There is nothing else like it. If you think it is something else, it is not.' : `Often taken for ${the(kin)}. ${d.length ? d.slice(0, 1).join('. ') + '.' : 'I cannot tell them apart. They can.'}`; o.note = noteFor(sim, s); o.met = `You met it in ${sim.placeName(m[1])}${m[0] >= 0 ? `, year ${m[0].toLocaleString('en-US')}` : ''}.${s.pop ? '' : ' It is not there any more.'}`; return o;
}
export { best };
