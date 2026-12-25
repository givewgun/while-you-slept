// Left alone. The interface goes, the view wanders about by itself, and there is a clock in the corner. Any touch brings everything back.
const rnd = (a, b) => a + Math.random() * (b - a);
export class Drift {
  constructor(app, after = 90) {
    this.app = app; this.after = after; this.still = 0; this.on = false; this.mx = this.my = -1; const el = document.createElement('div'); el.id = 'hush'; el.setAttribute('aria-hidden', 'true'); el.append(document.createElement('span'), document.createElement('time')); document.body.append(el); this.year = el.firstChild; this.time = el.lastChild;
    const woke = e => { if (e.type === 'pointermove') { const far = Math.hypot(e.clientX - this.mx, e.clientY - this.my); if (this.mx < 0) { this.mx = e.clientX; this.my = e.clientY; return; } if (far < 9) return; this.mx = e.clientX; this.my = e.clientY; } this.still = 0; if (this.on && performance.now() - this.began > 700) { if (e.type !== 'pointermove') { e.stopPropagation(); e.preventDefault(); this.eat = e.type === 'pointerdown'; } this.end(); } };
    for (const t of ['pointerup', 'click']) addEventListener(t, e => { if (!this.eat) return; e.stopPropagation(); e.preventDefault(); if (t === 'click') this.eat = false; else setTimeout(() => { this.eat = false; }, 60); }, { capture: true }); // the tap that wakes it does nothing else
    for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(t, woke, { capture: true, passive: false });
  }
  get may() { const a = this.app; return a.sim && a.view !== 'shut' && !a.over && a.speed > 0 && !a.film && !a.walk && !a.nest && !a.aim && !a.sheetOpen && !a.journal?.singing && !document.querySelector('#ask dialog'); }
  start() { const a = this.app, { w } = a.sim; if (this.on) return; this.on = true; this.began = performance.now(); this.from = { y: w.year, id: w.events.at(-1)?.id ?? -1, yrs: w.epoch === 'years' }; this.left = rnd(28, 40); document.body.classList.add('drift'); a.tip(''); a.bubble(null); this.tick(0); }
  end() {
    const a = this.app, { w } = a.sim, f = this.from; this.on = false; this.still = 0; this.mx = -1; this.ended = performance.now(); a.holdKnock = Math.max(a.holdKnock || 0, 8); document.body.classList.remove('drift'); a.globe.zoomT = 1; if (a.view === 'near') a.leanOut(); const n = w.year - f.y; if (!f.yrs || n < 40) return;
    const big = w.events.filter(e => e.id > f.id && e.w >= 4).sort((x, y) => y.w - x.w || y.id - x.id)[0]; a.tip(`You drifted for ${n.toLocaleString('en-US')} years.${big ? '' : ' They hardly noticed.'}`, 7); if (big) a.queue.unshift(big);
  }
  tick(dt) {
    const a = this.app; if (!this.on) { if (!this.may) { this.still = 0; return; } this.still += dt; if (this.still > this.after) this.start(); return; }
    if (!a.sim || a.view === 'shut') { this.on = false; document.body.classList.remove('drift'); return; } const { w, geo } = a.sim; a.holdKnock = Math.max(a.holdKnock || 0, 3); // nobody is there to answer; they will wait, or give up
    this.year.textContent = w.epoch === 'years' ? `Year ${w.year.toLocaleString('en-US')}` : w.stage < 3 ? 'Before life' : `${w.deep} million years in`; const d = new Date(); this.time.textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; this.left -= dt;
    if (a.view === 'near') { if (!a.calm) a.dio.pan = Math.sin((performance.now() - this.inAt) / 9000) * 170; if (this.left <= 0) { this.left = rnd(30, 50); a.globe.zoomT = rnd(1, 1.3); a.leanOut(); } return; }
    if (a.view !== 'globe' || this.left > 0) return; const e = w.events.findLast(e => e.p >= 0 && e.w >= 3 && w.pv[e.p]?.city && w.year - e.y < 60), c = e ? e.p : a.sim.anyCity(); if (!(c >= 0) || !w.pv[c]?.city) { const p = geo.provs[Math.floor(rnd(0, geo.provs.length))]; a.globe.lookAt(p.pos); this.left = rnd(18, 30); return; } this.left = rnd(24, 34); this.inAt = performance.now(); a.leanIn(c);
  }
}
