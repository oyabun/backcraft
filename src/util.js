/* ---------- utilidades ---------- */
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fx = (n, k) => { const v = Math.round(n * k) / k; return Object.is(v, -0) ? '0' : String(v); };
export const f = n => fx(n, 1000), f6 = n => fx(n, 1e6);
export const r3 = v => Math.round(v * 1000) / 1000;
export const uid = () => Math.random().toString(36).slice(2, 9);
export const clone = o => JSON.parse(JSON.stringify(o));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* ?perf en la URL: las funciones caras escriben en la consola cuánto tardan */
export const PERF = /[?&]perf\b/.test(location.search);
export const timed = (name, fn) => function (...a) { const t = performance.now(); try { return fn.apply(this, a); } finally { const d = performance.now() - t; if (d > 1) console.debug('[perf] ' + name + ' ' + d.toFixed(1) + ' ms'); } };
