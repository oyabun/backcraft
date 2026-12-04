import { $, clamp, clone, r3, uid } from './util.js';
import { I } from './matrix.js';
import { doc, draft, H, panel, side, ui, view, W } from './state.js';
import { arrangeSel, byId, eachSel, findShape, groupMembers, hexToCmyk, layer, layerTargets, LIB, mkLayer, nodeOn, selBox, selIds, selShapes, setSel, swatch, TEMPLATES } from './document.js';
import { areaCenter } from './symmetry.js';
import { cmdsToGlyph, geom, shapeCmds } from './geometry.js';
import { moveShape, toPath } from './handles.js';
import { commit, loadDoc, redo, undo } from './history.js';
import { renderAll } from './render.js';
import { renderBar, toast } from './bar.js';
import { HND, SYM } from './panels.js';
import { addUserMotif, saveMotifs, setUserMotifs, userMotifs } from './motifs.js';
import { renderLib } from './library.js';
import { inkUsed, renderPanel, setStyleKey } from './inspector.js';
import { doBool, finishDraft, insertNode, moveOrigin, setArea } from './tools.js';
import { localDoc, T } from './i18n.js';
import { startRename } from './layers.js';

/* Acciones (ACT): las comparten inspector, menús, menús contextuales y panel de capas. */
export const ACT = {
  lvis(el) { const L = byId(el.dataset.id), v = !L.visible; layerTargets(el.dataset.id).forEach(l => { l.visible = v; }); commit(); },
  llock(el) { const L = byId(el.dataset.id), v = !L.locked; layerTargets(el.dataset.id).forEach(l => { l.locked = v; if (v && findShape(ui.sel)?.L === l) ui.sel = null; }); commit(); },
  tplLoad(el) { const t = TEMPLATES.find(x => x[0] === el.dataset.id); if (!t) return; loadDoc(localDoc(t[2]()), true); toast(`Plantilla «${t[1]}» cargada. Ctrl+Z recupera lo anterior.`); },
  ladd(el) { const k = el.dataset.k, L = k === 'radial' ? mkLayer('Radial', 'none', { n: 8, mirror: true }) : k === 'pattern' ? mkLayer('Patrón') : mkLayer(SYM[k], k);
    if (k === 'pattern') L.pat.on = true;
    if (layer().grp) L.grp = layer().grp;
    doc.layers.splice(doc.layers.indexOf(layer()) + 1, 0, L); ui.layerId = L.id; ui.sel = null; commit();
    if (k === 'pattern') toast('Dibuja el motivo dentro de la celda marcada en magenta: se repetirá por toda el área.'); },
  pmode(el) { layer().pat.mode = el.dataset.k; commit(); },
  pseed() { const P = layer().pat; P.seed = (P.seed % 999) + 1; commit(); },
  parea(el) { setArea(layer(), el.dataset.k); },
  pareaRect() { ui.pick = 'areaRect'; ui.pickFor = 'pat'; renderBar(); renderPanel(); },
  pareaShape() { ui.pick = 'areaShape'; ui.pickFor = 'pat'; renderBar(); renderPanel(); },
  marea(el) { layer().mask.area = el.dataset.k || null; ui.pick = null; commit(); },
  mareaRect() { ui.pick = 'areaRect'; ui.pickFor = 'mask'; renderBar(); renderPanel(); },
  mareaShape() { ui.pick = 'areaShape'; ui.pickFor = 'mask'; renderBar(); renderPanel(); },
  bool(el) { const cs = selShapes(); if (!cs.length || cs.length > 2) return;
    if (cs.length === 2) { const key = c => doc.layers.indexOf(c.L) * 1e5 + c.L.shapes.indexOf(c.s), [a, b] = cs.slice().sort((p, q) => key(p) - key(q)); doBool(a, { s: b.s, im: I, L: b.L }, el.dataset.k, true); return; }   // la de abajo menos la de arriba
    ui.pick = 'bool'; ui.boolOp = el.dataset.k; renderBar(); renderPanel(); },
  sgroup() { const cs = selShapes().filter(c => !c.L.locked); if (cs.length < 2) return; const g = uid(); cs.forEach(c => { c.s.g = g; }); commit(); toast('Formas agrupadas. Se seleccionan y se mueven juntas.'); },
  sungroup() { const gs = new Set(selShapes().map(c => c.s.g).filter(Boolean)); if (!gs.size) return; doc.layers.forEach(L => L.shapes.forEach(x => { if (gs.has(x.g)) delete x.g; })); commit(); },
  ntype(el) { const c = findShape(ui.sel), p = c && c.s.t === 'path' && c.s.pts[ui.selNode]; if (!p) return; p[2] = el.dataset.k === 'corner' ? 1 : 0; commit(); },
  ntoggle() { const c = findShape(ui.sel), p = c && c.s.t === 'path' && c.s.smooth && c.s.pts[ui.selNode]; if (!p) return; p[2] = p[2] ? 0 : 1; commit(); },
  nauto() { const c = findShape(ui.sel), p = c && c.s.t === 'path' && c.s.pts[ui.selNode]; if (!p) return; p.length = Math.min(p.length, 3); commit(); },
  nhere() { const c = findShape(ui.sel); if (c && c.s.t === 'path' && ui.ctxPt) insertNode(c, ui.ctxPt); },
  ssmooth() { const c = findShape(ui.sel); if (!c || c.s.t !== 'path') return; c.s.smooth = true; commit(); },
  nedit() { const c = findShape(ui.sel); if (!c || c.s.t !== 'path' || selIds().length !== 1) return; ui.nodeFor = nodeOn() ? null : ui.sel; ui.selNode = -1; renderAll(); },
  nadd() { const c = findShape(ui.sel); if (!c || c.s.t !== 'path' || ui.selNode < 0) return; const s = c.s, n = s.pts.length; let i = ui.selNode;
    if (!s.closed && i >= n - 1) i = n - 2; const a = s.pts[i], b = s.pts[(i + 1) % n]; s.pts.splice(i + 1, 0, [r3((a[0] + b[0]) / 2), r3((a[1] + b[1]) / 2)]); ui.selNode = i + 1; commit(); },
  ndel() { const c = findShape(ui.sel); if (!c || c.s.t !== 'path' || ui.selNode < 0) return; const min = c.s.closed ? 3 : 2;
    if (c.s.pts.length <= min) { toast(`Un trazado necesita al menos ${min} nodos. Para quitarlo entero, bórralo.`); return; } c.s.pts.splice(ui.selNode, 1); ui.selNode = Math.min(ui.selNode, c.s.pts.length - 1); commit(); },
  njoin() { if (!findShape(ui.sel)) return; ui.pick = ui.pick === 'join' ? null : 'join'; renderBar(); renderPanel(); },
  ncut() { const c = findShape(ui.sel); if (!c || c.s.t !== 'path') return; const s = c.s, i = ui.selNode, n = s.pts.length; if (i < 0) return;
    if (s.closed) { s.pts = s.pts.slice(i).concat(s.pts.slice(0, i), [s.pts[i].slice()]); s.closed = false; ui.selNode = 0; }
    else { if (i === 0 || i === n - 1) { toast('Elige un nodo intermedio: por un extremo no hay nada que cortar.'); return; }
      const b = clone(s); b.id = uid(); b.pts = s.pts.slice(i).map(p => p.slice()); s.pts = s.pts.slice(0, i + 1); c.L.shapes.splice(c.i + 1, 0, b); ui.selNode = -1; toast('Trazado partido en dos.'); }
    commit(); },
  snodes() { const c = findShape(ui.sel); if (!c || !toPath(c)) return; ui.selNode = -1; commit(); },
  sglyph() { const c = findShape(ui.sel); if (!c) return; const g = cmdsToGlyph(shapeCmds(c.s), c.s); c.L.shapes[c.i] = g; ui.sel = g.id; ui.selNode = -1; commit(); toast('Convertido en motivo: arrastra su tirador para girarlo y escalarlo.'); },
  libAdd(el) { const at = ui.dropAt; ui.dropAt = null;   // dropAt: punto del lienzo si el motivo viene de arrastrar y soltar
    const m = LIB.find(x => x.id === el.dataset.id) || userMotifs.find(x => x.id === el.dataset.id); if (!m) return; if (draft) finishDraft(true); const L = layer(), P = L.pat;
    if (L.locked || !L.visible) { toast(`La capa «${L.name}» está ${L.locked ? 'bloqueada' : 'oculta'}. Elige otra o desbloquéala.`); return; }
    const { w, h } = doc.card, st = ui.style, ink = st.stroke || st.fill || (doc.swatches.find(x => x.id !== doc.bg) || doc.swatches[0]).id; let cx, cy, r = 5;
    if (P.on) { cx = P.ox; cy = P.oy; if (!L.shapes.length && m.tw) { r = 2; P.dx = r3(m.tw * r); if (m.th) P.dy = r3(m.th * r); if (m.mode) P.mode = m.mode; } else r = r3(Math.max(0.5, Math.min(P.dx, P.mode === 'hex' ? P.dx * 0.866 : P.dy) * 0.36)); }
    else if (at) { cx = ui.grid ? Math.round(at[0] / ui.gridStep) * ui.gridStep : r3(at[0]); cy = ui.grid ? Math.round(at[1] / ui.gridStep) * ui.gridStep : r3(at[1]); }
    else if (L.sym.radial.on) { cx = L.sym.radial.cx; cy = r3(L.sym.radial.cy - 9); }
    else if (L.sym.card !== 'none') { cx = -Math.round(w / 4); cy = -Math.round(h / 4); }
    else { cx = clamp(Math.round(view.x + W / view.k / 2), -w/2 + 6, w/2 - 6); cy = clamp(Math.round(view.y + H / view.k / 2), -h/2 + 6, h/2 - 6); }
    const s = { id: uid(), t: 'glyph', d: m.d, cx, cy, r, rot: 0, flip: false, stroke: m.fill ? null : ink, fill: m.fill ? ink : null, sw: st.sw, cap: 'round', join: 'round' };
    L.shapes.push(s); ui.tool = 'select'; ui.sel = s.id; ui.selNode = -1; commit(); },
  motImport() { $('#motFile').click(); },
  motDel(el) { setUserMotifs(userMotifs.filter(m => m.id !== el.dataset.id)); saveMotifs(); renderLib(); },
  smot() { const c = findShape(ui.sel); if (!c) return; addUserMotif(shapeCmds(c.s), !!c.s.fill, T('Mi motivo ' + (userMotifs.length + 1))); },
  lmot() { const cmds = []; let fill = false; for (const s of layer().shapes) { cmds.push(...shapeCmds(s)); if (s.fill) fill = true; }
    if (!cmds.length) { toast('La capa no tiene nada que guardar.'); return; } addUserMotif(cmds, fill, T('Mi motivo ' + (userMotifs.length + 1))); },
  pcenter() { moveOrigin(layer(), areaCenter(layer())); commit(); },
  porigin() { ui.pick = 'origin'; renderBar(); },
  spat() { const c = findShape(ui.sel); if (!c) return; const bb = geom(c.s).bb, L = mkLayer('Patrón'), sw = c.s.stroke ? c.s.sw : 0;
    Object.assign(L.pat, { on: true, ox: r3((bb[0]+bb[2])/2), oy: r3((bb[1]+bb[3])/2), dx: Math.max(1.5, Math.ceil((bb[2]-bb[0]+sw) * 1.5)), dy: Math.max(1.5, Math.ceil((bb[3]-bb[1]+sw) * 1.5)) });
    c.L.shapes.splice(c.i, 1); L.shapes.push(c.s); doc.layers.splice(doc.layers.indexOf(c.L) + 1, 0, L); ui.layerId = L.id; commit();
    toast('Capa de patrón creada. Ajusta la distribución en «Relleno con patrón».'); },
  ldup() { const L = clone(layer()); L.id = uid(); L.name += ' ' + T('copia'); L.shapes.forEach(s => { s.id = uid(); }); doc.layers.splice(doc.layers.indexOf(layer()) + 1, 0, L); ui.layerId = L.id; ui.sel = null; commit(); },
  lup() { const L = layer(), a = doc.layers, i = a.indexOf(L); let j = i + 1; if (j >= a.length) return;   // una capa suelta salta el grupo entero
    if (!L.grp) { const g = a[j].grp; if (g) while (j + 1 < a.length && a[j + 1].grp === g) j++; } else if (a[j].grp !== L.grp) return;
    a.splice(j, 0, a.splice(i, 1)[0]); commit(); },
  ldown() { const L = layer(), a = doc.layers, i = a.indexOf(L); let j = i - 1; if (j < 0) return;
    if (!L.grp) { const g = a[j].grp; if (g) while (j - 1 >= 0 && a[j - 1].grp === g) j--; } else if (a[j].grp !== L.grp) return;
    a.splice(j, 0, a.splice(i, 1)[0]); commit(); },
  ltoggle(el) { const id = el.dataset.id; ui.openLayers.has(id) ? ui.openLayers.delete(id) : ui.openLayers.add(id); renderPanel(); },
  gtoggle(el) { const id = el.dataset.id; ui.collapsed.has(id) ? ui.collapsed.delete(id) : ui.collapsed.add(id); renderPanel(); },
  gvis(el) { const m = doc.layers.filter(l => l.grp === el.dataset.id), on = !m.some(l => l.visible); m.forEach(l => { l.visible = on; }); commit(); },
  glock(el) { const m = doc.layers.filter(l => l.grp === el.dataset.id), on = !m.every(l => l.locked); m.forEach(l => { l.locked = on; });
    const c = findShape(ui.sel); if (on && c && c.L.grp === el.dataset.id) ui.sel = null; commit(); },
  gnew(el) { const Ls = layerTargets(el.dataset.id), g = { id: uid(), name: T('Grupo ' + (doc.groups.length + 1)) }; if (!Ls.length) return; doc.groups.push(g); Ls.forEach(l => { l.grp = g.id; }); ui.layerSel = []; commit(); },
  gadd(el) { const Ls = layerTargets(el.dataset.id); if (!Ls.length) return; Ls.forEach(l => { l.grp = el.dataset.gid; }); ui.collapsed.delete(el.dataset.gid); ui.layerSel = []; commit(); },
  gout(el) { layerTargets(el.dataset.id).forEach(l => { delete l.grp; }); commit(); },
  gdel(el) { doc.layers.forEach(l => { if (l.grp === el.dataset.id) delete l.grp; }); commit(); },
  lrename(el) { const sp = document.querySelector(`.lname[data-id="${el.dataset.id}"]`); if (sp) startRename(sp); },
  grename(el) { const sp = document.querySelector(`.gname[data-gid="${el.dataset.id}"]`); if (sp) startRename(sp); },
  ldel() { if (doc.layers.length < 2) return; const i = doc.layers.indexOf(layer()); doc.layers.splice(i, 1); ui.layerId = doc.layers[Math.max(0, i - 1)].id; ui.sel = null; commit(); toast('Capa eliminada. Ctrl+Z la recupera.'); },
  card(el) { layer().sym.card = el.dataset.k; commit(); },
  radCenter() { const R = layer().sym.radial; R.cx = 0; R.cy = 0; commit(); },
  radPick() { ui.pick = 'center'; renderBar(); },
  setStroke(el) { setStyleKey('stroke', el.dataset.id || null); },
  setFill(el) { setStyleKey('fill', el.dataset.id || null); },
  sdup() { dupSel(); },
  salign(el) { const cs = selShapes().filter(c => !c.L.locked); if (!cs.length) return; const k = el.dataset.k, w = doc.card.w, h = doc.card.h, ref = cs.length > 1 ? selBox(cs) : [-w / 2, -h / 2, w / 2, h / 2];   // con varias formas se alinean entre sí; con una, con el corte de la carta
    cs.forEach(c => { const bb = geom(c.s).bb; let dx = 0, dy = 0;
      if (k === 'l') dx = ref[0] - bb[0]; else if (k === 'r') dx = ref[2] - bb[2]; else if (k === 'ch') dx = (ref[0] + ref[2]) / 2 - (bb[0] + bb[2]) / 2;
      if (k === 't') dy = ref[1] - bb[1]; else if (k === 'b') dy = ref[3] - bb[3]; else if (k === 'cv') dy = (ref[1] + ref[3]) / 2 - (bb[1] + bb[3]) / 2;
      moveShape(c.s, dx, dy); });
    commit(); },
  srot(el) { if (selIds().length > 1) { eachSel(() => ACT.srot(el)); return; }
    const c = findShape(ui.sel); if (!c || c.L.locked) return; const s = c.s, k = el.dataset.k, flip = k === 'fh' || k === 'fv', deg = flip ? 0 : +k, a = deg * Math.PI / 180;
    if (!flip && (s.t === 'rect' || s.t === 'ell') && Math.abs(deg) % 90) { ACT.snodes(); return ACT.srot(el); }   // un ángulo libre necesita nodos
    if (s.t === 'glyph' || s.t === 'poly') { if (k === 'fh') s.rot = -s.rot; else if (k === 'fv') s.rot = Math.PI - s.rot; else s.rot += a; if (flip && s.t === 'glyph') s.flip = !s.flip; }
    else if (s.t === 'path') { const bb = geom(s).bb, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, cs = Math.cos(a), sn = Math.sin(a);
      s.pts = s.pts.map(p => { const q = p.slice(); let x = p[0] - cx, y = p[1] - cy, hx = p[3], hy = p[4];
        if (k === 'fh') { x = -x; if (hx != null) hx = -hx; } else if (k === 'fv') { y = -y; if (hy != null) hy = -hy; } else { [x, y] = [x * cs - y * sn, x * sn + y * cs]; if (hx != null) [hx, hy] = [hx * cs - hy * sn, hx * sn + hy * cs]; }
        q[0] = r3(cx + x); q[1] = r3(cy + y); if (hx != null) { q[3] = r3(hx); q[4] = r3(hy); } return q; }); }
    else if (s.t === 'rect') { if (!flip && Math.abs(deg) % 180 === 90) { const cx = s.x + s.w / 2, cy = s.y + s.h / 2; [s.w, s.h] = [s.h, s.w]; s.x = r3(cx - s.w / 2); s.y = r3(cy - s.h / 2); } }
    else if (s.t === 'ell') { if (!flip && Math.abs(deg) % 180 === 90) [s.rx, s.ry] = [s.ry, s.rx]; }
    else if (s.t === 'lat') { if (!flip) s.ang = ((s.ang + deg) % 180 + 180) % 180; }
    commit(); },
  scenter() { const cs = selShapes().filter(c => !c.L.locked); if (!cs.length) return; const bb = selBox(cs); cs.forEach(c => moveShape(c.s, -(bb[0] + bb[2]) / 2, -(bb[1] + bb[3]) / 2)); commit(); },
  sfront() { arrangeSel('front'); },
  sback() { arrangeSel('back'); },
  sdel() { delSel(); },
  undo() { undo(); }, redo() { redo(); },
  desel() { ui.sel = null; ui.selNode = -1; renderAll(); },
  copy() { copySel(); }, cut() { if (copySel()) { const cs = selShapes().filter(c => !c.L.locked); cs.forEach(c => c.L.shapes.splice(c.L.shapes.indexOf(c.s), 1)); if (cs.length) { ui.sel = null; ui.selNode = -1; commit(); } } }, paste() { pasteClip(); },
  sraise() { arrangeSel('raise'); },
  slower() { arrangeSel('lower'); },
  inkAdd() { doc.swatches.push({ id: uid(), name: T('Tinta ' + doc.swatches.length), hex: '#1a1a1a', cmyk: [0,0,0,100], auto: false }); commit(); },
  inkDel(el) { if (!inkUsed(el.dataset.id) && doc.swatches.length > 1) { doc.swatches = doc.swatches.filter(s => s.id !== el.dataset.id); if (!swatch(ui.style.stroke)) ui.style.stroke = doc.swatches[0].id; if (!swatch(ui.style.fill)) ui.style.fill = null; commit(); } },
  inkAuto(el) { const s = swatch(el.dataset.id); s.auto = !s.auto; if (!s.auto) s.cmyk = hexToCmyk(s.hex); commit(); },
  refClear() { ui.ref = null; renderAll(); }
};
export let clip = null;   // copia interna de un trazado (Ctrl+C / Ctrl+V)
export function copySel() { const cs = selShapes(); if (!cs.length) return false; clip = cs.map(c => clone(c.s)); return true; }
export function pasteClip() {
  if (!clip) return; if (draft) finishDraft(true); const L = layer();
  if (L.locked || !L.visible) { toast(`La capa «${L.name}» está ${L.locked ? 'bloqueada' : 'oculta'}. Elige otra o desbloquéala.`); return; }
  const d = ui.grid ? Math.max(ui.gridStep, 1) : 1, gmap = {}, out = clip.map(c0 => { const sh = clone(c0); sh.id = uid(); if (sh.g) sh.g = gmap[sh.g] || (gmap[sh.g] = uid()); moveShape(sh, d, d); return sh; });
  clip = out.map(clone); out.forEach(sh => L.shapes.push(sh)); ui.tool = 'select'; setSel(out.map(sh => sh.id)); commit();
}
export function dupSel() {
  const cs = selShapes(); if (!cs.length) return; const d = ui.grid ? Math.max(ui.gridStep, 1) : 1, gmap = {}, ids = [];
  cs.forEach(c => { const sh = clone(c.s); sh.id = uid(); if (sh.g) sh.g = gmap[sh.g] || (gmap[sh.g] = uid()); moveShape(sh, d, d); c.L.shapes.splice(c.L.shapes.indexOf(c.s) + 1, 0, sh); ids.push(sh.id); });
  setSel(ids); commit();
}
export function delSel() { const cs = selShapes().filter(c => !c.L.locked); if (cs.length > 1) { cs.forEach(c => c.L.shapes.splice(c.L.shapes.indexOf(c.s), 1)); ui.sel = null; ui.selNode = -1; commit(); return; }
  const c = findShape(ui.sel); if (!c) return;
  if (c.s.t === 'path' && ui.selNode >= 0 && c.s.pts.length > 2) { c.s.pts.splice(ui.selNode, 1); ui.selNode = -1; }
  else { c.L.shapes.splice(c.i, 1); ui.sel = null; ui.selNode = -1; }
  commit(); }
