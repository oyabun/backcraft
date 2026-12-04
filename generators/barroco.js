// Generador de la plantilla «Barroco»: un cuarto de carta con simetría de 4 esquinas + medallón radial.
const PI = Math.PI, cos = Math.cos, sin = Math.sin, hyp = Math.hypot;
const r2 = v => Math.round(v * 100) / 100, uid = (() => { let n = 0; return () => 'b' + (n++).toString(36); })();
const P = 'paper', B = 'ink1', HW = 31.75, HH = 44.45;
const base = o => Object.assign({ id: uid(), stroke: null, fill: P, sw: 0.2, cap: 'round', join: 'round' }, o);
const dist = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);

// ---- cinta de grosor variable: contorno relleno a partir de un eje y sus anchos
function ribbon(C, W, style) {
  const n = C.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = hyp(tx, ty) || 1; tx /= l; ty /= l; const h = W[i] / 2;
    L.push([C[i][0] - ty * h, C[i][1] + tx * h]); R.push([C[i][0] + ty * h, C[i][1] - tx * h]); }
  if (W[0] > 0.05) { L[0][2] = 1; R[0][2] = 1; } if (W[n - 1] > 0.05) { L[n - 1][2] = 1; R[n - 1][2] = 1; }
  const out = [];
  for (const p of L.concat(R.reverse())) { const q = out[out.length - 1]; if (q && dist(p, q) < 0.04) { q[2] = 1; continue; } out.push(p[2] ? [r2(p[0]), r2(p[1]), 1] : [r2(p[0]), r2(p[1])]); }
  if (out.length > 2 && dist(out[0], out[out.length - 1]) < 0.04) { out.pop(); out[0][2] = 1; }
  return base(Object.assign({ t: 'path', pts: out, closed: true, smooth: true, round: 0 }, style));
}
const line = (pts, sw, ink = B, o) => base(Object.assign({ t: 'path', pts: pts.map(p => [r2(p[0]), r2(p[1])]), closed: false, smooth: pts.length > 2, round: 0, stroke: ink, fill: null, sw }, o));
const circ = (cx, cy, r, o) => base(Object.assign({ t: 'ell', cx: r2(cx), cy: r2(cy), rx: r2(r), ry: r2(r) }, o));
const rect = (inset, o) => base(Object.assign({ t: 'rect', x: -HW + inset, y: -HH + inset, w: 63.5 - 2 * inset, h: 88.9 - 2 * inset, r: 0, fill: null, stroke: P }, o));

// ---- brazo de espiral: del punto exterior (ángulo a, radio r) hacia el ojo
function arm(c, r, a, h, T, eye = 0.17) { const N = Math.max(12, Math.round(T * 22)), pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N, th = a + h * 2 * PI * T * t, rr = r * (eye + (1 - eye) * Math.pow(1 - t, 0.9)); pts.push([c[0] + rr * cos(th), c[1] + rr * sin(th)]); }
  return pts; }
const turns = r => 1.0 + r / 12, Tof = s => s.T || turns(s.r);
const wmid = r => Math.min(0.6, Math.max(0.36, 0.07 * r + 0.22));
function taper(n, w0, w1, k = 1) { return Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return w0 + (w1 - w0) * Math.pow(sin(PI * Math.pow(u, k)), 0.75); }); }
// S entre dos volutas tangentes
const ARMS = [];
function sLink(s1, s2, h, stems) { const D = dist(s1.c, s2.c), f = s1.r / (s1.r + s2.r), J = [s1.c[0] + (s2.c[0] - s1.c[0]) * f, s1.c[1] + (s2.c[1] - s1.c[1]) * f];
  const a1 = Math.atan2(J[1] - s1.c[1], J[0] - s1.c[0]), A = arm(s1.c, D * f, a1, h, Tof(s1)), Bq = arm(s2.c, D * (1 - f), a1 + PI, h, Tof(s2));
  const C = A.slice().reverse().concat(Bq.slice(1)); stems.push(ribbon(C, taper(C.length, 0.2, Math.max(wmid(s1.r), wmid(s2.r))), {}));
  ARMS.push({ s: s1, pts: A, r: D * f, h }, { s: s2, pts: Bq, r: D * (1 - f), h }); s1.n = (s1.n || 0) + 1; s2.n = (s2.n || 0) + 1; return J; }
