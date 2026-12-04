import { clamp, f, fx, r3, uid } from './util.js';
import { ap } from './matrix.js';
import { doc, geomCache, view } from './state.js';
import { bbOf, invsOf } from './symmetry.js';

/* ---------- geometria de formas -> comandos M L C Z ---------- */
export function pathCmds(P, closed, smooth, round, tn = 1) {
  const n = P.length, out = []; if (n < 2) return out;
  if (smooth && n > 2) {
    const g = i => closed ? P[(i % n + n) % n] : P[clamp(i, 0, n - 1)];
    out.push(['M', P[0][0], P[0][1]]);
    for (let i = 0, m = closed ? n : n - 1; i < m; i++) { let a = g(i-1), e = g(i+2); const b = g(i), c = g(i+1); if (b[2]) a = b; if (c[2]) e = c;
      const o1 = b.length > 4 && !b[2] ? [b[3], b[4]] : [(c[0]-a[0])*tn/6, (c[1]-a[1])*tn/6], o2 = c.length > 4 && !c[2] ? [c[3], c[4]] : [(e[0]-b[0])*tn/6, (e[1]-b[1])*tn/6];   // tirador manual del nodo [x, y, esquina, hx, hy] o tangente automática
      out.push(['C', b[0]+o1[0], b[1]+o1[1], c[0]-o2[0], c[1]-o2[1], c[0], c[1]]); }
    if (closed) out.push(['Z']); return out;
  }
  if (round > 0 && n > 2) {
    const corner = i => { const p = P[i], a = P[(i-1+n) % n], b = P[(i+1) % n];
      const v1 = [a[0]-p[0], a[1]-p[1]], v2 = [b[0]-p[0], b[1]-p[1]], l1 = Math.hypot(v1[0], v1[1]), l2 = Math.hypot(v2[0], v2[1]);
      if (l1 < 1e-6 || l2 < 1e-6) return null;
      const u1 = [v1[0]/l1, v1[1]/l1], u2 = [v2[0]/l2, v2[1]/l2], th = Math.acos(clamp(u1[0]*u2[0]+u1[1]*u2[1], -1, 1));
      if (th < 0.02 || th > Math.PI - 0.02) return null;
      const t = Math.tan(th/2), d = Math.min(round/t, l1/2, l2/2), hh = (4/3) * Math.tan((Math.PI - th)/4) * d * t;
      const t1 = [p[0]+u1[0]*d, p[1]+u1[1]*d], t2 = [p[0]+u2[0]*d, p[1]+u2[1]*d];
      return { t1, t2, c1: [t1[0]-u1[0]*hh, t1[1]-u1[1]*hh], c2: [t2[0]-u2[0]*hh, t2[1]-u2[1]*hh] }; };
    const emit = i => { const c = corner(i); if (!c) { out.push(['L', P[i][0], P[i][1]]); return; }
      out.push(['L', c.t1[0], c.t1[1]], ['C', c.c1[0], c.c1[1], c.c2[0], c.c2[1], c.t2[0], c.t2[1]]); };
    if (closed) { const c0 = corner(0), s = c0 ? c0.t2 : P[0]; out.push(['M', s[0], s[1]]); for (let i = 1; i < n; i++) emit(i); emit(0); out.push(['Z']); }
    else { out.push(['M', P[0][0], P[0][1]]); for (let i = 1; i < n - 1; i++) emit(i); out.push(['L', P[n-1][0], P[n-1][1]]); }
    return out;
  }
  out.push(['M', P[0][0], P[0][1]]); for (let i = 1; i < n; i++) out.push(['L', P[i][0], P[i][1]]); if (closed) out.push(['Z']);
  return out;
}
export function rectCmds(x, y, w, h, r) {
  r = Math.min(r || 0, w/2, h/2); const X = x + w, Y = y + h;
  if (r <= 1e-6) return [['M', x, y], ['L', X, y], ['L', X, Y], ['L', x, Y], ['Z']];
  const k = r * 0.5522847;
  return [['M', x+r, y], ['L', X-r, y], ['C', X-r+k, y, X, y+r-k, X, y+r], ['L', X, Y-r], ['C', X, Y-r+k, X-r+k, Y, X-r, Y], ['L', x+r, Y], ['C', x+r-k, Y, x, Y-r+k, x, Y-r], ['L', x, y+r], ['C', x, y+r-k, x+r-k, y, x+r, y], ['Z']];
}
export function ellCmds(cx, cy, rx, ry) { const kx = rx * 0.5522847, ky = ry * 0.5522847;
  return [['M', cx+rx, cy], ['C', cx+rx, cy+ky, cx+kx, cy+ry, cx, cy+ry], ['C', cx-kx, cy+ry, cx-rx, cy+ky, cx-rx, cy], ['C', cx-rx, cy-ky, cx-kx, cy-ry, cx, cy-ry], ['C', cx+kx, cy-ry, cx+rx, cy-ky, cx+rx, cy], ['Z']]; }
