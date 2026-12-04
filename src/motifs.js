import { $, uid } from './util.js';
import { ap, I, mul, rot } from './matrix.js';
import { ui } from './state.js';
import { cmdsToGlyph, ellCmds, rectCmds } from './geometry.js';
import { toast } from './bar.js';
import { renderLib } from './library.js';
import { T } from './i18n.js';

/* ---------- motivos propios: importar SVG y guardar selecciones ---------- */
export const MOT_KEY = 'backcraft.motifs.v1';
export let userMotifs = [];
try { userMotifs = JSON.parse(localStorage.getItem(MOT_KEY) || '[]').filter(m => m && typeof m.d === 'string' && m.id); } catch (e) {}
export const saveMotifs = () => { try { localStorage.setItem(MOT_KEY, JSON.stringify(userMotifs)); } catch (e) {} };
export const MOT_MAX = 6000;

export function arcToC(x1, y1, rx, ry, phi, fa, fs, x2, y2) {   // arco SVG (parametrización por extremos) -> curvas cúbicas
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [['L', x2, y2]];
  rx = Math.abs(rx); ry = Math.abs(ry);
  const ph = phi * Math.PI / 180, cp = Math.cos(ph), sp = Math.sin(ph), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = cp*dx + sp*dy, yp = -sp*dx + cp*dy;
  const lam = xp*xp / (rx*rx) + yp*yp / (ry*ry); if (lam > 1) { const k = Math.sqrt(lam); rx *= k; ry *= k; }
  const den = rx*rx*yp*yp + ry*ry*xp*xp; let co = Math.sqrt(Math.max(0, (rx*rx*ry*ry - den) / den)); if (!!fa === !!fs) co = -co;
  const cxp = co * rx * yp / ry, cyp = -co * ry * xp / rx, cx = cp*cxp - sp*cyp + (x1 + x2) / 2, cy = sp*cxp + cp*cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => Math.atan2(ux*vy - uy*vx, ux*vx + uy*vy);
  const th1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry); let dth = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!fs && dth > 0) dth -= 2 * Math.PI; else if (fs && dth < 0) dth += 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(dth) / (Math.PI / 2) - 1e-9)), st = dth / n, t = 4 / 3 * Math.tan(st / 4), out = [];
  const pt = (ux, uy) => [cp*rx*ux - sp*ry*uy + cx, sp*rx*ux + cp*ry*uy + cy];
  for (let k = 0; k < n; k++) { const a1 = th1 + k * st, a2 = a1 + st, c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2);
    const p1 = pt(c1 - t*s1, s1 + t*c1), p2 = pt(c2 + t*s2, s2 - t*c2), p3 = pt(c2, s2); out.push(['C', p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]]); }
  return out;
}
export function svgPathCmds(d) {   // atributo d de SVG -> órdenes absolutas M, L, C y Z
  const toks = d.match(/[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [], out = [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, pc = null, pq = null, needM = false;
  const nums = n => { const v = toks.slice(i, i + n).map(Number); if (v.length < n || v.some(isNaN)) throw new Error('d'); i += n; return v; };
  const go = (type, ...v) => { if (needM) { out.push(['M', x, y]); needM = false; } out.push([type, ...v]); };
  while (i < toks.length) {
    if (/^[A-Za-z]$/.test(toks[i])) cmd = toks[i++]; else if (!cmd || /z/i.test(cmd)) throw new Error('d');
    const rel = cmd !== cmd.toUpperCase(), C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'M') { const [a, b] = nums(2); x = ox + a; y = oy + b; sx = x; sy = y; out.push(['M', x, y]); needM = false; cmd = rel ? 'l' : 'L'; pc = pq = null; }
    else if (C === 'L') { const [a, b] = nums(2); x = ox + a; y = oy + b; go('L', x, y); pc = pq = null; }
    else if (C === 'H') { const [a] = nums(1); x = ox + a; go('L', x, y); pc = pq = null; }
    else if (C === 'V') { const [b] = nums(1); y = oy + b; go('L', x, y); pc = pq = null; }
    else if (C === 'C') { const v = nums(6), c1 = [ox + v[0], oy + v[1]], c2 = [ox + v[2], oy + v[3]]; go('C', c1[0], c1[1], c2[0], c2[1], ox + v[4], oy + v[5]); pc = c2; pq = null; x = ox + v[4]; y = oy + v[5]; }
    else if (C === 'S') { const v = nums(4), c1 = pc ? [2*x - pc[0], 2*y - pc[1]] : [x, y], c2 = [ox + v[0], oy + v[1]]; go('C', c1[0], c1[1], c2[0], c2[1], ox + v[2], oy + v[3]); pc = c2; pq = null; x = ox + v[2]; y = oy + v[3]; }
    else if (C === 'Q' || C === 'T') { let q; if (C === 'Q') { const v = nums(4); q = [ox + v[0], oy + v[1]]; var e = [ox + v[2], oy + v[3]]; } else { const v = nums(2); q = pq ? [2*x - pq[0], 2*y - pq[1]] : [x, y]; e = [ox + v[0], oy + v[1]]; }
      go('C', x + 2/3 * (q[0] - x), y + 2/3 * (q[1] - y), e[0] + 2/3 * (q[0] - e[0]), e[1] + 2/3 * (q[1] - e[1]), e[0], e[1]); pq = q; pc = null; x = e[0]; y = e[1]; }
    else if (C === 'A') { const v = nums(7), ex = ox + v[5], ey = oy + v[6]; arcToC(x, y, v[0], v[1], v[2], v[3], v[4], ex, ey).forEach(c => go(...c)); x = ex; y = ey; pc = pq = null; }
    else if (C === 'Z') { out.push(['Z']); x = sx; y = sy; needM = true; pc = pq = null; }
    else throw new Error('d');
    if (out.length > MOT_MAX * 2) throw new Error('big');
  }
  return out;
}
export function svgTransform(str) {
  let m = I; if (!str) return m;
  for (const [, name, args] of str.matchAll(/(\w+)\s*\(([^)]*)\)/g)) { const v = (args.match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []).map(Number); let t = I;
    if (name === 'matrix' && v.length === 6) t = v; else if (name === 'translate') t = [1, 0, 0, 1, v[0] || 0, v[1] || 0]; else if (name === 'scale') t = [v[0], 0, 0, v.length > 1 ? v[1] : v[0], 0, 0];
    else if (name === 'rotate') { const a = (v[0] || 0) * Math.PI / 180, r = rot(a, 0, 0); t = v.length === 3 ? mul(mul([1, 0, 0, 1, v[1], v[2]], r), [1, 0, 0, 1, -v[1], -v[2]]) : r; }
    else if (name === 'skewX') t = [1, 0, Math.tan((v[0] || 0) * Math.PI / 180), 1, 0, 0]; else if (name === 'skewY') t = [1, Math.tan((v[0] || 0) * Math.PI / 180), 0, 1, 0, 0];
    m = mul(m, t); }
  return m;
}
export function svgToCmds(text) {   // SVG -> { cmds, fill }: todas las formas sumadas en un solo motivo
  const dom = new DOMParser().parseFromString(text, 'image/svg+xml'), root = dom.documentElement;
  if (!root || dom.querySelector('parsererror') || root.nodeName.toLowerCase() !== 'svg') throw new Error('svg');
  const cmds = []; let filled = false, drawn = 0;
  const paint = (el, name) => { for (let e = el; e && e.nodeType === 1; e = e.parentNode) { let v = e.getAttribute(name); const st = e.getAttribute('style'), mm = st && st.match(new RegExp('(?:^|;)\\s*' + name + '\\s*:\\s*([^;]+)'));
    if (mm) v = mm[1].trim(); if (v != null && v !== 'inherit') return v; } return null; };
  const num = (el, a, d = 0) => { const v = parseFloat(el.getAttribute(a)); return isNaN(v) ? d : v; };
  const SKIP = /^(defs|clippath|mask|symbol|title|desc|metadata|style|lineargradient|radialgradient|pattern|marker|script|foreignobject)$/i;
  const walk = (el, m) => {
    for (const k of el.children) { const tag = k.nodeName.toLowerCase(); if (SKIP.test(tag) || k.getAttribute('display') === 'none' || /display\s*:\s*none/.test(k.getAttribute('style') || '')) continue;
      const mk = mul(m, svgTransform(k.getAttribute('transform'))); let c = null, closed = true;
      if (tag === 'g' || tag === 'svg' || tag === 'a') { walk(k, mk); continue; }
      if (tag === 'path') c = svgPathCmds(k.getAttribute('d') || '');
      else if (tag === 'rect') { const w = num(k, 'width'), h = num(k, 'height'); if (w > 0 && h > 0) c = rectCmds(num(k, 'x'), num(k, 'y'), w, h, num(k, 'rx', num(k, 'ry'))); }
      else if (tag === 'circle') { const r = num(k, 'r'); if (r > 0) c = ellCmds(num(k, 'cx'), num(k, 'cy'), r, r); }
      else if (tag === 'ellipse') { const rx = num(k, 'rx'), ry = num(k, 'ry'); if (rx > 0 && ry > 0) c = ellCmds(num(k, 'cx'), num(k, 'cy'), rx, ry); }
      else if (tag === 'line') { c = [['M', num(k, 'x1'), num(k, 'y1')], ['L', num(k, 'x2'), num(k, 'y2')]]; closed = false; }
      else if (tag === 'polyline' || tag === 'polygon') { const v = (k.getAttribute('points') || '').match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []; c = [];
        for (let i = 0; i + 1 < v.length; i += 2) c.push([i ? 'L' : 'M', +v[i], +v[i + 1]]); if (tag === 'polygon' && c.length) c.push(['Z']); else closed = false; }
      if (!c || !c.length) continue;
      const fl = paint(k, 'fill'); if (fl !== 'none' && closed) filled = true;
      c.forEach(o => cmds.push(o[0] === 'Z' ? o : o[0] === 'C' ? ['C', ...ap(mk, [o[1], o[2]]), ...ap(mk, [o[3], o[4]]), ...ap(mk, [o[5], o[6]])] : [o[0], ...ap(mk, [o[1], o[2]])])); drawn++;
      if (cmds.length > MOT_MAX * 2) throw new Error('big'); }
  };
  walk(root, I);
  if (!drawn || cmds.some(c => c.slice(1).some(v => !isFinite(v)))) throw new Error('empty');
  return { cmds, fill: filled };
}
export function addUserMotif(cmds, fill, name, quiet) {
  const g = cmdsToGlyph(cmds, ui.style); userMotifs.push({ id: 'u' + uid(), name, fill, d: g.d });
  if (quiet) return; saveMotifs(); renderLib(); toast('Motivo guardado en «Mis motivos».'); $('#rt-motifs').click();
}
export async function importSvgFiles(files) {
  let ok = 0, bad = 0, big = 0;
  for (const f of files) {
    if (!/\.svg$/i.test(f.name) && f.type !== 'image/svg+xml') { bad++; continue; }
    try { const r = svgToCmds(f.text ? await f.text() : await new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = rej; rd.readAsText(f); })); addUserMotif(r.cmds, r.fill, f.name.replace(/\.svg$/i, '').slice(0, 40) || T('Mi motivo ' + (userMotifs.length + 1)), true); ok++; }
    catch (e) { if (e && e.message === 'big') big++; else bad++; } }
  if (ok) { saveMotifs(); renderLib(); $('#rt-motifs').click(); }
  toast(ok ? `Motivos importados: ${ok}.` : big ? 'Ese SVG es demasiado complejo para un motivo.' : 'No se pudo leer ese SVG: no tiene formas que se puedan convertir.');
}

/* asignaciones desde otros módulos (un import no se puede reasignar) */
export function setUserMotifs(v) { return userMotifs = v; }
