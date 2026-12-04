import { $, esc, PERF, timed } from './util.js';
import { doc, panel, side, ui } from './state.js';
import { byId, cmykOf, findShape, hexToCmyk, nodeOn, selIds, selShapes } from './document.js';
import { commit } from './history.js';
import { fit, renderAll, renderRef } from './render.js';
import { toast } from './bar.js';
import { bind, chk, layersHTML, maskHTML, num, numVal, patHTML, setHND, soft, symHTML } from './panels.js';
import { T } from './i18n.js';

/* Inspector: estilo, tintas, carta, referencia; renderPanel. */
export const TYPE_NAME = { path: 'Trazado', rect: 'Rectángulo', ell: 'Círculo o elipse', poly: 'Polígono', lat: 'Trama', glyph: 'Motivo' };
export const TOOL_TYPE = { pen: 'path', rect: 'rect', poly: 'poly', lat: 'lat' };
export const FIELDS = {
  path: [['smooth', 'bool', 'Curva suave por los puntos'], ['tn', 'num', 'Tensión de la curva', { min: 0, max: 3, step: 0.1 }], ['closed', 'bool', 'Cerrar el trazado'], ['round', 'num', 'Redondeo de esquinas', { min: 0, max: 50, step: 0.1 }]],
  rect: [['r', 'num', 'Radio de esquinas', { min: 0, max: 60, step: 0.1 }]],
  ell: [],
  poly: [['n', 'num', 'Lados o puntas', { min: 3, max: 60, step: 1, unit: '' }], ['star', 'bool', 'Estrella'], ['inner', 'num', 'Radio interior', { min: 5, max: 100, step: 1, unit: '%' }], ['round', 'num', 'Redondeo', { min: 0, max: 20, step: 0.1 }]],
  lat: [['gap', 'num', 'Separación', { min: 0.3, max: 30, step: 0.1 }], ['ang', 'num', 'Ángulo', { min: 0, max: 180, step: 1, unit: '°' }], ['cross', 'bool', 'Cruzada, en rombos']], glyph: [['flip', 'bool', 'Voltear en espejo']] };
