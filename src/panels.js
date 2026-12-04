import { esc, f, r3 } from './util.js';
import { doc, ui } from './state.js';
import { layer, LIB, MAXC, PAT0, selIds } from './document.js';
import { areaCenter, layerBB, plan, symMatrices } from './symmetry.js';
import { commit, invalidate } from './history.js';
import { render } from './render.js';
import { userMotifs } from './motifs.js';
import { TYPE_NAME } from './inspector.js';

/* ---------- inspector ---------- */
export let HND = {};
export const bind = (id, fn) => { HND[id] = fn; };
export const soft = () => { invalidate(); render(); };
export function numVal(el, fb) { let v = parseFloat(String(el.value).replace(',', '.')); if (!isFinite(v)) return fb; if (el.min !== '') v = Math.max(v, +el.min); if (el.max !== '') v = Math.min(v, +el.max); return v; }
export const num = (id, label, val, o = {}) => `<label class="fld" for="${id}"><span>${label}</span><span class="in"><input type="number" id="${id}" value="${f(val)}"${o.min != null ? ` min="${o.min}"` : ''}${o.max != null ? ` max="${o.max}"` : ''} step="${o.step || 0.1}" inputmode="decimal">${o.unit === '' ? '' : `<i>${o.unit || 'mm'}</i>`}</span></label>`;
export const chk = (id, label, val) => `<label class="chk" for="${id}"><input type="checkbox" id="${id}"${val ? ' checked' : ''}> ${label}</label>`;
export const ICON = {
  eye: '<svg viewBox="0 0 16 16"><path d="M1.5 8S3.9 3.5 8 3.5 14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/></svg>',
  lock: '<svg viewBox="0 0 16 16"><rect x="3.5" y="7" width="9" height="6.5" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>' };
