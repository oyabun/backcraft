import { clamp, dist, r3 } from './util.js';
import { flipX, flipY, I, inv, mul, rot } from './matrix.js';
import { doc, planCache } from './state.js';
import { MAXC } from './document.js';
import { flat, geom, rectCmds } from './geometry.js';

/* ---------- simetria ---------- */
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash = (i, j, s) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul((s | 0) + 1, 83492791)) | 0;
export function inPoly(subs, p) { let inside = false;
  for (const sub of subs) for (let i = 0, j = sub.length - 1; i < sub.length; j = i++) { const a = sub[i], b = sub[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0]-a[0]) * (p[1]-a[1]) / (b[1]-a[1]) + a[0]) inside = !inside; }
  return inside; }
export function bbOf(subs) { const bb = [1e9, 1e9, -1e9, -1e9];
  for (const sub of subs) for (const p of sub) { if (p[0] < bb[0]) bb[0] = p[0]; if (p[1] < bb[1]) bb[1] = p[1]; if (p[0] > bb[2]) bb[2] = p[0]; if (p[1] > bb[3]) bb[3] = p[1]; }
  return bb; }
export function areaCmds(L) { const a = L.pat.area, { w, h, r, bleed: b, safe } = doc.card;
  if (a && a.cmds) return a.cmds;
  if (a === 'safe') return rectCmds(-w/2 + safe, -h/2 + safe, w - 2*safe, h - 2*safe, Math.max(0, r - safe));
  return rectCmds(-w/2 - b, -h/2 - b, w + 2*b, h + 2*b, 0); }
export const BIG = [['M', -999, -999], ['L', 999, -999], ['L', 999, 999], ['L', -999, 999], ['Z']];
export function maskCmds(L) { const a = L.mask && L.mask.area, { w, h, r, safe } = doc.card; if (!a) return null; if (a.cmds) return a.cmds;
  return rectCmds(-w/2 + safe, -h/2 + safe, w - 2*safe, h - 2*safe, Math.max(0, r - safe)); }
