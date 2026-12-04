/* App de escritorio (Tauri): diálogos de archivo nativos, guardar sobre el archivo abierto, menú nativo,
   claves del agente en el llavero del sistema y llamadas del agente desde Rust (sin CORS).
   main.js solo carga este módulo cuando corre dentro de Tauri. */
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Menu, MenuItem, PredefinedMenuItem, Submenu } from '@tauri-apps/api/menu';
import { fetch as tauriFetch } from '@tauri-apps/plugin-http';
import { $ } from './util.js';
import { doc, ui } from './state.js';
import { validDoc } from './document.js';
import { loadDoc } from './history.js';
import { fit, renderView } from './render.js';
import { renderBar, toast } from './bar.js';
import { ACT, copySel, pasteClip } from './actions.js';
import { zoomCenter } from './keyboard.js';
import { askDiscard, hasWork } from './topbar.js';
import { T } from './i18n.js';
import { agent, saveAgent } from './agent.js';
import { platform } from './platform.js';

const IS_MAC = /Mac/.test(navigator.userAgent);
const win = getCurrentWindow();
let projectPath = null;   // archivo del proyecto abierto: Guardar escribe ahí sin preguntar
const baseName = p => p.split(/[\\/]/).pop();
const setTitle = () => win.setTitle(projectPath ? baseName(projectPath) + ' · Backcraft' : 'Backcraft').catch(() => {});
const bytesOf = async data => data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new TextEncoder().encode(String(data));
const hdr = v => encodeURIComponent(v);   // las cabeceras solo admiten ASCII

/* ---- archivos: Rust abre el diálogo y solo escribe en rutas que eligió el usuario ---- */
async function saveAs(filename, data) {
  const path = await invoke('save_as', await bytesOf(data), { headers: { name: hdr(filename) } });
  if (path) toast('Guardado: ' + baseName(path));
  return path;
}
platform.saveFile = (filename, data) => saveAs(filename, data).catch(e => { toast('No se pudo guardar el archivo.'); console.error(e); });
platform.saveProject = async (asNew) => {
  const json = JSON.stringify(doc);
  try {
    if (projectPath && !asNew) { await invoke('save_to', new TextEncoder().encode(json), { headers: { path: hdr(projectPath) } }); toast('Guardado: ' + baseName(projectPath)); }
    else { const p = await saveAs(projectPath ? baseName(projectPath) : 'backcraft-proyecto.json', json); if (p) projectPath = p; }
    setTitle();
  } catch (e) { toast('No se pudo guardar el archivo.'); console.error(e); }
};
platform.openProject = async () => {
  if (hasWork() && !(await askDiscard())) return;
  let r; try { r = await invoke('open_project'); } catch (e) { toast('No se pudo abrir el archivo.'); console.error(e); return; }
  if (!r) return;
  let d; try { d = JSON.parse(r.text); } catch (e) { d = null; }
  if (!validDoc(d)) { toast('Ese archivo no es un proyecto de Backcraft. Abre un .json guardado desde aquí.'); return; }
  loadDoc(d, true); projectPath = r.path; setTitle(); toast('Proyecto abierto.');
};
// un documento nuevo (Nuevo, plantilla, agente) ya no es el archivo abierto
platform.docLoaded = () => { projectPath = null; setTitle(); };

/* ---- agente: llamadas desde Rust y claves en el llavero ---- */
platform.fetch = (url, init) => tauriFetch(url, init);
platform.secrets = { get: name => invoke('secret_get', { name }), set: (name, value) => invoke('secret_set', { name, value }) };
platform.secrets.get('agent-keys').then(j => {
  const keys = j ? JSON.parse(j) : {};
  for (const [p, c] of Object.entries(agent.cfg)) if (c && c.key && !keys[p]) keys[p] = c.key;   // claves que hubiera en localStorage: se mueven al llavero
  for (const [p, key] of Object.entries(keys)) if (key) agent.cfg[p] = Object.assign(agent.cfg[p] || {}, { key });
  if (Object.values(agent.cfg).some(c => c && c.key)) saveAgent();
}).catch(e => console.error('keychain', e));

