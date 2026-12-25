// A Goldberg polyhedron: 10f²+2 tiles, hexagons apart from twelve pentagons.
const cache = new Map();

export function goldberg(f = 20) {
  if (cache.has(f)) return cache.get(f);
  const P = (1 + Math.sqrt(5)) / 2;
  const V = [[-1, P, 0], [1, P, 0], [-1, -P, 0], [1, -P, 0], [0, -1, P], [0, 1, P], [0, -1, -P], [0, 1, -P], [P, 0, -1], [P, 0, 1], [-P, 0, -1], [-P, 0, 1]];
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const verts = [], key = new Map(), tris = [];
  const add = v => {
    const n = norm(v), k = n.map(x => Math.round(x * 1e5)).join();
    let i = key.get(k);
    if (i === undefined) { i = verts.length; verts.push(n); key.set(k, i); }
    return i;
  };
  for (const [a, b, c] of F) {
    const A = V[a], B = V[b], C = V[c], row = [];
    for (let i = 0; i <= f; i++) {
      row[i] = [];
      for (let j = 0; j <= f - i; j++) {
        const u = i / f, v = j / f, w = 1 - u - v;
        row[i][j] = add([A[0] * w + B[0] * u + C[0] * v, A[1] * w + B[1] * u + C[1] * v, A[2] * w + B[2] * u + C[2] * v]);
      }
    }
    for (let i = 0; i < f; i++) for (let j = 0; j < f - i; j++) {
      tris.push([row[i][j], row[i + 1][j], row[i][j + 1]]);
      if (j < f - i - 1) tris.push([row[i + 1][j], row[i + 1][j + 1], row[i][j + 1]]);
    }
  }
  const n = verts.length, pos = new Float32Array(n * 3), of = Array.from({ length: n }, () => []);
  verts.forEach((v, i) => pos.set(v, i * 3));
  const cen = tris.map((t, ti) => {
    t.forEach(v => of[v].push(ti));
    return norm([0, 1, 2].map(k => verts[t[0]][k] + verts[t[1]][k] + verts[t[2]][k]));
  });
  const nb = [], corners = [];
  for (let i = 0; i < n; i++) {
    const p = verts[i], up = Math.abs(p[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const e1 = norm(cross(up, p)), e2 = cross(p, e1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const ring = of[i].map(t => ({ t, a: Math.atan2(dot(cen[t], e2), dot(cen[t], e1)) })).sort((x, y) => x.a - y.a).map(x => x.t);
    corners.push(ring.map(t => cen[t]));
    // nb[i][k] is the tile across the edge from corner k to corner k+1
    nb.push(ring.map((t, k) => { const t2 = ring[(k + 1) % ring.length]; return tris[t].find(v => v !== i && tris[t2].includes(v)); }));
  }
  const out = { f, n, pos, nb, corners };
  cache.set(f, out);
  return out;
}

export const lonlat = (pos, i) => ({ lat: Math.asin(pos[i * 3 + 1]), lon: Math.atan2(pos[i * 3 + 2], pos[i * 3]) });
