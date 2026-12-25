// The whole night, one small frame every few years: who held each place, and roughly how many lived there. Played back over the globe.
const B = 36, MAX = 220;
export function shoot(sim) {
  const { w } = sim, f = w.film = w.film || []; let own = '', pop = ''; const o = []; w.pv.forEach(v => { o.push(v.own < 0 || v.pop <= 0 ? '' : v.own.toString(B)); pop += Math.min(35, Math.round(Math.log2(v.pop + 1) * 2.4)).toString(B); }); own = o.join(); f.push([w.year, w.age, own, pop]);
  if (f.length >= MAX) { w.film = f.filter((_, i) => i % 2 === 0); w.filmStep = (w.filmStep || 20) * 2; }
}
// a stand-in for the sim, as things were in frame i; the globe cannot tell the difference
export function scene(sim, i) {
  const { w, geo } = sim, [y, age, own, pop] = w.film[i], O = own.split(','); const v = Object.create(w); v.year = y; v.age = age; v.polities = w.polities.map(p => { const c = Object.create(p); c.fx = { ...(p.fx || {}), age: Math.min(age, p.died ? age : p.fx?.age ?? age) }; return c; });
  v.pv = w.pv.map((q, j) => { const c = Object.create(q); c.own = O[j] ? parseInt(O[j], B) : -1; c.pop = c.own < 0 ? 0 : 2 ** (parseInt(pop[j], B) / 2.4) - 1; c.cul = c.own >= 0 ? w.polities[c.own].cul : q.cul; c.city = q.city && c.own >= 0 && (q.city.born ?? 0) <= y ? q.city : null; c.ruin = (q.ruin || []).filter(r => r.y <= y); c.scorch = 0; c.dry = 0; return c; }); return { w: v, geo };
}
// what to say while it runs: the biggest thing in each stretch
export function captions(sim) { const { w } = sim, f = w.film, out = []; for (let i = 0; i < f.length; i++) { const a = i ? f[i - 1][0] : -1, b = f[i][0], es = w.events.filter(e => e.y > a && e.y <= b && e.w >= 4).sort((x, y) => y.w - x.w); out.push(es[0] || null); } return out; }