export function polyPts(s) { const n = clamp(Math.round(s.n) || 3, 3, 60), m = s.star ? 2*n : n, pts = [];
  for (let i = 0; i < m; i++) { const a = s.rot + i * 2 * Math.PI / m, r = (s.star && i % 2) ? s.r * s.inner / 100 : s.r; pts.push([s.cx + r*Math.sin(a), s.cy - r*Math.cos(a)]); }
  return pts; }
export function clipLine(o, d, x0, y0, x1, y1) { let t0 = -1e9, t1 = 1e9;
  const chk = (p, q) => { if (Math.abs(p) < 1e-12) return q >= 0; const t = q/p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } return true; };
  if (chk(-d[0], o[0]-x0) && chk(d[0], x1-o[0]) && chk(-d[1], o[1]-y0) && chk(d[1], y1-o[1]) && t1 - t0 > 1e-6) return [[o[0]+d[0]*t0, o[1]+d[1]*t0], [o[0]+d[0]*t1, o[1]+d[1]*t1]];
  return null; }
export function latSegs(s) { const out = [], cx = s.x + s.w/2, cy = s.y + s.h/2, gap = Math.max(0.3, s.gap || 1);
  const fam = deg => { const a = deg * Math.PI / 180, d = [Math.cos(a), Math.sin(a)], nr = [-d[1], d[0]], K = Math.ceil(Math.hypot(s.w, s.h) / 2 / gap);
    for (let k = -K; k <= K; k++) { const seg = clipLine([cx + nr[0]*k*gap, cy + nr[1]*k*gap], d, s.x, s.y, s.x+s.w, s.y+s.h); if (seg) out.push(seg); } };
  fam(s.ang); if (s.cross) fam(Math.abs(Math.sin(2 * s.ang * Math.PI / 180)) < 1e-6 ? s.ang + 90 : -s.ang);
  return out; }
export const dCache = new Map();
export function parseD(d) { let c = dCache.get(d); if (c) return c; c = []; const re = /([MLCZ])([^MLCZ]*)/g; let m;
  while ((m = re.exec(d))) { const v = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [];
    if (m[1] === 'Z') c.push(['Z']); else if (m[1] === 'C') for (let i = 0; i + 5 < v.length; i += 6) c.push(['C', v[i], v[i+1], v[i+2], v[i+3], v[i+4], v[i+5]]); else for (let i = 0; i + 1 < v.length; i += 2) c.push([m[1], v[i], v[i+1]]); }
  dCache.set(d, c); return c; }
export function glyphM(s) { const c = Math.cos(s.rot || 0), sn = Math.sin(s.rot || 0), k = s.r, fl = s.flip ? -1 : 1; return [c*k*fl, sn*k*fl, -sn*k, c*k, s.cx, s.cy]; }
export function cmdsToGlyph(cmds, st) { const bb = bbOf(flat(cmds)), cx = r3((bb[0]+bb[2])/2), cy = r3((bb[1]+bb[3])/2), r = r3(Math.max((bb[2]-bb[0])/2, (bb[3]-bb[1])/2, 0.01));
  const d = cmds.map(c => c[0] === 'Z' ? 'Z' : c[0] + c.slice(1).map((v, i) => fx((v - (i % 2 ? cy : cx)) / r, 1e5)).join(' ')).join('');
  return { id: uid(), t: 'glyph', d, cx, cy, r, rot: 0, flip: false, stroke: st.stroke, fill: st.fill, sw: st.sw, cap: st.cap, join: st.join }; }