export function areaCenter(L) { const bb = bbOf(flat(areaCmds(L))); return [r3((bb[0]+bb[2])/2), r3((bb[1]+bb[3])/2)]; }
export function layerBB(L) { let bb = null; for (const s of L.shapes) { const g = geom(s).bb; if (g[0] > g[2]) continue; bb = bb ? [Math.min(bb[0], g[0]), Math.min(bb[1], g[1]), Math.max(bb[2], g[2]), Math.max(bb[3], g[3])] : g.slice(); } return bb; }
/* puntos al azar con distancia minima r (Bridson), siempre con el origen como primer punto */
export function poisson(ok, bb, O, r, seed, limit) {
  const rnd = rng(hash(7, 13, seed)), cs = r / Math.SQRT2, gw = Math.ceil((bb[2]-bb[0]) / cs) + 1, gh = Math.ceil((bb[3]-bb[1]) / cs) + 1, grid = new Int32Array(gw * gh).fill(-1), pts = [], active = [];
  const cell = p => Math.floor((p[1]-bb[1]) / cs) * gw + Math.floor((p[0]-bb[0]) / cs);
  const add = p => { grid[cell(p)] = pts.length; pts.push(p); active.push(p); };
  const inBB = p => p[0] >= bb[0] && p[0] < bb[2] && p[1] >= bb[1] && p[1] < bb[3];
  const far = p => { const gx = Math.floor((p[0]-bb[0]) / cs), gy = Math.floor((p[1]-bb[1]) / cs);
    for (let y = Math.max(0, gy-2); y <= Math.min(gh-1, gy+2); y++) for (let x = Math.max(0, gx-2); x <= Math.min(gw-1, gx+2); x++) { const k = grid[y*gw + x]; if (k >= 0 && dist(pts[k], p) < r) return false; }
    return true; };
  add(O);
  if (!ok(O)) for (let t = 0; t < 400; t++) { const p = [bb[0] + rnd() * (bb[2]-bb[0]), bb[1] + rnd() * (bb[3]-bb[1])]; if (ok(p) && far(p)) { add(p); break; } }
  while (active.length && pts.length < limit) { const ai = Math.floor(rnd() * active.length), a = active[ai]; let found = false;
    for (let t = 0; t < 14; t++) { const an = rnd() * 2 * Math.PI, d = r * (1 + rnd()), p = [a[0] + d*Math.cos(an), a[1] + d*Math.sin(an)];
      if (inBB(p) && ok(p) && far(p)) { add(p); found = true; break; } }
    if (!found) active.splice(ai, 1); }
  return pts;
}
/* colocacion de las copias del patron: la celda de origen es siempre la identidad */
export function patMatrices(L, limit) {
  const P = L.pat, O = [P.ox, P.oy], dx = Math.max(0.5, +P.dx || 6), dy = P.mode === 'hex' ? dx * 0.8660254 : Math.max(0.5, +P.dy || 6);
  const subs = flat(areaCmds(L)), bb = bbOf(subs);
  let ext = Math.max(dx, dy) / 2;
  for (const s of L.shapes) { const g = geom(s).bb; if (g[0] > g[2]) continue; ext = Math.max(ext, Math.abs(g[0]-O[0]), Math.abs(g[2]-O[0]), Math.abs(g[1]-O[1]), Math.abs(g[3]-O[1])); }
  ext = Math.min(ext * (1 + P.scl / 100), 3 * Math.max(dx, dy)) + 0.5;
  const ok = P.clip ? p => p[0] > bb[0]-ext && p[0] < bb[2]+ext && p[1] > bb[1]-ext && p[1] < bb[3]+ext : p => inPoly(subs, p);
  const cells = [[O[0], O[1], 0, 0, true]]; let capped = false;
  if (P.mode === 'scatter') {
    const big = [Math.min(bb[0]-ext, O[0]-dx), Math.min(bb[1]-ext, O[1]-dx), Math.max(bb[2]+ext, O[0]+dx), Math.max(bb[3]+ext, O[1]+dx)];
    const pts = poisson(ok, big, O, dx, P.seed, limit); capped = pts.length >= limit;
    for (let k = 1; k < pts.length; k++) cells.push([pts[k][0], pts[k][1], k % 2, hash(k, 17, P.seed), false]);
  } else {
    const off = P.mode === 'brick' ? P.off / 100 : P.mode === 'hex' ? 0.5 : 0, jit = P.mode === 'jitter' ? P.jit / 100 : 0, pad = ext + (jit ? Math.max(dx, dy) * jit / 2 : 0);
    const j0 = Math.floor((bb[1] - pad - O[1]) / dy) - 1, j1 = Math.ceil((bb[3] + pad - O[1]) / dy) + 1;
    outer: for (let j = j0; j <= j1; j++) { const fr = j * off, sh = (fr - Math.floor(fr)) * dx;
      const i0 = Math.floor((bb[0] - pad - O[0] - sh) / dx) - 1, i1 = Math.ceil((bb[2] + pad - O[0] - sh) / dx) + 1;
      for (let i = i0; i <= i1; i++) { if (i === 0 && j === 0) continue; const sd = hash(i, j, P.seed); let x = O[0] + i*dx + sh, y = O[1] + j*dy;
        if (jit) { const r = rng(sd ^ 0x9e3779b9); x += (r() - 0.5) * dx * jit; y += (r() - 0.5) * dy * jit; }
        if (!ok([x, y])) continue;
        if (cells.length >= limit) { capped = true; break outer; }
        cells.push([x, y, Math.abs(off ? j : i + j) % 2, sd, false]); } }
  }
  const mats = [];
  for (const [x, y, par, sd, src] of cells) {
    if (src) { mats.push(I); continue; }
    const r = rng(sd), r1 = r(), r2 = r(), r4 = r();
    if (P.skip > 0 && r4 < P.skip / 100) continue;
    let th = 0, mir = false, sc = 1;
    if (P.rot === 'alt180') th = par ? Math.PI : 0; else if (P.rot === 'altmirror') mir = !!par;
    else if (P.rot === 'rand') th = (r1*2 - 1) * (+P.rotAmt || 0) * Math.PI / 180; else if (P.rot === 'rand90') th = Math.floor(r1 * 4) * Math.PI / 2;
    if (P.scl > 0) sc = Math.max(0.1, 1 + (r2*2 - 1) * P.scl / 100);
    let m = [1, 0, 0, 1, x - O[0], y - O[1]];
    if (th) m = mul(m, rot(th, O[0], O[1]));
    if (mir) m = mul(m, flipX(O[0]));
    if (sc !== 1) m = mul(m, [sc, 0, 0, sc, O[0]*(1-sc), O[1]*(1-sc)]);
    mats.push(m);
  }
  return { mats, capped };
}
/* plan de copias de una capa: simetria de carta (G) x patron x radial */
export function plan(L) {
  let p = planCache.get(L.id); if (p) return p;
  const S = L.sym; let G = [I];
  if (S.card === 'long') G = [I, flipX(0)];
  else if (S.card === 'trans') G = [I, flipY(0)];
  else if (S.card === 'quad') G = [I, flipX(0), flipY(0), rot(Math.PI, 0, 0)];
  else if (S.card === 'rot2') G = [I, rot(Math.PI, 0, 0)];
  let R = [I];
  if (S.radial.on) { const n = clamp(Math.round(S.radial.n) || 2, 2, 72), px = S.radial.cx, py = S.radial.cy; R = [];
    for (let k = 0; k < n; k++) { const r = k ? rot(2 * Math.PI * k / n, px, py) : I; R.push(r); if (S.radial.mirror) R.push(mul(r, flipX(px))); } }
  const pat = !!(L.pat && L.pat.on); let Pm = [I], capped = false;
  if (pat) { const r = patMatrices(L, Math.max(1, Math.floor(MAXC / (G.length * R.length)))); Pm = r.mats; capped = r.capped; }
  const inner = []; for (const pm of Pm) for (const r of R) inner.push(pm === I ? r : r === I ? pm : mul(pm, r));
  const all = [], seen = new Set();
  for (const g of G) for (const m0 of inner) { const m = g === I ? m0 : mul(g, m0); if (pat) { all.push(m); continue; }
    const key = m.map(v => Math.round(v * 1e4)).join(','); if (!seen.has(key)) { seen.add(key); all.push(m); } }
  const clips = [], mc = maskCmds(L); if (mc) clips.push({ cmds: L.mask.inv ? BIG.concat(mc) : mc, inv: !!L.mask.inv }); if (pat && L.pat.clip) clips.push({ cmds: areaCmds(L), inv: false });
  p = { G, inner, all, capped, pat, clips, clip: clips.length > 0 }; planCache.set(L.id, p); return p;
}
export const symMatrices = L => plan(L).all;
export const invsOf = L => { const p = plan(L); return p.invs || (p.invs = p.all.map(inv)); };
export const scaleOf = m => Math.sqrt(Math.abs(m[0]*m[3] - m[1]*m[2]));
