import { $ } from './util.js';
import { doc, svg } from './state.js';
import { renderBar } from './bar.js';
import { renderPanel } from './inspector.js';
import { autoLang, darkMq, lang, saveSettings, setLang, settings, tr } from './i18n.js';
import { syncAgentForm } from './agent.js';

/* Traducción del DOM, tema y formulario de ajustes. */
export const TR_ATTRS = ['title', 'aria-label', 'placeholder'];
export const orig = new WeakMap(), written = new WeakMap();   // nodo -> texto en español / último texto que escribimos nosotros
export function swap(node, get, set) {
  const cur = get(), mine = written.get(node), src = (mine && mine.out === cur) ? mine.src : cur;
  const out = lang === 'en' ? tr(src) : null;
  if (out === null || out === src) { if (mine && mine.out === cur) { set(src); written.delete(node); } return; }
  if (out !== cur) { written.set(node, { src, out }); set(out); }
}
export const textSwap = n => swap(n, () => n.data, v => { n.data = v; });
export function attrSwap(el) {
  for (const a of TR_ATTRS) if (el.hasAttribute(a)) {
    const key = { a }; let rec = orig.get(el); if (!rec) orig.set(el, rec = {}); const o = rec[a] || (rec[a] = key);
    swap(o, () => el.getAttribute(a), v => el.setAttribute(a, v));
  }
}
export function translateTree(root) {
  if (root.nodeType === 3) { if (root.parentNode && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(root.parentNode.nodeName)) textSwap(root); return; }
  if (root.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(root.nodeName)) return;
  attrSwap(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => n === svg ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }); let n;   // el lienzo no tiene texto que traducir
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) { if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) textSwap(n); }
    else if (!/^(SCRIPT|STYLE)$/.test(n.nodeName)) attrSwap(n);
  }
}
export const domObs = new MutationObserver(recs => {
  domObs.disconnect();
  try { for (const r of recs) { const t = r.target.nodeType === 3 ? r.target.parentNode : r.target; if (!t || t.id === 'pos' || t.id === 'zoomLbl' || svg.contains(t)) continue;
    if (r.type === 'childList') r.addedNodes.forEach(translateTree); else if (r.type === 'characterData') translateTree(r.target); else translateTree(r.target); } }
  finally { watchDom(); }
});
export const watchDom = () => domObs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TR_ATTRS });

export const effTheme = () => settings.theme === 'system' ? (darkMq && darkMq.matches ? 'dark' : 'light') : settings.theme;
export function applyTheme() {
  const r = document.documentElement;
  if (settings.theme === 'system') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', settings.theme);
  const e = effTheme(), b = $('#bTheme'); if (b) b.dataset.eff = e;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = e === 'dark' ? '#21242c' : '#f2f3f6';
}
export function applyLang() {
  setLang(settings.lang === 'auto' ? autoLang() : settings.lang);
  document.documentElement.lang = lang; domObs.disconnect();
  try { translateTree(document.body); document.title = 'Backcraft'; } finally { watchDom(); }
  if (typeof doc !== 'undefined' && doc) { renderBar(); renderPanel(); }
}
export function syncSettingsForm() {
  document.querySelectorAll('#dlgSet input[name=lang], #dlgSet input[name=theme]').forEach(r => { r.checked = String(settings[r.name]) === r.value; }); syncAgentForm();
  $('#setStep').value = String(settings.step); $('#setMagnet').checked = settings.magnet; $('#setGuides').checked = settings.guides;
}
export function setSetting(k, v, apply) { settings[k] = v; saveSettings(); if (apply) apply(); }
