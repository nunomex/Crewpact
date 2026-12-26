/*
 * data/coast.json — o contorno da terra para o mapa do cartão do ano (data/yearCard.js · yearMap).
 * Fonte: Natural Earth 1:50m (domínio público), no formato do pacote world-atlas 2.0.2 (land-50m.json):
 *   https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-50m.json
 * Fica mais fino na Europa e à volta (0,1°) e mais grosso no resto (0,55°); sem a Antártida nem as ilhas minúsculas.
 * Saída: [[lon,lat,lon,lat,…], …]. Executar:  node scripts/build-coast.js <caminho do land-50m.json>
 */
const fs = require('fs'), path = require('path');
const src = process.argv[2];
if (!src) { console.error('falta o caminho do land-50m.json'); process.exit(1); }
const t = JSON.parse(fs.readFileSync(src, 'utf8')), { scale: s, translate: o } = t.transform;
const arcs = t.arcs.map((a) => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * s[0] + o[0], y * s[1] + o[1]]; }); });
const ring = (r) => r.flatMap((i, k) => { const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; return k ? a.slice(1) : a; });
// Um contorno que passa o meridiano 180 continua para lá dele (senão riscava o mapa de um lado ao outro).
const unwrap = (P) => { let off = 0; return P.map(([x, y], i) => { if (i) { const d = x - P[i - 1][0]; if (d > 180) off -= 360; else if (d < -180) off += 360; } return [x + off, y]; }); };
const near = ([x, y]) => x > -32 && x < 48 && y > 14 && y < 72;
const tol = (p) => (near(p) ? 0.1 : 0.55);
const simplify = (P) => {   // Douglas–Peucker, com a tolerância de cada ponto
  const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
  const todo = [[0, P.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), [ax, ay] = P[a], [bx, by] = P[b], L = Math.hypot(bx - ax, by - ay);
    let m = 0, k = 0;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = P[i], d = (L < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L) / tol(P[i]);
      if (d > m) { m = d; k = i; }
    }
    if (m > 1) { keep[k] = 1; todo.push([a, k], [k, b]); }
  }
  return P.filter((_, i) => keep[i]);
};
const area = (P) => Math.abs(P.reduce((n, p, i) => { const q = P[(i + 1) % P.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const out = [];
for (const g of t.objects.land.geometries) for (const poly of (g.type === 'Polygon' ? [g.arcs] : g.arcs)) {
  const raw = unwrap(ring(poly[0]));
  if (Math.max(...raw.map((q) => q[1])) < -60) continue;
  const mid = raw.reduce((n, q) => n + q[0], 0) / raw.length, fix = mid > 180 ? -360 : mid < -180 ? 360 : 0, P = raw.map(([x, y]) => [x + fix, y]);
  if (area(P) < (P.some(near) ? 0.03 : 0.8)) continue;
  const h = P.length >> 1, q = [...simplify(P.slice(0, h + 1)).slice(0, -1), ...simplify(P.slice(h)).slice(0, -1)];
  if (q.length >= 3) out.push(q.flatMap((z) => { const f = near(z) ? 2 : 1; return [+z[0].toFixed(f), +z[1].toFixed(f)]; }));
}
const file = path.resolve(__dirname, '../data/coast.json');
fs.writeFileSync(file, `${JSON.stringify(out)}\n`);
console.log(`${out.length} contornos · ${out.reduce((n, p) => n + p.length / 2, 0)} pontos · ${Math.round(fs.statSync(file).size / 1024)} KB`);