export function shapeCmds(s) {
  switch (s.t) {
    case 'path': return pathCmds(s.pts, s.closed, s.smooth, s.round || 0, s.tn == null ? 1 : s.tn);
    case 'rect': return rectCmds(s.x, s.y, s.w, s.h, s.r);
    case 'ell': return ellCmds(s.cx, s.cy, s.rx, s.ry);
    case 'poly': return pathCmds(polyPts(s), true, false, s.round || 0);
    case 'glyph': return tCmds(parseD(s.d), glyphM(s));
    case 'lat': { const o = []; for (const [a, b] of latSegs(s)) o.push(['M', a[0], a[1]], ['L', b[0], b[1]]); return o; }
  }
  return [];
}
export const dOf = cmds => cmds.map(c => c[0] === 'Z' ? 'Z' : c[0] + c.slice(1).map(f).join(' ')).join('');
export const tCmds = (cmds, m) => cmds.map(c => { if (c[0] === 'Z') return c; const o = [c[0]]; for (let i = 1; i < c.length; i += 2) { const p = ap(m, [c[i], c[i+1]]); o.push(p[0], p[1]); } return o; });
export function flat(cmds) { const subs = []; let cur = null, start = null, last = null;
  for (const c of cmds) {
    if (c[0] === 'M') { cur = [[c[1], c[2]]]; subs.push(cur); start = last = [c[1], c[2]]; }
    else if (c[0] === 'L') cur.push(last = [c[1], c[2]]);
    else if (c[0] === 'C') { const p = last; for (let i = 1; i <= 10; i++) { const t = i/10, u = 1 - t; cur.push([u*u*u*p[0]+3*u*u*t*c[1]+3*u*t*t*c[3]+t*t*t*c[5], u*u*u*p[1]+3*u*u*t*c[2]+3*u*t*t*c[4]+t*t*t*c[6]]); } last = [c[5], c[6]]; }
    else if (c[0] === 'Z') { cur.push(start); last = start; } }
  return subs; }
export function geom(s) { let g = geomCache.get(s.id); if (g) return g; const subs = flat(shapeCmds(s)); let bb = [1e9, 1e9, -1e9, -1e9];
  for (const sub of subs) for (const p of sub) { if (p[0] < bb[0]) bb[0] = p[0]; if (p[1] < bb[1]) bb[1] = p[1]; if (p[0] > bb[2]) bb[2] = p[0]; if (p[1] > bb[3]) bb[3] = p[1]; }
  g = { subs, bb }; geomCache.set(s.id, g); return g; }
export function segDist(p, a, b) { const vx = b[0]-a[0], vy = b[1]-a[1], l = vx*vx + vy*vy; const t = l ? clamp(((p[0]-a[0])*vx + (p[1]-a[1])*vy) / l, 0, 1) : 0; return Math.hypot(p[0]-a[0]-t*vx, p[1]-a[1]-t*vy); }
export function hitShape(s, p, tol) { const g = geom(s), t = tol + (s.stroke ? s.sw/2 : 0);
  if (p[0] < g.bb[0]-t || p[0] > g.bb[2]+t || p[1] < g.bb[1]-t || p[1] > g.bb[3]+t) return false;
  for (const sub of g.subs) for (let i = 1; i < sub.length; i++) if (segDist(p, sub[i-1], sub[i]) <= t) return true;
  if (s.fill && s.t !== 'lat') { let inside = false;
    for (const sub of g.subs) for (let i = 0, j = sub.length - 1; i < sub.length; j = i++) { const a = sub[i], b = sub[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0]-a[0]) * (p[1]-a[1]) / (b[1]-a[1]) + a[0]) inside = !inside; }
    if (inside) return true; }
  return false; }
export function pick(p, o = {}) { const tol = 5 / view.k;
  for (let li = doc.layers.length - 1; li >= 0; li--) { const L = doc.layers[li]; if (!L.visible || (L.locked && !o.any) || L === o.skip) continue; const invs = invsOf(L);
    for (let si = L.shapes.length - 1; si >= 0; si--) { if (L.shapes[si] === o.not) continue; for (const im of invs) if (hitShape(L.shapes[si], ap(im, p), tol)) return { L, s: L.shapes[si], im }; } }
  return null; }