export const SYM = { none: 'Libre', long: 'Longitudinal', trans: 'Transversal', quad: '4 esquinas', rot2: 'Giro 180°' };
export function symIcon(k, small) {
  const ax = { none: '', long: '<path d="M9 0v22" stroke-dasharray="2 1.5"/>', trans: '<path d="M0 11h18" stroke-dasharray="2 1.5"/>', quad: '<path d="M9 0v22M0 11h18" stroke-dasharray="2 1.5"/>',
    rot2: '<path d="M5.6 9.2A3.6 3.6 0 0 1 12.2 9M12.4 12.8A3.6 3.6 0 0 1 5.8 13"/><path d="M12.6 6.6V9.2H10M5.4 15.4V12.8H8"/>',
    radial: '<path d="M9 5v12M3.8 8l10.4 6M3.8 14l10.4-6"/>',
    pattern: '<path d="M6 6h.01M12 6h.01M9 11h.01M6 16h.01M12 16h.01" stroke-width="2.3"/>' }[k];
  return `<svg viewBox="0 0 18 22" width="${small ? 13 : 18}" height="${small ? 16 : 22}" aria-hidden="true"><rect x="2.5" y="1.5" width="13" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.2"/><g fill="none" stroke="var(--guide)" stroke-width="1.3" stroke-linecap="round">${ax}</g></svg>`;
}
export const groupOf = L => L.grp && (doc.groups || []).find(g => g.id === L.grp);
export function normGroups() {   // las capas de un grupo van seguidas, en el sitio de la más alta; los grupos vacíos desaparecen
  doc.groups = (doc.groups || []).filter(g => doc.layers.some(l => l.grp === g.id)); if (!doc.groups.length) { doc.layers.forEach(l => { delete l.grp; }); return; }
  const out = [], done = new Set();
  for (let i = doc.layers.length - 1; i >= 0; i--) { const L = doc.layers[i];
    if (!groupOf(L)) { delete L.grp; out.push(L); continue; }
    if (done.has(L.grp)) continue; done.add(L.grp); doc.layers.filter(x => x.grp === L.grp).reverse().forEach(x => out.push(x)); }
  doc.layers.splice(0, doc.layers.length, ...out.reverse());
}
export const SHAPE_ICON = { path: '<path d="M2 9c2-6 4-6 5-2s3 3 5-2"/>', rect: '<rect x="2" y="3" width="8" height="6" rx="1"/>', ell: '<ellipse cx="6" cy="6" rx="4.5" ry="3.2"/>', poly: '<path d="M6 1.5l1.2 3 3.3.3-2.5 2.2.8 3.2L6 8.6 3.2 10.2l.8-3.2L1.5 4.8l3.3-.3z"/>', lat: '<path d="M2 2h8v8H2zM2 6l4-4 4 4-4 4z"/>', glyph: '<path d="M6 1.5l3 4.5-3 4.5L3 6z"/>' };
export function shapeLabel(sh) { if (sh.t === 'glyph') { const m = LIB.concat(userMotifs).find(x => x.d === sh.d); return m ? m.name : TYPE_NAME.glyph; } return TYPE_NAME[sh.t] || sh.t; }
export function layerRowHTML(L, ing) {
  const open = ui.openLayers.has(L.id) && L.shapes.length, sel = new Set(selIds());
  return `<div class="lrow${L.id === ui.layerId ? ' on' : ui.layerSel.includes(L.id) ? ' sel' : ''}${ing ? ' ing' : ''}" data-layer="${L.id}" draggable="true">
      ${L.shapes.length ? `<button class="ib chv" data-act="ltoggle" data-id="${L.id}" aria-expanded="${!!open}" aria-label="Mostrar los objetos de la capa" title="Mostrar los objetos de la capa"><svg viewBox="0 0 12 12"><path d="M4 2.5L7.5 6 4 9.5"/></svg></button>` : '<span class="chv-sp"></span>'}
      <span class="lname" data-id="${L.id}" title="Doble clic para cambiar el nombre">${esc(L.name)}</span>
      <span class="bdg" title="Simetría y patrón de la capa">${L.sym.card !== 'none' || (!L.sym.radial.on && !L.pat.on) ? symIcon(L.sym.card, true) : ''}${L.sym.radial.on ? symIcon('radial', true) + `<b>${L.sym.radial.n}</b>` : ''}${L.pat.on ? symIcon('pattern', true) : ''}</span>
      <span class="cnt" title="Trazados en la capa">${L.shapes.length}</span>
      <button class="ib" data-act="lvis" data-id="${L.id}" aria-pressed="${L.visible}" aria-label="Capa visible" title="Mostrar u ocultar">${ICON.eye}</button>
      <button class="ib lk" data-act="llock" data-id="${L.id}" aria-pressed="${L.locked}" aria-label="Capa bloqueada" title="Bloquear o desbloquear">${ICON.lock}</button>
    </div>` + (open ? L.shapes.slice().reverse().map(sh => `<div class="srow${sel.has(sh.id) ? ' on' : ''}${ing ? ' ing' : ''}" data-shape="${sh.id}" data-layer="${L.id}"><svg class="sico" viewBox="0 0 12 12" aria-hidden="true">${SHAPE_ICON[sh.t] || SHAPE_ICON.path}</svg><span class="sname">${esc(shapeLabel(sh))}</span></div>`).join('') : '');
}
export function layersHTML() {
  let h = '<div class="layers">'; const seen = new Set();
  for (let i = doc.layers.length - 1; i >= 0; i--) { const L = doc.layers[i], g = groupOf(L);
    if (!g) { h += layerRowHTML(L, false); continue; }
    if (seen.has(g.id)) continue; seen.add(g.id);
    const mem = doc.layers.filter(x => x.grp === g.id).reverse(), open = !ui.collapsed.has(g.id);
    h += `<div class="grow" data-group="${g.id}" draggable="true"><button class="ib chv" data-act="gtoggle" data-id="${g.id}" aria-expanded="${open}" aria-label="Plegar o desplegar el grupo"><svg viewBox="0 0 12 12"><path d="M4 2.5L7.5 6 4 9.5"/></svg></button>
      <span class="lname gname" data-gid="${g.id}" title="Doble clic para cambiar el nombre">${esc(g.name)}</span><span class="cnt">${mem.length}</span>
      <button class="ib" data-act="gvis" data-id="${g.id}" aria-pressed="${mem.some(x => x.visible)}" aria-label="Capa visible" title="Mostrar u ocultar">${ICON.eye}</button>
      <button class="ib lk" data-act="glock" data-id="${g.id}" aria-pressed="${mem.every(x => x.locked)}" aria-label="Capa bloqueada" title="Bloquear o desbloquear">${ICON.lock}</button></div>`;
    if (open) h += mem.map(x => layerRowHTML(x, true)).join(''); }
  return h + '</div>';
}
export function symHTML() {
  const L = layer(), S = L.sym, R = S.radial;
  let h = `<div class="seg" role="group" aria-label="Simetría en la carta">` + Object.keys(SYM).map(k => `<button data-act="card" data-k="${k}" aria-pressed="${S.card === k}" title="${SYM[k]}">${symIcon(k)}<span>${SYM[k]}</span></button>`).join('') + `</div>`;
  h += chk('radOn', 'Repetición radial alrededor de un centro', R.on);
  bind('radOn', (el, fin) => { R.on = el.checked; if (fin) commit(); });
  if (R.on) {
    h += `${num('radN', 'Sectores', R.n, { min: 2, max: 72, step: 1, unit: '' })}<div class="grid2">${num('radCx', 'Centro X', R.cx, { step: 0.5 })}${num('radCy', 'Centro Y', R.cy, { step: 0.5 })}</div>`;
    h += chk('radMir', 'Espejo dentro de cada sector (caleidoscopio)', R.mirror);
    h += `<div class="row"><button class="btn sm" data-act="radPick">Elegir centro en el lienzo</button><button class="btn sm" data-act="radCenter">Al centro de la carta</button></div>`;
    bind('radN', (el, fin) => { R.n = Math.round(numVal(el, R.n)); fin ? commit() : soft(); });
    bind('radCx', (el, fin) => { R.cx = numVal(el, R.cx); fin ? commit() : soft(); });
    bind('radCy', (el, fin) => { R.cy = numVal(el, R.cy); fin ? commit() : soft(); });
    bind('radMir', (el, fin) => { R.mirror = el.checked; if (fin) commit(); });
  }
  const n = symMatrices(L).length;
  h += `<p class="note">${n === 1 ? 'Sin simetría: lo que dibujes queda tal cual.' : `Cada trazo de «${esc(L.name)}» se repite ${n} veces. Dibuja en cualquier zona; las copias aparecen al momento.`} Las coordenadas se miden desde el centro de la carta.</p>`;
  return h;
}
export const PMODE = { grid: 'Rejilla', brick: 'Ladrillo', hex: 'Panal', jitter: 'Azar en rejilla', scatter: 'Azar libre' };
export const PDOTS = { grid: [[4,4],[9,4],[14,4],[4,9],[9,9],[14,9],[4,14],[9,14],[14,14]], brick: [[3,4],[9,4],[15,4],[6,9],[12,9],[3,14],[9,14],[15,14]],
  hex: [[9,9],[3.6,9],[14.4,9],[6.3,4.3],[11.7,4.3],[6.3,13.7],[11.7,13.7]], jitter: [[4.8,3.3],[8.2,5],[14.5,4],[3.4,9.7],[9.9,8.4],[13.5,10.1],[5,14.6],[8.6,13.3],[14.6,14.3]],
  scatter: [[3.5,5.2],[8.2,2.9],[14.2,5.6],[11,9.4],[5.4,10.6],[15,12.6],[9,14.8],[2.9,15.2]] };
