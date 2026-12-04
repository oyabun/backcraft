import { PERF, timed } from './util.js';
import { doc, geomCache, KEY, planCache, setDoc, setDraft, setDrag, ui } from './state.js';
import { byId, findShape, PAT0 } from './document.js';
import { fit, renderAll } from './render.js';
import { normGroups } from './panels.js';
import { platform } from './platform.js';

/* ---------- historial y guardado ---------- */
export let hist = [], hi = -1, ver = 0;
export const layerSig = new Map();   // id de capa -> { ls: JSON de la capa, ps: lo que afecta a su plan, ids: formas que tenía }
export function invalidate() {
  ver++; const seen = new Set(), card = JSON.stringify(doc.card);
  for (const L of doc.layers) { seen.add(L.id); const ls = JSON.stringify(L), ps = JSON.stringify([L.sym, L.pat, L.mask]) + card, c = layerSig.get(L.id);
    if (!c || c.ls !== ls) { if (c) c.ids.forEach(id => geomCache.delete(id)); L.shapes.forEach(sh => geomCache.delete(sh.id)); }
    if (!c || c.ps !== ps) planCache.delete(L.id);
    layerSig.set(L.id, { ls, ps, ids: L.shapes.map(sh => sh.id) }); }
  for (const [id, c] of layerSig) if (!seen.has(id)) { c.ids.forEach(x => geomCache.delete(x)); planCache.delete(id); layerSig.delete(id); }
}
export let persistT = 0, persistJ = null;   // el autoguardado espera a que haya una pausa; se fuerza al salir de la página
export function persist(j) { persistJ = j || null; clearTimeout(persistT); persistT = setTimeout(flushPersist, 400); }
export function flushPersist() { if (!persistT) return; clearTimeout(persistT); persistT = 0; try { localStorage.setItem(KEY, persistJ || JSON.stringify(doc)); } catch (e) {} persistJ = null; }
window.addEventListener('pagehide', flushPersist); document.addEventListener('visibilitychange', () => { if (document.hidden) flushPersist(); });
export function commit() { if (ui.batch) return; ui.dirty = true; normGroups(); invalidate(); const j = JSON.stringify(doc); if (hist[hi] !== j) { hist.length = hi + 1; hist.push(j); if (hist.length > 150) hist.shift(); let tot = 0; for (const x of hist) tot += x.length; while (hist.length > 2 && tot > 2e7) tot -= hist.shift().length; hi = hist.length - 1; } persist(j); renderAll(); }
export function restore(i) { hi = i; setDoc(JSON.parse(hist[hi])); setDraft(null); setDrag(null); ui.cursor = null; if (!byId(ui.layerId)) ui.layerId = doc.layers[doc.layers.length-1].id; if (!findShape(ui.sel)) { ui.sel = null; ui.selNode = -1; } invalidate(); persist(); renderAll(); }
export const undo = () => { if (hi > 0) restore(hi - 1); };
export const redo = () => { if (hi < hist.length - 1) restore(hi + 1); };
export function loadDoc(d, keepHistory) { setDoc(d); doc.groups = doc.groups || []; for (const L of doc.layers) { L.pat = Object.assign({}, PAT0, L.pat || {}); L.mask = Object.assign({ area: null, inv: false }, L.mask || {}); } ui.layerId = doc.layers[doc.layers.length-1].id; ui.sel = null; ui.selNode = -1; setDraft(null);
  ui.style.stroke = doc.sample ? 'paper' : (doc.swatches.find(s => s.id !== doc.bg) || doc.swatches[0]).id; ui.style.fill = null;
  if (!keepHistory) { hist = []; hi = -1; } ui.autoFit = true; fit(); commit(); ui.dirty = false; if (platform.docLoaded) platform.docLoaded(); }

if (PERF) { invalidate = timed('invalidate', invalidate); commit = timed('commit', commit); }
