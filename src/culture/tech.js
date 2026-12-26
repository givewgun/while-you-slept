// What can be thought of, in roughly the order it is thought of.
// cap: how many a province can feed. war: how well they hurt each other. lore: how fast the next idea comes.
export const TECH = [
  { id: 'fire', n: 'kept fire', c: 6, cap: 1.15, v: ['Fire is persuaded to stay the night.', 'Someone discovers that fire can be fed, like a pet, and dies less.'] },
  { id: 'weave', n: 'cloth', c: 9, cap: 1.1, v: ['The first cloth. The second thing made is a blanket.', 'Grass, crossed with other grass, turns out to be trousers.'] },
  { id: 'grave', n: 'burial', c: 12, lore: 1.1, v: ['They begin burying their dead lying on one side, as if asleep.', 'The dead are tucked in now.'] },
  { id: 'sow', n: 'sowing', c: 22, cap: 2.3, need: ['fire'], v: ['Someone spills grain, is told off, and is proved right in spring.', 'They stop following food and make it stand still.'] },
  { id: 'pots', n: 'pots', c: 26, cap: 1.15, need: ['fire'], v: ['Mud is taught to hold water by frightening it with fire.', 'The pot is invented, and minutes later, the broken pot.'] },
  { id: 'herd', n: 'herding', c: 32, cap: 1.25, need: ['sow'], v: ['{beast} agree to be looked after, not having read the terms.', 'One of the {beast} is led home on a string. It becomes the third most important member of the family.'] },
  { id: 'count', n: 'numbers', c: 36, lore: 1.12, v: ['Counting begins. So does being owed.', 'The number four is discovered, lying between two others.'] },
  { id: 'wheel', n: 'the wheel', c: 44, cap: 1.1, war: 1.15, v: ['The wheel, after an embarrassing period of the square.', 'A potter’s wheel falls over, rolls downhill, and changes everything.'] },
  { id: 'sail', n: 'the sail', c: 50, cap: 1.12, need: ['weave'], coast: 1, v: ['A blanket is hung on a boat to dry. The boat leaves.', 'They discover that the wind is going somewhere and will take passengers.'] },
  { id: 'write', n: 'writing', c: 64, lore: 1.35, need: ['count'], v: ['Writing is invented, for tax reasons. Poetry sneaks in through the same door.', 'Speech is taught to lie down and keep still.', 'Knots in string begin to mean things. The first recorded sentence is a complaint.'] },
  { id: 'bronze', n: 'bronze', c: 78, cap: 1.15, war: 1.5, need: ['pots'], v: ['Two soft metals, melted together, turn out to have been holding each other back.', 'Bronze: for ploughs, officially.'] },
  { id: 'law', n: 'law', c: 92, stab: .08, need: ['write'], v: ['The rules are carved on a stone too heavy for the king to move. This was the point.', 'Law is written down, and people are surprised by what they had agreed to.'] },
  { id: 'coin', n: 'money', c: 108, cap: 1.12, need: ['bronze'], v: ['Everyone agrees to believe in small discs.', 'Money is made from {beast} teeth until the supply of teeth causes an economic crisis among the {beast}.'] },
  { id: 'stars', n: 'the calendar', c: 122, lore: 1.12, need: ['count'], v: ['They work out how long a year is and are appalled by how many they have used.', 'The sky is found to repeat itself.'] },
  { id: 'iron', n: 'iron', c: 150, cap: 1.25, war: 1.5, need: ['bronze'], v: ['Iron. Common, ugly, and sharper than anyone’s manners.', 'They learn to get red stones hot enough to weep iron.'] },
  { id: 'road', n: 'roads', c: 168, cap: 1.12, stab: .06, need: ['wheel'], v: ['Roads are laid. Armies and gossip both arrive sooner.', 'A straight line is drawn across the country, and then, incredibly, paved.'] },
  { id: 'stage', n: 'theatre', c: 185, lore: 1.05, need: ['write'], v: ['People pay to sit in the dark and watch other people pretend. You feel strangely seen.', 'The first tragedy is performed. The audience asks for it again.'] },
  { id: 'think', n: 'philosophy', c: 205, lore: 1.25, lucid: 2, need: ['write', 'stars'], v: ['Someone asks what everything is for, and is asked to leave.', 'Philosophy: the discovery that nobody had been listening to the question.'] },
  { id: 'heal', n: 'medicine', c: 235, cap: 1.2, need: ['write'], v: ['It is noticed that washing helps. It takes ninety years to convince anyone.', 'Physicians stop asking what the illness wants and start asking what it does.'] },
  { id: 'mill', n: 'mills', c: 265, cap: 1.25, need: ['wheel', 'iron'], v: ['The river is given a job.', 'Wind and water are put to work, and seem not to mind.'] },
  { id: 'glass', n: 'glass', c: 290, lore: 1.05, need: ['iron'], v: ['Sand is melted until you can see through it, which seems like cheating.', 'Windows. For the first time the weather is something that happens to other people.'] },
  { id: 'compass', n: 'the compass', c: 330, cap: 1.08, need: ['sail', 'iron'], v: ['A needle is found that always wants to go home. Everyone else can now leave.'] },
  { id: 'powder', n: 'gunpowder', c: 370, war: 1.8, need: ['iron'], v: ['A cook looking for a stimulant finds one.', 'Gunpowder is invented for festivals. The festivals become shorter.'] },
  { id: 'press', n: 'printing', c: 420, lore: 1.45, need: ['write', 'mill'], v: ['Books can now be made faster than they can be burned. This is tested.', 'Printing arrives, and with it, the misprint, the pamphlet and the feud.'] },
  { id: 'lens', n: 'the lens', c: 470, lore: 1.2, lucid: 4, need: ['glass'], v: ['Two pieces of glass, held apart. In one direction: tiny animals. In the other: far too much sky.'] },
  { id: 'doubt', n: 'the art of doubt', c: 540, lore: 1.5, lucid: 3, need: ['press', 'think'], v: ['A society is founded for people who would like to be shown the evidence.', 'It is proposed that one might check. Uproar.'] },
  { id: 'clock', n: 'clocks', c: 600, cap: 1.08, need: ['mill'], v: ['Time is captured, cut into equal pieces and put on the wall. Lateness is invented the same afternoon.'] },
  { id: 'steam', n: 'steam', c: 700, cap: 1.7, war: 1.3, smoke: 1, need: ['clock', 'doubt'], v: ['A kettle, taken seriously.', 'Water, when bullied, turns out to be enormously strong.'] },
  { id: 'rail', n: 'railways', c: 800, cap: 1.2, stab: .05, need: ['steam'], v: ['Two iron lines that never meet bring everyone together.', 'The railway arrives. Towns that had been a week apart discover that they dislike each other.'] },
  { id: 'germ', n: 'germs', c: 900, cap: 1.5, need: ['lens', 'heal'], v: ['The tiny animals are found to be the ones responsible.', 'Doctors begin washing their hands, and wish it had not made such a difference.'] },
  { id: 'spark', n: 'electricity', c: 1050, cap: 1.3, lore: 1.2, need: ['doubt'], v: ['Lightning is domesticated. It is the first animal to be kept in wires.', 'The night side of the world gets its first lights. From where you lie it looks like a rash. A pretty one.'] },
  { id: 'wire', n: 'the telegraph', c: 1150, lore: 1.2, need: ['spark'], v: ['Messages now arrive before the people who regret sending them.'] },
  { id: 'fly', n: 'flight', c: 1350, war: 1.5, need: ['steam', 'doubt'], v: ['A machine leaves the ground for eleven seconds. The {beast} watching are unimpressed.', 'They fly. Badly, then well, then with luggage.'] },
  { id: 'radio', n: 'radio', c: 1500, lore: 1.1, lucid: 5, need: ['wire'], v: ['They listen to the sky, and between the stations there is a slow, regular sound, like breathing.'] },
  { id: 'atom', n: 'the atom', c: 1800, war: 4, need: ['radio', 'germ'], v: ['The smallest thing is broken, on purpose. A very bright morning.', 'They find out what the world is made of by hitting it.'] },
  { id: 'brain', n: 'thinking machines', c: 2050, lore: 1.5, need: ['radio'], v: ['A room full of switches does a sum. It is the last time anyone does that sum by hand.'] },
  { id: 'rocket', n: 'rockets', c: 2350, war: 1.4, lucid: 3, need: ['fly', 'atom'], v: ['Something goes up and, for once, does not come down.', 'One of the {beast} is sent up first. It returns with an expression.'] },
  { id: 'green', n: 'clean power', c: 2650, cap: 1.25, clean: 1, need: ['brain'], v: ['They learn to run the whole thing off sunlight and apologise to the weather.'] },
  { id: 'moon', n: 'the Moon landing', c: 3000, lucid: 6, need: ['rocket', 'brain'], v: ['Two of them stand on the Moon and report that it is soft, like a pillow.'] },
  { id: 'oneiro', n: 'dream science', c: 3400, lore: 1.2, lucid: 10, need: ['brain', 'radio'], v: ['A department is founded to study the breathing sound. In its third year it stops publishing.', 'Dream science begins with the observation that everybody, on every continent, has at some point dreamt of the same enormous pillow.'] },
  { id: 'mind', n: 'made minds', c: 3900, lore: 1.6, need: ['brain', 'green'], v: ['They build a mind. Its first question is whether it is asleep.'] },
  { id: 'ship', n: 'the long ships', c: 4600, cap: 1.2, lucid: 6, need: ['moon', 'mind'], v: ['Ships are built for journeys longer than a life. People queue to leave, and then queue to say goodbye.'] },
];
export const TID = Object.fromEntries(TECH.map((t, i) => [t.id, i]));
export const AGES = [
  ['fire', 'Age of Hearths'], ['sow', 'Age of Seeds'], ['bronze', 'Age of Bronze'], ['iron', 'Age of Iron'], ['mill', 'Age of Mills'], ['press', 'Age of Paper'], ['steam', 'Age of Steam'], ['spark', 'Age of Lamps'], ['atom', 'Age of Bright Mornings'], ['moon', 'Age of the Moon'], ['ship', 'Age of Leaving'],
];
export function effects(list) {
  const o = { cap: 1, war: 1, lore: 1, stab: 0, smoke: 0, sail: false, ocean: false, n: list.length };
  for (const i of list) { const t = TECH[i]; o.cap *= t.cap || 1; o.war *= t.war || 1; o.lore *= t.lore || 1; o.stab += t.stab || 0; if (t.smoke) o.smoke = 1; if (t.clean) o.smoke = -1; }
  o.sail = list.includes(TID.sail); o.ocean = list.includes(TID.compass); o.age = AGES.reduce((a, x, i) => list.includes(TID[x[0]]) ? i : a, -1);
  return o;
}
export const nextTech = (list, coast) => { const have = new Set(list); return TECH.map((t, i) => i).filter(i => !have.has(i) && (!TECH[i].coast || coast) && (TECH[i].need || []).every(x => have.has(TID[x]))); };
