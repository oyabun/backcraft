import { dist, r3 } from './util.js';
import { ap, I } from './matrix.js';
import { draft, ui, view } from './state.js';
import { layer } from './document.js';
import { symMatrices } from './symmetry.js';
import { polyPts, segDist } from './geometry.js';
import { handles } from './handles.js';
import { ver } from './history.js';

/* ---------- ajuste ---------- */
export let snapC = { key: '', pts: [] };
export function snapPoints(skip) {
  const L = layer(), key = ver + '|' + L.id + '|' + (skip || ''); if (snapC.key === key) return snapC.pts;
  const pts = [[0, 0]], mats = L.pat.on ? [I] : symMatrices(L); if (L.pat.on) pts.push([L.pat.ox, L.pat.oy]); if (L.sym.radial.on) pts.push([L.sym.radial.cx, L.sym.radial.cy]);
  for (const s of L.shapes) { if (s.id === skip) continue;
    const hs = s.t === 'poly' ? polyPts(s).concat([[s.cx, s.cy]]) : s.t === 'ell' ? handles(s).concat([[s.cx, s.cy]]) : s.t === 'glyph' ? [[s.cx, s.cy]] : handles(s);
    for (const m of mats) for (const h of hs) pts.push(ap(m, h)); }
  snapC = { key, pts }; return pts;
}
export function snap(p, o = {}) {
  const tol = 7 / view.k; ui.snapMark = null;
  if (ui.magnet) { let best = null, bd = tol; const cands = snapPoints(o.skip);
    for (const q of cands) { const d = dist(p, q); if (d < bd) { bd = d; best = q; } }
    if (draft && ui.tool === 'pen' && draft.pts.length >= 3 && dist(p, draft.pts[0]) < bd) best = draft.pts[0];
    if (best) { ui.snapMark = best; return [r3(best[0]), r3(best[1])]; } }
  let x = p[0], y = p[1];
  if (ui.grid) { const st = ui.gridStep; x = Math.round(x / st) * st; y = Math.round(y / st) * st; }
  else if (ui.magnet) { if (Math.abs(x) < tol) x = 0; if (Math.abs(y) < tol) y = 0; }
  return [r3(x), r3(y)];
}
export function constrain(a, p) { const dx = p[0]-a[0], dy = p[1]-a[1], an = Math.round(Math.atan2(dy, dx) / (Math.PI/12)) * (Math.PI/12), l = dx*Math.cos(an) + dy*Math.sin(an); return [r3(a[0] + l*Math.cos(an)), r3(a[1] + l*Math.sin(an))]; }
export function rdp(pts, eps) { if (pts.length < 3) return pts; let dm = 0, idx = 0; const a = pts[0], b = pts[pts.length-1];
  for (let i = 1; i < pts.length - 1; i++) { const d = segDist(pts[i], a, b); if (d > dm) { dm = d; idx = i; } }
  if (dm <= eps) return [a, b]; return rdp(pts.slice(0, idx+1), eps).slice(0, -1).concat(rdp(pts.slice(idx), eps)); }