export const patIcon = k => `<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" fill="currentColor">${PDOTS[k].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="1.35"/>`).join('')}</svg>`;
export function patHTML() {
  const L = layer(), P = L.pat;
  let h = chk('patOn', 'Repetir lo que hay en la capa como relleno', P.on);
  bind('patOn', (el, fin) => { if (!fin) return; P.on = el.checked;
    if (P.on) { const bb = layerBB(L);
      if (bb) { P.ox = r3((bb[0]+bb[2])/2); P.oy = r3((bb[1]+bb[3])/2); if (P.dx === PAT0.dx && P.dy === PAT0.dy) { P.dx = Math.max(1.5, Math.ceil((bb[2]-bb[0]) * 1.4 + 0.5)); P.dy = Math.max(1.5, Math.ceil((bb[3]-bb[1]) * 1.4 + 0.5)); } }
      else { const c = areaCenter(L); P.ox = c[0]; P.oy = c[1]; } }
    commit(); });
  if (!P.on) return h + `<p class="note">El contenido de la capa pasa a ser el motivo y se repite por el área que elijas, en rejilla o al azar. También puedes seleccionar un trazado y pulsar «Repetir como patrón».</p>`;
  const pl = plan(L), n = pl.all.length, pf = (id, key) => bind(id, (el, fin) => { P[key] = numVal(el, P[key]); fin ? commit() : soft(); });
  h += `<div class="seg" role="group" aria-label="Distribución de las copias">` + Object.keys(PMODE).map(k => `<button data-act="pmode" data-k="${k}" aria-pressed="${P.mode === k}" title="${PMODE[k]}">${patIcon(k)}<span>${PMODE[k]}</span></button>`).join('') + `</div>`;
  if (P.mode === 'scatter') h += num('patDx', 'Distancia mínima entre copias', P.dx, { min: 0.5, max: 80, step: 0.5 });
  else if (P.mode === 'hex') h += num('patDx', 'Paso entre copias', P.dx, { min: 0.5, max: 80, step: 0.5 });
  else { h += `<div class="grid2">${num('patDx', 'Paso X', P.dx, { min: 0.5, max: 80, step: 0.5 })}${num('patDy', 'Paso Y', P.dy, { min: 0.5, max: 80, step: 0.5 })}</div>`; pf('patDy', 'dy'); }
  pf('patDx', 'dx');
  if (P.mode === 'brick') { h += num('patOff', 'Desfase entre filas', P.off, { min: 0, max: 100, step: 1, unit: '%' }); pf('patOff', 'off'); }
  if (P.mode === 'jitter') { h += num('patJit', 'Desorden sobre la rejilla', P.jit, { min: 0, max: 150, step: 5, unit: '%' }); pf('patJit', 'jit'); }
  h += `<label class="fld" for="patRot"><span>Copias</span><select class="btn sm" id="patRot">${[['none', 'Todas iguales'], ['alt180', 'Alternas, giradas 180°'], ['altmirror', 'Alternas, en espejo'], ['rand', 'Giro al azar'], ['rand90', 'Giro al azar de 90 en 90']].map(([v, t]) => `<option value="${v}"${P.rot === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  bind('patRot', (el, fin) => { P.rot = el.value; if (fin) commit(); });
  if (P.rot === 'rand') { h += num('patRotAmt', 'Giro máximo a cada lado', P.rotAmt, { min: 0, max: 180, step: 5, unit: '°' }); pf('patRotAmt', 'rotAmt'); }
  h += num('patScl', 'Variación de tamaño', P.scl, { min: 0, max: 90, step: 5, unit: '±%' }) + num('patSkip', 'Huecos al azar', P.skip, { min: 0, max: 95, step: 5, unit: '%' });
  pf('patScl', 'scl'); pf('patSkip', 'skip');
  if (P.mode === 'jitter' || P.mode === 'scatter' || P.rot === 'rand' || P.rot === 'rand90' || P.scl > 0 || P.skip > 0) h += `<div class="fld"><span>Tirada n.º ${P.seed}</span><button class="btn sm" data-act="pseed">Otra tirada</button></div>`;
  h += `<span class="lbl">Área que rellena</span><div class="row g2"><button class="btn sm" data-act="parea" data-k="bleed" aria-pressed="${P.area === 'bleed'}">Toda la carta</button><button class="btn sm" data-act="parea" data-k="safe" aria-pressed="${P.area === 'safe'}">Zona segura</button><button class="btn sm" data-act="pareaRect" aria-pressed="${ui.pick === 'areaRect'}">Dibujar rectángulo</button><button class="btn sm" data-act="pareaShape" aria-pressed="${ui.pick === 'areaShape'}">Usar una forma</button></div>`;
  h += chk('patClip', 'Cortar las copias en el borde del área', P.clip);
  bind('patClip', (el, fin) => { P.clip = el.checked; if (fin) commit(); });
  h += `<div class="row"><button class="btn sm" data-act="pcenter">Centrar el motivo en el área</button><button class="btn sm" data-act="porigin">Mover el motivo</button></div>`;
  h += `<p class="note">${L.shapes.length ? `${n} copias del motivo${pl.capped ? `. Se ha llegado al máximo de ${MAXC}: aumenta el paso para cubrir toda el área` : ''}. El original es el de la celda marcada en magenta: lo que edites ahí cambia en todas.` : 'Dibuja el motivo dentro de la celda marcada en magenta. Se repetirá por toda el área.'}${P.clip ? '' : ' Sin corte, solo entran las copias cuyo centro cae dentro del área.'}</p>`;
  return h;
}
export function maskHTML() {
  const L = layer(), Mk = L.mask, a = Mk.area;
  let h = `<div class="row g2"><button class="btn sm" data-act="marea" data-k="" aria-pressed="${!a}">Sin máscara</button><button class="btn sm" data-act="marea" data-k="safe" aria-pressed="${a === 'safe'}">Zona segura</button><button class="btn sm" data-act="mareaRect" aria-pressed="${ui.pick === 'areaRect' && ui.pickFor === 'mask'}">Dibujar rectángulo</button><button class="btn sm" data-act="mareaShape" aria-pressed="${ui.pick === 'areaShape' && ui.pickFor === 'mask'}">Usar una forma</button></div>`;
  if (a) { h += chk('maskInv', 'Invertir: ocultar lo que cae dentro', Mk.inv); bind('maskInv', (el, fin) => { Mk.inv = el.checked; if (fin) commit(); }); }
  h += `<p class="note">${a ? 'La capa solo se ve ' + (Mk.inv ? 'fuera' : 'dentro') + ' de la silueta punteada en magenta. Es una copia de la forma: si la original cambia, vuelve a elegirla.' : 'Recorta todo el contenido de la capa con un rectángulo o con la silueta de cualquier forma. No borra nada y se quita cuando quieras.'}</p>`;
  return h;
}

/* asignaciones desde otros módulos (un import no se puede reasignar) */
export function setHND(v) { return HND = v; }
