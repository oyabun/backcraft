import { $, clone, dist, r3 } from './util.js';
import { ap, inv } from './matrix.js';
import { doc, draft, drag, pointers, setDraft, setDrag, svg, ui, view, wrap } from './state.js';
import { findShape, groupMembers, layer, mkLayer, nodeOn, selIds, selShapes, setSel } from './document.js';
import { areaCenter, invsOf } from './symmetry.js';
import { cmdsToGlyph, pick, rectCmds, segDist, shapeCmds, tCmds } from './geometry.js';
import { bezHandles, handles, moveShape, newShape, nodeTan, rotateAbout, rotHandle, scaleAbout, setHandle, startRot, startScale, transBox, validShape } from './handles.js';
import { constrain, rdp, snap } from './snap.js';
import { commit, invalidate } from './history.js';
import { live, render, renderAll, renderOverlay, renderView, toDoc, zoomAt } from './render.js';
import { renderBar, setCursor, toast } from './bar.js';
import { renderPanel } from './inspector.js';
import { ACT } from './actions.js';
import { spaceDown } from './keyboard.js';
import { es } from './i18n.js';

/* ---------- dibujo y seleccion ---------- */
export let pinch = null, lastDown = { t: 0, x: 0, y: 0 };
export function finishDraft(silent) { const s = draft; setDraft(null); ui.cursor = null; ui.snapMark = null; if (s && validShape(s)) { layer().shapes.push(s); commit(); } else if (!silent) render(); else render(); }
export function moveOrigin(L, o) { const dx = o[0] - L.pat.ox, dy = o[1] - L.pat.oy; L.shapes.forEach(s => moveShape(s, dx, dy));
  if (L.sym.radial.on) { L.sym.radial.cx = r3(L.sym.radial.cx + dx); L.sym.radial.cy = r3(L.sym.radial.cy + dy); } L.pat.ox = r3(o[0]); L.pat.oy = r3(o[1]); }
export function setArea(L, area) { L.pat.area = area; invalidate(); moveOrigin(L, areaCenter(L)); commit(); }
export let paperP = null;
export function loadPaper() {   // paper.js va en el bundle, pero solo se carga la primera vez que se combina
  return paperP || (paperP = import('paper/dist/paper-core.js').then(m => { const p = m.default || m; window.paper = p; if (!p.project) p.setup(new p.Size(10, 10)); }).catch(e => { paperP = null; throw e; })); }
export function toPaper(cmds) { const P = window.paper, kids = []; let p = null;
  for (const c of cmds) { if (c[0] === 'M') { p = new P.Path({ insert: false }); kids.push(p); p.moveTo(new P.Point(c[1], c[2])); } else if (c[0] === 'L') p.lineTo(new P.Point(c[1], c[2]));
    else if (c[0] === 'C') p.cubicCurveTo(new P.Point(c[1], c[2]), new P.Point(c[3], c[4]), new P.Point(c[5], c[6])); else if (c[0] === 'Z') p.closePath(); }
  return kids.length === 1 ? kids[0] : new P.CompoundPath({ children: kids, insert: false }); }
export function fromPaper(item) { const out = [], paths = item.children && item.children.length ? item.children : item.segments ? [item] : [];
  for (const p of paths) { const sg = p.segments; if (!sg || sg.length < 2) continue; out.push(['M', sg[0].point.x, sg[0].point.y]);
    for (let i = 0, m = p.closed ? sg.length : sg.length - 1; i < m; i++) { const a = sg[i], b = sg[(i + 1) % sg.length];
      if (a.handleOut.isZero() && b.handleIn.isZero()) out.push(['L', b.point.x, b.point.y]); else out.push(['C', a.point.x + a.handleOut.x, a.point.y + a.handleOut.y, b.point.x + b.handleIn.x, b.point.y + b.handleIn.y, b.point.x, b.point.y]); }
    if (p.closed) out.push(['Z']); }
  return out; }
