import assert from 'node:assert/strict'; import { Sim } from '../src/sim.js';
export const run = (seed, n, snack) => { const s = new Sim(seed, { snack }); s.use('drool', 0); for (let i = 0; i < n; i++) { if (s.w.stage === 2) s.use('itch', 0); s.step(); } return s; };
export const clean = s => { for (const e of s.w.events) { assert.ok(!/\bundefined\b|\bNaN\b|\[object|\bnull\b/.test(e.text), e.text); assert.ok(e.c === null || e.c < e.id, 'cause precedes effect: ' + e.text); } };
