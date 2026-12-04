import { $, clamp, esc, f, f6, PERF, timed } from './util.js';
import { I } from './matrix.js';
import { artG, defsG, doc, draft, drag, geomCache, guidesG, H, overlayG, refG, svg, ui, view, W } from './state.js';
import { colorOf, findShape, layer, nodeOn, selShapes } from './document.js';
import { areaCmds, maskCmds, plan } from './symmetry.js';
import { dOf, rectCmds, shapeCmds } from './geometry.js';
import { bezHandles, handles, rotHandle, transBox } from './handles.js';
import { renderBar } from './bar.js';
import { renderPanel } from './inspector.js';
import { T } from './i18n.js';

/* ---------- vista ---------- */
export function fit() { const { w, h, bleed: b } = doc.card, pad = 26, sb = $('#status').offsetHeight || 32; view.k = Math.max(1, Math.min((W - 2*pad) / (w + 2*b), (H - 2*pad - sb) / (h + 2*b))); view.x = -W / view.k / 2; view.y = -(H - sb) / view.k / 2; }
export function zoomAt(cx, cy, fac) { const r = svg.getBoundingClientRect(), px = cx - r.left, py = cy - r.top, dx = view.x + px/view.k, dy = view.y + py/view.k;
  view.k = clamp(view.k * fac, 1.2, 500); view.x = dx - px/view.k; view.y = dy - py/view.k; ui.autoFit = false; renderView(); renderBar(); }
export const toDoc = e => { const r = svg.getBoundingClientRect(); return [view.x + (e.clientX - r.left) / view.k, view.y + (e.clientY - r.top) / view.k]; };

/* ---------- render ---------- */
export function shapeSVG(s, extra = '') { const d = dOf(shapeCmds(s)); const st = s.stroke && s.sw > 0;
  return `<path d="${d}" fill="${s.t === 'lat' ? 'none' : colorOf(s.fill)}" stroke="${st ? colorOf(s.stroke) : 'none'}"${st ? ` stroke-width="${f(s.sw)}" stroke-linecap="${s.cap}" stroke-linejoin="${s.join}"` : ''}${extra}/>`; }
