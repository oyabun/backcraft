import { $ } from './util.js';

/* ---------- estado ---------- */
export const KEY = 'backcraft.doc.v1', OLD_KEY = 'dorso.doc.v1';   // la clave antigua se sigue leyendo para no perder el autoguardado
export let doc;
export const ui = { tool: 'select', layerId: null, sel: null, selNode: -1, grid: true, gridStep: 1, magnet: true, guides: true, preview: false,
  pick: null, pickFor: 'pat', collapsed: new Set(), openLayers: new Set(), nodeFor: null, multi: [], multiFor: null, layerSel: [], batch: false, boolOp: null, cursor: null, snapMark: null, autoFit: true, ref: null,
  style: { stroke: 'ink1', fill: null, sw: 0.3, cap: 'round', join: 'round' },
  opts: { smooth: false, tn: 1, round: 0, r: 0, n: 6, star: false, inner: 50, gap: 2.5, ang: 45, cross: true } };
export const view = { x: 0, y: 0, k: 6 };
export let W = 800, H = 600, drag = null, draft = null;
export const pointers = new Map(), geomCache = new Map(), planCache = new Map();

export const svg = $('#stage'), defsG = $('#defs'), artG = $('#art'), refG = $('#refG'), guidesG = $('#guides'), overlayG = $('#overlay'), panel = $('#panel'), side = $('#side'), wrap = $('#stageWrap');

/* asignaciones desde otros módulos (un import no se puede reasignar) */
export function setDoc(v) { return doc = v; }
export function setW(v) { return W = v; }
export function setH(v) { return H = v; }
export function setDrag(v) { return drag = v; }
export function setDraft(v) { return draft = v; }
