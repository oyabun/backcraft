import { $, clamp, esc } from './util.js';
import { wrap } from './state.js';

/* tooltips propios: sustituyen al title nativo mientras el ratón está encima (con el atajo destacado) */
export const tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; document.body.appendChild(tip);
export let tipEl = null, tipTitle = '', tipT = 0;
export function hideTip() { clearTimeout(tipT); tip.hidden = true; if (tipEl && tipTitle) tipEl.setAttribute('title', tipTitle); tipEl = null; tipTitle = ''; }
document.addEventListener('pointerover', e => {
  if (e.pointerType === 'touch') return; const el = e.target.closest && e.target.closest('[title], button[aria-label]'); if (el === tipEl) return; hideTip();
  if (!el || el.closest('.menu') || el.closest('dialog')) return;
  const t = el.getAttribute('title') || el.getAttribute('aria-label'); if (!t) return; tipEl = el; tipTitle = el.getAttribute('title') || ''; if (tipTitle) el.removeAttribute('title');
  tipT = setTimeout(() => { const m = /^(.*?)\s*\(((?:Ctrl|⌘|Mayús|Shift|Alt|Supr|Esc)[^()]*|[A-Z0-9](?: o [A-Za-z ]+)?)\)$/.exec(t);
    tip.innerHTML = m ? esc(m[1]) + '<kbd>' + esc(m[2]) + '</kbd>' : esc(t); tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; let x = r.left + r.width / 2 - w / 2, y = r.bottom + 8; if (y + h > innerHeight - 4) y = r.top - h - 8;
    tip.style.left = Math.max(4, Math.min(x, innerWidth - w - 4)) + 'px'; tip.style.top = Math.max(4, y) + 'px'; }, 450);
});
document.addEventListener('pointerout', e => { if (tipEl && !tipEl.contains(e.relatedTarget)) hideTip(); });
['pointerdown', 'keydown', 'wheel', 'blur'].forEach(ev => window.addEventListener(ev, hideTip, true));

/* anchos de los paneles: se arrastran por el borde, se recuerdan y se restauran con doble clic */
export const LAYOUT_KEY = 'backcraft.layout.v1', appEl = $('#app'); export let layout = {};
try { layout = JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}') || {}; } catch (e) {}
export const LAY = { sidew: { el: '#side', min: 200, max: 480 }, panelw: { el: '#panel', min: 240, max: 520 } };
export const setLay = (k, w) => { const c = LAY[k], other = k === 'sidew' ? 'panelw' : 'sidew', room = innerWidth - 64 - 360 - (parseFloat(getComputedStyle(appEl).getPropertyValue('--' + other)) || 0);
  w = clamp(Math.round(w), c.min, Math.max(c.min, Math.min(c.max, room))); appEl.style.setProperty('--' + k, w + 'px'); return w; };
for (const k of Object.keys(LAY)) if (layout[k]) setLay(k, layout[k]);
export function sizer(id, k, dir) {
  const h = $('#' + id), save = () => { layout[k] = parseFloat(getComputedStyle(appEl).getPropertyValue('--' + k)); try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (e) {} };
  h.addEventListener('pointerdown', e => { e.preventDefault(); h.setPointerCapture(e.pointerId); h.classList.add('on'); const x0 = e.clientX, w0 = $(LAY[k].el).getBoundingClientRect().width;
    const mv = ev => setLay(k, w0 + dir * (ev.clientX - x0)), up = () => { h.classList.remove('on'); h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); save(); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); });
  h.addEventListener('dblclick', () => { appEl.style.removeProperty('--' + k); delete layout[k]; try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (e) {} });
  h.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); setLay(k, $(LAY[k].el).getBoundingClientRect().width + dir * (e.key === 'ArrowRight' ? 16 : -16)); save(); });
}
sizer('rszSide', 'sidew', 1); sizer('rszPanel', 'panelw', -1);
/* barra de herramientas flotante: se mueve con el asa de la izquierda y recuerda dónde la dejaste */
export const toolsEl = $('#tools'), saveLay = () => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (e) {} };
export function placeTools() {
  const p = layout.tools; if (!p) return; const W0 = wrap.clientWidth, H0 = wrap.clientHeight, tw = toolsEl.offsetWidth, th = toolsEl.offsetHeight; if (!W0 || !H0) return;
  toolsEl.style.left = clamp(p.fx * (W0 - tw), 0, Math.max(0, W0 - tw)) + 'px'; toolsEl.style.top = clamp(p.fy * (H0 - th), 0, Math.max(0, H0 - th)) + 'px'; toolsEl.style.bottom = 'auto'; toolsEl.style.transform = 'none';
}
$('#tGrip').addEventListener('pointerdown', e => {
  if (e.button !== 0) return; e.preventDefault(); const g = e.currentTarget; if (g.setPointerCapture) g.setPointerCapture(e.pointerId); const t0 = toolsEl.getBoundingClientRect();
  const dx = e.clientX - t0.left, dy = e.clientY - t0.top;
  const mv = ev => { const w0 = wrap.getBoundingClientRect(), tw = toolsEl.offsetWidth, th = toolsEl.offsetHeight, x = clamp(ev.clientX - w0.left - dx, 0, Math.max(0, w0.width - tw)), y = clamp(ev.clientY - w0.top - dy, 0, Math.max(0, w0.height - th));
    layout.tools = { fx: w0.width > tw ? x / (w0.width - tw) : 0, fy: w0.height > th ? y / (w0.height - th) : 0 }; placeTools(); };
  const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); saveLay(); };
  g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
});
$('#tGrip').addEventListener('dblclick', () => { delete layout.tools; ['left', 'top', 'bottom', 'transform'].forEach(k => toolsEl.style.removeProperty(k)); saveLay(); });
if (window.ResizeObserver) new ResizeObserver(placeTools).observe(wrap); placeTools();
window.addEventListener('resize', () => { for (const k of Object.keys(LAY)) if (layout[k]) setLay(k, layout[k]); });
