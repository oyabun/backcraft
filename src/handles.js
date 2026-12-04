import { clamp, clone, dist, r3, uid } from './util.js';
import { doc, setDrag, ui, view } from './state.js';
import { nodeOn, selBox, selShapes } from './document.js';
import { polyPts } from './geometry.js';
import { invalidate } from './history.js';
import { render } from './render.js';

/* ---------- tiradores ---------- */
export function handles(s) {
  switch (s.t) {
    case 'path': return s.pts.map(p => [p[0], p[1]]);
    case 'rect': case 'lat': return [[s.x, s.y], [s.x+s.w, s.y], [s.x+s.w, s.y+s.h], [s.x, s.y+s.h]];
    case 'ell': return [[s.cx+s.rx, s.cy], [s.cx, s.cy+s.ry], [s.cx-s.rx, s.cy], [s.cx, s.cy-s.ry]];
    case 'glyph': return [[s.cx + s.r*Math.sin(s.rot), s.cy - s.r*Math.cos(s.rot)]];
    case 'poly': { const h = [[s.cx + s.r*Math.sin(s.rot), s.cy - s.r*Math.cos(s.rot)]];
      if (s.star) { const a = s.rot + Math.PI / clamp(Math.round(s.n) || 3, 3, 60), r = s.r * s.inner / 100; h.push([s.cx + r*Math.sin(a), s.cy - r*Math.cos(a)]); } return h; }
  }
  return [];
}
export function nodeTan(s, i) {   // tirador de salida del nodo i (el de entrada es su opuesto): el manual o el automático
  const P = s.pts, n = P.length, p = P[i]; if (!p || p[2]) return null; if (p.length > 4) return [p[3], p[4]];
  const g = k => s.closed ? P[(k % n + n) % n] : P[clamp(k, 0, n - 1)], a = g(i - 1), c = g(i + 1), tn = s.tn == null ? 1 : s.tn;
  return [(c[0] - a[0]) * tn / 6, (c[1] - a[1]) * tn / 6];
}
export function bezHandles(s, i) {
  const P = s.pts, n = P.length, p = P[i], t = s.smooth && n > 2 && nodeTan(s, i), out = []; if (!t) return out;
  if (s.closed || i < n - 1) out.push(['out', [p[0] + t[0], p[1] + t[1]]]); if (s.closed || i > 0) out.push(['in', [p[0] - t[0], p[1] - t[1]]]);
  return out;
}
export function toPath(c) {   // rectángulo, polígono o elipse -> trazado de nodos (mantiene id, estilo y grupo)
  const s = c.s; let pts, o;
  if (s.t === 'rect') { pts = handles(s); o = { smooth: false, round: Math.min(s.r || 0, s.w/2, s.h/2) }; }
  else if (s.t === 'poly') { pts = polyPts(s); o = { smooth: false, round: s.round || 0 }; }
  else if (s.t === 'ell') { pts = Array.from({ length: 12 }, (_, i) => [s.cx + s.rx*Math.cos(i*Math.PI/6), s.cy + s.ry*Math.sin(i*Math.PI/6)]); o = { smooth: true, round: 0 }; }
  else return null;
  const p = Object.assign({ id: s.id, t: 'path', stroke: s.stroke, fill: s.fill, sw: s.sw, cap: s.cap, join: s.join, closed: true, pts: pts.map(q => [r3(q[0]), r3(q[1])]) }, o); if (s.g) p.g = s.g;
  c.L.shapes[c.L.shapes.indexOf(s)] = p; return p;
}
export function rotateAbout(s, a, p) {
  const cs = Math.cos(a), sn = Math.sin(a), R = q => [p[0] + (q[0] - p[0]) * cs - (q[1] - p[1]) * sn, p[1] + (q[0] - p[0]) * sn + (q[1] - p[1]) * cs];
  if (s.t === 'path') s.pts = s.pts.map(q => { const r = R(q), o = q.slice(); o[0] = r3(r[0]); o[1] = r3(r[1]); if (q.length > 4) { o[3] = r3(q[3] * cs - q[4] * sn); o[4] = r3(q[3] * sn + q[4] * cs); } return o; });
  else if (s.t === 'glyph' || s.t === 'poly') { const r = R([s.cx, s.cy]); s.cx = r3(r[0]); s.cy = r3(r[1]); s.rot += a; }
  else if (s.t === 'lat') s.ang = (((s.ang + a * 180 / Math.PI) % 180) + 180) % 180;
}
export function transBox() {   // caja de la selección con 8 tiradores para cambiar el tamaño
  const cs = selShapes(); if (!cs.length || cs.some(c => c.L.locked) || nodeOn()) return null; const bb = selBox(cs), mx = (bb[0] + bb[2]) / 2, my = (bb[1] + bb[3]) / 2, X = [bb[0], mx, bb[2]], Y = [bb[1], my, bb[3]];
  const hs = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]].map(([i, j]) => ({ p: [X[i], Y[j]], a: [X[2 - i], Y[2 - j]], fx: i !== 1, fy: j !== 1 }));
  return { bb, hs, cs, c: [mx, my] };
}
export function scaleAbout(s, sx, sy, a, fx, fy) {
  const X = x => a[0] + (x - a[0]) * sx, Y = y => a[1] + (y - a[1]) * sy;
  if (s.t === 'path') s.pts = s.pts.map(q => { const o = q.slice(); o[0] = r3(X(q[0])); o[1] = r3(Y(q[1])); if (q.length > 4) { o[3] = r3(q[3] * sx); o[4] = r3(q[4] * sy); } return o; });
  else if (s.t === 'rect' || s.t === 'lat') { const x0 = X(s.x), x1 = X(s.x + s.w), y0 = Y(s.y), y1 = Y(s.y + s.h); s.x = r3(Math.min(x0, x1)); s.w = r3(Math.abs(x1 - x0)); s.y = r3(Math.min(y0, y1)); s.h = r3(Math.abs(y1 - y0)); }
  else if (s.t === 'ell') { s.cx = r3(X(s.cx)); s.cy = r3(Y(s.cy)); s.rx = r3(s.rx * Math.abs(sx)); s.ry = r3(s.ry * Math.abs(sy)); }
  else if (s.t === 'poly' || s.t === 'glyph') { const k = fx && fy ? (Math.abs(sx) + Math.abs(sy)) / 2 : fx ? Math.abs(sx) : Math.abs(sy); s.cx = r3(a[0] + (s.cx - a[0]) * k); s.cy = r3(a[1] + (s.cy - a[1]) * k); s.r = r3(s.r * k); }   // motivos y polígonos escalan siempre proporcionalmente
}
export function startScale(tb, h, raw, e) {
  const anchor = e.altKey ? tb.c : h.a, h0 = h.p; setDrag({ type: 'scale', items: tb.cs.map(c => ({ s: c.s, o: clone(c.s) })), anchor, h0, fx: h.fx && Math.abs(h0[0] - anchor[0]) > 1e-6, fy: h.fy && Math.abs(h0[1] - anchor[1]) > 1e-6, moved: false });
}
export function rotHandle() {   // punto de giro sobre la selección; gira alrededor del centro de su caja
  const cs = selShapes(); if (!cs.length || cs.some(c => c.L.locked) || nodeOn()) return null; const bb = selBox(cs);
  return { pt: [(bb[0] + bb[2]) / 2, bb[1] - 22 / view.k], top: [(bb[0] + bb[2]) / 2, bb[1]], pivot: [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2], cs };
}
export function startRot(rh, raw) {
  let converted = false; const items = rh.cs.map(c => { let sh = c.s; if (sh.t === 'rect' || sh.t === 'ell') { sh = toPath(c); converted = true; } return { s: sh, o: clone(sh) }; });
  if (converted) { invalidate(); render(); }
  setDrag({ type: 'rot', items, pivot: rh.pivot, a0: Math.atan2(raw[1] - rh.pivot[1], raw[0] - rh.pivot[0]), moved: false, converted });
}
export function setHandle(s, i, p, o, ev) {
  switch (s.t) {
    case 'path': { const q = s.pts[i] ? s.pts[i].slice() : [0, 0]; q[0] = r3(p[0]); q[1] = r3(p[1]); s.pts[i] = q; break; }
    case 'rect': case 'lat': { let x0, x1, y0, y1;
      if (ev.altKey) { const c = [o.x + o.w/2, o.y + o.h/2], dx = Math.abs(p[0]-c[0]), dy = Math.abs(p[1]-c[1]); x0 = c[0]-dx; x1 = c[0]+dx; y0 = c[1]-dy; y1 = c[1]+dy; }
      else { const q = handles(o)[(i+2) % 4]; x0 = Math.min(p[0], q[0]); x1 = Math.max(p[0], q[0]); y0 = Math.min(p[1], q[1]); y1 = Math.max(p[1], q[1]); }
      s.x = r3(x0); s.y = r3(y0); s.w = r3(x1-x0); s.h = r3(y1-y0); break; }
    case 'ell': { const circ = Math.abs(o.rx - o.ry) < 1e-6 && !ev.shiftKey;
      if (i % 2 === 0) { s.rx = r3(Math.abs(p[0]-s.cx)); if (circ) s.ry = s.rx; } else { s.ry = r3(Math.abs(p[1]-s.cy)); if (circ) s.rx = s.ry; } break; }
    case 'poly': case 'glyph': { const dx = p[0]-s.cx, dy = p[1]-s.cy, d = Math.hypot(dx, dy);
      if (i === 0) { s.r = r3(d); s.rot = Math.atan2(dx, -dy); if (ev.shiftKey) s.rot = Math.round(s.rot / (Math.PI/12)) * (Math.PI/12); }
      else s.inner = clamp(Math.round(d / s.r * 100), 5, 100); break; }
  }
}
export function moveShape(s, dx, dy) {
  if (s.t === 'path') s.pts = s.pts.map(p => { const q = p.slice(); q[0] = r3(p[0]+dx); q[1] = r3(p[1]+dy); return q; });
  else if (s.t === 'rect' || s.t === 'lat') { s.x = r3(s.x+dx); s.y = r3(s.y+dy); }
  else { s.cx = r3(s.cx+dx); s.cy = r3(s.cy+dy); }
}
export function newShape(t, props) {
  const st = ui.style, o = ui.opts, s = { id: uid(), t, stroke: st.stroke, fill: st.fill, sw: st.sw, cap: st.cap, join: st.join };
  if (t === 'path') Object.assign(s, { pts: [], closed: false, smooth: o.smooth, tn: o.tn, round: o.round });
  if (t === 'rect') Object.assign(s, { x: 0, y: 0, w: 0, h: 0, r: o.r });
  if (t === 'ell') Object.assign(s, { cx: 0, cy: 0, rx: 0, ry: 0 });
  if (t === 'poly') Object.assign(s, { cx: 0, cy: 0, r: 0, rot: 0, n: o.n, star: o.star, inner: o.inner, round: 0 });
  if (t === 'lat') Object.assign(s, { x: 0, y: 0, w: 0, h: 0, gap: o.gap, ang: o.ang, cross: o.cross, fill: null });
  Object.assign(s, props);
  if (!s.stroke && (!s.fill || t === 'lat')) s.stroke = (doc.swatches.find(x => x.id !== doc.bg) || doc.swatches[0]).id;
  return s;
}
export function validShape(s) {
  if (s.t === 'path') { if (s.pts.length < 2) return false; let l = 0; for (let i = 1; i < s.pts.length; i++) l += dist(s.pts[i-1], s.pts[i]); return l > 0.05; }
  if (s.t === 'rect' || s.t === 'lat') return s.w > 0.05 && s.h > 0.05;
  if (s.t === 'ell') return s.rx > 0.05 && s.ry > 0.05;
  return s.r > 0.05;
}