export function draftDisplay() { if (!draft) return null; if (ui.tool === 'pen' && ui.cursor) return Object.assign({}, draft, { pts: draft.pts.concat([ui.cursor]) }); return draft; }
export const line = (d, cls, wpx, px, dash) => `<path d="${d}" class="${cls}" stroke-width="${wpx * px}"${dash ? ` stroke-dasharray="${dash[0]*px} ${dash[1]*px}"` : ''}/>`;
export const halo = (d, cls, wpx, px, dash) => `<path d="${d}" class="halo" stroke-width="${(wpx + 2) * px}"/><path d="${d}" class="${cls}" stroke-width="${wpx * px}"${dash ? ` stroke-dasharray="${dash[0]*px} ${dash[1]*px}"` : ''}/>`;
export function axesSVG(L, px) {
  const S = L.sym, hw = doc.card.w/2 + doc.card.bleed, hh = doc.card.h/2 + doc.card.bleed; let d = '', out = '';
  if (S.card === 'long' || S.card === 'quad') d += `M0 ${-hh}V${hh}`;
  if (S.card === 'trans' || S.card === 'quad') d += `M${-hw} 0H${hw}`;
  if (S.card === 'rot2') { const r = 9 * px; d += `M${-r} 0A${r} ${r} 0 0 1 ${r} 0M${r} 0l${-3*px} ${-4*px}M${r} 0l${4*px} ${-3*px}M${r} 0A${r} ${r} 0 0 1 ${-r} 0M${-r} 0l${3*px} ${4*px}M${-r} 0l${-4*px} ${3*px}`; }
  if (d) out += line(d, 'axis', 1.4, px, S.card === 'rot2' ? null : [7, 4]);
  if (S.radial.on) { const n = clamp(Math.round(S.radial.n) || 2, 2, 72), m = S.radial.mirror ? 2*n : n, cx = S.radial.cx, cy = S.radial.cy; let dd = '';
    for (let i = 0; i < m; i++) { const a = i * 2 * Math.PI / m; const sn = Math.sin(a), cs = Math.cos(a); dd += `M${cx + 9*px*sn} ${cy - 9*px*cs}L${f(cx + 400*sn)} ${f(cy - 400*cs)}`; }
    out += `<g clip-path="url(#cpArt)">${line(dd, 'axis', 1, px, [5, 4])}</g><circle cx="${f(cx)}" cy="${f(cy)}" r="${4*px}" class="axisdot" stroke-width="${px}"/>`; }
  { const mc = maskCmds(L); if (mc) out += line(dOf(mc), 'axis', 1.2, px, [2, 3]); }
  if (L.pat.on) { const P = L.pat, dx = Math.max(0.5, +P.dx || 6), dy = P.mode === 'hex' ? dx * 0.8660254 : Math.max(0.5, +P.dy || 6), q = 5 * px;
    if (P.area !== 'bleed') out += line(dOf(areaCmds(L)), 'axis', 1, px);
    out += P.mode === 'scatter' ? `<circle cx="${P.ox}" cy="${P.oy}" r="${dx/2}" class="axis" stroke-width="${1.4*px}" stroke-dasharray="${4*px} ${3*px}"/>` : line(dOf(rectCmds(P.ox - dx/2, P.oy - dy/2, dx, dy, 0)), 'axis', 1.4, px, [4, 3]);
    out += line(`M${P.ox - q} ${P.oy}H${P.ox + q}M${P.ox} ${P.oy - q}V${P.oy + q}`, 'axis', 1, px); }
  return out;
}
export const artCache = new Map(); export let artBase = '';   // id de capa -> { sig, dg: <g> en defs, ag: <g> en el arte }
export const markArtDirty = id => { const c = id && artCache.get(id); if (c) c.sig = null; };
export function layerArt(L, dsh, act, tf) {
  const pl = plan(L), mats = (pl.clip ? pl.inner : pl.all).map(tf); let defs = '', g = '';
  const each = (id, s) => { defs += shapeSVG(s, ` id="s-${id}"`); if (L.visible) for (const t of mats) g += `<use href="#s-${id}"${t}/>`; };
  for (const s of L.shapes) each(s.id, s);
  if (dsh && L === act) each('draft', dsh);
  if (!pl.clip) return { defs, art: g };
  pl.clips.forEach((c, k) => { defs += `<clipPath id="cl-${L.id}-${k}"><path d="${dOf(c.cmds)}"${c.inv ? ' clip-rule="evenodd"' : ''}/></clipPath>`; });
  for (let k = pl.clips.length - 1; k >= 0; k--) g = `<g clip-path="url(#cl-${L.id}-${k})">${g}</g>`;
  return { defs, art: pl.G.map(gm => `<g${tf(gm)}>${g}</g>`).join('') };
}
export function renderArt() {
  const { w, h, bleed: b } = doc.card, base = JSON.stringify([doc.card, doc.swatches, doc.bg]), NS = 'http://www.w3.org/2000/svg';
  const dsh = draftDisplay(), act = layer(), tf = m => m === I ? '' : ` transform="matrix(${m.map(f6).join(' ')})"`;
  if (base !== artBase || !artG.firstChild) { artBase = base; artCache.clear(); const bleedRect = `x="${f(-w/2-b)}" y="${f(-h/2-b)}" width="${f(w+2*b)}" height="${f(h+2*b)}"`;
    defsG.innerHTML = `<clipPath id="cpArt"><rect ${bleedRect}/></clipPath>`; artG.innerHTML = `<g clip-path="url(#cpArt)"><rect ${bleedRect} fill="${colorOf(doc.bg)}"/></g>`; }
  const root = artG.firstChild, alive = new Set(); let pd = defsG.firstChild, pa = root.firstChild;
  for (const L of doc.layers) { alive.add(L.id); const sig = JSON.stringify(L) + (dsh && L === act ? '|' + JSON.stringify(dsh) : '');
    let c = artCache.get(L.id); if (!c) { c = { sig: null, dg: document.createElementNS(NS, 'g'), ag: document.createElementNS(NS, 'g') }; artCache.set(L.id, c); }
    if (c.sig !== sig) { const r = layerArt(L, dsh, act, tf); c.dg.innerHTML = r.defs; c.ag.innerHTML = r.art; c.sig = sig; }
    if (pd.nextSibling !== c.dg) defsG.insertBefore(c.dg, pd.nextSibling); pd = c.dg;
    if (pa.nextSibling !== c.ag) root.insertBefore(c.ag, pa.nextSibling); pa = c.ag; }
  for (const [id, c] of artCache) if (!alive.has(id)) { c.dg.remove(); c.ag.remove(); artCache.delete(id); }
}
export function renderView() {
  if (!doc || W < 10 || H < 10) return;
  const { w, h, r, bleed: b, safe } = doc.card, px = 1 / view.k, hw = w/2, hh = h/2, st = ui.gridStep;
  svg.setAttribute('viewBox', `${view.x} ${view.y} ${W / view.k} ${H / view.k}`);
  const bleedRect = `x="${f(-hw-b)}" y="${f(-hh-b)}" width="${f(w+2*b)}" height="${f(h+2*b)}"`, trim = dOf(rectCmds(-hw, -hh, w, h, r));
  let gd = `<defs><pattern id="pGrid" width="${st}" height="${st}" patternUnits="userSpaceOnUse"><path d="M${st} 0H0V${st}" class="gridl" stroke-width="${px}"/></pattern></defs>`;
  if (ui.grid && !ui.preview && st * view.k >= 5) gd += `<rect ${bleedRect} fill="url(#pGrid)"/>`;
  gd += `<path fill-rule="evenodd" class="mask${ui.preview ? ' solid' : ''}" d="M-9999-9999H9999V9999H-9999Z${trim}"/>`;
  if (!ui.preview) {
    gd += `<path d="${trim}" class="trim" stroke-width="${px}"/>`;
    if (ui.guides) {
      if (b > 0) gd += `<rect ${bleedRect} class="bleed" stroke-width="${px}" stroke-dasharray="${5*px} ${3*px}"/>`;
      if (safe > 0 && safe < Math.min(hw, hh)) gd += `<path d="${dOf(rectCmds(-hw+safe, -hh+safe, w-2*safe, h-2*safe, Math.max(0, r-safe)))}" class="safe" stroke-width="${px}" stroke-dasharray="${2*px} ${3*px}"/>`;
      gd += axesSVG(layer(), px);
    }
  }
  guidesG.innerHTML = gd;
  renderOverlay();
}
export function render() { if (!doc || W < 10 || H < 10) return; renderArt(); renderView(); }
export function renderOverlay() {
  const px = 1 / view.k; let o = ''; const cur = findShape(ui.sel);
  if (cur && !draft && !ui.preview) {
    selShapes().forEach(c => { o += halo(dOf(shapeCmds(c.s)), 'selpath', 1.4, px); });
    if (ui.tool === 'select' && nodeOn()) handles(cur.s).forEach((h, i) => { o += `<rect x="${h[0]-3.5*px}" y="${h[1]-3.5*px}" width="${7*px}" height="${7*px}" class="hnd${i === ui.selNode ? ' on' : ''}" stroke-width="${1.2*px}"/>`; });
    if (ui.tool === 'select') { const tb = transBox(); if (tb) { o += `<rect x="${tb.bb[0]}" y="${tb.bb[1]}" width="${tb.bb[2] - tb.bb[0]}" height="${tb.bb[3] - tb.bb[1]}" class="selbox" stroke-width="${px}"/>`; tb.hs.forEach(h => { o += `<rect x="${h.p[0] - 3.5 * px}" y="${h.p[1] - 3.5 * px}" width="${7 * px}" height="${7 * px}" class="hnd" stroke-width="${1.2 * px}"/>`; }); } }
    if (ui.tool === 'select') { const rh = rotHandle(); if (rh) o += `<line x1="${rh.top[0]}" y1="${rh.top[1]}" x2="${rh.pt[0]}" y2="${rh.pt[1]}" class="bzl" stroke-width="${px}"/><circle cx="${rh.pt[0]}" cy="${rh.pt[1]}" r="${5 * px}" class="bzh" stroke-width="${1.2 * px}"><title>${T('Girar (Mayús: pasos de 15°)')}</title></circle>`; }
    if (ui.tool === 'select' && nodeOn() && ui.selNode >= 0 && cur.s.pts[ui.selNode]) { const P = cur.s.pts[ui.selNode];
      bezHandles(cur.s, ui.selNode).forEach(([, q]) => { o += `<line x1="${P[0]}" y1="${P[1]}" x2="${q[0]}" y2="${q[1]}" class="bzl" stroke-width="${px}"/><circle cx="${q[0]}" cy="${q[1]}" r="${3.5*px}" class="bzh" stroke-width="${1.2*px}"/>`; }); }
  }
  if (draft && ui.tool === 'pen') draft.pts.forEach((p, i) => { o += `<circle cx="${p[0]}" cy="${p[1]}" r="${(i ? 2.6 : 4.2) * px}" class="dpt" stroke-width="${1.2*px}"/>`; });
  if (ui.snapMark && (drag || draft)) { const [x, y] = ui.snapMark; o += `<circle cx="${x}" cy="${y}" r="${6*px}" class="snapm" stroke-width="${1.4*px}"/>`; }
  if (drag && drag.type === 'area' && drag.p1) { const a = drag.p0, c = drag.p1; o += line(dOf(rectCmds(Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.abs(c[0]-a[0]), Math.abs(c[1]-a[1]), 0)), 'axis', 1.4, px, [4, 3]); }
  overlayG.innerHTML = o;
}
export function renderRef() {
  const R = ui.ref; if (!R || !R.on || ui.preview) { refG.innerHTML = ''; return; }
  const { w, h } = doc.card, s = Math.min(w / R.iw, h / R.ih) * R.scale / 100, iw = R.iw * s, ih = R.ih * s;
  refG.innerHTML = `<image href="${esc(R.href)}" x="${f(-iw/2)}" y="${f(-ih/2)}" width="${f(iw)}" height="${f(ih)}" opacity="${R.op}" preserveAspectRatio="none"/>`;
}
export function live(s) { const isDraft = s === draft, el = document.getElementById('s-' + (isDraft ? 'draft' : s.id)); markArtDirty(isDraft ? layer().id : (findShape(s.id) || {}).L?.id); if (!el) { render(); return; }
  if (!isDraft) geomCache.delete(s.id); el.setAttribute('d', dOf(shapeCmds(isDraft ? draftDisplay() : s))); renderOverlay(); }
export function renderAll() { render(); renderRef(); renderPanel(); renderBar(); }

if (PERF) { renderArt = timed('renderArt', renderArt); renderOverlay = timed('renderOverlay', renderOverlay); }
