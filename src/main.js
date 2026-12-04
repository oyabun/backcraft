import './styles/index.css';
import './util.js';
import './matrix.js';
import './state.js';
import './document.js';
import './symmetry.js';
import './geometry.js';
import './handles.js';
import './snap.js';
import './history.js';
import './render.js';
import './bar.js';
import './panels.js';
import './motifs.js';
import './library.js';
import './inspector.js';
import './actions.js';
import './tools.js';
import './keyboard.js';
import './export.js';
import './topbar.js';
import './i18n.js';
import './settings.js';
import './layers.js';
import './menus.js';
import './agent.js';
import './chrome.js';
import { doc, H, KEY, OLD_KEY, setH, setW, ui, view, W, wrap } from './state.js';
import { sampleDoc, validDoc } from './document.js';
import { loadDoc } from './history.js';
import { fit, renderView } from './render.js';
import { renderBar } from './bar.js';
import { renderLib, renderTemplates } from './library.js';
import { localDoc } from './i18n.js';
import { applyLang, applyTheme } from './settings.js';
import { applyEditorDefaults } from './menus.js';
import { agEmpty } from './agent.js';

/* ---------- arranque ---------- */
function start(hot) {
  let d = hot && hot.doc; if (!validDoc(d)) { d = null; try { const j = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY); if (j) d = JSON.parse(j); } catch (e) {} }
  const r = wrap.getBoundingClientRect(); setW(r.width); setH(r.height);
  applyEditorDefaults(false); applyTheme();
  renderLib(); renderTemplates(); agEmpty();
  loadDoc(validDoc(d) ? d : localDoc(sampleDoc()));
  applyLang();
  new ResizeObserver(() => { const q = wrap.getBoundingClientRect(); if (q.width < 10 || q.height < 10) return; const cx = view.x + W / view.k / 2, cy = view.y + H / view.k / 2; setW(q.width); setH(q.height);
    if (ui.autoFit) fit(); else { view.x = cx - W / view.k / 2; view.y = cy - H / view.k / 2; } renderView(); renderBar(); }).observe(wrap);
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ doc })); } catch (e) {}
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});// dentro de Tauri: archivos, menú y llavero nativos (no se descarga en la versión web)
if (window.__TAURI_INTERNALS__) import('./desktop.js').catch(e => console.error('desktop', e));
