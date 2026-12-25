// The dark round the world has stars in it, and you can join them up. Press on one, and drag to another.
import { fork, clamp } from '../core/rng.js'; import { COUNT, MOST, drawSign } from '../story/signs.js';
const TAU = Math.PI * 2, cache = {};
export const field = seed => cache[seed] ||= (() => { const r = fork('sky', seed), o = []; let n = 0; while (o.length < COUNT && n++ < 4000) { const u = r.range(-1, 1), v = r.range(-1, 1); if (o.every(p => Math.hypot((p[0] - u) * 1.8, p[1] - v) > .17)) o.push([u, v, r.range(1.5, 3.1), r.range(0, 6)]); } return o; })();
export class Stars {
  constructor(app) { this.app = app; this.line = null; this.t = 0; this.over = -1; }
  at(i) { const E = this.app, W = E.g.W, [u, v] = field(this.app.sim.w.seed)[i], half = Math.min(E.hw * .97, W / 2 - 14), X = E.cx + u * half, k = Math.max(0, 1 - ((X - E.cx) / E.hw) ** 2); return [X, E.cy + v * (v < 0 ? E.top : E.bot) * k * .9]; }
  clear(X, Y) { const G = this.app.globe, g = this.app.g; return Math.hypot(X - G.cx * g.W, Y - G.cy * g.H) > this.app.R * G.zoom * 1.1; }
  near(x, y, r = 24) { if (this.app.view !== 'globe' || !this.app.sim || this.app.film) return -1; let best = -1, d = r; for (let i = 0; i < COUNT; i++) { const [X, Y] = this.at(i), D = Math.hypot(X - x, Y - y); if (D < d && this.clear(X, Y)) { d = D; best = i; } } return best; }
  down(x, y) { const i = this.near(x, y); if (i < 0) return false; this.line = [i]; this.p = [x, y]; return true; }
  move(x, y) { this.p = [x, y]; const i = this.near(x, y, 20), L = this.line; if (i < 0 || L.at(-1) === i) return; if (L.length > 1 && L.at(-2) === i) return; if (L.length >= 14 || (L.includes(i) && i !== L[0])) return; if (L.length > 2 && L.at(-1) === L[0]) return; L.push(i); this.app.sound.tone?.(this.app.sound.ctx ? this.app.sound.note(4 + L.length) : 0, .5); }
  up() { const L = this.line, { app } = this; this.line = null; if (!L) return; if (L.length < 2) { app.tip('That is a star. Drag from it to another one.', 4); return; } if (L.length < 3) { app.tip('Two stars are only a line. Join up a third.', 4); return; } if ((app.sim.w.signs?.length || 0) >= MOST) { app.tip('The sky is full. You can rub a shape out in the journal, under Sky.', 5); return; } const F = field(app.sim.w.seed), s = drawSign(app.sim, L, L.map(i => [(F[i][0] + 1) / 2, (F[i][1] + 1) / 2])); if (s) { s.lit = 1; this.fresh = { id: s.id, t: 0 }; app.drewSign?.(s); } }
  path(x, ids) { ids.forEach((i, k) => { const [X, Y] = this.at(i); k ? x.lineTo(X, Y) : x.moveTo(X, Y); }); }
  frame(x, dt, W, H, still) {
    const { app } = this, w = app.sim.w, G = app.globe; if (app.view !== 'globe' || app.film || !app.g) return; this.t += dt; if (this.fresh) this.fresh.t += dt; const F = field(w.seed); x.save(); x.beginPath(); x.rect(0, 0, W, H); x.arc(G.cx * W, G.cy * H, app.R * G.zoom * 1.03, 0, TAU, true); x.clip('evenodd'); x.lineCap = x.lineJoin = 'round';
    for (const s of w.signs || []) { const f = this.fresh?.id === s.id ? clamp(1.4 - this.fresh.t / 5) : 0; x.strokeStyle = `rgba(255,226,160,${.3 + f * .6})`; x.lineWidth = 1.6 + f * 2; x.beginPath(); this.path(x, s.s); x.stroke(); }
    if (this.line) { x.strokeStyle = '#ffd873'; x.lineWidth = 2.6; x.beginPath(); this.path(x, this.line); if (this.p) x.lineTo(...this.p); x.stroke(); }
    const on = new Set([...(w.signs || []).flatMap(s => s.s), ...(this.line || [])]), near = this.line ? -1 : this.app.mx == null ? -1 : this.near(app.mx, app.my, 30); this.over = near;
    for (let i = 0; i < COUNT; i++) { const [X, Y] = this.at(i); if (X < 0 || X > W) continue; const tw = still ? 1 : .72 + .28 * Math.sin(this.t * 1.3 + F[i][3] * 3), r = F[i][2] * (W > 900 ? 1.25 : 1) * (on.has(i) ? 1.5 : 1) * (i === near ? 1.7 : 1); x.fillStyle = on.has(i) || i === near ? '#ffe9b0' : `rgba(236,226,255,${.8 * tw})`; x.beginPath(); x.moveTo(X, Y - r * 2); x.quadraticCurveTo(X, Y, X + r * 2, Y); x.quadraticCurveTo(X, Y, X, Y + r * 2); x.quadraticCurveTo(X, Y, X - r * 2, Y); x.quadraticCurveTo(X, Y, X, Y - r * 2); x.fill(); x.beginPath(); x.arc(X, Y, r * .62, 0, TAU); x.fill(); if (i === near) { x.strokeStyle = 'rgba(255,216,115,.7)'; x.lineWidth = 1.5; x.beginPath(); x.arc(X, Y, 12, 0, TAU); x.stroke(); } }
    x.restore();
  }
}
