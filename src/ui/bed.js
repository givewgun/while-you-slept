// The phone is the bed. Shake it and the ground moves, lay it on its face and the sky goes out, hold it upside down and so are they. Read here and nowhere else: nothing about how a phone moves is kept or sent.
import { h } from './dom.js';
const RAD = Math.PI / 180;
export class Bed {
  constructor(app) {
    this.app = app; this.live = false; this.hits = []; this.last = 0; this.still = 0; this.pose = 'up'; this.want = 'up'; this.since = 0; this.owed = null;
    this.asks = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
    this.listen(); if (this.asks && app.meta.feel) addEventListener('pointerup', () => { if (!this.live) this.ask(); }, { once: true }); // listening is allowed anywhere; where it has to be asked for, nothing arrives until then
  }
  listen() { addEventListener('devicemotion', e => this.moved(e)); addEventListener('deviceorientation', e => this.turned(e)); setInterval(() => this.tick(), 500); }
  async ask() { // an iPhone wants to be asked, and only from inside a touch
    let ok = false; try { const a = [DeviceMotionEvent.requestPermission()]; if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) a.push(DeviceOrientationEvent.requestPermission()); ok = (await Promise.all(a)).every(x => x === 'granted'); } catch { /* said no, or was not asked from a touch */ }
    this.ok = ok; this.app.meta.feel = ok; this.app.saveMeta(); return ok;
  }
  moved(e) {
    const a = e.accelerationIncludingGravity; if (!a || a.x === null || a.x === undefined) return; this.live = true; const now = performance.now(), dt = Math.min(.2, (now - (this.at || now)) / 1000); this.at = now; const v = [a.x, a.y, a.z], g = this.g || (this.g = v.slice()), d = Math.hypot(v[0] - g[0], v[1] - g[1], v[2] - g[2]), k = 1 - Math.exp(-dt * 5); for (let i = 0; i < 3; i++) g[i] += (v[i] - g[i]) * k; // g is which way down is, and d is everything else
    this.wob = (this.wob ?? 1) + (d - (this.wob ?? 1)) * Math.min(1, dt * 3); this.still = this.wob < .1 ? this.still + dt : 0; // a hand is never still, not even one that is holding a phone over somebody lying on their back
    if (d > 13 && now - (this.hits.at(-1) || 0) > 80) { this.hits.push(now); this.hits = this.hits.filter(t => now - t < 1300); if (this.hits.length >= 4 && now - this.last > 6000) { this.last = now; this.hits = []; this.shaken(); } }
  }
  turned(e) { if (e.beta === null || e.beta === undefined) return; this.live = true; const b = e.beta * RAD, g = (e.gamma || 0) * RAD, face = Math.cos(b) * Math.cos(g), top = Math.sin(b), side = Math.abs((screen.orientation?.angle ?? 0) % 180) === 90; const k = face < -.97 && this.still > .8 ? 'down' : top < -.72 && !side ? 'over' : this.pose === 'down' && face < -.6 ? 'down' : 'up'; if (k !== this.want) { this.want = k; this.since = performance.now(); } }
  tick() { const now = performance.now(), { app } = this; if (this.want !== this.pose && now - this.since > (this.want === 'up' ? 250 : 700)) this.settle(this.want); if (this.owed && !document.hidden) { if (app.leak('back', this.owed)) this.owed = null; else if (now > this.owed.until) this.owed = null; } if (this.live && !app.meta.toldBed && app.sim?.w.epoch === 'years' && app.view === 'globe' && app.speed && !app.sheetOpen && !document.querySelector('#ask dialog, #tip.on')) { app.meta.toldBed = 1; app.saveMeta(); app.tip('They can feel your phone move. Give it a shake.', 7); } }
  shaken() { const { app } = this; app.rock(); app.leak('shook'); }
  settle(k) {
    const { app } = this, was = this.pose; this.pose = k; if (app.view === 'shut' || !app.sim) return; app.tilt(k); if (k === 'down') { this.from = app.sim.w.year; this.cause = app.leak('face') ? app.sim.w.outs.faceEv : null; } if (k === 'over') app.leak('flip');
    if (was === 'down' && this.cause !== null && this.cause !== undefined) { this.owed = { cause: this.cause, n: app.sim.w.year - this.from, until: performance.now() + 9e4 }; this.cause = null; }
  }
  row() { // for the page about you
    if (!this.live && !(this.asks && matchMedia('(pointer: coarse)').matches)) return null; const p = h('p', null, 'Shake your phone, hold it upside down, or lay it on its face and pick it up again. They notice. How it moves is never kept or sent anywhere.');
    return [h('h3', null, 'Your bed'), p, this.asks && !this.live && !this.ok ? h('button.soft', { type: 'button', onclick: async e => { const b = e.currentTarget, ok = await this.ask(); if (ok) b.replaceWith(h('p', null, 'They can feel you now.')); else p.textContent = 'Your phone said no. To change that, close this page, open it again, and allow motion when it asks.'; } }, 'Let them feel you move') : null];
  }
}