export const allClosed = cmds => cmds.length > 0 && cmds.filter(c => c[0] === 'M').length === cmds.filter(c => c[0] === 'Z').length;
export function doJoin(c, hit) {
  const A = c.s, B = hit.s;
  if (A.t !== 'path' || B.t !== 'path' || A.closed || B.closed) { toast('Solo se pueden unir trazados abiertos.'); return; }
  const flipH = arr => arr.forEach(p => { if (p.length > 4) { p[3] = -p[3]; p[4] = -p[4]; } });   // al invertir un trazado, sus tiradores cambian de sentido
  const bp = B.pts.map(p => { const q = ap(hit.im, p), r = p.slice(); r[0] = r3(q[0]); r[1] = r3(q[1]); if (p.length > 4) { const m = hit.im; r[3] = r3(m[0]*p[3] + m[2]*p[4]); r[4] = r3(m[1]*p[3] + m[3]*p[4]); } return r; }); let a = A.pts.map(p => p.slice()), best = null;
  for (const ra of [0, 1]) for (const rb of [0, 1]) { const d = dist(ra ? a[0] : a[a.length - 1], rb ? bp[bp.length - 1] : bp[0]); if (!best || d < best.d) best = { d, ra, rb }; }
  if (best.ra) { a.reverse(); flipH(a); } const b = best.rb ? (flipH(bp), bp.reverse()) : bp, at = a.length - 1;
  A.pts = a.concat(best.d < 0.05 ? b.slice(1) : b); const cb = findShape(B.id); if (cb) cb.L.shapes.splice(cb.i, 1);
  ui.sel = A.id; ui.selNode = at; ui.nodeFor = A.id; commit(); toast('Trazados unidos.');
}
export async function doBool(c, hit, op, consume) {
  if (op === 'unite' && c.s.t === 'path' && !c.s.closed && hit.s.t === 'path' && !hit.s.closed) { doJoin(c, hit); return; }
  try { await loadPaper(); } catch (e) { toast('No se pudo cargar el módulo de recorte. Comprueba la conexión y repite.'); return; }
  const A = shapeCmds(c.s), B = tCmds(shapeCmds(hit.s), inv(hit.im)), closedA = allClosed(A);
  if (!allClosed(B)) { toast('La otra forma tiene que ser cerrada para poder unir, restar o intersecar con ella.'); return; }
  if (op === 'unite' && !closedA) { toast('Para unir, las dos formas tienen que ser cerradas.'); return; }
  if (op === 'exclude' && !closedA) { toast('Para excluir, las dos formas tienen que ser cerradas.'); return; }
  let out; try { out = fromPaper(toPaper(A)[op](toPaper(B), { insert: false, trace: closedA })); } catch (e) { toast('No se pudo calcular el recorte de estas dos formas.'); return; }
  if (!out.length) { toast(op === 'intersect' ? 'Las formas no se solapan: no quedaría nada.' : 'No quedaría nada del trazado.'); return; }
  const cur = findShape(c.s.id); if (!cur) return; const g = cmdsToGlyph(out, c.s); cur.L.shapes[cur.i] = g;
  if (consume) { const b = findShape(hit.s.id); if (b) b.L.shapes.splice(b.L.shapes.indexOf(b.s), 1); }
  setSel([g.id]); commit();
  toast(consume ? 'Hecho. Las dos formas se han combinado en un motivo.' : 'Hecho. El resultado es un motivo: se mueve, gira y escala entero. La otra forma sigue en su sitio.');
}
export function addFrame() {
  if (draft) finishDraft(true);
  let L = layer(); if (L.sym.card !== 'none' || L.sym.radial.on || L.locked) { L = mkLayer('Marco'); doc.layers.splice(doc.layers.indexOf(layer()) + 1, 0, L); ui.layerId = L.id; }
  const { w, h, r, safe } = doc.card, m = safe + 1.5, s = newShape('rect', { x: -w/2 + m, y: -h/2 + m, w: w - 2*m, h: h - 2*m, r: r3(Math.max(0, r - m)), fill: null });
  L.shapes.push(s); ui.tool = 'select'; ui.sel = s.id; ui.selNode = -1; commit(); toast('Marco añadido. Arrastra una esquina con Alt para cambiar el margen por igual.');
}
export function updateMake(raw, e) {
  const p0 = drag.p0, s = draft;
  if (ui.tool === 'free') { const last = s.pts[s.pts.length - 1]; if (dist(raw, last) * view.k > 1.5) s.pts.push([r3(raw[0]), r3(raw[1])]); return; }
  let p = snap(raw);
  if (ui.tool === 'line') { s.pts = [p0, e.shiftKey ? constrain(p0, p) : p]; return; }
  if (ui.tool === 'rect' || ui.tool === 'lat') { let x0 = p0[0], y0 = p0[1], x1 = p[0], y1 = p[1];
    if (e.shiftKey) { const d = Math.max(Math.abs(x1-x0), Math.abs(y1-y0)); x1 = x0 + (x1 < x0 ? -d : d); y1 = y0 + (y1 < y0 ? -d : d); }
    if (e.altKey) { x0 = 2*p0[0] - x1; y0 = 2*p0[1] - y1; }
    s.x = r3(Math.min(x0, x1)); s.y = r3(Math.min(y0, y1)); s.w = r3(Math.abs(x1-x0)); s.h = r3(Math.abs(y1-y0)); return; }
  const dx = p[0]-p0[0], dy = p[1]-p0[1];
  if (ui.tool === 'ell') { if (e.shiftKey) { s.rx = r3(Math.abs(dx)); s.ry = r3(Math.abs(dy)); } else s.rx = s.ry = r3(Math.hypot(dx, dy)); return; }
  if (ui.tool === 'poly') { s.r = r3(Math.hypot(dx, dy)); s.rot = Math.atan2(dx, -dy); if (e.shiftKey) s.rot = Math.round(s.rot / (Math.PI/12)) * (Math.PI/12); }
}
export function cancelDrag() { if (drag && (drag.type === 'rot' || drag.type === 'scale') && drag.moved) { drag.items.forEach(it => Object.assign(it.s, clone(it.o))); invalidate(); }
  if (drag && (drag.type === 'move' || drag.type === 'handle' || drag.type === 'bez') && drag.moved) { Object.assign(drag.s, clone(drag.o)); (drag.others || []).forEach(t => Object.assign(t.s, clone(t.o))); invalidate(); } if (drag && drag.type === 'make') setDraft(null); setDrag(null); render(); }