export const GEO = { rect: [['x', 'X'], ['y', 'Y'], ['w', 'Ancho'], ['h', 'Alto']], lat: [['x', 'X'], ['y', 'Y'], ['w', 'Ancho'], ['h', 'Alto']], ell: [['cx', 'Centro X'], ['cy', 'Centro Y'], ['rx', 'Radio X'], ['ry', 'Radio Y']], poly: [['cx', 'Centro X'], ['cy', 'Centro Y'], ['r', 'Radio']], glyph: [['cx', 'Centro X'], ['cy', 'Centro Y'], ['r', 'Tamaño']] };
export function styleHTML() {
  const nsel = selIds().length, cur = findShape(ui.sel), s = cur && nsel === 1 ? cur.s : null, st = cur ? cur.s : ui.style, type = s ? s.t : nsel > 1 ? null : TOOL_TYPE[ui.tool];
  let h = `<p class="note"><span class="who">${nsel > 1 ? nsel + ' formas seleccionadas' : s ? TYPE_NAME[s.t] + ' seleccionado' : 'Para lo próximo que dibujes'}</span></p>`;
  if (nsel > 1) h += `<div class="row"><button class="btn sm" data-act="sgroup">Agrupar</button><button class="btn sm" data-act="sungroup"${selShapes().some(x => x.s.g) ? '' : ' disabled'}>Desagrupar</button></div>`;
  const sws = (act, val, none) => `<div class="sws">` + doc.swatches.map(w => `<button class="sw" data-act="${act}" data-id="${w.id}" style="--c:${esc(w.hex)}" aria-pressed="${val === w.id}" title="${esc(w.name)}" aria-label="${esc(w.name)}"></button>`).join('') + (none ? `<button class="sw none" data-act="${act}" data-id="" aria-pressed="${!val}" title="Ninguno" aria-label="Ninguno"></button>` : '') + `</div>`;
  h += `<div class="fld"><span>Trazo</span>${sws('setStroke', st.stroke, true)}</div>`;
  if (type !== 'lat') h += `<div class="fld"><span>Relleno</span>${sws('setFill', st.fill, true)}</div>`;
  h += `${num('stSw', 'Grosor', st.sw, { min: 0.05, max: 12, step: 0.05 })}
    <label class="fld" for="stCap"><span>Extremos</span><select class="btn sm" id="stCap">${[['round', 'Redondos'], ['butt', 'Rectos'], ['square', 'Cuadrados']].map(([v, n]) => `<option value="${v}"${st.cap === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="fld" for="stJoin"><span>Uniones</span><select class="btn sm" id="stJoin">${[['round', 'Redondas'], ['miter', 'En punta'], ['bevel', 'Biseladas']].map(([v, n]) => `<option value="${v}"${st.join === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const targets = selShapes().map(c => c.s), setSt = (k, v, fin) => { if (targets.length) targets.forEach(t => { t[k] = v; }); else ui.style[k] = v; if (fin) commit(); else if (targets.length) soft(); };
  bind('stSw', (el, fin) => setSt('sw', numVal(el, st.sw), fin));
  bind('stCap', (el, fin) => setSt('cap', el.value, fin));
  bind('stJoin', (el, fin) => setSt('join', el.value, fin));
  if (type) {
    let fh = '', bh = '';
    for (const [key, kind, label, o] of FIELDS[type]) { if (!s && key === 'closed') continue; if (key === 'tn' && !(s ? s.smooth : ui.opts.smooth)) continue;
      const id = 'sf-' + key, val = key === 'tn' ? ((s ? s.tn : ui.opts.tn) ?? 1) : s ? s[key] : ui.opts[key];
      if (kind === 'bool') bh += chk(id, label, val); else fh += num(id, label, val || 0, o);
      bind(id, (el, fin) => { const v = kind === 'bool' ? el.checked : numVal(el, val || 0); if (s) s[key] = v; else ui.opts[key] = v; if (fin) commit(); else if (s) soft(); }); }
    h += bh + fh;
  }
  if (s) {
    if (GEO[s.t]) { h += `<div class="grid2">` + GEO[s.t].map(([k, label]) => { bind('g-' + k, (el, fin) => { s[k] = numVal(el, s[k]); fin ? commit() : soft(); }); return num('g-' + k, label, s[k], { step: 0.5, min: (k === 'w' || k === 'h' || k === 'r' || k === 'rx' || k === 'ry') ? 0.1 : null }); }).join('') + `</div>`; }
    if (s.t === 'glyph' || s.t === 'poly') { h += num('g-rot', 'Giro', Math.round(s.rot * 1800 / Math.PI) / 10, { step: 5, unit: '°' }); bind('g-rot', (el, fin) => { s.rot = numVal(el, 0) * Math.PI / 180; fin ? commit() : soft(); }); }
    if (s.t === 'path' && ui.selNode >= 0 && s.pts[ui.selNode]) { const p = s.pts[ui.selNode];
      h += `<div class="grid2">${num('nd-x', 'Nodo X', p[0], { step: 0.5 })}${num('nd-y', 'Nodo Y', p[1], { step: 0.5 })}</div>`;
      bind('nd-x', (el, fin) => { p[0] = numVal(el, p[0]); fin ? commit() : soft(); }); bind('nd-y', (el, fin) => { p[1] = numVal(el, p[1]); fin ? commit() : soft(); });
      if (s.smooth) { h += chk('nd-corner', 'Nodo en esquina: la curva se quiebra aquí', !!p[2]); bind('nd-corner', (el, fin) => { p[2] = el.checked ? 1 : 0; if (fin) commit(); }); }
    }
    if (s.t === 'path') { const nd = ui.selNode < 0 ? ' disabled' : '';
      h += `<span class="lbl">Nodos</span><div class="row"><button class="btn sm" data-act="nedit" aria-pressed="${nodeOn()}" title="Muestra los nodos del trazado para moverlos y curvarlos (Intro)">Editar nodos</button><button class="btn sm" data-act="nadd"${nd} title="Inserta un nodo en el punto medio del tramo que sigue al nodo elegido">Añadir nodo</button><button class="btn sm" data-act="ndel"${nd} title="Quita el nodo elegido (Supr)">Borrar nodo</button><button class="btn sm" data-act="ncut"${nd} title="Abre un trazado cerrado o parte en dos uno abierto">Cortar aquí</button>${s.closed ? '' : `<button class="btn sm" data-act="njoin" aria-pressed="${ui.pick === 'join'}" title="Une este trazado abierto con otro por los extremos más cercanos">Unir con otro trazado</button>`}</div>`;
      const sp = ui.selNode >= 0 && s.pts[ui.selNode];
      if (!s.smooth) h += `<div class="row"><button class="btn sm" data-act="ssmooth" title="Convierte las líneas rectas en una curva que pasa por todos los nodos">Activar curva suave</button></div><p class="note">Con la curva suave activada, cada nodo muestra dos tiradores para curvarla.</p>`;
      else if (sp && !sp[2]) h += `<p class="note">Arrastra los puntos redondos junto al nodo para curvar el trazado.</p>` + (sp.length > 4 ? `<div class="row"><button class="btn sm" data-act="nauto" title="Descarta el tirador manual y vuelve a la tangente automática">Tangente automática</button></div>` : '');
      h += `<p class="note">Doble clic sobre la línea añade un nodo; doble clic sobre un nodo lo alterna entre suave y esquina. Alt+clic en un nodo o Supr lo borra.</p>`; }
    if (doc.layers.length > 1) { h += `<label class="fld" for="moveTo"><span>Pasar a la capa</span><select class="btn sm" id="moveTo"><option value="">${esc(cur.L.name)}</option>${doc.layers.filter(l => l !== cur.L).map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select></label>`;
      bind('moveTo', (el, fin) => { const T = byId(el.value); if (!fin || !T) return; cur.L.shapes.splice(cur.L.shapes.indexOf(s), 1); T.shapes.push(s); ui.layerId = T.id; commit(); }); }
    h += `<p class="note">Duplicar, ordenar, alinear, convertir y combinar formas: menús Editar y Objeto.</p>`;
  }
  return h;
}
export function inkUsed(id) { if (doc.bg === id) return true; return doc.layers.some(L => L.shapes.some(s => s.stroke === id || s.fill === id)); }
export function inksHTML() {
  let h = '';
  for (const s of doc.swatches) { const c = cmykOf(s), used = inkUsed(s.id);
    h += `<div class="ink"><div class="row" style="flex-wrap:nowrap"><input type="color" id="ink-c-${s.id}" value="${esc(s.hex)}" aria-label="Color en pantalla"><input class="nm" id="ink-n-${s.id}" value="${esc(s.name)}" aria-label="Nombre de la tinta" autocomplete="off">
      <button class="btn sm" data-act="inkDel" data-id="${s.id}"${used || doc.swatches.length < 2 ? ' disabled title="En uso"' : ''}>Quitar</button></div>
      <div class="cmyk">${'CMYK'.split('').map((L, j) => `<label for="ink-k-${s.id}-${j}">${L}<input type="number" id="ink-k-${s.id}-${j}" min="0" max="100" step="1" value="${c[j]}"></label>`).join('')}<button class="btn sm" data-act="inkAuto" data-id="${s.id}" aria-pressed="${!!s.auto}" title="Calcular el CMYK a partir del color de pantalla">Auto</button></div></div>`;
    bind('ink-c-' + s.id, (el, fin) => { s.hex = el.value; s.auto = true; fin ? commit() : soft(); });
    bind('ink-n-' + s.id, (el, fin) => { s.name = el.value.slice(0, 24) || T('Tinta'); if (fin) commit(); });
    for (let j = 0; j < 4; j++) bind(`ink-k-${s.id}-${j}`, (el, fin) => { if (s.auto || !s.cmyk) { s.cmyk = hexToCmyk(s.hex); s.auto = false; } s.cmyk[j] = Math.round(numVal(el, 0)); if (fin) commit(); });
  }
  h += `<div class="row"><button class="btn sm" data-act="inkAdd">Añadir tinta</button></div>`;
  h += `<label class="fld" for="bgSel"><span>Fondo de la carta</span><select class="btn sm" id="bgSel">${doc.swatches.map(s => `<option value="${s.id}"${doc.bg === s.id ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>`;
  bind('bgSel', (el, fin) => { doc.bg = el.value; fin ? commit() : soft(); });
  h += `<p class="note">Cambiar una tinta recolorea todo lo que la usa. El color de pantalla es orientativo: el PDF lleva los valores CMYK de aquí.</p>`;
  return h;
}
export const PRESETS = { poker: ['Póker, 63,5 × 88,9', 63.5, 88.9, 3.18], bridge: ['Bridge, 57,15 × 88,9', 57.15, 88.9, 3.18], tarot: ['Tarot, 70 × 120', 70, 120, 6], mini: ['Mini, 44,45 × 63,5', 44.45, 63.5, 2.5], custom: ['A medida', 0, 0, 0] };
export function cardHTML() {
  const c = doc.card;
  let h = `<label class="fld" for="cardPreset"><span>Formato</span><select class="btn sm" id="cardPreset">${Object.keys(PRESETS).map(k => `<option value="${k}"${c.preset === k ? ' selected' : ''}>${PRESETS[k][0]}</option>`).join('')}</select></label>`;
  h += `<div class="grid2">${num('cw', 'Ancho', c.w, { min: 20, max: 300, step: 0.5 })}${num('ch', 'Alto', c.h, { min: 20, max: 300, step: 0.5 })}</div>${num('cr', 'Radio de las esquinas', c.r, { min: 0, max: 30, step: 0.1 })}${num('cb', 'Sangrado por lado', c.bleed, { min: 0, max: 10, step: 0.5 })}${num('cs', 'Margen de seguridad', c.safe, { min: 0, max: 15, step: 0.5 })}`;
  h += `<p class="note">Línea continua: corte. Rojo discontinuo: sangrado, lleva el fondo hasta ahí. Azul punteado: margen de seguridad para lo que no deba cortarse.</p>`;
  bind('cardPreset', (el, fin) => { if (!fin) return; const p = PRESETS[el.value]; c.preset = el.value; if (p[1]) { c.w = p[1]; c.h = p[2]; c.r = p[3]; } if (ui.autoFit) fit(); commit(); });
  const cf = (id, k) => bind(id, (el, fin) => { c[k] = numVal(el, c[k]); if (k === 'w' || k === 'h') c.preset = 'custom'; if (fin) { if (ui.autoFit) fit(); commit(); } else soft(); });
  cf('cw', 'w'); cf('ch', 'h'); cf('cr', 'r'); cf('cb', 'bleed'); cf('cs', 'safe');
  return h;
}
export function refHTML() {
  const R = ui.ref;
  let h = `<input type="file" id="refFile" accept="image/*" aria-label="Elegir imagen de referencia">`;
  bind('refFile', (el, fin) => { const file = el.files && el.files[0]; if (!fin || !file) return; const rd = new FileReader();
    rd.onload = () => { const img = new Image(); img.onload = () => { ui.ref = { href: rd.result, iw: img.naturalWidth, ih: img.naturalHeight, op: 0.4, scale: 100, on: true }; renderAll(); }; img.src = rd.result; }; rd.readAsDataURL(file); });
  if (R) {
    h += chk('refOn', 'Mostrar sobre el diseño', R.on);
    h += `<label class="fld" for="refOp"><span>Opacidad</span><input type="range" id="refOp" min="5" max="100" value="${Math.round(R.op * 100)}"></label>${num('refScale', 'Escala', R.scale, { min: 10, max: 400, step: 1, unit: '%' })}`;
    h += `<div class="row"><button class="btn sm" data-act="refClear">Quitar imagen</button></div>`;
    bind('refOn', el => { R.on = el.checked; renderRef(); }); bind('refOp', el => { R.op = el.value / 100; renderRef(); }); bind('refScale', el => { R.scale = numVal(el, 100); renderRef(); });
  }
  h += `<p class="note">Sirve de guía para calcar. No se exporta ni se guarda con el proyecto.</p>`;
  return h;
}
export function renderPanel() {
  const a = document.activeElement, aid = a && (panel.contains(a) || side.contains(a)) ? a.id : null; setHND({});
  $('#secLayersBody').innerHTML = layersHTML(); $('#secSymBody').innerHTML = symHTML(); $('#secPatBody').innerHTML = patHTML(); $('#secMaskBody').innerHTML = maskHTML(); $('#secStyleBody').innerHTML = styleHTML();
  $('#secInksBody').innerHTML = inksHTML(); $('#secCardBody').innerHTML = cardHTML(); $('#secRefBody').innerHTML = refHTML();
  if (aid) { const el = document.getElementById(aid); if (el) el.focus({ preventScroll: true }); }
}
export function setStyleKey(k, v) {
  const ts = selShapes().map(c => c.s), t = ts.length ? ts[0] : ui.style, other = k === 'stroke' ? t.fill : t.stroke;
  if (!v && (!other || (ts.length && ts[0].t === 'lat'))) { toast('Hace falta trazo o relleno para que se vea.'); return; }
  (ts.length ? ts : [ui.style]).forEach(x => { x[k] = v; }); commit();
}

if (PERF) { renderPanel = timed('renderPanel', renderPanel); }
