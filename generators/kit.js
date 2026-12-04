// utilidades comunes de los generadores de plantillas
const PI = Math.PI, cos = Math.cos, sin = Math.sin, hyp = Math.hypot;
const r2 = v => Math.round(v * 100) / 100; let _n = 0; const uid = () => 'k' + (_n++).toString(36);
const HW = 31.75, HH = 44.45, P = 'paper', B = 'ink1';
const dist = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
const base = o => Object.assign({ id: uid(), stroke: null, fill: P, sw: 0.2, cap: 'round', join: 'round' }, o);
const pt = p => p[2] ? [r2(p[0]), r2(p[1]), 1] : [r2(p[0]), r2(p[1])];
const poly = (pts, o) => base(Object.assign({ t: 'path', pts: pts.map(pt), closed: true, smooth: false, round: 0 }, o));
const line = (pts, sw, ink = P, o) => base(Object.assign({ t: 'path', pts: pts.map(pt), closed: false, smooth: false, round: 0, stroke: ink, fill: null, sw }, o));
const circ = (cx, cy, r, o) => base(Object.assign({ t: 'ell', cx: r2(cx), cy: r2(cy), rx: r2(r), ry: r2(r) }, o));
const ring = (cx, cy, r, sw, o) => circ(cx, cy, r, Object.assign({ fill: null, stroke: P, sw }, o));
const rect = (inset, o) => base(Object.assign({ t: 'rect', x: r2(-HW + inset), y: r2(-HH + inset), w: r2(63.5 - 2 * inset), h: r2(88.9 - 2 * inset), r: 0, fill: null, stroke: P }, o));
const arcPts = (cx, cy, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * cos(a), cy + r * sin(a)]; });
const star = (cx, cy, R, r, n, rot = 0, o) => poly(Array.from({ length: 2 * n }, (_, i) => { const a = rot + i * PI / n, q = i % 2 ? r : R; return [cx + q * sin(a), cy - q * cos(a)]; }), o);
function ribbon(C, W, style) { const n = C.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = hyp(tx, ty) || 1; tx /= l; ty /= l; const h = W[i] / 2; L.push([C[i][0] - ty * h, C[i][1] + tx * h]); R.push([C[i][0] + ty * h, C[i][1] - tx * h]); }
  if (W[0] > 0.05) { L[0][2] = 1; R[0][2] = 1; } if (W[n - 1] > 0.05) { L[n - 1][2] = 1; R[n - 1][2] = 1; }
  const out = []; for (const p of L.concat(R.reverse())) { const q = out[out.length - 1]; if (q && dist(p, q) < 0.04) { q[2] = 1; continue; } out.push(pt(p)); }
  if (out.length > 2 && dist(out[0], out[out.length - 1]) < 0.04) { out.pop(); out[0][2] = 1; }
  return base(Object.assign({ t: 'path', pts: out, closed: true, smooth: true, round: 0 }, style)); }
const PAT0 = { on: false, mode: 'grid', dx: 6, dy: 6, off: 50, jit: 60, seed: 1, rot: 'none', rotAmt: 180, scl: 0, skip: 0, area: 'bleed', clip: true, ox: 0, oy: 0 };
const layer = (name, card, radial, shapes, extra) => Object.assign({ id: uid(), name, visible: true, locked: false, sym: { card, radial: Object.assign({ on: !!radial, n: 8, mirror: true, cx: 0, cy: 0 }, radial || {}) }, pat: Object.assign({}, PAT0), mask: { area: null, inv: false }, shapes }, extra || {});
const mkdoc = (ink, layers) => ({ v: 1, sample: true, card: { preset: 'poker', w: 63.5, h: 88.9, r: 3.18, bleed: 3, safe: 3 }, bg: 'paper',
  swatches: [{ id: 'paper', name: 'Papel', hex: '#ffffff', cmyk: [0, 0, 0, 0], auto: false }, Object.assign({ id: 'ink1', auto: false }, ink), { id: 'ink2', name: 'Rojo', hex: '#c0272d', cmyk: [0, 95, 85, 12], auto: false }], layers });
const segDist = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? Math.min(1, Math.max(0, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)) : 0; return hyp(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); };
const save = (file, doc) => { require('fs').writeFileSync(file, JSON.stringify(doc)); const n = doc.layers.reduce((a, L) => a + L.shapes.length, 0); console.log(file, 'capas', doc.layers.length, 'formas', n, 'bytes', JSON.stringify(doc).length); };
module.exports = { PI, cos, sin, hyp, r2, uid, HW, HH, P, B, dist, base, poly, line, circ, ring, rect, arcPts, star, ribbon, layer, mkdoc, segDist, save };
