// Draws anything with a genome. Cut-paper shapes, sleepy eyes. Origin is between the feet (or mid-body in water).
import { express, form } from '../life/genome.js';
import { RNG, clamp, lerp } from '../core/rng.js';

const hsl = (h, s, l, a = 1) => `hsla(${((h % 360) + 360) % 360},${clamp(s) * 100}%,${clamp(l) * 100}%,${a})`;
const TAU = Math.PI * 2;

function tube(ctx, pts) { // pts: [x,y,r] -> smooth closed skin around a spine
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, r = pts[i][2]; L.push([pts[i][0] + nx * r, pts[i][1] + ny * r]); R.push([pts[i][0] - nx * r, pts[i][1] - ny * r]); }
  const s = pts[0], e = pts[n - 1], cap = (p, q, sgn) => { const dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * p[2] * sgn, p[1] + dy / l * p[2] * sgn]; };
  const ring = [...L, cap(e, pts[n - 2] || s, 1), ...R.reverse(), cap(s, pts[1] || e, 1)];
  ctx.beginPath(); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let p = m(ring[ring.length - 1], ring[0]); ctx.moveTo(p[0], p[1]);
  for (let i = 0; i < ring.length; i++) { const q = m(ring[i], ring[(i + 1) % ring.length]); ctx.quadraticCurveTo(ring[i][0], ring[i][1], q[0], q[1]); } ctx.closePath();
}
function limb(ctx, x0, y0, x1, y1, w0, w1, bend, col, foot) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, kx = mx - dy / l * bend, ky = my + dx / l * bend;
  ctx.fillStyle = col; tube(ctx, [[x0, y0, w0], [kx, ky, (w0 + w1) / 2], [x1, y1, w1]]); ctx.fill();
  if (foot) { ctx.beginPath(); ctx.ellipse(x1 + foot * w1 * .9, y1 - w1 * .15, w1 * 1.9, w1 * 1.05, 0, 0, TAU); ctx.fill(); }
}

export const bodyScale = g => .34 + Math.pow(g.size, .8) * 1.5; // relative height on a landscape

