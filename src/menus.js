import { $, dist, esc } from './util.js';
import { doc, draft, drag, side, svg, ui, view } from './state.js';
import { byId, findShape, layer, selIds, selShapes } from './document.js';
import { pick } from './geometry.js';
import { handles } from './handles.js';
import { hi, hist } from './history.js';
import { renderAll, renderView, toDoc } from './render.js';
import { renderBar } from './bar.js';
import { symIcon } from './panels.js';
import { ACT, clip } from './actions.js';
import { finishDraft, nearSeg } from './tools.js';
import { darkMq, saveSettings, setSettings, settings, SETTINGS0 } from './i18n.js';
import { applyLang, applyTheme, setSetting, syncSettingsForm } from './settings.js';
import { platform } from './platform.js';

/* Menús contextuales, menús desplegables y diálogo de ajustes. */
export const ctxMenu = document.createElement('div'); ctxMenu.className = 'menu ctx'; ctxMenu.id = 'ctxMenu'; ctxMenu.setAttribute('role', 'menu'); ctxMenu.hidden = true; document.body.appendChild(ctxMenu);
export function showCtx(items, e) {
  ctxMenu.innerHTML = items.map(it => !it ? '<div class="msep" role="separator"></div>' : typeof it === 'string' ? `<div class="mhead">${it}</div>`
    : `<button type="button" class="mi" role="menuitem" data-act="${it[0]}"${it[2] != null ? ` data-id="${it[2]}"` : ''}${it[3] ? ` data-gid="${it[3]}"` : ''}${it[4] ? ' disabled' : ''}>${esc(it[1])}</button>`).join('');
  ctxMenu.hidden = false; const r = ctxMenu.getBoundingClientRect();
  ctxMenu.style.left = Math.max(4, Math.min(e.clientX, innerWidth - r.width - 4)) + 'px'; ctxMenu.style.top = Math.max(4, Math.min(e.clientY, innerHeight - r.height - 4)) + 'px';
}
svg.addEventListener('contextmenu', e => {   // clic derecho sobre un nodo o un tramo del trazado seleccionado
  e.preventDefault(); if (ui.tool !== 'select' || ui.pick || draft || drag) return; closeMenus();
  const raw = toDoc(e), cur = findShape(ui.sel);
  if (cur && !cur.L.locked && cur.s.t === 'path') {
    let bi = -1, bd = 7 / view.k; handles(cur.s).forEach((h, i) => { const d = dist(raw, h); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0) { ui.selNode = bi; ui.nodeFor = ui.sel; renderAll(); const p = cur.s.pts[bi], min = cur.s.closed ? 3 : 2;
      showCtx([['nadd', 'Añadir nodo'], ['ndel', 'Borrar nodo', null, null, cur.s.pts.length <= min], ...(cur.s.smooth ? [['ntoggle', p[2] ? 'Nodo suave' : 'Nodo en esquina']] : []), ['ncut', 'Cortar aquí']], e); return; }
    if (nearSeg(cur, raw)) { ui.ctxPt = raw; showCtx([['nhere', 'Añadir nodo aquí']], e); return; } }
  const hit = pick(raw); if (hit) { ui.sel = hit.s.id; ui.selNode = -1; ui.layerId = hit.L.id; renderAll(); }
});
side.addEventListener('contextmenu', e => {
  const row = e.target.closest('.lrow, .grow'); if (!row) return; e.preventDefault(); closeMenus(); let items;
  if (row.classList.contains('grow')) { const id = row.dataset.group, m = doc.layers.filter(l => l.grp === id);
    items = [['grename', 'Cambiar nombre', id], ['gvis', m.some(l => l.visible) ? 'Ocultar' : 'Mostrar', id], ['glock', m.every(l => l.locked) ? 'Desbloquear' : 'Bloquear', id], null, ['gdel', 'Desagrupar', id]]; }
  else { const L = byId(row.dataset.layer); if (!L) return;
    if (L.id !== ui.layerId) { if (draft) finishDraft(true); ui.layerSel = ui.layerSel.includes(L.id) ? ui.layerSel.filter(x => x !== L.id).concat(ui.layerId) : []; ui.layerId = L.id; ui.sel = null; ui.selNode = -1; renderAll(); }
    items = [['lrename', 'Cambiar nombre', L.id], ['lvis', L.visible ? 'Ocultar' : 'Mostrar', L.id], ['llock', L.locked ? 'Desbloquear' : 'Bloquear', L.id], null, 'Añadir al grupo', ['gnew', 'Nuevo grupo', L.id],
      ...(doc.groups || []).filter(g => g.id !== L.grp).map(g => ['gadd', 'Añadir a «' + g.name + '»', L.id, g.id]), ...(L.grp ? [['gout', 'Quitar del grupo', L.id]] : []),
      null, ['ldup', 'Duplicar', L.id], ['ldel', 'Eliminar', L.id, null, doc.layers.length < 2]]; }
  showCtx(items, e);
});
ctxMenu.addEventListener('click', e => { const it = e.target.closest('.mi[data-act]'); if (!it || it.disabled) return; ctxMenu.hidden = true; const fn = ACT[it.dataset.act]; if (fn) fn(it, e); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ctxMenu.hidden) { ctxMenu.hidden = true; e.stopPropagation(); } }, true);
/* menús desplegables: el del logo (proyecto) y el de vista */
export const menus = [['bMenu', 'mainMenu', true], ['bEdit', 'editMenu', true], ['bObject', 'objMenu', true], ['bAlign', 'alignMenu', true], ['bRotate', 'rotateMenu', true], ['bArrange', 'arrangeMenu', true], ['bBool', 'boolMenu', true], ['bView', 'viewMenu', false], ['bAddLayer', 'addMenu', true]];
$('#addMenu').innerHTML = [['none', 'Libre'], ['long', 'Longitudinal'], ['quad', '4 esquinas'], ['rot2', 'Giro 180°'], ['radial', 'Radial'], ['pattern', 'Patrón']].map(([k, n]) => `<button type="button" class="mi" role="menuitem" data-act="ladd" data-k="${k}">${symIcon(k, true)}${n}</button>`).join('');
export function menuState() {   // activa o desactiva cada orden según lo que haya seleccionado
  const n = selIds().length, c = n === 1 ? findShape(ui.sel) : null, s = c && c.s, i = doc.layers.indexOf(layer()), ok = {
    undo: hi > 0, redo: hi < hist.length - 1, sel: n > 0, one: n === 1, multi: n > 1, bool: n === 1 || n === 2, grouped: selShapes().some(x => x.s.g), clip: !!clip, glyphable: !!s && s.t !== 'glyph' && s.t !== 'lat', nodable: !!s && (s.t === 'rect' || s.t === 'ell' || s.t === 'poly'), node: !!s && s.t === 'path' && ui.selNode >= 0, path: !!s && s.t === 'path', openpath: !!s && s.t === 'path' && !s.closed,
    layerup: i < doc.layers.length - 1, layerdown: i > 0, layers2: doc.layers.length > 1 };
  document.querySelectorAll('.menu [data-need]').forEach(b => { const n = b.dataset.need; b.disabled = n ? !ok[n] : false; });
}
export function closeMenus(except) { ctxMenu.hidden = true; menus.forEach(([b, m]) => { if (m !== except) { $('#' + m).hidden = true; $('#' + b).setAttribute('aria-expanded', 'false'); } }); }
menus.forEach(([b, m, closeOnPick]) => {
  $('#' + b).addEventListener('click', () => { const el = $('#' + m), open = el.hidden; closeMenus(open ? m : null); if (open) menuState(); el.hidden = !open; $('#' + b).setAttribute('aria-expanded', String(open)); if (open) { const f = el.querySelector('button'); if (f && closeOnPick) f.focus({ preventScroll: true }); } });
  $('#' + m).addEventListener('click', e => { const it = e.target.closest('.mi[data-act]'); if (it && !it.disabled) { closeMenus(); const fn = ACT[it.dataset.act]; if (fn && !$('#' + m).closest('#side')) fn(it, e); } /* los menús dentro de #side ya los atiende su propio panel */ else if (closeOnPick && e.target.closest('.mi:not(.has-sub)')) closeMenus(); });
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('.menuwrap, #ctxMenu')) closeMenus(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menus.some(([, m]) => !$('#' + m).hidden)) { const b = menus.find(([, m]) => !$('#' + m).hidden)[0]; closeMenus(); $('#' + b).focus(); e.stopPropagation(); } }, true);
$('#bOpen').addEventListener('click', () => platform.openProject ? platform.openProject() : $('#fOpen').click());
$('#bSettings').addEventListener('click', () => { if (draft) finishDraft(true); syncSettingsForm(); $('#dlgSet').showModal(); });
$('#setClose').addEventListener('click', () => $('#dlgSet').close());
$('#setReset').addEventListener('click', () => { setSettings({ ...SETTINGS0 }); saveSettings(); applyTheme(); applyLang(); applyEditorDefaults(true); syncSettingsForm(); });
document.querySelectorAll('#dlgSet input[name=lang], #dlgSet input[name=theme]').forEach(r => r.addEventListener('change', () => { if (!r.checked) return; setSetting(r.name, r.value, r.name === 'theme' ? applyTheme : applyLang); }));
$('#setStep').addEventListener('change', e => { setSetting('step', +e.target.value); applyEditorDefaults(true); });
$('#setMagnet').addEventListener('change', e => { setSetting('magnet', e.target.checked); applyEditorDefaults(true); });
$('#setGuides').addEventListener('change', e => { setSetting('guides', e.target.checked); applyEditorDefaults(true); });
if (darkMq) (darkMq.addEventListener ? darkMq.addEventListener('change', applyTheme) : darkMq.addListener(applyTheme));
export function applyEditorDefaults(live) {
  ui.gridStep = settings.step; ui.magnet = settings.magnet; ui.guides = settings.guides; $('#selStep').value = String(settings.step);
  if (live) { renderView(); renderBar(); }
}