[panel, side].forEach(p => p.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) { if (b.disabled) return; const fn = ACT[b.dataset.act]; if (fn) fn(b, e); return; }
  const sr = e.target.closest('.srow');   // clic en un objeto de la lista de capas
  if (sr) { if (draft) finishDraft(true); const Ls = byId(sr.dataset.layer), id = sr.dataset.shape; if (!Ls) return; ui.layerId = Ls.id; ui.layerSel = []; const sh = Ls.shapes.find(x => x.id === id), grp = sh ? groupMembers(sh).map(x => x.id) : [id];
    if (e.shiftKey || e.metaKey || e.ctrlKey) { const now = selIds(), on = grp.every(x => now.includes(x)); setSel(on ? now.filter(x => !grp.includes(x)) : now.concat(grp.filter(x => !now.includes(x))), on ? undefined : id); } else setSel(grp, id);
    renderAll(); return; }
  const row = e.target.closest('.lrow');
  if (row && (e.shiftKey || e.metaKey || e.ctrlKey)) { const id = row.dataset.layer; if (id !== ui.layerId) { const i = ui.layerSel.indexOf(id); if (i >= 0) ui.layerSel.splice(i, 1); else ui.layerSel.push(id); } renderPanel(); return; }
  if (row && row.dataset.layer !== ui.layerId) { if (draft) finishDraft(true); ui.layerId = row.dataset.layer; ui.layerSel = []; ui.sel = null; ui.selNode = -1; renderAll(); }
  else if (row && ui.layerSel.length) { ui.layerSel = []; renderPanel(); }
}));
[panel, side].forEach(p => { p.addEventListener('input', e => { const h = HND[e.target.id]; if (h) h(e.target, false); }); p.addEventListener('change', e => { const h = HND[e.target.id]; if (h) h(e.target, true); }); });
