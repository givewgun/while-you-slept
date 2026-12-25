// One family, kept an eye on. Who they are, what they did while history was going on, and the thing they hand down.
import { P, V, the, alive } from '../culture/civ.js'; import { cap } from '../core/rng.js';
export const HEIRLOOMS = [
  { k: 'spoon', s: ['a wooden spoon', 'a wooden spoon with a burnt edge', 'a wooden spoon with a new handle', 'a wooden spoon with a new handle and a chip in it', 'a wooden spoon with a new handle and a new bowl', 'a wooden spoon, none of which is the first one'] },
  { k: 'coat', s: ['a green coat', 'a green coat with the wrong buttons', 'a coat that used to be green', 'most of a coat', 'a cushion that used to be a coat', 'a very small green coat, for a doll, made out of a cushion'] },
  { k: 'chair', s: ['a chair', 'a chair that rocks, and should not', 'a chair with three legs and a book', 'a stool', 'a stool that nobody is allowed to sit on', 'a chair, built round what is left of a stool'] },
  { k: 'bell', s: ['a small bell', 'a small bell with no clapper', 'a small bell with a spoon for a clapper', 'a cup that used to be a bell', 'a cup that rings if you hit it', 'a small bell again, somebody having worked it out'] },
  { k: 'stone', s: ['a round stone', 'a round stone that is said to be lucky', 'a round stone with a face drawn on it', 'a round stone with a face, and a hat', 'a round stone with its own bed', 'a round stone, and a book about it'] },
  { k: 'recipe', s: ['a recipe for soup', 'a recipe for soup with one word crossed out', 'a recipe for soup with soup on it', 'a recipe for soup that nobody can read', 'a recipe that may be for soup, or a map', 'a recipe for soup, and the soup is finally good'] } ];
