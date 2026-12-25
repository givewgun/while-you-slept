// Headless run: node tools/sim.mjs [seed] [ticks] [snack] [minWeight]
import { Sim, plain, when } from '../src/sim.js';
import { believers } from '../src/culture/faith.js'; import { living } from '../src/life/ecology.js'; import { alive } from '../src/culture/civ.js';
const [seed = 'nod', n = '4000', snack = 'cheese', mw = '3'] = process.argv.slice(2);
const s = new Sim(seed, { snack }); s.use('drool', 0); const t0 = performance.now(); let shown = 0, slow = 0;
for (let i = 0; i < +n; i++) {
  if (s.w.stage === 2) s.use('itch', 0); const a = performance.now(); s.step(); slow = Math.max(slow, performance.now() - a);
  for (; shown < s.w.evN; shown++) { const e = s.ev(shown); if (e && e.w >= +mw) console.log(`[${when(e)}] ${'*'.repeat(e.w)} ${plain(e.text)}${e.c !== null ? '  <- ' + plain(s.ev(e.c)?.text || '').slice(0, 50) : ''}`); }
  if (i % 500 === 499) { const w = s.w; console.log(`--- t${w.t} ${w.epoch} y${w.year} d${w.deep} pop ${w.pop | 0}k pol ${alive(w).length} cul ${w.cultures.length} faith ${w.faiths.filter(f => f.foll > 0).length}/${w.faiths.length} ppl ${w.people.length} sp ${living(w).length}/${w.species.length} ev ${w.events.length} luc ${w.lucid | 0} z ${w.z | 0} age ${w.age} heat ${w.heat.toFixed(3)} C ${w.carbon.toFixed(3)} tech ${Math.max(0, ...alive(w).map(p => p.tech.length))}`); }
}
console.log(((performance.now() - t0) / +n).toFixed(3) + ' ms/tick, slowest ' + slow.toFixed(1), 'save', (s.save().length / 1024 | 0) + 'KB', 'believers', believers(s.w) | 0);
