// Religions. They are founded on things you actually did, and they explain them badly.
import { clamp, cap, num } from '../core/rng.js';
import { word, compound } from './lang.js';
import { P, F, V, S, N, the, The } from './civ.js';
import { nth } from '../story/more.js';

// your act -> what they conclude. [kind, tenet, taboo]
const READ = {
  crumb: { good: ['The Sleeper eats in bed, and shares.', 'All bread is fallen sky.', 'What falls was meant for someone.'], bad: ['Look up while eating.', 'The proud are struck first, and with biscuit.', 'Heaven is untidy, therefore be neat.'], taboo: ['sweeping floors', 'eating anything round', 'building higher than a loaf'], n: ['Crumb', 'Fallen Loaf', 'Holy Biscuit'] },
  drool: { good: ['The sea is what the Sleeper could not hold in.', 'Water is affection.', 'To be damp is to be loved.'], bad: ['The wet comes for those who live low.', 'Build on hills, regret in valleys.'], taboo: ['umbrellas', 'spitting back', 'drying one’s face in public'], n: ['Blessed Damp', 'Open Mouth', 'Warm Tide'] },
  snore: { good: ['The wind is the only true sermon.', 'Breathe as the Sleeper breathes: slowly, and through the mouth.'], bad: ['Do not whistle; It may join in.', 'Every roof is borrowed.'], taboo: ['whistling', 'fans', 'interrupting'], n: ['Long Breath', 'Holy Snore', 'Rattling Window'] },
  twitch: { good: ['The ground moves because It dreams of running.', 'What is shaken is not forsaken.'], bad: ['Tread softly. Something is under the blanket.', 'Never build anything you would miss.'], taboo: ['jumping', 'marching in step', 'heavy furniture'], n: ['Restless Leg', 'Sacred Twitch', 'Moving Hill'] },
  itch: { good: ['We are the place where It was scratched.', 'Change is attention.'], bad: ['Hold still and It may not notice you.'], taboo: ['scratching in temple', 'wool'], n: ['Itch', 'Scratched Ones', 'Tender Spot'] },
  warm: { good: ['The Sleeper has pulled the blanket over us.', 'Summer is a kindness with no reason.'], bad: ['Beneath the blanket, no one can breathe.'], taboo: ['complaining of the heat'], n: ['Blanket', 'Warm Side'] },
  cold: { good: ['Cold is the Sleeper’s feet. Forgive them.', 'We huddle, therefore we are.'], bad: ['It has turned Its feet upon us.'], taboo: ['bare feet', 'opening windows'], n: ['Cold Feet', 'Kicked Blanket', 'Shared Sock'] },
  mumble: { good: ['Every nonsense is a message for somebody.', 'The word was heard, though not understood.'], bad: ['Do not answer the voice; It is not speaking to you.'], taboo: ['finishing another’s sentence', 'silence at table'], n: ['Mumble', 'Half-Heard Word', 'Listening Ones'] },
  bless: { good: ['There was one good dream, and we were in it.', 'Smile in your sleep, and It will smile in Its.'], bad: ['We were happy once, and must have done something.'], taboo: ['frowning on feast days'], n: ['Smiling Face', 'Good Dream', 'Soft Side'] },
  night: { good: ['The monster was a test, and somebody passed.'], bad: ['What It fears, walks.', 'Pity the Sleeper, who has to look at them too.'], taboo: ['speaking of teeth', 'lamps out'], n: ['Lit Lamp', 'Frightened God', 'Under-Bed'] },
  hand: { good: ['The Hand came down, and it was gentle.', 'We were carried. We can be carried again.'], bad: ['Anything may be picked up.', 'Hold on to something.'], taboo: ['waving', 'being on roofs'], n: ['Hand', 'Carried People', 'Five Fingers'] },
  hum: { good: ['There is a tune under everything.', 'Be quiet and you will know it.'], bad: ['The song is to keep us from asking.'], taboo: ['applause'], n: ['Hum', 'Low Note', 'Cradle Song'] },
  walk: { good: ['It came down in Its nightshirt, and brought bread.', 'Be kind to anyone with their eyes shut.'], bad: ['Hold on to your hat.', 'It walks, and It does not look where It is going.'], taboo: ['waking a sleepwalker', 'hats indoors', 'hats outdoors'], n: ['Barefoot One', 'Nightshirt', 'Shut Eyes'] },
  erupt: { good: ['The Sleeper’s forehead is hot. Bring cloths.', 'Ash is a blanket for those who need it most.'], bad: ['The hill is a mouth, and we live on the lip.'], taboo: ['lighting pipes from the hill'], n: ['Hot Forehead', 'Fevered One'] },
  odd: { good: ['The world has seams, and light comes through.', 'What makes no sense makes the most.'], bad: ['Do not look at it directly.'], taboo: ['explaining'], n: ['Seam', 'Second Moon', 'Wrong Door'] },
};
const STANCE = { lull: ['It must not wake. When It wakes, we are over.', 'Hush is the highest prayer.'], wake: ['It must be woken, that we may meet It.', 'A bell a day until the Day.'], feed: ['It is hungry; leave something by the bed.', 'Offer supper, expect crumbs.'], join: ['When we sleep, we go where It lives.', 'Nap often, and with intent.'] };
export const STANCES = { lull: 'keep the Sleeper asleep', wake: 'wake the Sleeper up', feed: 'leave the Sleeper snacks', join: 'join the Sleeper by napping' };
const RITE = ['kneel on pillows', 'pray lying down', 'close one eye at dusk', 'carry a lit candle to bed and blow it out together', 'whisper the names of the tired', 'bake a loaf and drop it from a height', 'hum one low note until somebody cries', 'walk backwards out of rooms', 'wash each other’s feet, warming them first', 'sleep in the temple and compare notes', 'tuck in the statues', 'ring no bells, conspicuously'];

