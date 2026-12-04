/* ---------- matrices afines [a b c d e f] ---------- */
export const I = [1, 0, 0, 1, 0, 0];
export const mul = (m, n) => [m[0]*n[0]+m[2]*n[1], m[1]*n[0]+m[3]*n[1], m[0]*n[2]+m[2]*n[3], m[1]*n[2]+m[3]*n[3], m[0]*n[4]+m[2]*n[5]+m[4], m[1]*n[4]+m[3]*n[5]+m[5]];
export const ap = (m, p) => [m[0]*p[0]+m[2]*p[1]+m[4], m[1]*p[0]+m[3]*p[1]+m[5]];
export const inv = m => { const d = m[0]*m[3]-m[1]*m[2]; return [m[3]/d, -m[1]/d, -m[2]/d, m[0]/d, (m[2]*m[5]-m[3]*m[4])/d, (m[1]*m[4]-m[0]*m[5])/d]; };
export const flipX = X => [-1, 0, 0, 1, 2*X, 0];
export const flipY = Y => [1, 0, 0, -1, 0, 2*Y];
export const rot = (a, X, Y) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, X - c*X + s*Y, Y - s*X - c*Y]; };
