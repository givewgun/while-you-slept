// Seeded randomness. One integer of state, so a saved world resumes exactly.
export function hashStr(s) {
  let h = 2166136261;
  s = String(s);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}

export class RNG {
  constructor(seed) { this.s = typeof seed === 'number' ? seed >>> 0 : hashStr(seed); }
  next() {
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  gauss(m = 0, sd = 1) {
    const u = 1 - this.next(), v = this.next();
    return m + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v);
  }
  // items, weight function -> item (undefined if every weight is zero)
  weighted(arr, fn) {
    let tot = 0;
    const ws = arr.map((a, i) => { const x = Math.max(0, fn(a, i) || 0); tot += x; return x; });
    if (!tot) return undefined;
    let r = this.next() * tot;
    for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r <= 0 && ws[i] > 0) return arr[i]; }
    return arr[ws.findLastIndex(x => x > 0)];
  }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  sample(arr, n) { return this.shuffle(arr).slice(0, n); }
}

// Deterministic side-stream: visuals use this so drawing never disturbs the simulation.
export const fork = (...parts) => new RNG(hashStr(parts.join('|')));

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bell = (x, m, w) => Math.exp(-((x - m) * (x - m)) / (2 * w * w));
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const an = s => (/^[aeiouâêîôûäëïöüáéíóúàèìòù]/i.test(s) && !/^(uni|one|eu)/i.test(s) ? 'an ' : 'a ') + s;
export const pl = s => /(s|x|z|ch|sh)$/i.test(s) ? s + 'es' : /[^aeiou]y$/i.test(s) ? s.slice(0, -1) + 'ies' : s + 's';
export const list = (a) => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const num = n => n <= 12 && n >= 0 && Number.isInteger(n) ? NUM[n] : Math.round(n).toLocaleString('en-US');
export const ord = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
export const people = k => { // population is stored in thousands
  const n = k * 1000;
  if (n >= 1e9) return (n / 1e9).toFixed(1) + ' billion';
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + ' million';
  if (n >= 1e4) return Math.round(n / 1000) + ',000';
  return Math.max(1, Math.round(n / 100) * 100).toLocaleString('en-US');
};
