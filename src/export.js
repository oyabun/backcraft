import { $, clamp, f, fx } from './util.js';
import { ap, I, mul } from './matrix.js';
import { doc } from './state.js';
import { cmykOf, colorOf, swatch } from './document.js';
import { plan, scaleOf } from './symmetry.js';
import { dOf, glyphM, latSegs, polyPts, rectCmds, shapeCmds, tCmds } from './geometry.js';
import { handles } from './handles.js';
import { toast } from './bar.js';
import { es } from './i18n.js';
import { platform } from './platform.js';

/* ---------- exportacion ---------- */
export function signature(s, m) {
  const q = v => Math.round(v * 500), key = p => { const t = ap(m, p); return q(t[0]) + ',' + q(t[1]); };
  if (s.t === 'ell' && Math.abs(s.rx - s.ry) < 1e-6) return 'c' + key([s.cx, s.cy]);
  if (s.t === 'glyph') { const g = glyphM(s); return 'g' + s.d.length + '/' + key([s.cx, s.cy]) + '/' + key(ap(g, [0, -1])) + '/' + key(ap(g, [1, 0])); }
  let segs;
  if (s.t === 'lat') segs = latSegs(s);
  else if (s.t === 'ell') { const h = handles(s); segs = [[h[0], h[2]], [h[1], h[3]]]; }
  else { const h = s.t === 'poly' ? polyPts(s) : handles(s); segs = []; for (let i = 1; i < h.length; i++) segs.push([h[i-1], h[i]]); if ((s.t !== 'path' || s.closed) && h.length > 2) segs.push([h[h.length-1], h[0]]); }
  return segs.map(([a, b]) => { const A = key(a), B = key(b); return A < B ? A + '|' + B : B + '|' + A; }).sort().join(';');
}
export function exportItems() {
  const groups = []; let count = 0;
  for (const L of doc.layers) { if (!L.visible) continue; const pl = plan(L);
    const build = mats => { const items = [];
      for (const s of L.shapes) { const base = shapeCmds(s); if (!base.length) continue; const seen = pl.pat ? null : new Set();
        for (const m of mats) { if (seen) { const sig = signature(s, m); if (seen.has(sig)) continue; seen.add(sig); }
          items.push({ s, cmds: m === I ? base : tCmds(base, m), sw: s.sw * scaleOf(m) }); count++; } }
      return items; };
    if (pl.clip) pl.G.forEach(g => groups.push({ L, clips: pl.clips.map(c => ({ cmds: g === I ? c.cmds : tCmds(c.cmds, g), inv: c.inv })), items: build(pl.inner.map(m => g === I ? m : mul(g, m))) }));
    else groups.push({ L, clips: [], items: build(pl.all) }); }
  return { groups, count };
}
export function cropMarks(b, mk) { const { w, h } = doc.card, hw = w/2, hh = h/2, a = b + 1, e = b + mk - 0.5, out = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { out.push([[sx*(hw+a), sy*hh], [sx*(hw+e), sy*hh]], [[sx*hw, sy*(hh+a)], [sx*hw, sy*(hh+e)]]); }
  return out; }