export function readAct(rng, act) { const R = READ[act.k] || READ.odd; return { t: rng.pick(act.bad ? R.bad.concat(R.bad, R.good) : R.good.concat(R.good, R.bad)), k: act.k, ev: act.ev, R }; }

export function foundFaith(sim, p, pol, act) {
  const { w, rng } = sim, cul = w.cultures[pol.cul], L = w.langs[cul.lang], r = readAct(rng, act), st = rng.weighted(Object.keys(STANCE), k => ({ lull: 1.2, wake: .5 + cul.val.wonder * .6, feed: act.k === 'crumb' ? 1.4 : .6, join: .4 + cul.val.gloom * .6 })[k]);
  const pre = rng.pick(['Church of the', 'Order of the', 'Children of the', 'Way of the', 'Friends of the', 'Temple of the', 'Fellowship of the', 'Society of the', 'House of the']), short = 'the ' + rng.pick(r.R.n), god = cap(compound(L, rng, rng.pick(['old', 'high', 'good', 'quiet']), 'sleep').name), used = w.faiths.map(f => f.name);
  let name = `the ${pre} ${short.slice(4)}`; for (const x of rng.shuffle(['Reformed', 'Second', 'True', 'Humbler', 'Other', 'Late', 'New'])) { if (!used.includes(name)) break; name = `the ${x} ${pre} ${short.slice(4)}`; }
  const f = { id: w.faiths.length, name, short, god, by: p.id, born: w.year, par: -1, st, tenets: [{ t: r.t, ev: r.ev }, { t: rng.pick(STANCE[st]), ev: null }], taboo: [rng.pick(r.R.taboo)], rite: rng.pick(RITE), holy: act.p, act: act.k, hue: rng.range(0, 360), sym: rng.int(0, 11), foll: 0, size: 0, martyrs: [], schisms: 0, seed: rng.int(1, 1e9) };
  w.faiths.push(f); act.used = 1; p.founded = f.id; p.fth = f.id; p.fame += 4;
  f.ev = sim.log({ type: 'faith', w: w.firsts.faith ? 3 : 4, p: p.prov, c: act.ev, a: ['P' + p.id, 'F' + f.id, 'N' + pol.id], text: `${P(p)} was there, or near enough, when ${act.d}, and has been thinking. “${r.t}” ${sim.tell('newfaith', { f: F(f), g: god })} They ${f.rite}, and have strong views on ${f.taboo[0]}.` }); w.firsts.faith = 1; p.deeds.push(f.ev);
  f.tenets[0].ev = act.ev; convert(sim, p.prov, f, 1); w.pv[act.p] && (w.pv[act.p].holy = f.id); for (const q of w.geoNb(p.prov)) if (w.pv[q].own === pol.id && rng.chance(.5)) convert(sim, q, f, .5); return f.ev;
}

