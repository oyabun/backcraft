import { $ } from './util.js';
import { draft, svg, ui, view } from './state.js';
import { findShape, layer, nodeOn, selIds } from './document.js';
import { symMatrices } from './symmetry.js';
import { hi, hist } from './history.js';
import { renderAll } from './render.js';
import { finishDraft } from './tools.js';
import { spaceDown } from './keyboard.js';

/* ---------- barra ---------- */
export const HINTS = {
  select: 'Clic para seleccionar, arrastra para mover. Arrastra un nodo para editarlo; doble clic sobre un trazado añade un nodo. Supr borra.',
  pen: 'Clic para añadir puntos. Doble clic o Intro para terminar; clic en el primer punto para cerrar. Mayús: ángulos de 15°.',
  free: 'Arrastra para dibujar a mano alzada. El trazo se suaviza al soltar.',
  line: 'Arrastra para trazar una línea. Mayús: ángulos de 15°.',
  rect: 'Arrastra de esquina a esquina. Mayús: cuadrado. Alt: desde el centro.',
  ell: 'Arrastra desde el centro para un círculo. Mayús: elipse libre.',
  poly: 'Arrastra desde el centro; la dirección orienta el primer vértice. Mayús: pasos de 15°.',
  lat: 'Arrastra el área que ocupará la trama. Separación y ángulo en el inspector.',
  hand: 'Arrastra para mover la vista. Ctrl o ⌘ + rueda para hacer zoom.' };
export const SCALE_HINT = 'Arrastra las esquinas o los lados para cambiar el tamaño (Mayús: proporcional, Alt: desde el centro) y el punto superior para girar. Arrastra la forma para moverla. Trazados: doble clic o Intro para editar nodos.';
export const NODE_HINT = 'Arrastra un nodo para moverlo y los puntos redondos para curvar. Doble clic en la línea añade un nodo; doble clic en un nodo lo alterna entre suave y esquina. Alt+clic o Supr lo borra. Clic derecho: más opciones.';
export const PICK_HINT = { center: 'Haz clic en el lienzo para fijar el centro radial. Esc cancela.', origin: 'Haz clic donde quieras colocar el motivo original. Esc cancela.',
  join: 'Haz clic en el otro trazado abierto para unirlo con este por los extremos más cercanos. Esc cancela.', areaRect: 'Arrastra el rectángulo del área. Esc cancela.', areaShape: 'Haz clic en una forma para usar su silueta. Esc cancela.', bool: 'Haz clic en la otra forma, la que une, resta o interseca. Esc cancela.' };
export function setCursor() { svg.style.cursor = (spaceDown || ui.tool === 'hand') ? 'grab' : ui.tool === 'select' && !ui.pick ? 'default' : 'crosshair'; }
export function renderBar() {
  document.querySelectorAll('.tool[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === ui.tool)));
  $('#tGrid').setAttribute('aria-pressed', String(ui.grid)); $('#tMagnet').setAttribute('aria-pressed', String(ui.magnet));
  $('#tGuides').setAttribute('aria-pressed', String(ui.guides)); $('#tPreview').setAttribute('aria-pressed', String(ui.preview));
  $('#bUndo').disabled = hi <= 0; $('#bRedo').disabled = hi >= hist.length - 1;
  $('#zoomLbl').textContent = Math.round(view.k / 3.7795 * 100) + ' %';
  const sc = ui.tool === 'select' && findShape(ui.sel); $('#hint').textContent = ui.pick ? PICK_HINT[ui.pick] : sc ? (nodeOn() ? NODE_HINT : SCALE_HINT) : HINTS[ui.tool];
 { const n = selIds().length; ['bAlign', 'bRotate', 'bArrange'].forEach(id => { $('#' + id).disabled = !n; }); $('#bBool').disabled = !(n === 1 || n === 2); }
  const L = layer(), n = symMatrices(L).length; $('#copies').textContent = `${L.name}: ${n} ${n === 1 ? 'copia' : 'copias'} por trazo`;
  setCursor();
}
export let toastT = 0;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
export function setTool(t) { if (draft) finishDraft(true); ui.tool = t; ui.pick = null; ui.selNode = -1; if (t !== 'select' && t !== 'hand') ui.sel = null; renderAll(); }