svg.addEventListener('pointerdown', e => {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (e.pointerType === 'touch') { pointers.set(e.pointerId, [e.clientX, e.clientY]); if (pointers.size === 2) { cancelDrag(); pinch = null; return; } if (pointers.size > 2) return; }
  try { svg.setPointerCapture(e.pointerId); } catch (err) {}
  const raw = toDoc(e), now = performance.now(), dbl = now - lastDown.t < 380 && Math.hypot(e.clientX - lastDown.x, e.clientY - lastDown.y) < 6;
  lastDown = { t: dbl ? 0 : now, x: e.clientX, y: e.clientY };
  if (e.button === 1 || spaceDown || ui.tool === 'hand') { e.preventDefault(); setDrag({ type: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y }); svg.style.cursor = 'grabbing'; return; }
  if (e.button !== 0) return;
  const L = layer();
  if (ui.pick) { const mode = ui.pick;
    if (mode === 'areaRect') { setDrag({ type: 'area', p0: snap(raw), p1: null }); return; }
    if (mode === 'areaShape') { const mk = ui.pickFor === 'mask', hit = pick(raw, { any: true, skip: mk ? null : L });
      if (!hit || hit.s.t === 'lat') { toast(hit ? 'Una trama de líneas no delimita un área. Elige una forma cerrada.' : 'Ahí no hay ninguna forma. Haz clic sobre su contorno o su relleno.'); return; }
      const area = { cmds: tCmds(shapeCmds(hit.s), inv(hit.im)).map(c => c.map((v, i) => i ? r3(v) : v)) }; ui.pick = null;
      if (mk) { L.mask.area = area; commit(); } else setArea(L, area); return; }
    if (mode === 'join') { const c = findShape(ui.sel); if (!c) { ui.pick = null; renderAll(); return; } const hit = pick(raw, { any: true, not: c.s });
      if (!hit) { toast('Haz clic sobre el otro trazado, sobre su línea.'); return; } ui.pick = null; renderAll(); doJoin(c, hit); return; }
    if (mode === 'bool') { const c = findShape(ui.sel); if (!c) { ui.pick = null; renderAll(); return; } const hit = pick(raw, { any: true, not: c.s });
      if (!hit) { toast('Haz clic sobre la otra forma, en su contorno o en su relleno.'); return; } ui.pick = null; renderAll(); doBool(c, hit, ui.boolOp); return; }
    const p = snap(raw); ui.pick = null; ui.snapMark = null;
    if (mode === 'center') { L.sym.radial.cx = p[0]; L.sym.radial.cy = p[1]; } else moveOrigin(L, p);
    commit(); return; }
  if (ui.tool === 'select') {
    const cur = findShape(ui.sel), rh = rotHandle(); if (rh && dist(raw, rh.pt) < 8 / view.k) { startRot(rh, raw); return; }
    const tb = transBox(); if (tb) for (const h of tb.hs) if (dist(raw, h.p) < 7 / view.k) { startScale(tb, h, raw, e); return; }
    if (dbl && cur && !cur.L.locked && cur.s.t === 'path' && selIds().length === 1 && !nodeOn()) { const h0 = pick(raw); if (h0 && h0.s === cur.s) { ui.nodeFor = ui.sel; ui.selNode = -1; renderAll(); return; } }   // doble clic: editar nodos
    if (cur && !cur.L.locked && cur.s.t === 'path' && ui.selNode >= 0 && nodeOn()) {
      for (const [side, q] of bezHandles(cur.s, ui.selNode)) { const t = nodeTan(cur.s, ui.selNode);
        if (dist(raw, q) < 7 / view.k && Math.hypot(t[0], t[1]) * view.k > 5) { setDrag({ type: 'bez', side, i: ui.selNode, s: cur.s, o: clone(cur.s), moved: false }); return; } } }
    if (cur && !cur.L.locked && nodeOn()) { let bi = -1, bd = 7 / view.k; handles(cur.s).forEach((h, i) => { const d = dist(raw, h); if (d < bd) { bd = d; bi = i; } });
      if (bi >= 0 && cur.s.t === 'path' && e.altKey) { ui.selNode = bi; ACT.ndel(); return; }
      if (bi >= 0 && dbl && cur.s.t === 'path' && cur.s.smooth) { ui.selNode = bi; ACT.ntoggle(); return; }
      if (bi >= 0) { const ch = ui.selNode !== bi; ui.selNode = bi; setDrag({ type: 'handle', i: bi, s: cur.s, o: clone(cur.s), moved: false }); if (ch) renderPanel(); renderOverlay(); return; } }
    if (dbl && cur && !cur.L.locked && cur.s.t === 'path' && nodeOn() && insertNode(cur, raw)) return;
    const hit = pick(raw);
    if (hit) { const was = selIds().includes(hit.s.id), grp = groupMembers(hit.s).map(x => x.id);
      if (e.shiftKey) { const now = selIds(), on = grp.every(id => now.includes(id)); setSel(on ? now.filter(id => !grp.includes(id)) : now.concat(grp.filter(id => !now.includes(id))), on ? undefined : hit.s.id); ui.layerId = hit.L.id; renderAll(); return; }
      if (!was) setSel(grp, hit.s.id); ui.layerId = hit.L.id; ui.selNode = -1;
      const others = selShapes().filter(c => c.s !== hit.s && !c.L.locked).map(c => ({ s: c.s, o: clone(c.s) }));
      setDrag({ type: 'move', s: hit.s, o: clone(hit.s), im: hit.im, p0: ap(hit.im, raw), moved: false, others, was }); renderAll(); }
    else if (ui.sel && !e.shiftKey) { ui.sel = null; ui.selNode = -1; renderAll(); }
    return;
  }
  if (L.locked || !L.visible) { toast(`La capa «${L.name}» está ${L.locked ? 'bloqueada' : 'oculta'}. Elige otra o desbloquéala.`); return; }
  if (ui.tool === 'pen') {
    if (!draft) { const p = snap(raw); setDraft(newShape('path', { pts: [p] })); ui.cursor = p; render(); return; }
    const tol = 8 / view.k, first = draft.pts[0], last = draft.pts[draft.pts.length - 1];
    if (draft.pts.length >= 3 && dist(raw, first) < tol) { draft.closed = true; finishDraft(); return; }
    if (dist(raw, last) < tol * 0.6) { if (draft.pts.length >= 2) finishDraft(); return; }
    let p = snap(raw); if (e.shiftKey) p = constrain(last, p); draft.pts.push(p); ui.cursor = p; live(draft); return;
  }
  const p0 = ui.tool === 'free' ? [r3(raw[0]), r3(raw[1])] : snap(raw);
  const t = { free: 'path', line: 'path', rect: 'rect', lat: 'lat', ell: 'ell', poly: 'poly' }[ui.tool];
  setDraft(newShape(t, ui.tool === 'free' ? { pts: [p0], smooth: true, round: 0 } : ui.tool === 'line' ? { pts: [p0, p0], smooth: false, round: 0, fill: null } : (t === 'ell' || t === 'poly') ? { cx: p0[0], cy: p0[1] } : { x: p0[0], y: p0[1] }));
  setDrag({ type: 'make', p0 }); render();
});
svg.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' && pointers.has(e.pointerId)) { pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]), mx = (a[0]+b[0])/2, my = (a[1]+b[1])/2;
      if (pinch) { view.x -= (mx - pinch.mx) / view.k; view.y -= (my - pinch.my) / view.k; zoomAt(mx, my, d / pinch.d); } pinch = { d, mx, my }; return; } }
  const raw = toDoc(e); $('#pos').textContent = `x ${es(raw[0])} · y ${es(raw[1])} mm`;
  if (drag) {
    if (drag.type === 'pan') { view.x = drag.vx - (e.clientX - drag.sx) / view.k; view.y = drag.vy - (e.clientY - drag.sy) / view.k; ui.autoFit = false; renderView(); return; }
    if (drag.type === 'area') { drag.p1 = snap(raw); renderOverlay(); return; }
    if (drag.type === 'move') { const q = ap(drag.im, raw); let dx = q[0] - drag.p0[0], dy = q[1] - drag.p0[1];
      if (!drag.moved && Math.hypot(dx, dy) * view.k < 3) return;
      if (ui.grid) { dx = Math.round(dx / ui.gridStep) * ui.gridStep; dy = Math.round(dy / ui.gridStep) * ui.gridStep; }
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      drag.moved = true; Object.assign(drag.s, clone(drag.o)); moveShape(drag.s, dx, dy); live(drag.s);
      (drag.others || []).forEach(t => { Object.assign(t.s, clone(t.o)); moveShape(t.s, dx, dy); live(t.s); }); return; }
    if (drag.type === 'scale') { const [ax, ay] = drag.anchor, [hx, hy] = drag.h0; let sx = drag.fx ? (raw[0] - ax) / (hx - ax) : 1, sy = drag.fy ? (raw[1] - ay) / (hy - ay) : 1;
      if (e.shiftKey && drag.fx && drag.fy) { const k = Math.max(Math.abs(sx), Math.abs(sy)); sx = k * (sx < 0 ? -1 : 1); sy = k * (sy < 0 ? -1 : 1); }
      const lim = v => Math.abs(v) < 0.02 ? (v < 0 ? -0.02 : 0.02) : v; sx = lim(sx); sy = lim(sy); drag.moved = true;
      drag.items.forEach(it => { Object.assign(it.s, clone(it.o)); scaleAbout(it.s, sx, sy, drag.anchor, drag.fx, drag.fy); live(it.s); }); $('#hint').textContent = `Tamaño ${Math.round(Math.abs(sx) * 100)} % × ${Math.round(Math.abs(sy) * 100)} %`; renderOverlay(); return; }
    if (drag.type === 'rot') { let a = Math.atan2(raw[1] - drag.pivot[1], raw[0] - drag.pivot[0]) - drag.a0; if (e.shiftKey) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12);
      drag.moved = true; drag.items.forEach(it => { Object.assign(it.s, clone(it.o)); rotateAbout(it.s, a, drag.pivot); live(it.s); }); $('#hint').textContent = `Giro ${Math.round(a * 180 / Math.PI)}°`; renderOverlay(); return; }
    if (drag.type === 'bez') { drag.moved = true; Object.assign(drag.s, clone(drag.o)); const p = drag.s.pts[drag.i], v = drag.side === 'out' ? [raw[0] - p[0], raw[1] - p[1]] : [p[0] - raw[0], p[1] - raw[1]];
      p[2] = p[2] || 0; p[3] = r3(v[0]); p[4] = r3(v[1]); live(drag.s); return; }
    if (drag.type === 'handle') { let p = snap(raw, { skip: drag.s.id });
      if (e.shiftKey && drag.s.t === 'path') { const nb = drag.o.pts[drag.i - 1] || drag.o.pts[drag.i + 1]; if (nb) p = constrain(nb, p); }
      drag.moved = true; Object.assign(drag.s, clone(drag.o)); setHandle(drag.s, drag.i, p, drag.o, e); live(drag.s); return; }
    if (drag.type === 'make' && draft) { updateMake(raw, e); live(draft); return; }
  }
  if (draft && ui.tool === 'pen') { let p = snap(raw); if (e.shiftKey) p = constrain(draft.pts[draft.pts.length - 1], p); ui.cursor = p; live(draft); }
});
export function endPointer(e) {
  if (e.pointerType === 'touch') { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; }
  if (!drag) return; const d = drag; setDrag(null); ui.snapMark = null; setCursor();
  if (d.type === 'pan') { renderBar(); return; }
  if (d.type === 'area') { const a = d.p0, c = d.p1;
    if (c && Math.abs(c[0]-a[0]) > 0.5 && Math.abs(c[1]-a[1]) > 0.5) { ui.pick = null; const area = { cmds: rectCmds(Math.min(a[0], c[0]), Math.min(a[1], c[1]), r3(Math.abs(c[0]-a[0])), r3(Math.abs(c[1]-a[1])), 0) };
      if (ui.pickFor === 'mask') { layer().mask.area = area; commit(); } else setArea(layer(), area); }
    else renderOverlay(); return; }
  if (d.type === 'make') { if (draft && ui.tool === 'free') draft.pts = rdp(draft.pts, 0.9 / view.k); finishDraft(); return; }
  if (d.type === 'move' && !d.moved && d.was && selIds().length > 1) { setSel(groupMembers(d.s).map(x => x.id), d.s.id); renderAll(); return; }   // clic sin arrastrar sobre una forma ya seleccionada: queda solo ella (o su grupo)
  if (d.type === 'rot' && !d.moved && d.converted) { commit(); return; }
  if (d.moved) commit(); else renderOverlay();
}
svg.addEventListener('pointerup', endPointer);
svg.addEventListener('pointercancel', endPointer);
export function nearSeg(c, raw) {
  const pts = c.s.pts, n = pts.length, m = c.s.closed ? n : n - 1; let bi = -1, bd = (c.s.smooth ? 14 : 8) / view.k, bq = null;
  for (const im of invsOf(c.L)) { const q = ap(im, raw); for (let i = 0; i < m; i++) { const d = segDist(q, pts[i], pts[(i+1) % n]); if (d < bd) { bd = d; bi = i; bq = q; } } }
  return bi < 0 ? null : { bi, q: bq };
}
export function insertNode(c, raw) {
  const r = nearSeg(c, raw); if (!r) return false; c.s.pts.splice(r.bi + 1, 0, [r3(r.q[0]), r3(r.q[1])]); ui.selNode = r.bi + 1; ui.nodeFor = ui.sel; commit(); return true;
}
wrap.addEventListener('wheel', e => { e.preventDefault();
  if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.01));
  else { view.x += e.deltaX / view.k; view.y += e.deltaY / view.k; ui.autoFit = false; renderView(); } }, { passive: false });
svg.addEventListener('contextmenu', e => e.preventDefault());