export const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'capa';
export function buildSVG(o) {
  const { w, h, r, bleed } = doc.card, b = o.bleed ? bleed : 0, mk = o.marks ? 6 : 0, x0 = -w/2 - b - mk, y0 = -h/2 - b - mk, Wm = w + 2*(b+mk), Hm = h + 2*(b+mk);
  const { groups } = exportItems(), box = `x="${f(-w/2-b)}" y="${f(-h/2-b)}" width="${f(w+2*b)}" height="${f(h+2*b)}"`;
  let s = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${f(Wm)}mm" height="${f(Hm)}mm" viewBox="${f(x0)} ${f(y0)} ${f(Wm)} ${f(Hm)}">\n<title>Reverso de naipe ${f(w)} x ${f(h)} mm</title>\n`;
  s += `<defs><clipPath id="recorte">${o.clipCard ? `<path d="${dOf(rectCmds(-w/2, -h/2, w, h, r))}"/>` : `<rect ${box}/>`}</clipPath></defs>\n<g id="arte" clip-path="url(#recorte)">\n<rect id="fondo" ${box} fill="${colorOf(doc.bg)}"/>\n`;
  groups.forEach((g, i) => { let open = '', close = '';
    g.clips.forEach((c, k) => { s += `<clipPath id="recorte-${i+1}-${k+1}"><path d="${dOf(c.cmds)}"${c.inv ? ' clip-rule="evenodd"' : ''}/></clipPath>\n`; open += `<g clip-path="url(#recorte-${i+1}-${k+1})">`; close += '</g>'; });
    s += `<g id="capa-${i+1}-${slug(g.L.name)}">${open}\n`;
    for (const it of g.items) { const t = it.s, st = t.stroke && t.sw > 0;
      s += `<path d="${dOf(it.cmds)}" fill="${t.t === 'lat' ? 'none' : colorOf(t.fill)}" stroke="${st ? colorOf(t.stroke) : 'none'}"${st ? ` stroke-width="${f(it.sw)}" stroke-linecap="${t.cap}" stroke-linejoin="${t.join}"` : ''}/>\n`; }
    s += `${close}</g>\n`; });
  s += `</g>\n`;
  if (o.die) s += `<path id="troquel" d="${dOf(rectCmds(-w/2, -h/2, w, h, r))}" fill="none" stroke="#ff00ff" stroke-width="0.1"/>\n`;
  if (o.marks) s += `<path id="marcas-de-corte" d="${cropMarks(b, mk).map(([a, c]) => `M${f(a[0])} ${f(a[1])}L${f(c[0])} ${f(c[1])}`).join('')}" fill="none" stroke="#000000" stroke-width="0.09"/>\n`;
  return s + `</svg>\n`;
}
export function buildPDF(o) {
  const { w, h, r, bleed } = doc.card, b = o.bleed ? bleed : 0, mk = o.marks ? 6 : 0, K = 72 / 25.4, PW = (w + 2*(b+mk)) * K, PH = (h + 2*(b+mk)) * K;
  const n = v => fx(v, 10000), col = id => cmykOf(swatch(id) || doc.swatches[0]).map(v => n(clamp(v, 0, 100) / 100)).join(' ');
  const ops = cmds => cmds.map(c => c[0] === 'M' ? `${n(c[1])} ${n(c[2])} m` : c[0] === 'L' ? `${n(c[1])} ${n(c[2])} l` : c[0] === 'C' ? c.slice(1).map(n).join(' ') + ' c' : 'h').join('\n');
  const CAP = { butt: 0, round: 1, square: 2 }, JOIN = { miter: 0, round: 1, bevel: 2 };
  let c = `q\n${n(K)} 0 0 ${n(-K)} ${n(PW/2)} ${n(PH/2)} cm\n4 M\nq\n${n(-w/2-b)} ${n(-h/2-b)} ${n(w+2*b)} ${n(h+2*b)} re W n\n${col(doc.bg)} k\n${n(-w/2-b)} ${n(-h/2-b)} ${n(w+2*b)} ${n(h+2*b)} re f\n`;
  for (const g of exportItems().groups) { if (g.clips.length) c += `q\n` + g.clips.map(cl => `${ops(cl.cmds)}\n${cl.inv ? 'W*' : 'W'} n\n`).join('');
    for (const it of g.items) { const t = it.s, st = t.stroke && t.sw > 0, fl = t.fill && t.t !== 'lat'; if (!st && !fl) continue;
      if (fl) c += `${col(t.fill)} k\n`; if (st) c += `${col(t.stroke)} K ${n(it.sw)} w ${CAP[t.cap] ?? 1} J ${JOIN[t.join] ?? 1} j\n`;
      c += ops(it.cmds) + `\n${fl && st ? 'B' : fl ? 'f' : 'S'}\n`; }
    if (g.clips.length) c += `Q\n`; }
  c += `Q\n`;
  if (o.die) c += `/CS0 CS 1 SCN 0.1 w\n${ops(rectCmds(-w/2, -h/2, w, h, r))}\nS\n`;
  if (o.marks) c += `0 0 0 1 K 0.09 w 0 J\n` + cropMarks(b, mk).map(([a, e]) => `${n(a[0])} ${n(a[1])} m ${n(e[0])} ${n(e[1])} l S`).join('\n') + `\n`;
  c += `Q`;
  const bx = d => `[${n(d*K)} ${n(d*K)} ${n(PW - d*K)} ${n(PH - d*K)}]`;
  const objs = [null, `<< /Type /Catalog /Pages 2 0 R >>`, `<< /Type /Pages /Kids [3 0 R] /Count 1 >>`,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(PW)} ${n(PH)}] /BleedBox ${bx(mk)} /TrimBox ${bx(mk+b)} /Resources << /ColorSpace << /CS0 [/Separation /Troquel /DeviceCMYK << /FunctionType 2 /Domain [0 1] /C0 [0 0 0 0] /C1 [0 1 0 0] /N 1 >>] >> >> /Contents 4 0 R >>`,
    `<< /Length ${c.length} >>\nstream\n${c}\nendstream`, `<< /Producer (Backcraft) /Title (Reverso de naipe) >>`];
  let pdf = `%PDF-1.4\n`; const off = [];
  for (let i = 1; i < objs.length; i++) { off[i] = pdf.length; pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const xr = pdf.length; pdf += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objs.length; i++) pdf += String(off[i]).padStart(10, '0') + ` 00000 n \n`;
  return pdf + `trailer\n<< /Size ${objs.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
}
export const dlReady = (async () => { try { return (window.claude && window.claude.use) ? await window.claude.use('downloads') : undefined; } catch (e) { return null; } })();
export async function saveFile(filename, data) {
  if (platform.saveFile) return platform.saveFile(filename, data);
  const dl = await dlReady;
  if (dl) { try { await dl.save({ filename, data }); toast('Guardado: ' + filename); }
    catch (e) { const code = e && e.code; if (code === 'declined') return; toast(code === 'host_unavailable' ? 'Esta app no puede guardar archivos. Abre el editor en un navegador de escritorio.' : code === 'rate_limited' ? 'Ya hay una descarga en curso. Espera un momento y repite.' : 'No se pudo guardar el archivo. Prueba con Copiar SVG.'); }
    return; }
  if (dl === null) { toast('Las descargas no están disponibles en esta vista. Usa Copiar SVG.'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export const exOpts = () => ({ bleed: $('#exBleed').checked, marks: $('#exMarks').checked, die: $('#exDie').checked });
export function exSummary() { const o = exOpts(), { w, h, bleed } = doc.card, b = o.bleed ? bleed : 0, mk = o.marks ? 6 : 0, { count } = exportItems();
  $('#dlgSum').textContent = `Carta de ${es(w)} × ${es(h)} mm. Archivo de ${es(w + 2*(b+mk))} × ${es(h + 2*(b+mk))} mm${b ? `, con ${es(b)} mm de sangrado por lado` : ', sin sangrado'}. ${count} trazados.`; }
export async function exportPNG() {
  const { w, h } = doc.card, pw = Math.round(w / 25.4 * 600), ph = Math.round(h / 25.4 * 600);
  const str = buildSVG({ bleed: false, marks: false, die: false, clipCard: true }).replace(/width="[^"]+mm" height="[^"]+mm"/, `width="${pw}" height="${ph}"`);
  const url = URL.createObjectURL(new Blob([str], { type: 'image/svg+xml' })), img = new Image();
  try { await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; cv.getContext('2d').drawImage(img, 0, 0, pw, ph);
    const blob = await new Promise(res => cv.toBlob(res, 'image/png')); await saveFile('reverso.png', blob);
  } catch (e) { toast('No se pudo generar el PNG en este navegador.'); } finally { URL.revokeObjectURL(url); }
}
