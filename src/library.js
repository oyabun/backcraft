import { $, esc } from './util.js';
import { doc, setDoc } from './state.js';
import { LIB, PAT0, TEMPLATES } from './document.js';
import { userMotifs } from './motifs.js';
import { buildSVG } from './export.js';

/* ---------- miniaturas de las plantillas ---------- */
export const tplThumbs = new Map(); export let tplBusy = false;
export async function tplThumb(make) {
  const d = make(), keep = doc; let str;
  for (const L of d.layers) { L.pat = Object.assign({}, PAT0, L.pat || {}); L.mask = Object.assign({ area: null, inv: false }, L.mask || {}); }
  setDoc(d); try { str = buildSVG({ bleed: false, marks: false, die: false, clipCard: true }); } finally { setDoc(keep); }
  const pw = 220, ph = Math.round(pw * d.card.h / d.card.w); str = str.replace(/width="[^"]+mm" height="[^"]+mm"/, `width="${pw}" height="${ph}"`);
  const url = URL.createObjectURL(new Blob([str], { type: 'image/svg+xml' })), img = new Image();
  try { await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; cv.getContext('2d').drawImage(img, 0, 0, pw, ph); return cv.toDataURL('image/png'); }
  finally { URL.revokeObjectURL(url); }
}
export async function loadTplThumbs() {
  if (tplBusy) return; tplBusy = true;
  try { for (const [k, , make] of TEMPLATES) { const el = () => document.querySelector(`.tpl[data-id="${k}"] .thumb`);
      if (!tplThumbs.has(k)) { await new Promise(r => setTimeout(r, 0)); try { tplThumbs.set(k, await tplThumb(make)); } catch (e) { continue; } }
      if (el()) el().style.backgroundImage = `url(${tplThumbs.get(k)})`; } }
  finally { tplBusy = false; }
}

export function renderTemplates() {
  $('#tplBody').innerHTML = `<div class="tpls">${TEMPLATES.map(([k, n]) => `<button type="button" class="tpl" data-act="tplLoad" data-id="${k}"><span class="thumb" aria-hidden="true"></span><span>${n}</span></button>`).join('')}</div><p class="note">Cartas de ejemplo para partir de ellas. Se pueden deshacer.</p>`;
}
export const motBtn = (m, mine) => { const b = `<button class="mot" draggable="true" data-act="libAdd" data-id="${m.id}" title="${esc(m.name)}" aria-label="${esc(m.name)}"><svg viewBox="-1.2 -1.2 2.4 2.4" aria-hidden="true"><path d="${esc(m.d)}" ${m.fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width=".09" stroke-linecap="round" stroke-linejoin="round"'}/></svg></button>`;
  return mine ? `<span class="motw">${b}<button type="button" class="motx" data-act="motDel" data-id="${m.id}" title="Quitar de Mis motivos" aria-label="Quitar de Mis motivos">×</button></span>` : b; };
export function renderLib() {
  const cats = [...new Set(LIB.map(m => m.cat))];
  $('#secLibBody').innerHTML = `<span class="lbl">Mis motivos</span>` + (userMotifs.length ? `<div class="mots">${userMotifs.map(m => motBtn(m, true)).join('')}</div>`
      : `<p class="note">Aquí aparecen los motivos que importes de un SVG (también puedes arrastrarlo al lienzo) o guardes desde una selección.</p>`) +
    cats.map(c => `<span class="lbl">${c}</span><div class="mots">` + LIB.filter(m => m.cat === c).map(m => motBtn(m, false)).join('') + `</div>`).join('') +
    `<p class="note">Un clic inserta el motivo en la capa activa y hereda su simetría o su patrón. Son dibujos propios del editor: cámbiales tamaño, giro, trazo o relleno, y combínalos con Unir, Restar e Intersecar.</p>`;
}