export function schism(sim, p, pol, f) {
  const { w, rng } = sim; const over = rng.pick([`whether the Sleeper lies on Its left side or Its right`, `the correct number of pillows`, `whether “${f.tenets[0].t.replace(/\.$/, '')}” was a promise or a warning`, `whether ${f.taboo[0]} is forbidden or merely embarrassing`, 'whether dreams of falling count as pilgrimage', 'who should have been holding the candle']);
  const act = w.acts.filter(a => !a.used).at(-1), st = rng.pick(Object.keys(STANCE).filter(x => x !== f.st));
  const g = { ...f, id: w.faiths.length, name: `the ${rng.pick(['Left-Side', 'Right-Side', 'Unblanketed', 'Two-Pillow', 'Barefoot', 'Strict', 'Whispering', 'Free', 'Lamp-Lit', 'Old'])} ${f.name.replace(/^the /, '').replace(/^(Left-Side|Right-Side|Unblanketed|Two-Pillow|Barefoot|Strict|Whispering|Free|Lamp-Lit|Old|Reformed|Second|True|Humbler) /, '')}`, par: f.id, by: p.id, born: w.year, st, tenets: [f.tenets[0], { t: rng.pick(STANCE[st]), ev: null }], taboo: [...f.taboo], hue: (f.hue + rng.range(40, 200)) % 360, foll: 0, size: 0, martyrs: [], schisms: 0, seed: rng.int(1, 1e9) };
  if (w.faiths.some(x => x.name === g.name && x.foll > 0)) return; if (act && rng.chance(.5)) { g.tenets.push({ t: readAct(rng, act).t, ev: act.ev }); act.used = 1; }
  w.faiths.push(g); f.schisms++; p.founded = g.id; p.fth = g.id; p.fame += 3;
  g.ev = sim.log({ type: 'schism', w: 2, p: p.prov, c: f.ev, a: ['P' + p.id, 'F' + g.id, 'F' + f.id], text: `There is a split in ${F(f)} over ${over}. ${P(p)} leads ${F(g)} out of the temple. ${nth('schism', w.evN)}` }); p.deeds.push(g.ev); convert(sim, p.prov, g, 1); for (const q of w.geoNb(p.prov)) if (w.pv[q].fth === f.id && rng.chance(.4)) convert(sim, q, g, .6); return g.ev;
}

export function convert(sim, q, f, zeal = .5) { const pv = sim.w.pv[q]; if (!(pv.pop > 0)) return false; pv.fth = f.id; pv.zeal = clamp(zeal); return true; }

export function yearFaith(sim) {
  const { w, geo, rng } = sim; if (!w.faiths.length) return; for (const f of w.faiths) { f.foll = 0; f.size = 0; }
  for (let q = 0; q < geo.landCount; q++) { const pv = w.pv[q]; if (pv.pop <= 0) continue; if (pv.fth >= 0) { const f = w.faiths[pv.fth]; f.foll += pv.pop; f.size++; pv.zeal = clamp(pv.zeal - .002 + (pv.awe > .3 ? .01 : 0));
      if (rng.chance(.03 * (.4 + pv.zeal))) { const m = rng.pick(geo.provs[q].nb.filter(x => x < geo.landCount).concat(rng.chance(.3) ? geo.provs[q].over : [])), o = m === undefined ? null : w.pv[m]; if (o && o.pop > 0 && o.fth !== pv.fth && (o.fth < 0 ? rng.chance(.7) : rng.chance(Math.max(0, .12 + (pv.zeal - o.zeal) * .5)))) convert(sim, m, f, pv.zeal * .85); } } }
  if (w.year % 10 === 0) for (const pol of w.polities) if (!pol.died) { const c = {}; for (const q of pol.provs) if (w.pv[q].fth >= 0) c[w.pv[q].fth] = (c[w.pv[q].fth] || 0) + w.pv[q].pop; const b = Object.entries(c).sort((x, y) => y[1] - x[1])[0]; if (b && b[1] > pol.pop * .45 && +b[0] !== pol.faith) { const was = pol.faith; pol.faith = +b[0]; if (rng.chance(was < 0 ? .3 : .6) && pol.pop > 6) sim.log({ type: 'state', w: 1, p: pol.cap, c: w.faiths[b[0]].ev, a: ['N' + pol.id, 'F' + b[0]], text: nth('state', w.evN, { n: the(pol), N: The(pol), f: F(w.faiths[b[0]]), r: w.faiths[b[0]].rite, o: was >= 0 ? nth('oldfaith', pol.id + w.evN, { w: F(w.faiths[was]) }) : '' }) }); } }
  for (const f of w.faiths) if (f.foll <= 0 && !f.dead && w.year - f.born > 3) { f.dead = w.year; if (f.peak > 20) sim.log({ type: 'faithend', w: 2, c: f.ev, p: f.holy, a: ['F' + f.id], text: nth('forgotten', f.id, { f: F(f), g: f.god }) }); } else { f.peak = Math.max(f.peak || 0, f.foll); if (f.foll > 0) f.dead = 0; }
}
export const believers = w => w.faiths.reduce((s, f) => s + f.foll, 0);