export function drawCreature(ctx, g, o = {}) {
  const { s = 100, t = 0, walk = 0, face = 1, seed = 1, person = null, alpha = 1, asleep = false, swim = g.land < .4 } = o;
  const e = express(g), r = new RNG(seed * 7919 + 13), ph = r.next() * TAU, v = (k, a) => g[k] + (r.next() - .5) * a;
  const hue = g.hue + (r.next() - .5) * 14, sat = clamp(g.sat, .15, .85), lit = clamp(g.lit, .3, .74), base = hsl(hue, sat, lit), dark = hsl(hue + 8, sat, lit * .72), deep = hsl(hue + 14, sat, lit * .5), pale = hsl(hue - 10, sat * .75, Math.min(.92, lit + .2)), acc = hsl(g.hue2, sat, clamp(lit + (lit > .55 ? -.16 : .16)));
  ctx.save(); ctx.scale(s * face, s); ctx.globalAlpha *= alpha; ctx.lineJoin = ctx.lineCap = 'round';
  if (g.size < .1 && !person) { mote(ctx, g, e, { t, ph, base, dark, pale, acc, r }); ctx.restore(); return; }
  const upright = !!person || (e.arms > 0 && g.brain > .52 && !swim), breathe = Math.sin(t * 1.7 + ph) * .012;
  const legN = upright ? Math.min(2, Math.max(1, e.legs)) : e.legs, hasLegs = legN > 0 && !swim, legL = hasLegs ? (upright ? .3 : .2 + .17 * (1 - g.shell * .6) + g.neck * .08) : 0;
  const thick = .15 + .075 * (1 - g.neck * .4) + g.shell * .05 + (g.size > .7 ? .05 : 0) + g.fur * .02, len = upright ? .4 : .42 + e.seg * .085 + (legN === 0 ? .28 : 0);
  const bob = hasLegs ? Math.abs(Math.sin(walk * TAU)) * .025 : 0, cy = swim ? 0 : hasLegs ? -(legL + thick * .82) - bob : -thick * .92, wig = legN === 0 || swim ? 1 : .15;
  // spine, tail end first
  const sp = [], N = 7; for (let i = 0; i < N; i++) { const k = i / (N - 1), wob = Math.sin(t * (swim ? 3.2 : 2.4) + ph - k * 4.5) * .035 * wig * (1.25 - k); let x, y; if (upright) { x = -.05 + k * .1 + wob * .3; y = cy + .14 - k * len; } else { x = (k - .5) * len; y = cy + wob - Math.sin(k * Math.PI) * .035 * (1 + g.shell); } const prof = upright ? .8 + .35 * Math.sin((1 - k) * 2.3) : .55 + .55 * Math.sin(Math.pow(k, .8) * 2.75); sp.push([x, y, thick * prof * (1 + breathe * (1 + k)) * (1 + (e.seg > 3 ? .1 * Math.cos(i * Math.PI) : 0))]); }
  const hip = k => { const f = clamp(k) * (N - 1), i = Math.min(N - 2, Math.floor(f)), u = f - i; return [lerp(sp[i][0], sp[i + 1][0], u), lerp(sp[i][1], sp[i + 1][1], u), lerp(sp[i][2], sp[i + 1][2], u)]; };
  if (o.at) Object.assign(o.at, { hip, sp, cy, thick, legL, upright, heads: [] }); // where everything ended up, for whoever has to label it
  const glow = g.glow > .4; if (glow) { const q = hip(.6), gr = ctx.createRadialGradient(q[0], q[1], .02, q[0], q[1], .85); gr.addColorStop(0, hsl(g.hue2, .9, .75, .5 * g.glow)); gr.addColorStop(1, hsl(g.hue2, .9, .7, 0)); ctx.fillStyle = gr; ctx.fillRect(-1.2, -1.8, 2.4, 2.4); }
  const legs = side => { if (!hasLegs) return; for (let i = 0; i < legN; i++) { const k = legN === 1 ? (upright ? .12 : .5) : upright ? .1 + i * .12 : .16 + i / (legN - 1) * .66, h = hip(k), p = (walk + i * .37 + (side ? .5 : 0)) % 1, st = walk ? 1 : 0, sw = Math.cos(p * TAU) * .13 * st, up = Math.max(0, Math.sin(p * TAU)) * .07 * st, w = .034 + thick * .13; limb(ctx, h[0] + (side ? .02 : -.02), h[1] + h[2] * .45, h[0] + sw + (upright ? (side ? .055 : -.055) : (k - .5) * .1), -up - w * .5, w * 1.25, w * .8, upright ? -.02 : .05 * (k < .5 ? 1 : -1), side ? base : deep, 1); } };
  const wing = back => { if (!e.wings) return; const h = hip(.62), f = Math.sin(t * (g.size < .3 ? 11 : 4) + ph) * (o.fly ? 1 : .15) + (o.fly ? 0 : .35), L = .55 + g.wings * .15; ctx.fillStyle = back ? deep : hsl(g.hue2, sat * .8, Math.min(.85, lit + .12), .93); ctx.beginPath(); ctx.moveTo(h[0] + .05, h[1] - h[2] * .4); const tx = h[0] - L * .75, ty = h[1] - L * (.35 + f * .75) + (back ? -.04 : 0); ctx.quadraticCurveTo(h[0] - .02, ty - .06, tx, ty); for (let i = 1; i <= 4; i++) { const u = i / 4, x = lerp(tx, h[0] - .16, u), y = lerp(ty, h[1] + .02, u); ctx.quadraticCurveTo(x - .02, y - .09, x, y + (i < 4 ? .04 : 0)); } ctx.closePath(); ctx.fill(); };
  const arm = side => { if (!e.arms && !person) return; const n = Math.max(1, e.arms); for (let i = 0; i < n; i++) { const h = hip(upright ? .74 - i * .2 : .86 - i * .14), sw = Math.sin(walk * TAU + (side ? 0 : Math.PI) + i) * .1 * (walk ? 1 : .15) + Math.sin(t * 1.1 + ph + i) * .015, w = .03 + thick * .07, up = o.wave && side && !i ? -.32 + Math.sin(t * 9) * .05 : .2; limb(ctx, h[0] + (side ? .02 : -.02), h[1], h[0] + .11 + sw, h[1] + up, w * 1.1, w * .85, .045, side ? base : deep); if (person?.tool && side && !i) tool(ctx, person.tool, h[0] + .11 + sw, h[1] + up, hue); } };
  // back limbs
  wing(1); legs(0); arm(0);
  // tail
  if (g.tail > .15 || swim) { const a = sp[0], L = .12 + g.tail * .42, w = Math.sin(t * 2.6 + ph) * .1, tx = a[0] - (upright ? L * .8 : L), ty = a[1] + (upright ? .08 : 0) - g.tail * .16 * (swim ? 0 : 1) + w; ctx.fillStyle = dark; tube(ctx, [[a[0] + .04, a[1], a[2] * .7], [(a[0] + tx) / 2, (a[1] + ty) / 2 + w * .6, a[2] * .36], [tx, ty, .016]]); ctx.fill(); if (swim || g.fins > .4) { ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(tx + .05, ty); ctx.quadraticCurveTo(tx - .1, ty - .17, tx - .17, ty - .15); ctx.quadraticCurveTo(tx - .08, ty, tx - .17, ty + .15); ctx.quadraticCurveTo(tx - .1, ty + .15, tx + .05, ty); ctx.fill(); } else if (g.fur > .5 || g.tail > .75) { ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(tx, ty, .055 + g.fur * .03, 0, TAU); ctx.fill(); } }
  // dorsal fin
  if (g.fins > .35 && (swim || g.land < .7)) { const h = hip(.5); ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(h[0] - .16, h[1] - h[2] * .7); ctx.quadraticCurveTo(h[0] - .1, h[1] - h[2] - .2 * g.fins - .04, h[0] - .14, h[1] - h[2] - .24 * g.fins); ctx.quadraticCurveTo(h[0] + .08, h[1] - h[2] - .16 * g.fins, h[0] + .15, h[1] - h[2] * .7); ctx.fill(); }
  // fur silhouette
  if (g.fur > .42) { ctx.strokeStyle = dark; ctx.lineWidth = .024; ctx.beginPath(); for (let i = 0; i < 34; i++) { const k = r.next(), h = hip(k), a = -Math.PI * (upright ? r.next() * 2 : .05 + r.next() * .9), x = h[0] + Math.cos(a) * h[2] * .93, y = h[1] + Math.sin(a) * h[2] * .93, q = .03 + g.fur * .04; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * q - .02, y + Math.sin(a) * q + .012); } ctx.stroke(); }
  // body
  ctx.fillStyle = base; tube(ctx, sp); ctx.fill(); ctx.save(); tube(ctx, sp); ctx.clip();
  ctx.fillStyle = pale; ctx.globalAlpha *= .85; ctx.beginPath(); if (upright) ctx.ellipse(sp[3][0] + thick * .55, sp[3][1], thick * .62, len * .5, 0, 0, TAU); else ctx.ellipse(.02, cy + thick * .92, len * .5, thick * .62, 0, 0, TAU); ctx.fill(); ctx.globalAlpha /= .85;
  const pr = new RNG(Math.round(g.hue * 10) + 5); ctx.fillStyle = ctx.strokeStyle = acc; if (e.patt === 1) for (let i = 0; i < 13; i++) { const h = hip(pr.next()); ctx.beginPath(); ctx.arc(h[0] + (pr.next() - .5) * .08, h[1] + (pr.next() - .8) * h[2] * 1.3, .014 + pr.next() * .028, 0, TAU); ctx.fill(); }
  if (e.patt === 2 || e.patt === 3) { const n = e.patt === 2 ? 7 : 3; ctx.lineWidth = e.patt === 2 ? .028 : .075; for (let i = 0; i < n; i++) { const h = hip((i + .5) / n); ctx.beginPath(); if (upright) { ctx.moveTo(h[0] - .3, h[1] + .02); ctx.quadraticCurveTo(h[0], h[1] + .06, h[0] + .3, h[1]); } else { ctx.moveTo(h[0] - .02, h[1] - .4); ctx.quadraticCurveTo(h[0] + .05, h[1], h[0] - .02, h[1] + (e.patt === 2 ? .06 : .4)); } ctx.stroke(); } }
  if (e.patt === 4) { ctx.lineWidth = .02; for (let i = 0; i < 7; i++) { const h = hip(pr.next()); ctx.beginPath(); ctx.moveTo(h[0] - .1, h[1] - pr.next() * .15); ctx.bezierCurveTo(h[0], h[1] - .15, h[0] + .02, h[1] + .06, h[0] + .13, h[1] - pr.next() * .12); ctx.stroke(); } }
  const sh = ctx.createLinearGradient(0, cy - thick, 0, cy + thick * 1.2); sh.addColorStop(0, 'rgba(255,250,235,.2)'); sh.addColorStop(.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(40,10,70,.3)'); if (!upright) { ctx.fillStyle = sh; ctx.fillRect(-1, -2, 2, 3); }
  ctx.restore();
  // clothes
  if (person) legs(1); if (person) robe(ctx, sp, thick, len, person, t);
  // shell
  if (g.shell > .42 && !person) { ctx.fillStyle = hsl(g.hue2, sat * .7, lit * .82); const h = hip(.45), R = len * (upright ? .3 : .44), H = thick * (1.1 + g.shell * .55); ctx.beginPath(); if (upright) ctx.ellipse(h[0] - thick * .75, h[1], thick * .6, len * .42, 0, 0, TAU); else { ctx.moveTo(h[0] - R, h[1] + thick * .25); ctx.bezierCurveTo(h[0] - R, h[1] - H * 1.35, h[0] + R, h[1] - H * 1.35, h[0] + R, h[1] + thick * .25); ctx.quadraticCurveTo(h[0], h[1] + thick * .02, h[0] - R, h[1] + thick * .25); } ctx.fill(); if (!upright) { ctx.strokeStyle = hsl(g.hue2, sat * .7, lit * .62); ctx.lineWidth = .016; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(h[0] + i * R * .5, h[1] + thick * .1); ctx.quadraticCurveTo(h[0] + i * R * .55, h[1] - H * .5, h[0] + i * R * .22, h[1] - H * .92); ctx.stroke(); } } }
  // side fin
  if (swim && g.fins > .15) { const h = hip(.62), a = Math.sin(t * 3 + ph) * .3; ctx.fillStyle = dark; ctx.save(); ctx.translate(h[0], h[1] + .03); ctx.rotate(.7 + a); ctx.beginPath(); ctx.ellipse(-.08, 0, .11 + g.fins * .08, .045, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  if (!person) legs(1); wing(0);
  // heads
  const top = sp[N - 1], H = Math.max(1, e.heads), hr = (.115 + g.brain * .075 + (person ? .025 : 0)) * (H > 1 ? .86 : 1);
  for (let i = 0; i < H; i++) { const sprd = H > 1 ? i / (H - 1) - .5 : 0, nk = .05 + g.neck * .34 + (H > 1 ? .08 : 0), nod = Math.sin(t * 1.3 + ph + i * 2.1) * .014, hx = top[0] + (upright ? .02 + sprd * .26 : .07 + nk * .42 + sprd * .16), hy = top[1] - (upright ? nk * .55 + hr * .75 : swim ? sprd * .28 : nk * .85 + sprd * .2) + nod;
    o.at?.heads.push([hx, hy, hr]); if (nk > .06) { ctx.fillStyle = i % 2 ? dark : base; tube(ctx, [[top[0] - .02, top[1], top[2] * .72], [(top[0] + hx) / 2 - .01, (top[1] + hy) / 2, hr * .5], [hx, hy, hr * .6]]); ctx.fill(); }
    head(ctx, g, e, { x: hx, y: hy, R: hr, base: base, dark, deep, pale, acc, t: t + i * 1.7, ph: ph + i, asleep, person, hue, i, look: o.look }); }
  arm(1); if (person?.bubble) { } ctx.restore();
}

function head(ctx, g, e, c) {
  const { x, y, R, t, ph } = c, m = g.mouth, sn = .35 + m * .75; ctx.save(); ctx.translate(x, y);
  // horns behind
  if (g.horn > .3 && !c.person) { ctx.strokeStyle = hsl(38, .3, .82); ctx.lineWidth = R * .26; const L = R * (.7 + g.horn * 1.5); for (const s of [0, 1]) { ctx.beginPath(); ctx.moveTo(-R * .1 + s * R * .35, -R * .7); ctx.quadraticCurveTo(-R * .5 + s * R * .5, -R - L * .5, (g.horn > .65 ? -R * .1 : R * .2) + s * R * .55, -R - L * .8); ctx.stroke(); if (g.horn > .7) { ctx.lineWidth = R * .15; ctx.beginPath(); ctx.moveTo(-R * .35 + s * R * .5, -R - L * .42); ctx.lineTo(-R * .85 + s * R * .5, -R - L * .75); ctx.stroke(); ctx.lineWidth = R * .26; } } }
  if (g.fur > .3) { ctx.fillStyle = c.dark; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * R * .55 - R * .1, -R * .85, R * .3, R * .48, s * .4, 0, TAU); ctx.fill(); } }
  ctx.fillStyle = c.base; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.06, R, 0, 0, TAU); ctx.fill(); // skull
  ctx.fillStyle = m > .66 ? c.base : c.pale; ctx.beginPath(); ctx.ellipse(R * (.55 + sn * .32), R * .28, R * (.36 + sn * .3), R * (.34 + (1 - m) * .1), 0, 0, TAU); ctx.fill(); // muzzle
  ctx.strokeStyle = c.deep; ctx.lineWidth = R * .09; const mx = R * (.62 + sn * .3), chew = c.asleep ? 0 : Math.max(0, Math.sin(t * .9 + ph)) * .04 * R; ctx.beginPath(); if (m > .66) { ctx.moveTo(R * .35, R * .42); ctx.quadraticCurveTo(mx, R * .62 + chew, mx + R * .35, R * .3); ctx.stroke(); ctx.fillStyle = '#fff8ec'; for (let i = 0; i < 4; i++) { const q = R * .55 + i * R * .2; ctx.beginPath(); ctx.moveTo(q, R * .47); ctx.lineTo(q + R * .07, R * .68); ctx.lineTo(q + R * .14, R * .46); ctx.fill(); } } else if (m < .22) { ctx.fillStyle = c.deep; ctx.beginPath(); ctx.ellipse(mx + R * .22, R * .3, R * .1, R * .12 + chew, 0, 0, TAU); ctx.fill(); } else { ctx.moveTo(mx - R * .12, R * .42); ctx.quadraticCurveTo(mx + R * .1, R * .55 + chew, mx + R * .3, R * .36); ctx.stroke(); }
  // eyes
  const n = e.eyes, blink = c.asleep ? 1 : clamp(1 - Math.abs(((t * .23 + ph) % 1) - .5) * 60) , lid = c.asleep ? 1 : Math.max(.3 - g.fierce * .12, blink), er = R * (n === 1 ? .5 : n === 2 ? .36 : n < 5 ? .27 : .21), spot = [[.28, -.22], [-.28, -.26], [.02, -.66], [.52, -.56], [-.5, -.62], [.3, -.98], [-.18, -1.02]];
  for (let i = n - 1; i >= 0; i--) { const [a, b] = n === 1 ? [.2, -.22] : spot[i], ex = a * R, ey = b * R; if (b < -.9) { ctx.strokeStyle = c.base; ctx.lineWidth = R * .13; ctx.beginPath(); ctx.moveTo(ex * .6, -R * .6); ctx.lineTo(ex, ey - R * .2); ctx.stroke(); } const yy = b < -.9 ? ey - R * .2 : ey; ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(ex, yy, er, 0, TAU); ctx.fill(); const lx = (c.look ? c.look[0] : Math.sin(t * .5 + ph) * .3 + .25) * er * .5, ly = (c.look ? c.look[1] : Math.sin(t * .37 + ph * 2) * .2 + .15) * er * .5; ctx.fillStyle = g.glow > .4 ? hsl(g.hue2, .8, .4) : '#251845'; ctx.beginPath(); ctx.arc(ex + lx, yy + ly, er * .56, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + lx + er * .2, yy + ly - er * .2, er * .17, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(ex, yy, er * 1.06, 0, TAU); ctx.clip(); ctx.fillStyle = c.dark; ctx.fillRect(ex - er * 1.2, yy - er * 1.2, er * 2.4, er * 2.3 * lid + er * .1); ctx.restore(); if (lid > .9) { ctx.strokeStyle = c.deep; ctx.lineWidth = er * .16; ctx.beginPath(); ctx.arc(ex, yy + er * .1, er * .8, .25, Math.PI - .25); ctx.stroke(); } }
  if (!n) { ctx.fillStyle = c.dark; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(R * (.5 - i * .32), -R * .35 - (i === 1 ? R * .1 : 0), R * .06, 0, TAU); ctx.fill(); } }
  if (c.person) hat(ctx, c.person, R, c.i); ctx.restore();
}

