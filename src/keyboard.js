import { $, r3 } from './util.js';
import { draft, setDraft, setDrag, svg, ui } from './state.js';
import { findShape, nodeOn, selIds } from './document.js';
import { moveShape } from './handles.js';
import { commit, redo, undo } from './history.js';
import { fit, live, render, renderAll, renderOverlay, renderView, zoomAt } from './render.js';
import { renderBar, setCursor, setTool } from './bar.js';
import { renderPanel } from './inspector.js';
import { ACT, clip, copySel, delSel, dupSel, pasteClip } from './actions.js';
import { finishDraft } from './tools.js';
import { agBusy } from './agent.js';

/* ---------- teclado ---------- */
export let spaceDown = false;
window.addEventListener('keydown', e => {
  const t = e.target, tag = t && t.tagName, typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
  if ($('#dlg').open || $('#dlgSet').open || $('#dlgConfirm').open || agBusy) return;
  if (typing) { if (e.key === 'Escape' || (e.key === 'Enter' && tag === 'INPUT')) t.blur(); return; }
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod) {
    if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (k === 'y') { e.preventDefault(); redo(); }
    else if (k === 'd') { e.preventDefault(); dupSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ACT.lup(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); ACT.ldown(); }
    else if (k === 'g') { e.preventDefault(); if (e.shiftKey) ACT.sungroup(); else if (selIds().length > 1) ACT.sgroup(); else if (ui.layerSel.length) ACT.gnew({ dataset: { id: ui.layerId } }); }
    else if (k === 'c') { if (copySel()) e.preventDefault(); }
    else if (k === 'x') { if (findShape(ui.sel)) { e.preventDefault(); ACT.cut(); } }
    else if (k === 'v') { if (clip) { e.preventDefault(); pasteClip(); } }
    else if (e.key === ']' || e.key === '}') { e.preventDefault(); (e.shiftKey ? ACT.sfront : ACT.sraise)(); }
    else if (e.key === '[' || e.key === '{') { e.preventDefault(); (e.shiftKey ? ACT.sback : ACT.slower)(); }
    else if (k === '0') { e.preventDefault(); ui.autoFit = true; fit(); renderView(); renderBar(); }
    else if (k === '=' || k === '+') { e.preventDefault(); zoomCenter(1.25); }
    else if (k === '-') { e.preventDefault(); zoomCenter(0.8); }
    return;
  }
  if (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === ' ') { e.preventDefault(); if (!spaceDown) { spaceDown = true; setCursor(); } return; }
  if (e.key === 'Escape') { if (ui.pick) { ui.pick = null; setDrag(null); renderOverlay(); renderBar(); renderPanel(); } else if (draft) { setDraft(null); setDrag(null); ui.cursor = null; render(); } else if (nodeOn()) { ui.nodeFor = null; ui.selNode = -1; renderAll(); } else if (ui.sel) { ui.sel = null; ui.selNode = -1; renderAll(); } return; }
  if (e.key === 'Enter') { if (draft && ui.tool === 'pen') finishDraft(); else if (ui.tool === 'select' && selIds().length === 1 && findShape(ui.sel).s.t === 'path') ACT.nedit(); return; }
  if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); if (draft && ui.tool === 'pen') { draft.pts.pop(); if (!draft.pts.length) { setDraft(null); ui.cursor = null; render(); } else live(draft); } else delSel(); return; }
  if (e.key.startsWith('Arrow')) { const c = findShape(ui.sel); if (!c || c.L.locked) return; e.preventDefault(); const st = (ui.grid ? ui.gridStep : 0.1) * (e.shiftKey ? 10 : 1);
    const dx = e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, dy = e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0;
    if (c.s.t === 'path' && ui.selNode >= 0) { const p = c.s.pts[ui.selNode]; p[0] = r3(p[0] + dx); p[1] = r3(p[1] + dy); } else moveShape(c.s, dx, dy); commit(); return; }
  const map = { v: 'select', p: 'pen', b: 'free', l: 'line', r: 'rect', e: 'ell', g: 'poly', t: 'lat', h: 'hand' };
  if (map[k] && !e.altKey) setTool(map[k]);
});
window.addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; setCursor(); } });
export function zoomCenter(fac) { const r = svg.getBoundingClientRect(); zoomAt(r.left + r.width/2, r.top + r.height/2, fac); }