// tallo que llega desde un punto y entra tangente en la voluta
function feeder(S, d0, s, aE, h, stems, w0 = 0.28) { const E = [s.c[0] + s.r * cos(aE), s.c[1] + s.r * sin(aE)], T = [-sin(aE) * h, cos(aE) * h], L = dist(S, E) * 0.42, dl = hyp(d0[0], d0[1]);
  const p1 = [S[0] + d0[0] / dl * L, S[1] + d0[1] / dl * L], p2 = [E[0] - T[0] * L, E[1] - T[1] * L], C = [];
  for (let i = 0; i < 9; i++) { const t = i / 9, u = 1 - t; C.push([u*u*u*S[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*E[0], u*u*u*S[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*E[1]]); }
  const A = arm(s.c, s.r, aE, h, Tof(s)), all = C.concat(A), n = all.length, k = C.length / n, wm = wmid(s.r);
  const W = all.map((_, i) => { const u = i / (n - 1); return u < k ? w0 + (wm - w0) * (u / k) : 0.2 + (wm - 0.2) * Math.pow(1 - (u - k) / (1 - k), 0.8); });
  stems.push(ribbon(all, W, {})); ARMS.push({ s, pts: A, r: s.r, h }); s.n = (s.n || 0) + 1; return C; }
// ---- hoja: eje curvo + perfil de anchos apuntado en los dos extremos
function leafAxis(b, ang, len, bend, N = 7) { const pts = [[b[0], b[1]]]; let x = b[0], y = b[1]; for (let i = 1; i <= N; i++) { const a = ang + bend * (i - 0.5) / N; x += cos(a) * len / N; y += sin(a) * len / N; pts.push([x, y]); } return pts; }
const leafW = (N, wmax, k) => Array.from({ length: N + 1 }, (_, i) => wmax * Math.pow(sin(PI * Math.pow(i / N, k)), 0.85));
function leaf(b, ang, len, bend, wmax, k, fills, veins) { const ax = leafAxis(b, ang, len, bend); fills.push(ribbon(ax, leafW(ax.length - 1, wmax, k), {}));
  if (veins && len > 1.5) veins.push(line(ax.slice(1, 6), Math.min(0.14, 0.05 + wmax * 0.07))); return ax; }
const eyeOf = (c, r, fills, veins, k = 1) => { const e = (r * 0.17 + 0.22) * k; fills.push(circ(c[0], c[1], e)); veins.push(circ(c[0], c[1], e * 0.42, { fill: B })); };

// =============== CENEFA (cuarto superior izquierdo, simetría de 4 esquinas) ===============
const bx = -24.15, by = -36.85, bandF = [], bandV = [], hB = -1;
{ const top = [-19.0, -14.1, -9.2, -4.3].map(x => ({ c: [x, by], r: 2.45 })), left = [-31.85, -27.25, -22.65, -18.05, -13.45, -8.85, -4.25].map(y => ({ c: [bx, y], r: 2.3 }));
  const dart = (J, n) => { leaf([J[0] + n[0] * 0.5, J[1] + n[1] * 0.5], Math.atan2(n[1], n[0]), 2.05, 0, 1.25, 1.7, bandF, bandV); };
  for (let i = 0; i < top.length - 1; i++) { const J = sLink(top[i], top[i + 1], hB, bandF); dart(J, [0, -1]); dart(J, [0, 1]); }
  for (let i = 0; i < left.length - 1; i++) { const J = sLink(left[i], left[i + 1], hB, bandF); dart(J, [-1, 0]); dart(J, [1, 0]); }
  feeder([bx + 2.55 * cos(-0.6), by + 2.55 * sin(-0.6)], [0.8, 0.6], top[0], PI, hB, bandF); feeder([0, by + 1.55], [-0.9, -0.44], top[3], 0, hB, bandF);
  feeder([bx + 2.55 * cos(0.96), by + 2.55 * sin(0.96)], [-0.3, 0.95], left[0], -PI / 2, hB, bandF); feeder([bx - 1.55, 0], [0, -1], left[6], PI / 2, hB, bandF);
  for (const s of top.concat(left)) eyeOf(s.c, s.r, bandF, bandV, 1.15);
  // remates sobre los ejes y relleno de los huecos junto a la esquina
  dart([-1.85 + 0.2, by], [0, -1]); leaf([0, by + 1.2], PI / 2, 1.3, 0, 0.9, 1.4, bandF, null); bandF.push(circ(0, by + 1.55, 0.42));
  leaf([bx - 1.2, 0], PI, 1.3, 0, 0.9, 1.4, bandF, null); bandF.push(circ(bx - 1.55, 0, 0.42)); dart([bx, -1.95 + 0.2], [1, 0]);
  dart([-21.45, by], [0, 1]); dart([bx, -34.15], [-1, 0]);
}
// esquina: roseta de 8 pétalos rellenos dentro de un aro
const corner = [circ(bx, by, 2.6, { fill: null, stroke: P, sw: 0.28 })], cornerV = [];
for (let i = 0; i < 8; i++) { const a = i * PI / 4; leaf([bx + 0.55 * cos(a), by + 0.55 * sin(a)], a, 1.75, 0, 0.95, 1.5, corner, cornerV); }
corner.push(circ(bx, by, 0.6)); cornerV.push(circ(bx, by, 0.26, { fill: B }));

// =============== ROLEOS DEL PANEL (cuarto superior izquierdo) ===============
const stems = [], fills = [], veins = [], hA = -1;
const S = { A1: { c: [-6.2, -29.8], r: 3.3 }, A2: { c: [-14.8, -27.5], r: 5.6 }, A3: { c: [-15.4, -16.92], r: 5.0 }, A4: { c: [-16.2, -7.755], r: 4.2 }, B1: { c: [-5.3, -19.0], r: 4.3, T: 2.15 }, C2: { c: [-10.4, -11.4], r: 2.0, T: 1.55 } };
const feedPts = [];
sLink(S.A1, S.A2, hA, stems); sLink(S.A2, S.A3, hA, stems); sLink(S.A3, S.A4, hA, stems);
const ang = (a, b) => Math.atan2(b.c[1] - a.c[1], b.c[0] - a.c[0]);
feedPts.push(...feeder([0, -26.2], [-0.5, -0.87], S.A1, ang(S.A1, S.A2) + PI, hA, stems));
feedPts.push(...feeder([-19.4, 0], [0, -1], S.A4, ang(S.A4, S.A3) + PI, hA, stems));
feedPts.push(...feeder([0, -13.9], [-0.6, -0.8], S.B1, 0.26, hA, stems));
{ const a = 0.834, st = [S.A3.c[0] + S.A3.r * cos(a), S.A3.c[1] + S.A3.r * sin(a)]; feedPts.push(...feeder(st, [0.74, -0.67], S.C2, -2.3, 1, stems, 0.4)); S.C2.h = 1; }
const MEDR = 13.2, XMIN = -20.4, YMIN = -33.1;
const blockers = [{ c: [0, -29.3], r: 2.9 }, { c: [-15.5, 0], r: 2.0 }, { c: [0, -24.6], r: 1.0 }];   // palmeta superior, roseta lateral, capullo
const occ = [];
function freeAt(q, self, pad) {
  if (q[0] < XMIN + pad || q[1] < YMIN + pad || q[0] > -0.3 - pad || q[1] > -0.3 - pad) return false;
  if (hyp(q[0], q[1]) < MEDR + 0.25 + pad) return false;
  for (const k in S) { const s = S[k]; if (s !== self && dist(q, s.c) < s.r + 0.22 + pad) return false; }
  for (const b of blockers) if (dist(q, b.c) < b.r + pad) return false;
  for (const f of feedPts) if (dist(q, f) < 0.45 + pad) return false;
  for (const o of occ) if (o.s !== self && dist(q, o.p) < o.w + 0.2 + pad) return false;
  return true; }
const unit = (x, y) => { const l = hyp(x, y) || 1; return [x / l, y / l]; };
function leafArm(A) { const s = A.s, T = Tof(s), N = A.pts.length - 1, nA = s.n || 1, w = wmid(s.r), pitch = A.r * 0.83 / T, gap = pitch / nA - w, tmin = (nA > 1 ? 0.5 : 1.0) / T;
  let acc = 9;
  for (let i = 1; i < N; i++) { const p = A.pts[i], t = i / N, rr = dist(p, s.c); acc += dist(p, A.pts[i - 1]); if (rr < 0.36 * A.r) break;
    const out = unit(p[0] - s.c[0], p[1] - s.c[1]), tg = unit(A.pts[i + 1][0] - A.pts[i - 1][0], A.pts[i + 1][1] - A.pts[i - 1][1]), outer = t < tmin;
    const b = [p[0] + out[0] * w * 0.3, p[1] + out[1] * w * 0.3];
    if (outer) { if (acc < 1.45) continue; const dir = Math.atan2(tg[1] * 0.56 + out[1] * 0.83, tg[0] * 0.56 + out[0] * 0.83), bend = A.h * 0.7; let len = 0;
      for (let L = 0.8; L <= Math.min(4.4, 0.4 + s.r * 0.9); L += 0.2) { const ax = leafAxis(b, dir, L, bend), wm = Math.min(1.45, Math.max(0.45, 0.36 * L)); let ok = true;
        for (let j = 2; j < ax.length; j++) if (!freeAt(ax[j], s, j === ax.length - 1 ? 0.05 : wm * 0.4 * sin(PI * Math.pow(j / 7, 0.72)))) { ok = false; break; } if (!ok) break; len = L; }
      if (len < 0.95) continue; const wm = Math.min(1.45, Math.max(0.45, 0.36 * len)), ax = leaf(b, dir, len, bend, wm, 0.72, fills, veins);
      ax.forEach((q, j) => occ.push({ s, p: q, w: wm * 0.5 * sin(PI * Math.pow(j / 7, 0.72)) })); acc = 0; }
    else { const len = Math.min(2.5, Math.max(0.8, gap * 1.55)); if (gap < 0.42 || acc < Math.max(0.95, len * 0.7)) continue;
      const dir = Math.atan2(tg[1] * 0.68 + out[1] * 0.73, tg[0] * 0.68 + out[0] * 0.73); leaf(b, dir, len, A.h * 0.85, Math.min(0.95, Math.max(0.4, len * 0.5)), 0.7, fills, len > 1.7 ? veins : null); acc = 0; } } }
const PANEL = Object.values(S); ARMS.filter(a => PANEL.includes(a.s)).sort((a, b) => b.r - a.r).forEach(leafArm);
// relleno de huecos: siempre se ocupa el punto más despejado que quede
{ const cells = []; for (let x = XMIN + 0.5; x < -0.5; x += 0.45) for (let y = YMIN + 0.5; y < -0.5; y += 0.45) cells.push([x, y, 0]);
  const clr = q => { let m = Math.min(q[0] - XMIN, q[1] - YMIN, -0.25 - q[0], -0.25 - q[1], hyp(q[0], q[1]) - MEDR - 0.3);
    for (const k in S) m = Math.min(m, dist(q, S[k].c) - S[k].r - 0.25); for (const b of blockers) m = Math.min(m, dist(q, b.c) - b.r); for (const f of feedPts) m = Math.min(m, dist(q, f) - 0.5);
    for (const o of occ) m = Math.min(m, dist(q, o.p) - o.w - 0.15); return m; };
  for (const c of cells) c[2] = clr(c);
  for (let it = 0; it < 90; it++) { let best = null; for (const c of cells) if (!best || c[2] > best[2]) best = c; if (!best || best[2] < 0.62) break; const cl = Math.min(best[2], 2.4), q = [best[0], best[1]]; let rad;
    if (cl >= 1.25) { const n = cl >= 1.9 ? 6 : 5, R = cl * 0.86, a0 = (it * 2.4) % 6.28; rad = R; for (let k = 0; k < n; k++) { const a = a0 + k * 2 * PI / n; leaf([q[0] + 0.28 * R * cos(a), q[1] + 0.28 * R * sin(a)], a, R * 0.74, 0, R * 0.52, 1.45, fills, null); }
      fills.push(circ(q[0], q[1], R * 0.24)); veins.push(circ(q[0], q[1], R * 0.1, { fill: B })); }
    else { rad = cl * 0.62; fills.push(circ(q[0], q[1], rad)); if (rad > 0.45) veins.push(circ(q[0], q[1], rad * 0.4, { fill: B })); }
    occ.push({ s: null, p: q, w: rad }); for (const c of cells) c[2] = Math.min(c[2], dist(c, q) - rad - 0.15); } }
for (const k in S) eyeOf(S[k].c, S[k].r, stems, veins, 1.1);
// palmeta superior (media: la otra mitad la pone el espejo), capullo y roseta lateral
const flor = [], florV = [];
for (const [a, L, w] of [[0, 5.9, 1.25], [0.33, 4.7, 1.05], [0.72, 3.3, 0.9]]) { leaf([-sin(a) * 0.5, -26.6 - cos(a) * 0.5], -PI / 2 - a, L, -a * 0.55, w, 0.95, flor, florV); }
flor.push(circ(0, -26.0, 0.75)); florV.push(circ(0, -26.0, 0.3, { fill: B }));
leaf([0, -24.9], PI / 2 + 0.0, 2.3, 0, 1.0, 1.4, flor, florV); leaf([-0.5, -25.1], PI / 2 + 0.75, 1.9, 0.5, 0.75, 1.2, flor, null);
for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; leaf([-15.5 + 0.45 * cos(a), 0.45 * sin(a)], a, 1.45, 0, 0.8, 1.5, flor, null); }
flor.push(circ(-15.5, 0, 0.5)); florV.push(circ(-15.5, 0, 0.22, { fill: B }));
flor.push(circ(0, -13.9, 0.55)); flor.push(circ(-19.4, 0, 0.5));

// =============== MEDALLÓN ===============
const medBase = [circ(0, 0, MEDR, { fill: B, stroke: P, sw: 0.45 }), circ(0, 0, 12.1, { fill: null, stroke: P, sw: 0.15 }), circ(0, 0, 8.75, { fill: null, stroke: P, sw: 0.32 }), circ(0, 0, 8.35, { fill: null, stroke: P, sw: 0.12 }), circ(0, 0, 5.35, { fill: null, stroke: P, sw: 0.3 }), circ(0, 0, 1.2), circ(0, 0, 0.5, { fill: B })];
const petals = [], pv = []; leaf([0, -9.15], -PI / 2, 2.6, 0, 1.45, 1.6, petals, null); petals.push(line([[0, -9.7], [0, -11.0]], 0.13));
{ const a = PI / 24; leaf([9.25 * sin(a), -9.25 * cos(a)], -PI / 2 + a, 2.1, 0, 0.42, 1.0, petals, null); }
const rays = [line([[0, -5.7], [0, -8.0]], 0.11, P), line([[5.7 * sin(PI / 60), -5.7 * cos(PI / 60)], [7.2 * sin(PI / 60), -7.2 * cos(PI / 60)]], 0.09, P)];
const ros = []; leaf([0, -1.25], -PI / 2, 3.7, 0, 1.55, 1.25, ros, null); ros.push(line([[0, -2.0], [0, -4.0]], 0.13));
{ const a = PI / 8; leaf([1.3 * sin(a), -1.3 * cos(a)], -PI / 2 + a, 2.5, 0, 0.75, 1.2, ros, null); }

// =============== DOCUMENTO ===============
const PAT0 = { on: false, mode: 'grid', dx: 6, dy: 6, off: 50, jit: 60, seed: 1, rot: 'none', rotAmt: 180, scl: 0, skip: 0, area: 'bleed', clip: true, ox: 0, oy: 0 };
const layer = (name, card, radial, shapes, extra) => Object.assign({ id: uid(), name, visible: true, locked: false, sym: { card, radial: Object.assign({ on: !!radial, n: 8, mirror: true, cx: 0, cy: 0 }, radial || {}) }, pat: Object.assign({}, PAT0), mask: { area: null, inv: false }, shapes }, extra || {});
const dots = layer('Punteado', 'none', null, [circ(0, 0, 0.1)]);
Object.assign(dots.pat, { on: true, mode: 'hex', dx: 1.0, area: { cmds: [['M', -20.55, -33.25], ['L', 20.55, -33.25], ['L', 20.55, 33.25], ['L', -20.55, 33.25], ['Z']] }, clip: true });
const doc = { v: 1, sample: true, card: { preset: 'poker', w: 63.5, h: 88.9, r: 3.18, bleed: 3, safe: 3 }, bg: 'paper',
  swatches: [{ id: 'paper', name: 'Papel', hex: '#ffffff', cmyk: [0, 0, 0, 0], auto: false }, { id: 'ink1', name: 'Verde botella', hex: '#15523f', cmyk: [88, 38, 78, 42], auto: false }, { id: 'ink2', name: 'Rojo', hex: '#c0272d', cmyk: [0, 95, 85, 12], auto: false }],
  layers: [
    layer('Fondo', 'none', null, [rect(3.2, { r: 2, fill: B, stroke: null })], { locked: true }), dots,
    layer('Marcos', 'none', null, [rect(4.1, { r: 1.3, sw: 0.4 }), rect(4.7, { r: 0.9, sw: 0.13 }), rect(10.3, { sw: 0.32 }), rect(10.8, { sw: 0.12 })]),
    layer('Cenefa', 'quad', null, bandF), layer('Cenefa, nervios', 'quad', null, bandV), layer('Esquinas', 'quad', null, corner.concat(cornerV)),
    layer('Roleos, hojas', 'quad', null, fills), layer('Roleos, tallos', 'quad', null, stems), layer('Roleos, nervios', 'quad', null, veins), layer('Florones', 'quad', null, flor.concat(florV)),
    layer('Medallón, base', 'none', null, medBase), layer('Medallón, perlas', 'none', { n: 72, mirror: false }, [circ(0, -12.65, 0.2)]),
    layer('Medallón, pétalos', 'none', { n: 24, mirror: false }, petals), layer('Medallón, rayos', 'none', { n: 60, mirror: false }, rays), layer('Medallón, roseta', 'none', { n: 8, mirror: false }, ros) ] };
require('fs').writeFileSync('barroco.json', JSON.stringify(doc));
const npts = doc.layers.reduce((a, L) => a + L.shapes.reduce((b, s) => b + (s.pts ? s.pts.length : 1), 0), 0);
console.log('formas', doc.layers.map(L => L.name + ':' + L.shapes.length).join(' | ')); console.log('puntos', npts, 'bytes', JSON.stringify(doc).length);
