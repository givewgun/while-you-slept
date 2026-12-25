// The ground: plates, mountains, wind, rain, rivers, provinces. All static per seed.
import { RNG, clamp, lerp, smooth } from '../core/rng.js';
import { goldberg, lonlat } from './sphere.js';

function noise3(rng) {
  const perm = new Uint8Array(512), p = rng.shuffle([...Array(256).keys()]);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const g = Array.from({ length: 256 }, () => rng.range(-1, 1)), s = t => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = s(x - X), v = s(y - Y), w = s(z - Z);
    const h = (a, b, c) => g[perm[perm[perm[(X + a) & 255] + ((Y + b) & 255)] + ((Z + c) & 255)]];
    return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
      lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
  };
}

export const BIOMES = ['deep', 'sea', 'ice', 'tundra', 'taiga', 'grass', 'forest', 'jungle', 'desert', 'savanna', 'swamp', 'peak', 'volcano'];

export function makeGeo(seed, opt = {}) {
  const S = goldberg(20), { n, pos, nb } = S, rng = new RNG('geo' + seed);
  const water = opt.water ?? rng.range(0.56, 0.7), rough = opt.rough ?? 1;
  const noise = noise3(rng), fbm = (x, y, z, o = 5) => { let a = 0, k = 1, t = 0; for (let i = 0; i < o; i++) { a += k * noise(x, y, z); t += k; x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 11; k *= .52; } return a / t; };

  // plates
  const NP = opt.plates ?? rng.int(9, 15), plate = new Int16Array(n).fill(-1), q = [];
  const plates = Array.from({ length: NP }, (_, i) => {
    let c; do c = rng.int(0, n - 1); while (plate[c] >= 0);
    plate[c] = i; q.push(c);
    const a = [rng.gauss(), rng.gauss(), rng.gauss()], l = Math.hypot(...a);
    return { axis: a.map(x => x / l), speed: rng.range(.3, 1), high: rng.next() < .42 };
  });
  while (q.length) {
    const k = Math.floor(rng.next() * q.length), c = q[k]; q[k] = q[q.length - 1]; q.pop();
    for (const m of nb[c]) if (plate[m] < 0) { plate[m] = plate[c]; q.push(m); }
  }
  const vel = i => { const p = plates[plate[i]], a = p.axis, x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; return [(a[1] * z - a[2] * y) * p.speed, (a[2] * x - a[0] * z) * p.speed, (a[0] * y - a[1] * x) * p.speed]; };
  const press = new Float32Array(n);
  for (let i = 0; i < n; i++) for (const m of nb[i]) if (plate[m] !== plate[i]) {
    const a = vel(i), b = vel(m), d = [0, 1, 2].map(k => pos[m * 3 + k] - pos[i * 3 + k]), l = Math.hypot(...d);
    press[i] += ((a[0] - b[0]) * d[0] + (a[1] - b[1]) * d[1] + (a[2] - b[2]) * d[2]) / l / 6;
  }
  const blur = (f, times) => { for (let t = 0; t < times; t++) { const o = f.slice(); for (let i = 0; i < n; i++) { let s = o[i] * 2, k = 2; for (const m of nb[i]) { s += o[m]; k++; } f[i] = s / k; } } return f; };
  const base = blur(Float32Array.from({ length: n }, (_, i) => plates[plate[i]].high ? .3 : -.3), 5), ridge = blur(press.slice(), 1), wide = blur(press.slice(), 5);
  const h = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    h[i] = base[i] + fbm(x * 1.7 + 40, y * 1.7, z * 1.7) * .95 * rough + ridge[i] * .75 + wide[i] * .6 + noise(x * 13, y * 13, z * 13) * .06;
  }
  const sorted = Float32Array.from(h).sort(), sea = sorted[Math.floor(n * water)], hi = sorted[n - 8], lo = sorted[4];
  const elev = new Float32Array(n); // >0 is land once the sea is full; peaks near 1, trenches near -1
  for (let i = 0; i < n; i++) elev[i] = h[i] > sea ? Math.pow(clamp((h[i] - sea) / (hi - sea)), 1.25) + .004 : -clamp((sea - h[i]) / (sea - lo)) - .004;
  // drown one-tile specks so coastlines read clearly
  for (let i = 0; i < n; i++) if (elev[i] > 0 && nb[i].every(m => elev[m] <= 0) && rng.chance(.6)) elev[i] = -.03;
  const land = i => elev[i] > 0;

  // volcanoes: subduction arcs and a few hot spots
  const volc = [];
  for (const i of rng.shuffle([...Array(n).keys()])) if (volc.length < 14 && ridge[i] > .16 && elev[i] > .05 && !volc.some(v => nb[v].includes(i))) volc.push(i);
  for (let k = 0; k < 3; k++) { const i = rng.int(0, n - 1); if (elev[i] < -.02) { elev[i] = .22; volc.push(i); for (const m of nb[i]) if (elev[m] < 0) elev[m] = .03 + rng.next() * .05; } }
  for (const v of volc) elev[v] = Math.max(elev[v], .55);

  // climate
  const temp = new Float32Array(n), moist = new Float32Array(n), tilt = opt.heat ?? 0;
  for (let i = 0; i < n; i++) {
    const { lat } = lonlat(pos, i), a = Math.abs(lat) / 1.5708;
    temp[i] = clamp(1.03 - 1.12 * Math.pow(a, 1.45) - Math.max(0, elev[i]) * .5 + noise(pos[i * 3] * 3 + 9, pos[i * 3 + 1] * 3, pos[i * 3 + 2] * 3) * .09 + tilt, -.2, 1.15);
  }
  // wind carries water inland; mountains wring it out
  let wet = Float32Array.from({ length: n }, (_, i) => land(i) ? 0 : 1);
  for (let step = 0; step < 26; step++) {
    const o = wet.slice();
    for (let i = 0; i < n; i++) if (land(i)) {
      const lat = Math.asin(pos[i * 3 + 1]), dir = Math.abs(lat) < .5 || Math.abs(lat) > 1.05 ? -1 : 1; // trades, westerlies
      const ex = -pos[i * 3 + 2] * dir, ez = pos[i * 3] * dir;
      let s = 0, k = 0;
      for (const m of nb[i]) {
        const up = -((pos[m * 3] - pos[i * 3]) * ex + (pos[m * 3 + 2] - pos[i * 3 + 2]) * ez) * 14, g = Math.max(.12, up);
        const climb = Math.max(0, elev[i] - elev[m]);
        s += o[m] * g * (1 - clamp(climb * 2.6, 0, .8)); k += g;
      }
      wet[i] = s / k * .982;
    }
  }
  for (let i = 0; i < n; i++) {
    const lat = Math.abs(Math.asin(pos[i * 3 + 1])), band = .86 + .36 * Math.cos(lat * 5.6) * (lat < 1.2 ? 1 : .4);
    moist[i] = land(i) ? clamp(wet[i] * band + noise(pos[i * 3] * 4, pos[i * 3 + 1] * 4 + 5, pos[i * 3 + 2] * 4) * .16 + .05 + (opt.wet ?? 0)) : 1;
  }

  // rivers by priority flood
  const down = new Int32Array(n).fill(-1), lvl = new Float32Array(n).fill(9), order = [], heap = [];
  const push = (i, l) => { heap.push([l, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c; } } return r; };
  for (let i = 0; i < n; i++) if (!land(i)) { lvl[i] = 0; if (nb[i].some(land)) push(i, 0); }
  while (heap.length) { const [l, i] = pop(); if (land(i)) order.push(i); for (const m of nb[i]) if (land(m) && lvl[m] === 9) { lvl[m] = Math.max(l, elev[m]) + 1e-5; down[m] = i; push(m, lvl[m]); } }
  const flow = new Float32Array(n);
  for (let k = order.length - 1; k >= 0; k--) { const i = order[k]; flow[i] += Math.max(0, moist[i] - .22); if (down[i] >= 0) flow[down[i]] += flow[i]; }

  // provinces: small on land, broad at sea
  const prov = new Int16Array(n).fill(-1), provs = [];
  const grow = (test, size) => {
    const cells = rng.shuffle([...Array(n).keys()].filter(test)), open = new Set(cells), seeds = [];
    const want = Math.max(1, Math.round(cells.length / size));
    for (const c of cells) if (seeds.length < want && !seeds.some(s => (pos[s * 3] - pos[c * 3]) ** 2 + (pos[s * 3 + 1] - pos[c * 3 + 1]) ** 2 + (pos[s * 3 + 2] - pos[c * 3 + 2]) ** 2 < size * .0021)) seeds.push(c);
    const Q = seeds.map(c => { const id = provs.length; provs.push({ id, cells: [c] }); prov[c] = id; open.delete(c); return c; });
    while (open.size) {
      if (!Q.length) { const c = open.values().next().value, id = provs.length; provs.push({ id, cells: [c] }); prov[c] = id; open.delete(c); Q.push(c); }
      const c = Q.shift();
      for (const m of nb[c]) if (open.has(m)) { if (rng.chance(.25)) { Q.push(c); continue; } prov[m] = prov[c]; provs[prov[c]].cells.push(m); open.delete(m); Q.push(m); }
    }
  };
  grow(land, 10); const landCount = provs.length; grow(i => !land(i), 32);
  for (const p of provs) {
    p.land = p.id < landCount;
    const c = [0, 0, 0]; p.nb = new Set(); p.coast = false;
    for (const i of p.cells) { for (let k = 0; k < 3; k++) c[k] += pos[i * 3 + k]; for (const m of nb[i]) if (prov[m] !== p.id) { p.nb.add(prov[m]); if (land(m) !== p.land) p.coast = true; } }
    p.nb = [...p.nb];
    const l = Math.hypot(...c); p.pos = c.map(x => x / l);
    p.at = p.cells.reduce((b, i) => { const d = pos[i * 3] * p.pos[0] + pos[i * 3 + 1] * p.pos[1] + pos[i * 3 + 2] * p.pos[2]; return d > b[0] ? [d, i] : b; }, [-1, 0])[1];
    const mean = f => p.cells.reduce((s, i) => s + f[i], 0) / p.cells.length;
    p.temp = mean(temp); p.moist = mean(moist); p.elev = mean(elev); p.flow = p.land ? Math.max(...p.cells.map(i => flow[i])) : 0;
    p.volc = p.cells.find(i => volc.includes(i)) ?? -1; p.size = p.cells.length;
  }
  // islands reach each other over water: sea neighbours of a land province
  for (const p of provs) if (p.land) {
    const over = new Set();
    for (const s of p.nb) if (s >= landCount) for (const q2 of provs[s].nb) if (q2 < landCount && q2 !== p.id && !p.nb.includes(q2)) over.add(q2);
    p.over = [...over]; p.lnb = p.nb.filter(x => x < landCount); p.seas = p.nb.filter(x => x >= landCount);
  }
  const seen = new Set(); let isle = 0;
  for (const p of provs) if (p.land && !seen.has(p.id)) { const st = [p.id]; seen.add(p.id); while (st.length) { const a = provs[st.pop()]; a.isle = isle; for (const m of a.lnb) if (!seen.has(m)) { seen.add(m); st.push(m); } } isle++; }
  return { n, sphere: S, elev, temp, moist, flow, down, volc, prov, provs, landCount, isles: isle, plate };
}

export function biomeOf(e, t, m, volcano) {
  if (volcano) return 12;
  if (e <= 0) return t < .06 ? 2 : e < -.22 ? 0 : 1;
  if (e > .62) return 11;
  if (t < .1) return 2;
  if (t < .24) return 3;
  if (t < .42) return m > .32 ? 4 : 3;
  if (m < .2) return t > .5 ? 8 : 5;
  if (t > .74) return m > .62 ? 7 : m > .34 ? 9 : 8;
  if (m > .8 && e < .1) return 10;
  return m > .46 ? 6 : 5;
}

export const biomeWord = ['deep water', 'sea', 'ice', 'tundra', 'dark pines', 'grassland', 'forest', 'jungle', 'desert', 'savanna', 'marsh', 'high mountains', 'volcano'];