export const thing = k => HEIRLOOMS.find(x => x.k === k.thing).s[Math.min(5, k.worn)]; export const short = k => ({ spoon: 'the spoon', coat: 'the coat', chair: 'the chair', bell: 'the bell', stone: 'the stone', recipe: 'the recipe' })[k.thing];
// the whole name once, and after that what their friends call them
const familiar = (text, p, o) => { const full = P(p), at = text.indexOf(full), first = p.name.split(' ')[0]; return at < 0 || (o && o.name.split(' ')[0] === first) ? text : text.slice(0, at + full.length) + text.slice(at + full.length).replaceAll(full, `{P${p.id}|${first}}`); };
export const keeper = w => (w.kin ? w.people[w.kin.cur] : null);
export function adopt(sim, id) { // you have taken an interest
  const { w, rng } = sim, p = w.people[id]; if (!p || p.died || w.epoch !== 'years' || w.kin?.line.includes(id)) return null; const t = rng.pick(HEIRLOOMS); w.kin = { root: id, cur: id, since: w.year, thing: t.k, worn: 0, line: [id], next: w.year + rng.int(8, 16), said: {} };
  const ev = sim.log({ type: 'kin', w: 4, p: p.prov, a: ['P' + id], text: sim.tell('kin', { p: P(p), t: thing(w.kin), v: V(sim, p.prov) }) }); w.kin.ev = ev; p.deeds.push(ev); return ev;
}
// what is going on near them that somebody ordinary would have been in the way of
function passing(sim, p, k) {
  const { w } = sim, pol = w.polities[p.pol], o = [], add = (n, ok, c) => { if (ok && !(w.year - (k.said[n] ?? -1e4) < 260)) o.push([n, c]); }, near = (type, y) => w.events.findLast(e => e.type === type && w.year - e.y < y);
  add('war', w.wars.some(W => W.a === p.pol || W.b === p.pol), w.wars.find(W => W.a === p.pol || W.b === p.pol)?.last); add('match', near('played', 25), near('played', 25)?.id); add('trial', near('verdict', 30), near('verdict', 30)?.id); add('cat', w.cat && w.cat.p === p.prov, w.cat?.ev); add('famine', near('famine', 12)?.p === p.prov, near('famine', 12)?.id); add('ship', near('ship', 20), near('ship', 20)?.id); add('dark', near('dark', 40), near('dark', 40)?.id); add('wonder', near('wonder', 12)?.p === p.prov, near('wonder', 12)?.id);
  const act = w.acts.at(-1); add('god', act && act.p >= 0 && w.year - act.y < 20, act?.ev); add('mine', w.species.some(s => s.mine && s.pop), w.species.find(s => s.mine && s.pop)?.mineEv); add('faith', p.fth >= 0 && pol.faith >= 0 && p.fth !== pol.faith, null); return o;
}
export function yearKin(sim) {
  const { w, rng } = sim, k = w.kin; if (!k) { // left to yourself, you notice somebody anyway
    if (w.kinOff || w.year < 60 || w.year % 10) return; const a = w.people.filter(p => !p.died && p.role !== 'ruler' && w.year - p.born < 45 && w.pv[p.prov]?.own === p.pol); if (a.length) adopt(sim, rng.pick(a).id); return; }
  let p = w.people[k.cur];
  if (p.died) { // the next one
    if (w.year - p.died < 2) return; const kids = w.people.filter(x => x.par === p.id && !x.died && (x.role !== 'ruler' || w.year - (k.crown ?? -1e4) > 400)), lost = !kids.length && rng.chance(.08), pol = w.polities[p.pol].died ? (w.pv[p.prov].own >= 0 ? w.polities[w.pv[p.prov].own] : alive(w)[0]) : w.polities[p.pol]; if (!pol) return;
    const homes = pol.provs.filter(q => w.pv[q].city), moved = rng.chance(.3) && homes.length > 1, prov = moved ? rng.pick(homes) : w.pv[p.prov]?.own === pol.id ? p.prov : pol.cap, h = kids[0] || sim.newPerson({ pol, prov, par: lost ? null : p }); const far = h.prov !== p.prov; if (h.role === 'ruler') k.crown = w.year; k.cur = h.id; k.line.push(h.id); if (rng.chance(.55)) k.worn = Math.min(5, k.worn + 1); k.next = w.year + rng.int(14, 34);
    const id = sim.log({ type: 'kin', w: 3, p: h.prov, c: k.ev, a: ['P' + h.id, 'P' + p.id], text: familiar(sim.tell(lost ? 'kinlost' : h.role === 'ruler' ? 'kincrown' : far ? 'kinmoved' : 'kinnext', { p: P(h), o: P(p), t: thing(k), s: short(k), S: cap(short(k)), v: V(sim, h.prov), u: V(sim, p.prov) }), h, p) }); k.ev = id; h.deeds.push(id); return; }
  if (w.year < k.next) return; k.next = w.year + rng.int(22, 48); if (k.tree && w.year - k.tree.y > 80) { const T = k.tree; k.tree = null; k.trees = (k.trees || 0) + 1; const id = sim.log({ type: 'kin', w: 4, p: T.p, c: T.ev, a: ['P' + p.id, 'P' + T.by], text: familiar(sim.tell('kintree', { p: P(p), o: P(w.people[T.by]), v: V(sim, T.p), s: short(k) }), p, w.people[T.by]) }); k.ev = id; p.deeds.push(id); return; }
  const o = passing(sim, p, k), [n, c] = o.length ? rng.pick(o) : ['quiet', null]; k.said[n] = w.year; const text = familiar(sim.tell(!k.tree && w.year - (k.groves?.at(-1).y ?? -1e4) > 240 && n === 'quiet' && rng.chance(.4) ? 'kinplant' : 'kin_' + n, { p: P(p), t: thing(k), s: short(k), S: cap(short(k)), v: V(sim, p.prov), n: the(w.polities[p.pol]) }), p), id = sim.log({ type: 'kin', w: 3, p: p.prov, c: c ?? k.ev, a: ['P' + p.id], text }); if (/plants a |puts a pip/.test(text)) { k.tree = { y: w.year, by: p.id, p: p.prov, ev: id }; (k.groves ||= []).push({ y: w.year, by: p.id, p: p.prov }); } k.ev = id; p.deeds.push(id);
}
