// Every world gets its own weather of colour: leaf, sea, sand and air, from the seed.
import { fork, clamp } from '../core/rng.js';
export function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360 / 30; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; }
export const css = (c, a = 1) => `rgba(${c.map(x => Math.round(clamp(x) * 255)).join()},${a})`;
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export function palette(sim) {
  const r = fork('pal', sim.w.seed), F = sim.flora(), H = F.hue, sh = r.pick([198, 205, 186, 215, 172, 228, 255, 194]), sandH = r.pick([36, 28, 44, 20, 350, 48]), airs = [196, 212, 178, 268, 322, 232, 28, 345].filter(h => Math.abs(((h - H + 540) % 360) - 180) > 38), airH = r.pick(airs);
  const g = (dh, s, l) => hsl2rgb(H + dh, s, l), sand = hsl2rgb(sandH, .5, .7), ice = [.9, .93, .985], rock = hsl2rgb(sandH - 20, .16, .46);
  return { hue: H, seaHue: sh, airHue: airH, sea: hsl2rgb(sh, .52, .5), deep: hsl2rgb(sh + 16, .56, .27), reef: hsl2rgb(H, .55, .6), ice, rock, sand, peak: hsl2rgb(sandH - 40, .1, .6), field: hsl2rgb(46, .58, .66), field2: hsl2rgb(H + (46 - H) * .4, .45, .62), leaf: g(10, .46, .36), air: hsl2rgb(airH, .62, .66), treeKind: r.pick(['puff', 'puff', 'cone', 'spire', 'dome']),
    bio: [null, null, ice, mix(hsl2rgb(sandH + 20, .14, .66), g(0, .3, .6), .3), g(24, .3, .4), g(-8, .44, .58), g(6, .44, .45), g(14, .52, .36), sand, mix(sand, g(-14, .5, .6), .5), g(34, .3, .38), hsl2rgb(sandH - 40, .1, .62), [.24, .13, .19]] };
}
