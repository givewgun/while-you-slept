// The works themselves. A title in the journal can be opened, and there is something inside.
import { RNG, num, cap, an, pl } from '../core/rng.js';
import { traitWord } from '../culture/people.js';
const ORD = ['Three', 'Four', 'Five', 'Six', 'Seven'];
const strip = t => t.replace(/\{[A-Z]\d+\|([^}]*)\}/g, '$1');

function facts(sim, wk) {
  const { w } = sim, r = new RNG(wk.seed), e = sim.ev(wk.about), by = w.people[wk.by], pol = w.polities[wk.pol], cul = w.cultures[pol.cul], sp = w.species[cul.sp], f = by.fth >= 0 ? w.faiths[by.fth] : null, L = w.langs[wk.lang];
  const place = e && e.p >= 0 ? sim.placeName(e.p) : sim.placeName(by.prov), ppl = (e?.a || []).filter(x => x[0] === 'P').map(x => w.people[+x.slice(1)]), who = ppl[0] || by, other = ppl[1] || w.people[r.int(0, w.people.length - 1)];
  const beasts = w.species.filter(s => !s.sapient && (s.pop || s.peak > 6)), beast = (beasts.length ? r.pick(beasts) : sp).name.toLowerCase(), noun = r.pick(['lamp', 'spoon', 'ladder', 'kettle', 'hat', 'gate', 'loaf', 'boot', 'chair', 'window']); const words = Object.entries(L.lex || {}); const lw = words.length ? r.pick(words) : ['sleep', 'nuu'];
  return { r, e, by, pol, cul, sp, f, L, place, who, other, beast, noun, lw, ago: e?.y !== undefined ? wk.y - e.y : null, year: e?.y, subj: wk.title.replace(/^(The Ballad of|Against|Notes Towards|A Short History of|Lullaby for|Seven Letters to|The Trial of|On) /, ''), god: f ? 'the Sleeper' : 'the sky', legs: Math.max(1, Math.round(sp.g.legs)) * 2 };
}
const KIND = {
  ballad(x) {
    const { r, place, who, beast, noun, subj, year, god } = x, R = r.sample([
      [`They came down to ${place} at the turning of the tide,`, `with a ${noun} and ${an(beast)} and nobody to guide,`, `and they said, is this the country? and the country said, it might,`, `but you’d better bring a blanket if you’re staying for the night.`],
      [`Oh, ${who.name} had a ${noun} and ${who.name} had a plan,`, `and the plan was mostly weather by the time that it began,`, `and the ${noun} went before them like a lantern on a pole,`, `and it shone on every doorway, and it lit up not a soul.`],
      [`Now the river’s where the road was and the road is where we lay,`, `and the ones who said tomorrow had been talking of today,`, `so we counted up our children and we counted up our shoes,`, `and we found we’d one too many, and we didn’t ask them whose.`],
      [`There’s a stone up on the hillside where the ${pl(beast)} go to stare,`, `and it hasn’t any writing, and they built it out of care,`, `and if ever you should pass it with a minute and a crust,`, `leave the minute for ${who.name}, leave the ${pl(beast)} to us.`],
      [`Say it softly, say it slowly, say it into someone’s hair:`, `we were many, we were frightened, we were almost always there,`, `and ${god} turned over, and the hills turned over too,`, `and the morning when it found us was a different kind of blue.`],
      [`In the year of ${year ?? 'no number'} there was bread enough for one,`, `so they gave it to the smallest and they told him it was none,`, `and he broke it into pieces and he passed it down the row,`, `and that’s all there is of history that children need to know.`],
    ], 3); return { form: 'verse', body: R };
  },
  lullaby(x) {
    const { r, place, beast, noun, lw } = x; return { form: 'verse', body: r.sample([
      [`Hush, the ${beast} is under the hill,`, `hush, and the hill is under the sky,`, `the sky is under somebody still,`, `and nobody’s asking why.`],
      [`One for the ${noun} and two for the door,`, `three for the ones who are late,`, `four for the ones who don’t come any more`, `and hang their hats on the gate.`],
      [`Sleep, for ${place} is fast asleep,`, `its chimneys have all lain down.`, `Whatever is breathing so slow and so deep`, `is breathing on all of the town.`],
      [`${cap(lw[1])}, ${lw[1]}, my ${lw[0]}, my own,`, `${lw[1]}, ${lw[1]}, till day.`, `If you should wake and find you’re alone,`, `the dream has gone out to play.`],
      [`Don’t be afraid of the size of the dark.`, `The dark is a kind of a hand.`, `It’s holding the river, it’s holding the park,`, `it’s holding wherever you land.`],
    ], 3) };
  },
  pamphlet(x) {
    const { r, by, place, noun, beast, pol, subj } = x; return { form: 'prose', body: [`Citizens! I have been asked to be brief, and I refuse.`, ...r.sample([`It is said that ${subj} is good for ${place}. By whom is it said? By people with dry feet.`, `I have written to ${pol.name} eleven times. I enclose the reply, which is a drawing of ${an(beast)}.`, `They tell us there is not enough. I have counted. There is enough. It is behind a door, and the door has a ${noun} against it.`, `I was told that things have always been this way. I asked an old woman. She laughed for some time.`, `Ask yourself who benefits. Now ask your neighbour. Now notice that your neighbour has moved away.`, `If ${subj} is the answer, then I should very much like to be told what was asked, and whether it was asked politely.`, `My opponents say I have no solution. This is true. I also have no roof, which nobody has offered to debate.`], 4), `Pass this on, or at least do not fold it.`, `Signed, ${by.name}${by.ep ? ' ' + by.ep : ''}, who will be at the usual table.`] };
  },
  'unfinished book'(x) {
    const { r, noun, beast, place, who, subj } = x; return { form: 'prose', body: [`Chapter One. Before one can understand ${subj}, one must first understand the ${noun}. I will come back to this.`, `Chapter Two. (Ask ${who.name} about the ${beast}.)`, ...r.sample([`Chapter Three. It is now spring and I see that Chapter Two is still a note to myself. I have decided that this is a style.`, `Chapter Four. Let us suppose that nothing is the matter. Let us suppose it for a whole page.`, `Chapter Five. In ${place} they have a word for a book that is nearly finished. It is the same as their word for “neighbour”.`, `Chapter Six. The reader will object. The reader is welcome to do so in the space provided.`, `Chapter Seven. I had a wonderful idea on the stairs.`], 3).sort((a, b) => ORD.indexOf(a.split(/[ .]/)[1]) - ORD.indexOf(b.split(/[ .]/)[1])), `Chapter Eight. It has just come to me what all of this has been about. It is really very simple. It is`] };
  },
  'nine-volume history'(x) {
    const { r, e, place, who, year, pol, beast, ago, by } = x; return { form: 'prose', body: [`Volume One deals with the ground.`, e ? `Of the events themselves little is certain. The common account runs as follows. “${strip(e.text)}” We shall see over the next eight volumes that almost every word of this is wrong, except “the”.` : `Of the events themselves nothing is certain, which has given the author room.`, ...r.sample([`${cap(num(Math.max(2, ago || 40)))} years later, one may still meet people in ${place} who were there. They all remember standing in the same doorway.`, `The role of the ${beast} has been neglected by previous scholars, for reasons which became clear when I went to interview one.`, `It has been argued that ${who.name} was ${traitWord(who)}. My own view is that ${who.name} was tired. Most of history was tired.`, `The archives of ${pol.name} were kindly opened to me. They contained a ${r.pick(['sandwich', 'smaller archive', 'very old clerk, also asleep'])}.`, `Volume Six was lost in a river. It was the good one.`], 3), `In conclusion, it happened, and then other things did.`] };
  },
  'book of letters'(x) {
    const { r, by, place, noun, beast, subj } = x; const a = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth']; const L = r.sample([`I am writing to you because there is nobody else in ${place} who would mind.`, `You have not replied, so I have replied for you. You were very kind.`, `The ${beast} has had young. I named the loud one after you.`, `Do you remember the ${noun}? It broke. I have kept it broken, in case you wanted to see.`, `Today I was happy for about as long as it takes to notice.`, `They say the sky breathes. I held my own breath to listen, and heard only that I was not breathing.`, `I have decided to stop writing. This is the letter in which I tell you so. I will write again when I have managed it.`], 6); return { form: 'prose', body: [...L.map((l, i) => `${a[i]} letter. ${l}`), `Seventh letter. (It is blank. Scholars agree that it is the best.)`] };
  },
  play(x) {
    const { r, who, other, noun, beast, place, god } = x, A = who.name.split(' ')[0].toUpperCase(), B = (other.id === who.id ? 'A Clerk' : other.name.split(' ')[0]).toUpperCase(); const S = r.sample([
      [['THE JUDGE', `You are charged with being present.`], [A, `I was only standing there.`], ['THE JUDGE', `That is what it is called.`]],
      [[B, `Did you see the ${noun}?`], [A, `I saw where it had been.`], [B, `Describe it.`], [A, `Like a ${noun}, but sadder.`]],
      [['THE JUDGE', `Call the ${beast}.`], ['', `(The ${beast} is called. It does not come. It is ${an(beast)}.)`], ['THE JUDGE', `Let the record show that it was given every chance.`]],
      [[A, `When I was young we had none of this in ${place}.`], [B, `None of what?`], [A, `Young people.`]],
      [[B, `And if ${god} wakes?`], [A, `Then we shall have been a very good dream, and you will still owe me four coins.`]],
      [['CHORUS', `We are the people of the town.`], ['CHORUS', `We have been told to say so.`]],
    ], 3).flat(); return { form: 'play', body: [['', `(A courtroom. It is raining, inside.)`], ...S, ['THE JUDGE', `Guilty, then. Of what, we shall decide after lunch.`], ['', `(A bell. Everyone looks up.)`]] };
  },
  treatise(x) {
    const { r, noun, beast, subj, lw, sp, legs, cul } = x; return { form: 'prose', body: [`1. There is ${subj}. This is not to be argued with.`, `2. If there is ${subj}, there is somebody whose problem it is.`, ...r.sample([`Consider the ${noun}. When nobody looks at it, is it relieved?`, `In the ${cul.name} tongue “${lw[1]}” means both “${lw[0]}” and “the reason I am late”. This cannot be an accident, or if it is, it is a good one.`, `${cap(an(beast))} has no philosophy, yet has never once been late. We should be more curious about this.`, `A person has ${num(legs)} legs and one direction. Here is the origin of regret.`, `All proofs end. It is this that makes them suspicious.`, `If we are dreamt, then so is this sentence, and I should like to thank somebody for it.`, `It is possible to be wrong for an entire lifetime and be buried with honours. I hope for as much.`], 4).map((t, i) => `${i + 3}. ${t}`), `7. Of what is left over after all this, one may be fond.`] };
  },
};
export function open(sim, wk) { const x = facts(sim, wk); return (KIND[wk.kind] || KIND.treatise)(x); }
