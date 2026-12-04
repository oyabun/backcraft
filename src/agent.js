import { $, clamp, esc, r3, uid } from './util.js';
import { doc, draft, ui } from './state.js';
import { byId, hexToCmyk, layer, LIB, mkLayer, swatch, TEMPLATES } from './document.js';
import { commit, loadDoc } from './history.js';
import { toast } from './bar.js';
import { userMotifs } from './motifs.js';
import { PRESETS } from './inspector.js';
import { finishDraft } from './tools.js';
import { buildSVG } from './export.js';
import { localDoc } from './i18n.js';
import { platform } from './platform.js';

/* ---------- agente: ajustes, API de edición y chat ---------- */
export const AG_KEY = 'backcraft.agent.v1';
export const AG_DEF = {   // valores por defecto editables en Ajustes
  claude: { endpoint: 'https://api.anthropic.com', model: 'claude-sonnet-5-5' },
  openai: { endpoint: 'https://api.openai.com/v1', model: 'gpt-4o' },
  gemini: { endpoint: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-2.0-flash' },
  local: { endpoint: 'http://localhost:11434/v1', model: 'llava' } };
export let agent = { provider: 'claude', cfg: {}, vision: true };
try { const a = JSON.parse(localStorage.getItem(AG_KEY) || '{}'); if (a && typeof a === 'object') Object.assign(agent, a); } catch (e) {}
if (!AG_DEF[agent.provider]) agent.provider = 'claude'; if (!agent.cfg || typeof agent.cfg !== 'object') agent.cfg = {};
export const saveAgent = () => {   // en escritorio las claves van al llavero del sistema, no a localStorage
  const keys = {}, plain = platform.secrets ? { ...agent, cfg: Object.fromEntries(Object.entries(agent.cfg).map(([p, c]) => { keys[p] = c.key || ''; return [p, { ...c, key: '' }]; })) } : agent;
  try { localStorage.setItem(AG_KEY, JSON.stringify(plain)); } catch (e) {}
  if (platform.secrets) platform.secrets.set('agent-keys', JSON.stringify(keys)).catch(() => {   // sin llavero, la clave se queda en localStorage como en la web
    try { localStorage.setItem(AG_KEY, JSON.stringify(agent)); } catch (e) {}
    toast('No se pudo guardar la clave en el llavero del sistema.'); }); };
export const agCfg = () => { const d = AG_DEF[agent.provider], c = agent.cfg[agent.provider] || {}; return { endpoint: (c.endpoint || d.endpoint).replace(/\/+$/, ''), key: c.key || '', model: c.model || d.model }; };
export const agReady = () => agent.provider === 'local' ? !!agCfg().model : !!agCfg().key;
export function syncAgentForm() {
  document.querySelectorAll('#dlgSet input[name=agProvider]').forEach(r => { r.checked = r.value === agent.provider; });
  const d = AG_DEF[agent.provider], c = agent.cfg[agent.provider] || {};
  $('#agEndpoint').value = c.endpoint || ''; $('#agEndpoint').placeholder = d.endpoint; $('#agKey').value = c.key || ''; $('#agKey').placeholder = agent.provider === 'local' ? '(opcional)' : 'sk-…';
  $('#agModel').value = c.model || ''; $('#agModel').placeholder = d.model; $('#agVision').checked = !!agent.vision; $('#agTestOut').textContent = '';
}

/* --- API de edición: el agente (o window.backcraft desde un navegador automatizado) cambia el documento con operaciones JSON --- */
export const nv = (v, d = 0) => { const n = typeof v === 'number' ? v : parseFloat(v); return isFinite(n) ? n : d; };
export const defInk = () => (doc.swatches.find(x => x.id !== doc.bg) || doc.swatches[0]).id;
export function inkRef(v) {
  if (v == null || v === '' || v === 'none') return null;
  const key = String(v).trim(), low = key.toLowerCase();
  let w = doc.swatches.find(x => x.id === key) || doc.swatches.find(x => x.name.toLowerCase() === low) || doc.swatches.find(x => x.hex.toLowerCase() === low);
  if (w) return w.id;
  if (/^#[0-9a-f]{6}$/i.test(key)) { w = { id: uid(), name: key.toUpperCase(), hex: low, cmyk: hexToCmyk(low), auto: false }; doc.swatches.push(w); return w.id; }
  throw new Error('unknown ink "' + key + '"');
}
export function agShape(t, props, op) {
  const hasS = 'stroke' in op, hasF = 'fill' in op; let stroke = hasS ? inkRef(op.stroke) : null, fill = hasF ? inkRef(op.fill) : null;
  if (!hasS && !hasF) stroke = defInk();
  const s = Object.assign({ id: uid(), t, stroke, fill, sw: clamp(nv(op.sw, 0.3), 0.05, 5), cap: ['round', 'butt', 'square'].includes(op.cap) ? op.cap : 'round', join: ['round', 'miter', 'bevel'].includes(op.join) ? op.join : 'round' }, props);
  if (!s.stroke && !s.fill) s.stroke = defInk(); return s;
}
export const findMotif = k => { const low = String(k).toLowerCase(); return LIB.concat(userMotifs).find(m => m.id === k || m.name.toLowerCase() === low); };
export function agLayerFor(op) {
  if (op.name != null) { const L = doc.layers.find(l => l.name.toLowerCase() === String(op.name).toLowerCase()); if (L) return L; throw new Error('no layer "' + op.name + '"'); } return layer();
}
export function agOp(op) {
  const kind = op.op, L = () => { const l = layer(); if (l.locked) throw new Error('layer is locked'); return l; };
  const add = s => { L().shapes.push(s); };
  switch (kind) {
    case 'card': { const p = PRESETS[op.preset]; if (!p || !p[1]) throw new Error('unknown preset'); Object.assign(doc.card, { preset: op.preset, w: p[1], h: p[2], r: p[3] }); break; }
    case 'ink': { const name = String(op.name || 'Ink').slice(0, 24), hex = String(op.hex || '').toLowerCase(); if (!/^#[0-9a-f]{6}$/.test(hex)) throw new Error('hex must be #rrggbb');
      const w = doc.swatches.find(x => x.name.toLowerCase() === name.toLowerCase()); if (w) { w.hex = hex; w.cmyk = Array.isArray(op.cmyk) && op.cmyk.length === 4 ? op.cmyk.map(v => clamp(nv(v), 0, 100)) : hexToCmyk(hex); }
      else doc.swatches.push({ id: uid(), name, hex, cmyk: Array.isArray(op.cmyk) && op.cmyk.length === 4 ? op.cmyk.map(v => clamp(nv(v), 0, 100)) : hexToCmyk(hex), auto: false }); break; }
    case 'background': doc.bg = inkRef(op.ink) || doc.bg; break;
    case 'layer': { const R = op.radial && typeof op.radial === 'object' ? { n: clamp(Math.round(nv(op.radial.n, 8)), 2, 72), mirror: op.radial.mirror !== false, cx: nv(op.radial.cx), cy: nv(op.radial.cy) } : null;
      const Ly = mkLayer(String(op.name || 'Layer').slice(0, 40), ['none', 'long', 'trans', 'quad', 'rot2'].includes(op.sym) ? op.sym : 'none', R);
      if (op.pattern && typeof op.pattern === 'object') { const p = op.pattern; Ly.pat.on = true;
        if (['grid', 'brick', 'hex', 'jitter', 'scatter'].includes(p.mode)) Ly.pat.mode = p.mode; if (['none', 'alt180', 'altmirror', 'rand', 'rand90'].includes(p.rot)) Ly.pat.rot = p.rot; if (['bleed', 'safe'].includes(p.area)) Ly.pat.area = p.area;
        for (const k of ['dx', 'dy', 'off', 'jit', 'seed', 'rotAmt', 'scl', 'skip', 'ox', 'oy']) if (p[k] != null) Ly.pat[k] = nv(p[k], Ly.pat[k]); Ly.pat.dx = clamp(Ly.pat.dx, 0.5, 80); Ly.pat.dy = clamp(Ly.pat.dy, 0.5, 80); }
      doc.layers.push(Ly); ui.layerId = Ly.id; break; }
    case 'use_layer': ui.layerId = agLayerFor(op).id; break;
    case 'clear': L().shapes.length = 0; break;
    case 'delete_layer': { const l = agLayerFor(op); if (doc.layers.length < 2) throw new Error('cannot delete the only layer'); doc.layers.splice(doc.layers.indexOf(l), 1); if (!byId(ui.layerId)) ui.layerId = doc.layers[doc.layers.length - 1].id; break; }
    case 'template': { const t = TEMPLATES.find(x => x[0] === op.id); if (!t) throw new Error('unknown template'); loadDoc(localDoc(t[2]()), true); break; }
    case 'rect': { const w = Math.max(0.1, nv(op.w)), h = Math.max(0.1, nv(op.h)); add(agShape('rect', { x: r3('cx' in op ? nv(op.cx) - w / 2 : nv(op.x)), y: r3('cy' in op ? nv(op.cy) - h / 2 : nv(op.y)), w: r3(w), h: r3(h), r: Math.max(0, nv(op.r)) }, op)); break; }
    case 'ellipse': { const rx = Math.max(0.1, nv(op.rx, nv(op.r, 1))); add(agShape('ell', { cx: r3(nv(op.cx)), cy: r3(nv(op.cy)), rx: r3(rx), ry: r3(Math.max(0.1, nv(op.ry, rx))) }, op)); break; }
    case 'polygon': add(agShape('poly', { cx: r3(nv(op.cx)), cy: r3(nv(op.cy)), r: r3(Math.max(0.1, nv(op.r, 5))), rot: nv(op.rot) * Math.PI / 180, n: clamp(Math.round(nv(op.n, 6)), 3, 60), star: !!op.star, inner: clamp(nv(op.inner, 50), 5, 100), round: 0 }, op)); break;
    case 'path': { if (!Array.isArray(op.pts) || op.pts.length < 2 || op.pts.length > 400) throw new Error('pts needs 2-400 points');
      add(agShape('path', { pts: op.pts.map(p => [r3(nv(p[0])), r3(nv(p[1]))]), closed: !!op.closed, smooth: !!op.smooth, tn: clamp(nv(op.tn, 1), 0, 3), round: Math.max(0, nv(op.round)) }, op)); break; }
    case 'line': add(agShape('path', { pts: [[r3(nv(op.x1)), r3(nv(op.y1))], [r3(nv(op.x2)), r3(nv(op.y2))]], closed: false, smooth: false, round: 0 }, Object.assign({ fill: null }, op))); break;
    case 'lattice': add(agShape('lat', { x: r3(nv(op.x)), y: r3(nv(op.y)), w: r3(Math.max(1, nv(op.w, 10))), h: r3(Math.max(1, nv(op.h, 10))), gap: clamp(nv(op.gap, 2.5), 0.3, 30), ang: nv(op.ang, 45), cross: op.cross !== false, fill: null }, Object.assign({}, op, { fill: null }))); break;
    case 'motif': { const m = findMotif(op.id); if (!m) throw new Error('unknown motif "' + op.id + '"'); const ink = inkRef(op.ink != null ? op.ink : op.fill != null ? op.fill : op.stroke) || defInk();
      add({ id: uid(), t: 'glyph', d: m.d, cx: r3(nv(op.cx)), cy: r3(nv(op.cy)), r: r3(Math.max(0.2, nv(op.r, 5))), rot: nv(op.rot) * Math.PI / 180, flip: !!op.flip, stroke: m.fill ? null : ink, fill: m.fill ? ink : null, sw: clamp(nv(op.sw, 0.25), 0.05, 5), cap: 'round', join: 'round' }); break; }
    default: throw new Error('unknown op "' + kind + '"');
  }
}
export function applyOps(ops) {   // varias operaciones = un cambio; devuelve cuántas se aplicaron y qué falló
  if (!Array.isArray(ops)) throw new Error('ops must be an array'); const res = { applied: 0, errors: [] };
  ops.slice(0, 80).forEach((op, i) => { try { agOp(op && typeof op === 'object' ? op : {}); res.applied++; } catch (e) { res.errors.push('#' + (i + 1) + ' ' + (op && op.op) + ': ' + e.message); } });
  if (res.applied) { doc.sample = false; ui.sel = null; ui.selNode = -1; commit(); } return res;
}
export function docSummary() {
  const c = doc.card, nm = id => { const w = swatch(id); return w ? w.name : 'none'; };
  return `Card ${c.w}x${c.h} mm, bleed ${c.bleed} mm, corner radius ${c.r} mm. Background ink: ${nm(doc.bg)}.\nInks: ${doc.swatches.map(s => `${s.name} ${s.hex}`).join(', ')}.\nLayers (bottom to top, * = active): ` +
    (doc.layers.map(l => `${l === layer() ? '*' : ''}"${l.name}" sym=${l.sym.card}${l.sym.radial.on ? ` radial(n=${l.sym.radial.n})` : ''}${l.pat.on ? ` pattern(${l.pat.mode} ${l.pat.dx}x${l.pat.dy})` : ''} shapes=${l.shapes.length}${l.locked ? ' locked' : ''}`).join('; ') || 'none');
}
export async function previewDataURL(h = 640) {
  const pw = Math.round(h * doc.card.w / doc.card.h), str = buildSVG({ bleed: false, marks: false, die: false, clipCard: true }).replace(/width="[^"]+mm" height="[^"]+mm"/, `width="${pw}" height="${h}"`);
  const url = URL.createObjectURL(new Blob([str], { type: 'image/svg+xml' })), img = new Image();
  try { await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const cv = document.createElement('canvas'); cv.width = pw; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, pw, h); return cv.toDataURL('image/png'); }
  finally { URL.revokeObjectURL(url); }
}
export function agSystem() {
  const motifs = LIB.concat(userMotifs).map(m => `${m.id} (${m.name})`).join(', ');
  return `You are the design agent inside Backcraft, a vector editor for playing-card backs (print design). The user describes a card back; you build it by replying with JSON operations that the editor applies.

COORDINATES: millimetres, origin at the card centre, x to the right, y down. The card size is in [Current document]. Keep key artwork inside the safe margin; the bleed extends past the trim.

LAYERS AND SYMMETRY: everything lives in layers, drawn bottom to top (a new layer goes on top and becomes the active layer; shapes are added to the active layer). A layer has a symmetry: "none"; "long" (mirrored left/right); "trans" (mirrored top/bottom); "quad" (4 corners: draw ONLY in the top-left quadrant, x<0 and y<0, it is repeated in the other three); "rot2" (180 degree turn: draw in the top half). Optional "radial":{n,mirror,cx,cy} repeats what you draw n times around (cx,cy): draw ONE sector, e.g. near (0,-10). Optional "pattern":{mode:grid|brick|hex|jitter|scatter,dx,dy,ox,oy,rot:none|alt180|altmirror|rand|rand90,area:bleed|safe} tiles the layer content: draw ONE motif near the origin (ox,oy), inside a cell of dx by dy mm. Symmetric, radial and pattern layers make rich designs from few operations.

OPERATIONS (JSON array "ops", applied in order):
{"op":"ink","name":"Gold","hex":"#c9a24a"}   {"op":"background","ink":"Navy"}   {"op":"card","preset":"poker|bridge|tarot|mini"}
{"op":"layer","name":"Corners","sym":"quad","radial":{...},"pattern":{...}}   (radial and pattern are optional)
{"op":"use_layer","name":"Corners"}   {"op":"clear"}   {"op":"delete_layer","name":"Corners"}   {"op":"template","id":"barroco|arcano|laceria|clasica|filigrana|jardin|greca|cielo"}
Shapes, each with optional "stroke" and "fill" (ink name or #hex, or null) and "sw" (line width in mm, default 0.3):
{"op":"rect","x":-20,"y":-30,"w":40,"h":60,"r":2}  (or cx,cy instead of x,y)   {"op":"ellipse","cx":0,"cy":0,"rx":10,"ry":10}
{"op":"polygon","cx":0,"cy":0,"r":8,"n":6,"star":false,"inner":50,"rot":0}   {"op":"path","pts":[[0,0],[5,-3],[10,0]],"closed":false,"smooth":true,"tn":1}
{"op":"line","x1":0,"y1":0,"x2":10,"y2":0}   {"op":"lattice","x":-31,"y":-44,"w":62,"h":88,"gap":2.5,"ang":45,"cross":true}
{"op":"motif","id":"<motif id>","cx":0,"cy":-12,"r":5,"rot":0,"ink":"Gold"}   (r is the motif radius in mm; filled motifs use ink as fill, outline motifs as stroke)
MOTIFS: ${motifs}.

PRINT RULES: 2-4 inks, a solid background ink, line widths of at least 0.15 mm, a border frame inside the safe margin, the main motif centred.

REPLY FORMAT: one or two short sentences for the user, in the user's language, then exactly one \`\`\`json block: {"ops":[...],"done":true}. Use "done":false when you want to see the rendered preview and keep refining, "done":true when finished. At most 60 operations per reply. Never invent motif ids. Images the user attaches are style references: match palette, density and structure, do not copy them.`;
}
window.backcraft = { apply: applyOps, summary: docSummary, preview: previewDataURL, system: agSystem };   // para agentes que manejan la página desde fuera

/* --- proveedores --- */
export const splitURL = u => { const m = /^data:(.+?);base64,(.*)$/.exec(u); return { mime: m ? m[1] : 'image/jpeg', b64: m ? m[2] : '' }; };
export async function agFetch(url, init) {
  let res; try { res = await platform.fetch(url, init); } catch (e) { if (e && e.name === 'AbortError') throw e; throw new Error('No se pudo conectar con ' + new URL(url).origin + ' (¿endpoint, CORS o red?)'); }
  if (!res.ok) throw new Error(res.status + ' ' + (await res.text().catch(() => '')).slice(0, 300)); return res.json();
}
export async function agCall(msgs, signal, system) {
  const { endpoint, key, model } = agCfg(), sys = system || agSystem(), p = agent.provider;
  if (p === 'claude') {
    const j = await agFetch(endpoint + '/v1/messages', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model, max_tokens: 4096, system: sys, messages: msgs.map(m => ({ role: m.role, content: [...m.images.map(u => { const s = splitURL(u); return { type: 'image', source: { type: 'base64', media_type: s.mime, data: s.b64 } }; }), { type: 'text', text: m.text || '.' }] })) }) });
    return (j.content || []).map(c => c.text || '').join('');
  }
  if (p === 'gemini') {
    const j = await agFetch(`${endpoint}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, { method: 'POST', signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [...m.images.map(u => { const s = splitURL(u); return { inlineData: { mimeType: s.mime, data: s.b64 } }; }), { text: m.text || '.' }] })) }) });
    return ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(x => x.text || '').join('');
  }
  const headers = { 'content-type': 'application/json' }; if (key) headers.authorization = 'Bearer ' + key;   // OpenAI y servidores compatibles (Ollama, LM Studio...)
  const j = await agFetch(endpoint + '/chat/completions', { method: 'POST', signal, headers, body: JSON.stringify({ model, messages: [{ role: 'system', content: sys }, ...msgs.map(m => m.role === 'assistant' ? { role: 'assistant', content: m.text }
    : { role: 'user', content: [...m.images.map(u => ({ type: 'image_url', image_url: { url: u } })), { type: 'text', text: m.text || '.' }] })] }) });
  return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
}

/* --- chat --- */
export const agMsgs = $('#agMsgs'), agInput = $('#agInput'); export let agConvo = [], agImgs = [], agBusy = false, agAbort = null;
export function agAdd(kind, html) { const d = document.createElement('div'); d.className = 'msg ' + kind; d.innerHTML = html; agMsgs.appendChild(d); agMsgs.scrollTop = agMsgs.scrollHeight; return d; }
export function agEmpty() {
  if (agConvo.length) return;
  agMsgs.innerHTML = agReady() ? '<div class="agempty"><p>Describe la carta que quieres y la construyo en el lienzo. Puedes adjuntar imágenes de ejemplo.</p><p class="note">Prueba: «Un reverso art déco en azul marino y oro con una roseta central y marco fino».</p></div>'
    : '<div class="agempty"><p>Para empezar, elige un proveedor (Claude, OpenAI, Gemini o un modelo local) y su clave en Ajustes.</p><button type="button" class="btn sm" id="agOpenSet">Abrir ajustes</button></div>';
}
export function renderThumbs() { $('#agThumbs').innerHTML = agImgs.map((u, i) => `<span><img src="${u}" alt=""><button type="button" data-i="${i}" aria-label="Quitar imagen" title="Quitar imagen">×</button></span>`).join(''); }
export function fileToDataURL(file, max = 1024) {
  return new Promise((res, rej) => { const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); res(cv.toDataURL('image/jpeg', 0.85)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); }; img.src = url; });
}
export async function agAttach(files) {
  for (const f of files) { if (!/^image\//.test(f.type)) continue; if (agImgs.length >= 4) { toast('Máximo 4 imágenes por mensaje.'); break; }
    try { agImgs.push(await fileToDataURL(f)); } catch (e) { toast('No se pudo leer esa imagen.'); } }
  renderThumbs();
}
export function agParse(text) {
  const m = /```(?:json)?\s*([\s\S]*?)```/.exec(text); let raw = m ? m[1] : null, json = null, say = text;
  if (!raw) { const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a >= 0 && b > a) raw = text.slice(a, b + 1); }
  if (raw) { try { json = JSON.parse(raw); say = (m ? text.replace(m[0], '') : text.replace(raw, '')).trim(); } catch (e) { json = null; } }
  if (Array.isArray(json)) json = { ops: json, done: true };
  return { say, json: json && typeof json === 'object' ? json : null };
}
export function agPrepared() {   // últimos mensajes, empezando por uno del usuario; las imágenes de ejemplo se conservan y la vista previa solo en el último turno
  let list = agConvo.slice(-14); const first = list.findIndex(m => m.role === 'user'); list = first > 0 ? list.slice(first) : list;
  return list.map((m, i) => ({ role: m.role, text: m.text, images: m.keep || i === list.length - 1 ? m.images || [] : [] }));
}
export function setBusy(b) { agBusy = b; $('#agentLock').hidden = !b; $('#agSend').disabled = b; }
export async function agSend() {
  if (agBusy) return; const text = agInput.value.trim(); if (!text && !agImgs.length) return;
  if (!agReady()) { toast('Configura el agente en Ajustes.'); agEmpty(); return; }
  if (!agConvo.length) agMsgs.innerHTML = ''; const imgs = agImgs.slice(); agImgs = []; agInput.value = ''; renderThumbs();
  agAdd('user', (imgs.length ? `<div class="thumbs">${imgs.map(u => `<img src="${u}" alt="">`).join('')}</div>` : '') + esc(text));
  agConvo.push({ role: 'user', text: (text || '(see the attached images)') + '\n\n[Current document]\n' + docSummary(), images: imgs, keep: true });
  await agLoop();
}
export async function agLoop() {
  if (draft) finishDraft(true); setBusy(true); agAbort = new AbortController();
  try {
    for (let step = 0; step < 5; step++) {
      const wait = agAdd('sys', 'Trabajando…'); let reply; try { reply = await agCall(agPrepared(), agAbort.signal); } finally { wait.remove(); }
      agConvo.push({ role: 'assistant', text: reply || '' }); const { say, json } = agParse(reply || ''); let res = null;
      if (json && Array.isArray(json.ops) && json.ops.length) { try { res = applyOps(json.ops); } catch (e) { res = { applied: 0, errors: [e.message] }; } }
      agAdd('bot', esc(say || (res ? '' : reply || '')) + (res ? `<details><summary>${res.applied} operaciones aplicadas${res.errors.length ? ' · ' + res.errors.length + ' con errores' : ''}</summary><pre>${esc(JSON.stringify(json.ops, null, 1) + (res.errors.length ? '\n\n' + res.errors.join('\n') : ''))}</pre></details>` : ''));
      if (!res || !res.applied || json.done !== false) break;
      let img = []; if (agent.vision) { try { img = [await previewDataURL()]; } catch (e) {} }
      agConvo.push({ role: 'user', text: `Applied ${res.applied} operations${res.errors.length ? '. Errors: ' + res.errors.join('; ') : ''}.\nLook at the preview${img.length ? ' (attached)' : ''} and either refine (done:false) or finish (done:true).\n\n[Current document]\n` + docSummary(), images: img, keep: false });
    }
  } catch (e) { if (!(e && e.name === 'AbortError')) agAdd('sys', esc(e && e.message || String(e))); else agAdd('sys', 'Detenido.'); }
  finally { setBusy(false); agAbort = null; }
}
$('#agForm').addEventListener('submit', e => { e.preventDefault(); agSend(); });
agInput.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); agSend(); } });
agInput.addEventListener('paste', e => { const fs = [...(e.clipboardData ? e.clipboardData.files : [])]; if (fs.some(f => /^image\//.test(f.type))) { e.preventDefault(); agAttach(fs); } });
$('#agAttach').addEventListener('click', () => $('#agFile').click());
$('#agFile').addEventListener('change', e => { agAttach([...e.target.files]); e.target.value = ''; });
$('#agThumbs').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { agImgs.splice(+b.dataset.i, 1); renderThumbs(); } });
$('#agClear').addEventListener('click', () => { if (agBusy) return; agConvo = []; agImgs = []; renderThumbs(); agMsgs.innerHTML = ''; agEmpty(); });
$('#agStop').addEventListener('click', () => { if (agAbort) agAbort.abort(); });
agMsgs.addEventListener('click', e => { if (e.target.closest('#agOpenSet')) $('#bSettings').click(); });
$('#tabAgent').addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
$('#tabAgent').addEventListener('drop', e => { const fs = e.dataTransfer && [...e.dataTransfer.files]; if (fs && fs.length) { e.preventDefault(); agAttach(fs); } });
document.querySelectorAll('#dlgSet input[name=agProvider]').forEach(r => r.addEventListener('change', () => { if (!r.checked) return; agent.provider = r.value; saveAgent(); syncAgentForm(); agEmpty(); }));
[['agEndpoint', 'endpoint'], ['agKey', 'key'], ['agModel', 'model']].forEach(([id, k]) => $('#' + id).addEventListener('input', e => { (agent.cfg[agent.provider] = agent.cfg[agent.provider] || {})[k] = e.target.value.trim(); saveAgent(); agEmpty(); }));
$('#agVision').addEventListener('change', e => { agent.vision = e.target.checked; saveAgent(); });
$('#agTest').addEventListener('click', async () => { const out = $('#agTestOut'); out.textContent = 'Probando…'; $('#agTest').disabled = true;
  try { const r = await agCall([{ role: 'user', text: 'Reply with the single word: ok', images: [] }], undefined, 'You are a connectivity test.'); out.textContent = 'Conexión correcta: ' + String(r).trim().slice(0, 40); }
  catch (e) { out.textContent = String(e && e.message || e).slice(0, 200); } finally { $('#agTest').disabled = false; } });