/* ---- menú nativo ---- */
// En Windows y Linux un atajo puede llegar a la vez como tecla (keyboard.js) y como orden del menú: se ejecuta una sola vez.
const comboOf = e => (e.ctrlKey || e.metaKey ? 'mod+' : '') + (e.shiftKey ? 'shift+' : '') + e.key.toLowerCase();
const byKey = new Map(), byMenu = new Map(), fresh = (m, c) => { const t = m.get(c); return t != null && performance.now() - t < 300; };
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && fresh(byMenu, comboOf(e))) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.defaultPrevented) byKey.set(comboOf(e), performance.now()); });   // después de keyboard.js
const typing = () => { const t = document.activeElement, tag = t && t.tagName; return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'; };
const busy = () => $('#dlg').open || $('#dlgSet').open || $('#dlgConfirm').open;
const item = (text, action, accelerator, combo) => MenuItem.new({ text: T(text), accelerator, action: () => { if (combo) { if (fresh(byKey, combo)) return; byMenu.set(combo, performance.now()); } action(); } });
const sep = () => PredefinedMenuItem.new({ item: 'Separator' });

// Copiar, Cortar y Pegar del menú son los del sistema (así funcionan en los campos de texto); fuera de un campo, actúan sobre las formas
document.addEventListener('copy', e => { if (!typing() && copySel()) e.preventDefault(); });
document.addEventListener('cut', e => { if (!typing() && !busy()) { e.preventDefault(); ACT.cut(); } });
document.addEventListener('paste', e => { if (!typing() && !busy()) { e.preventDefault(); pasteClip(); } });

async function buildMenu() {
  const app = IS_MAC ? [await Submenu.new({ text: 'Backcraft', items: [
    await PredefinedMenuItem.new({ item: { About: null }, text: T('Acerca de Backcraft') }), await sep(),
    await item('Ajustes…', () => $('#bSettings').click(), 'Cmd+,', 'mod+,'), await sep(),
    await PredefinedMenuItem.new({ item: 'Services' }), await sep(),
    await PredefinedMenuItem.new({ item: 'Hide' }), await PredefinedMenuItem.new({ item: 'HideOthers' }), await PredefinedMenuItem.new({ item: 'ShowAll' }), await sep(),
    await PredefinedMenuItem.new({ item: 'Quit' })] })] : [];
  const file = await Submenu.new({ text: T('Archivo'), items: [
    await item('Nuevo', () => $('#bNew').click(), 'CmdOrCtrl+N', 'mod+n'),
    await item('Abrir…', () => platform.openProject(), 'CmdOrCtrl+O', 'mod+o'), await sep(),
    await item('Guardar', () => platform.saveProject(), 'CmdOrCtrl+S', 'mod+s'),
    await item('Guardar como…', () => platform.saveProject(true), 'CmdOrCtrl+Shift+S', 'mod+shift+s'), await sep(),
    await item('Exportar…', () => $('#bExport').click(), 'CmdOrCtrl+E', 'mod+e'),
    ...(IS_MAC ? [] : [await sep(), await item('Ajustes…', () => $('#bSettings').click(), 'Ctrl+,', 'mod+,'), await sep(), await PredefinedMenuItem.new({ item: 'Quit', text: T('Salir') })])] });
  const edit = await Submenu.new({ text: T('Editar'), items: [
    await item('Deshacer', () => typing() ? document.execCommand('undo') : ACT.undo(), 'CmdOrCtrl+Z', 'mod+z'),
    await item('Rehacer', () => typing() ? document.execCommand('redo') : ACT.redo(), 'CmdOrCtrl+Shift+Z', 'mod+shift+z'), await sep(),
    await PredefinedMenuItem.new({ item: 'Cut', text: T('Cortar') }), await PredefinedMenuItem.new({ item: 'Copy', text: T('Copiar') }),
    await PredefinedMenuItem.new({ item: 'Paste', text: T('Pegar') }), await PredefinedMenuItem.new({ item: 'SelectAll', text: T('Seleccionar todo') }), await sep(),
    await item('Duplicar', () => ACT.sdup(), 'CmdOrCtrl+D', 'mod+d'),
    await item('Agrupar', () => ACT.sgroup(), 'CmdOrCtrl+G', 'mod+g')] });
  const view = await Submenu.new({ text: T('Vista'), items: [
    await item('Acercar', () => zoomCenter(1.25), 'CmdOrCtrl+=', 'mod+='),
    await item('Alejar', () => zoomCenter(0.8), 'CmdOrCtrl+-', 'mod+-'),
    await item('Encajar', () => { ui.autoFit = true; fit(); renderView(); renderBar(); }, 'CmdOrCtrl+0', 'mod+0'), await sep(),
    await item('Rejilla', () => { ui.grid = !ui.grid; renderView(); renderBar(); }),
    ...(IS_MAC ? [await sep(), await PredefinedMenuItem.new({ item: 'Fullscreen' })] : [])] });
  const window_ = IS_MAC ? [await Submenu.new({ text: T('Ventana'), items: [await PredefinedMenuItem.new({ item: 'Minimize' }), await PredefinedMenuItem.new({ item: 'Maximize' }), await sep(), await PredefinedMenuItem.new({ item: 'CloseWindow' })] })] : [];
  const menu = await Menu.new({ items: [...app, file, edit, view, ...window_] });
  await menu.setAsAppMenu();
}
const rebuild = () => buildMenu().catch(e => console.error('menu', e));
rebuild(); setTitle();
// el idioma se cambia en Ajustes: el menú nativo se rehace con los textos nuevos
new MutationObserver(rebuild).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
// en escritorio la nota de Ajustes sobre la clave y el CORS ya no aplica
const keyNote = [...document.querySelectorAll('#dlgSet .note')].find(n => /^La clave se guarda solo en este navegador/.test(n.textContent) || /^The key is stored only in this browser/.test(n.textContent));
if (keyNote) keyNote.textContent = 'La clave se guarda en el llavero del sistema y se envía directamente al proveedor elegido.';
platform.desktop = true;
