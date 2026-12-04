import { $ } from './util.js';
import { doc, draft, ui, wrap } from './state.js';
import { blankDoc, validDoc } from './document.js';
import { loadDoc, redo, undo } from './history.js';
import { fit, renderRef, renderView, toDoc } from './render.js';
import { renderBar, setTool, toast } from './bar.js';
import { importSvgFiles } from './motifs.js';
import { loadTplThumbs } from './library.js';
import { ACT } from './actions.js';
import { addFrame, finishDraft } from './tools.js';
import { zoomCenter } from './keyboard.js';
import { buildPDF, buildSVG, exOpts, exportPNG, exSummary, saveFile } from './export.js';
import { localDoc } from './i18n.js';
import { platform } from './platform.js';

/* ---------- barra superior: eventos ---------- */
export const on = (id, fn) => $('#' + id).addEventListener('click', e => { fn(e); if (e.detail > 0 && e.currentTarget.blur) e.currentTarget.blur(); });
on('bUndo', undo); on('bRedo', redo);
on('tGrid', () => { ui.grid = !ui.grid; renderView(); renderBar(); });
on('tMagnet', () => { ui.magnet = !ui.magnet; renderBar(); });
on('tGuides', () => { ui.guides = !ui.guides; renderView(); renderBar(); });
on('tPreview', () => { ui.preview = !ui.preview; renderView(); renderRef(); renderBar(); });
$('#selStep').addEventListener('change', e => { ui.gridStep = +e.target.value; ui.grid = true; renderView(); renderBar(); e.target.blur(); });
on('bZoomIn', () => zoomCenter(1.25)); on('bZoomOut', () => zoomCenter(0.8));
on('bFit', () => { ui.autoFit = true; fit(); renderView(); renderBar(); });
document.querySelectorAll('#rail [data-tab]').forEach(b => b.addEventListener('click', e => {
  document.querySelectorAll('#rail [data-tab]').forEach(x => { const on = x === b; x.setAttribute('aria-selected', String(on)); $('#' + x.getAttribute('aria-controls')).hidden = !on; });
  if (e.detail > 0) b.blur();
  if (b.dataset.tab === 'tpl') loadTplThumbs();
}));
$('#motFile').addEventListener('change', e => { importSvgFiles([...e.target.files]); e.target.value = ''; });
export const MOT_TYPE = 'application/x-backcraft-motif';
$('#secLibBody').addEventListener('dragstart', e => { const b = e.target.closest && e.target.closest('.mot'); if (!b || !e.dataTransfer) return; e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData(MOT_TYPE, b.dataset.id); e.dataTransfer.setData('text/plain', b.dataset.id); });
wrap.addEventListener('dragover', e => { const t = e.dataTransfer && [...e.dataTransfer.types]; if (t && (t.includes('Files') || t.includes(MOT_TYPE))) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; wrap.classList.add('dropping'); } });
wrap.addEventListener('dragleave', e => { if (!wrap.contains(e.relatedTarget)) wrap.classList.remove('dropping'); });
wrap.addEventListener('drop', e => { wrap.classList.remove('dropping'); const mid = e.dataTransfer && e.dataTransfer.getData(MOT_TYPE);
  if (mid) { e.preventDefault(); ui.dropAt = toDoc(e); ACT.libAdd({ dataset: { id: mid } }); ui.dropAt = null; return; }
  const fl = e.dataTransfer && e.dataTransfer.files; if (!fl || !fl.length) return; e.preventDefault(); importSvgFiles([...fl]); });
$('#motSearch').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('#secLibBody .mot').forEach(m => { (m.closest('.motw') || m).hidden = !!q && !(m.title || '').toLowerCase().includes(q); });
  document.querySelectorAll('#secLibBody .mots').forEach(g => { const none = ![...g.children].some(m => !m.hidden); g.hidden = none; if (g.previousElementSibling) g.previousElementSibling.hidden = none; }); });
export const hasWork = () => doc.layers.some(L => L.shapes.length) && (!doc.sample || ui.dirty);   // el ejemplo sin tocar no cuenta
export function askDiscard() { const dlg = $('#dlgConfirm'); return new Promise(res => { dlg.returnValue = ''; dlg.addEventListener('close', () => res(dlg.returnValue === 'ok'), { once: true }); dlg.showModal(); $('#cfOk').focus(); }); }
export const newDoc = async (msg) => { if (hasWork() && !(await askDiscard())) return; loadDoc(localDoc(blankDoc()), true); toast(msg); };
on('bNew', () => newDoc('Diseño en blanco. Ctrl+Z recupera el anterior.'));
on('bSave', () => platform.saveProject ? platform.saveProject() : saveFile('backcraft-proyecto.json', JSON.stringify(doc)));
on('bFrame', addFrame);
on('bExport', () => { if (draft) finishDraft(true); $('#exText').hidden = true; exSummary(); $('#dlg').showModal(); });
on('exClose', () => $('#dlg').close());
['exBleed', 'exMarks', 'exDie'].forEach(id => $('#' + id).addEventListener('change', exSummary));
on('exSvg', () => saveFile('reverso.svg', buildSVG(exOpts())));
on('exPdf', () => saveFile('reverso.pdf', buildPDF(exOpts())));
on('exPng', exportPNG);
on('exCopy', async () => { const s = buildSVG(exOpts());
  try { await navigator.clipboard.writeText(s); toast('SVG copiado. Pégalo en Figma, Illustrator o Affinity.'); }
  catch (e) { const t = $('#exText'); t.hidden = false; t.value = s; t.focus(); t.select(); toast('Copia el código con Ctrl+C.'); } });
$('#fOpen').addEventListener('change', e => { const file = e.target.files && e.target.files[0]; if (!file) return; const rd = new FileReader();
  rd.onload = () => { try { const d = JSON.parse(rd.result); if (!validDoc(d)) throw 0; loadDoc(d, true); toast('Proyecto abierto.'); } catch (err) { toast('Ese archivo no es un proyecto de Backcraft. Abre un .json guardado desde aquí.'); } e.target.value = ''; };
  rd.readAsText(file); });
document.querySelectorAll('.tool[data-tool]').forEach(b => b.addEventListener('click', e => { setTool(b.dataset.tool); if (e.detail > 0) b.blur(); }));