function hat(ctx, p, R, i) {
  const col = hsl(p.hue + (i || 0) * 40, .5, p.rank === 'ruler' ? .62 : .46), trim = hsl(p.hue + 160, .5, .7); ctx.fillStyle = col;
  if (p.rank === 'ruler') { ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.moveTo(-R * .75, -R * .7); ctx.lineTo(-R * .85, -R * 1.55); ctx.lineTo(-R * .35, -R * 1.15); ctx.lineTo(0, -R * 1.75); ctx.lineTo(R * .35, -R * 1.15); ctx.lineTo(R * .8, -R * 1.55); ctx.lineTo(R * .7, -R * .7); ctx.fill(); return; }
  ctx.beginPath(); switch (p.hat) {
    case 0: ctx.moveTo(-R * .95, -R * .5); ctx.quadraticCurveTo(-R * .5, -R * 1.7, -R * 1.5, -R * 1.9); ctx.quadraticCurveTo(R * .4, -R * 2.1, R * .9, -R * .55); ctx.fill(); ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(-R * 1.5, -R * 1.88, R * .24, 0, TAU); ctx.fill(); break; // nightcap
    case 1: ctx.ellipse(0, -R * .72, R * 1.35, R * .22, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -R * .85, R * .72, R * .55, 0, Math.PI, TAU); ctx.fill(); break;
    case 2: ctx.moveTo(-R * 1.1, -R * .5); ctx.lineTo(0, -R * 2); ctx.lineTo(R * 1.1, -R * .5); ctx.quadraticCurveTo(0, -R * .75, -R * 1.1, -R * .5); ctx.fill(); break;
    case 3: ctx.rect(-R * .62, -R * 1.55, R * 1.24, R * .85); ctx.fill(); ctx.fillStyle = trim; ctx.fillRect(-R * .62, -R * .95, R * 1.24, R * .2); break;
    case 4: ctx.arc(-R * .05, -R * .25, R * 1.08, Math.PI * .92, TAU * .98); ctx.fill(); ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(0, -R * 1.3, R * .16, 0, TAU); ctx.fill(); break;
    default: ctx.strokeStyle = col; ctx.lineWidth = R * .22; ctx.beginPath(); ctx.arc(0, -R * .1, R * .98, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
}
function robe(ctx, sp, th, len, p, t) {
  const a = sp[5], b = sp[0], sway = Math.sin(t * 2) * .01; ctx.fillStyle = hsl(p.hue, .42, p.rank === 'ruler' ? .4 : .55); ctx.beginPath(); ctx.moveTo(a[0] - a[2] * 1.02, a[1] + .02); ctx.quadraticCurveTo(b[0] - th * 1.2, (a[1] + b[1]) / 2, b[0] - th * 1.32 + sway, b[1] + th * .75); ctx.quadraticCurveTo(b[0] + .03, b[1] + th * 1.02, b[0] + th * 1.45 + sway, b[1] + th * .75); ctx.quadraticCurveTo(b[0] + th * 1.35, (a[1] + b[1]) / 2, a[0] + a[2] * 1.02, a[1] + .02); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = hsl(p.hue + 160, .5, .74); ctx.lineWidth = .02; if (p.stripes) for (const k of [-.55, 0, .55]) { ctx.beginPath(); ctx.moveTo(a[0] + k * th * .8, a[1] + .04); ctx.lineTo(b[0] + k * th * 1.7, b[1] + th * .8); ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(b[0] - th * 1.3, b[1] + th * .55); ctx.quadraticCurveTo(b[0], b[1] + th * .85, b[0] + th * 1.42, b[1] + th * .55); ctx.stroke(); }
}
function tool(ctx, k, x, y, hue) {
  ctx.strokeStyle = '#6b4a35'; ctx.lineWidth = .022; ctx.beginPath();
  if (k === 'spear' || k === 'staff' || k === 'hoe') { ctx.moveTo(x, y + .22); ctx.lineTo(x + .02, y - .42); ctx.stroke(); if (k === 'spear') { ctx.fillStyle = '#cfd3e6'; ctx.beginPath(); ctx.moveTo(x - .025, y - .4); ctx.lineTo(x + .022, y - .55); ctx.lineTo(x + .065, y - .4); ctx.fill(); } if (k === 'hoe') { ctx.strokeStyle = '#8d8fa8'; ctx.beginPath(); ctx.moveTo(x + .02, y - .41); ctx.lineTo(x + .12, y - .38); ctx.stroke(); } if (k === 'staff') { ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.arc(x + .02, y - .45, .042, 0, TAU); ctx.fill(); } }
  else if (k === 'lamp') { ctx.fillStyle = 'rgba(255,216,115,.25)'; ctx.beginPath(); ctx.arc(x + .03, y + .09, .2, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd873'; ctx.fillRect(x, y + .03, .06, .09); }
  else if (k === 'bread') { ctx.fillStyle = '#d99b56'; ctx.beginPath(); ctx.ellipse(x + .05, y, .1, .05, -.2, 0, TAU); ctx.fill(); }
  else if (k === 'book') { ctx.fillStyle = hsl(hue + 180, .4, .5); ctx.fillRect(x - .01, y - .06, .12, .14); ctx.fillStyle = '#fff8ec'; ctx.fillRect(x + .01, y - .045, .08, .11); }
  else if (k === 'case') { ctx.fillStyle = '#7a4d3a'; ctx.fillRect(x - .07, y + .02, .16, .11); }
}
function mote(ctx, g, e, c) {
  const { t, ph, r } = c, R = .2 + g.size * 1.2; ctx.rotate(Math.sin(t * .7 + ph) * .5); if (g.glow > .4) { ctx.fillStyle = hsl(g.hue2, .9, .75, .22); ctx.beginPath(); ctx.arc(0, 0, R * 2.1, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = c.dark; ctx.lineWidth = .025; const n = 5 + Math.round(g.fins * 9); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = Math.sin(t * 5 + i) * .25; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * .9, Math.sin(a) * R * .8); ctx.quadraticCurveTo(Math.cos(a + w * .5) * R * 1.3, Math.sin(a + w * .5) * R * 1.2, Math.cos(a + w) * R * 1.55, Math.sin(a + w) * R * 1.4); ctx.stroke(); }
  if (g.tail > .3) { ctx.beginPath(); ctx.moveTo(-R, 0); for (let i = 1; i < 9; i++) ctx.lineTo(-R - i * .06, Math.sin(t * 7 - i * .8) * .05); ctx.stroke(); }
  ctx.fillStyle = c.base; ctx.globalAlpha *= .9; ctx.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, q = R * (1 + Math.sin(a * 3 + t * 1.4 + ph) * .07); ctx.lineTo(Math.cos(a) * q * 1.1, Math.sin(a) * q * .92); } ctx.fill(); ctx.fillStyle = c.pale; ctx.beginPath(); ctx.ellipse(-R * .2, R * .1, R * .42, R * .34, .4, 0, TAU); ctx.fill(); ctx.fillStyle = c.acc; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc((r.next() - .5) * R * 1.1, (r.next() - .5) * R, R * .1, 0, TAU); ctx.fill(); }
  for (let i = 0; i < Math.min(3, e.eyes); i++) { ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(R * (.4 - i * .5), -R * .2, R * .27, 0, TAU); ctx.fill(); ctx.fillStyle = '#251845'; ctx.beginPath(); ctx.arc(R * (.46 - i * .5), -R * .18, R * .14, 0, TAU); ctx.fill(); }
}

export function portrait(g, size = 96, opts = {}) { // a still for lists; cached by caller
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = c.height = size * d; c.className = 'portrait'; c.style.width = c.style.height = size + 'px'; const x = c.getContext('2d'); x.scale(d, d); const swim = g.land < .4, mote = g.size < .1 && !opts.person, tall = 1 + g.neck * .35 + g.horn * .2 + (opts.person ? .15 : 0) + (express(g).heads > 1 ? .12 : 0);
  x.translate(size * (mote ? .5 : .47), swim || mote ? size * .52 : size * .9); drawCreature(x, g, { s: size * (mote ? .95 : .74 / tall), t: opts.t ?? 2.2, walk: .12, seed: opts.seed ?? 1, person: opts.person, asleep: opts.asleep }); return c;
}
