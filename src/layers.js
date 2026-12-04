import { doc, side, ui } from './state.js';
import { byId } from './document.js';
import { commit } from './history.js';
import { renderPanel } from './inspector.js';

/* Panel de capas: renombrar y reordenar arrastrando. */
export function startRename(span) {
  const gid = span.dataset.gid, tgt = gid ? (doc.groups || []).find(g => g.id === gid) : byId(span.dataset.id); if (!tgt) return;
  const inp = document.createElement('input'); inp.className = 'rename'; inp.value = tgt.name; inp.maxLength = 40; inp.spellcheck = false; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Nombre de la capa');
  const dr = span.closest('[draggable]'); if (dr) dr.draggable = false;
  let done = false; const end = ok => { if (done) return; done = true; const v = inp.value.trim().slice(0, 40); if (ok && v && v !== tgt.name) { tgt.name = v; commit(); } else renderPanel(); };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') end(true); else if (e.key === 'Escape') end(false); });
  inp.addEventListener('blur', () => end(true)); inp.addEventListener('click', e => e.stopPropagation());
  span.replaceWith(inp); inp.focus(); inp.select();
}
side.addEventListener('dblclick', e => { const n = e.target.closest('.lname'); if (n) { e.preventDefault(); startRename(n); } });
/* arrastrar capas y grupos para reordenarlos: el orden de la lista es el orden de apilado */
export const membersOf = id => doc.layers.filter(l => l.grp === id);   // de abajo arriba, como doc.layers
export function dropAt(row, e) {
  const d = ui.drag; if (!d || !row) return null; const r = row.getBoundingClientRect(), f = (e.clientY - r.top) / (r.height || 1), isG = row.classList.contains('grow'), L = isG ? null : byId(row.dataset.layer);
  const gid = isG ? row.dataset.group : L && L.grp;
  if (d.type === 'layer') {
    if (L && L.id === d.id) return null;
    if (isG) { const m = membersOf(gid), top = m[m.length - 1]; return f < 0.3 ? { to: top, pos: 'before', grp: null, mark: 'before' } : { to: top, pos: 'before', grp: gid, mark: 'into' }; }
    return { to: L, pos: f < 0.5 ? 'before' : 'after', grp: L.grp || null, mark: f < 0.5 ? 'before' : 'after' };
  }
  if (gid === d.id || !gid && !L) return null;   // un grupo no se suelta sobre sí mismo
  const m = gid ? membersOf(gid) : [L], before = f < 0.5; return before ? { to: m[m.length - 1], pos: 'before', mark: 'before' } : { to: m[0], pos: 'after', mark: 'after' };
}
export const clearDrop = () => document.querySelectorAll('.drop-before,.drop-after,.drop-into,.dragging').forEach(n => n.classList.remove('drop-before', 'drop-after', 'drop-into', 'dragging'));
side.addEventListener('dragstart', e => { const row = e.target.closest && e.target.closest('.lrow, .grow'); if (!row) return;
  ui.drag = row.classList.contains('grow') ? { type: 'group', id: row.dataset.group } : { type: 'layer', id: row.dataset.layer };
  if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ui.drag.id); } catch (err) {} } row.classList.add('dragging'); });
side.addEventListener('dragover', e => { if (!ui.drag) return; const row = e.target.closest('.lrow, .grow'), p = dropAt(row, e);
  document.querySelectorAll('.drop-before,.drop-after,.drop-into').forEach(n => n.classList.remove('drop-before', 'drop-after', 'drop-into'));
  if (!p) return; e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; row.classList.add('drop-' + p.mark); });
side.addEventListener('drop', e => { const d = ui.drag; if (!d) return; const row = e.target.closest('.lrow, .grow'), p = dropAt(row, e); ui.drag = null; clearDrop(); if (!p) return; e.preventDefault();
  const items = d.type === 'group' ? membersOf(d.id) : [byId(d.id)]; if (!items.length || !items[0]) return;
  const rest = doc.layers.filter(l => !items.includes(l)), ti = rest.indexOf(p.to); if (ti < 0) return;
  rest.splice(p.pos === 'before' ? ti + 1 : ti, 0, ...items); doc.layers.splice(0, doc.layers.length, ...rest);   // la lista va de abajo arriba
  if (d.type === 'layer') items.forEach(l => { if (p.grp) l.grp = p.grp; else delete l.grp; });
  if (p.grp) ui.collapsed.delete(p.grp); commit(); });
side.addEventListener('dragend', () => { ui.drag = null; clearDrop(); });
