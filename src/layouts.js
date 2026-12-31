// Where each note goes in each scene. A pose is centre x, centre y (up), depth, three turns, width.
// Free areas (R) come from the page in ordinary pixels from the top left, so notes never sit on words.
const rnd = (i, k = 1) => { const s = Math.sin(i * 127.1 * k + 311.7 * k) * 43758.5453; return s - Math.floor(s); };
const HIDE = (S, i) => [(rnd(i, 3) - 0.5) * S.W * 1.3, -S.H * 0.75 - rnd(i) * 200, 0, 0, 0, rnd(i, 2) * 3, 0];
const from = (S, pos) => (i) => pos.get(i) || HIDE(S, i);
export const hidden = (S) => (i) => HIDE(S, i);
export const box = (x, y, w, h) => ({ x, y, w, h });
// What a height or a size stands for: baht, or how many times.
export const val = (S, g) => S.by === 'n' ? g.n ?? g.tx.length : g.sum;

/** Loose piles, one per area. With several, the tallest fills its area and the rest are in proportion. */
export function heaps(S, groups, rooms, idx) {
  const pos = new Map(), vs = groups.map(g => val(S, g) ?? 1), max = Math.max(...vs) || 1;
  // Never so tall that a small pile thins out into confetti.
  const paper = (g, R) => g.tx.reduce((s, t) => s + S.sizeOf(t.out) ** 2, 0) * 0.46 * Math.min(1, Math.max(0.6, R.w / 420)) ** 2 / (R.w * 0.42), top = vs.indexOf(max), most = Math.max(40, paper(groups[top] || groups[0], rooms[top] || rooms[0]) * (groups[top]?.all ? groups[top].all / Math.max(1, groups[top].tx.length) : 1));
  groups.forEach((g, k) => {
    const R = rooms[k], ids = g.tx.map(idx), bins = 40, lift = new Float32Array(bins), size = Math.min(1, Math.max(0.6, R.w / 420), Math.max(0.6, R.h / 190)), foot = 44 * size * S.unit, tall = Math.min(R.h - foot * 2.4, R.w * 1.25, most), H = Math.max(8, tall * (groups.length > 1 ? Math.max(0.05, vs[k] / max) : 1));
    const order = [...ids].sort((a, b) => rnd(a, 5) - rnd(b, 5)), step = H * bins / (g.all || order.length || 1) * 0.5;
    order.forEach((i, j) => {
      const u = (rnd(i, 1) + rnd(i, 2) + rnd(i, 4)) / 3, b = Math.min(bins - 1, u * bins | 0), y = lift[b], w = S.sizeOf(S.notes[i].amount) * size;
      lift[b] += step; if (b) lift[b - 1] += step * 0.3; if (b < bins - 1) lift[b + 1] += step * 0.3;
      pos.set(i, [R.x + R.w / 2 + (u - 0.5) * (R.w - w * 0.3) - S.W / 2, S.H / 2 - (R.y + R.h) + foot + Math.min(y, H * (0.86 + rnd(i, 6) * 0.14)), j * 0.035, (rnd(i, 7) - 0.5) * 0.6, (rnd(i, 8) - 0.5) * 0.5, (rnd(i, 9) - 0.5) * 1.4, w]);
    });
  });
  return from(S, pos);
}
/** One tidy stack that fills R from the floor up. */
export function stack(S, tx, R, idx) {
  const pos = new Map(), n = tx.length, w = Math.min(150, R.w * 0.4) * Math.min(1.15, S.unit * 1.1), cols = Math.max(1, Math.round(R.w / (w * 0.86))), rows = Math.ceil(n / cols), h = Math.max(0, R.h - w * 0.46);
  tx.forEach((t, j) => { const i = idx(t), c = j % cols, y = rows > 1 ? Math.floor(j / cols) / (rows - 1) : 0; pos.set(i, [R.x + w / 2 + (cols > 1 ? c / (cols - 1) : 0.5) * (R.w - w) + (rnd(i) - 0.5) * w * 0.12 - S.W / 2, S.H / 2 - (R.y + R.h) + Math.min(w * 0.23, R.h / 2) + y * h, 1 + j * 0.1, -0.18, 0, (rnd(i, 2) - 0.5) * 0.22, w * (0.86 + rnd(i, 3) * 0.14)]); });
  return from(S, pos);
}
/** Side by side at one height. */
export function sides(S, groups, R, w = (g) => val(S, g), gap = 14) { const min = Math.min(0.12, 0.6 / groups.length), tot = groups.reduce((s, g) => s + w(g), 0) || 1, sh = groups.map(g => Math.max(min, w(g) / tot)), q = sh.reduce((a, b) => a + b, 0); let x = R.x; return groups.map((g, i) => { const W = (R.w - gap * (groups.length - 1)) * sh[i] / q, o = { g, x, y: R.y, w: W, h: R.h }; x += W + gap; return o; }); }
/** Columns of notes in the order they were paid; the height is the amount. */
export function columns(S, cols, idx, R) {
  const max = Math.max(...cols.map(c => val(S, c))) || 1, cw = R.w / cols.length, pos = new Map(), few = cols.length < 10;
  cols.forEach((c, k) => { const H = R.h * val(S, c) / max; c.tx.forEach((t, j) => { const i = idx(t), w = few ? Math.min(cw * 0.5, S.sizeOf(t.out) * 0.8) : Math.max(cw * 0.5, Math.min(cw * 0.96, S.sizeOf(t.out) * 0.9)), half = Math.min(H / 2, w * 0.23); pos.set(i, [R.x + cw * (k + 0.5) + (rnd(i) - 0.5) * (cw * 0.92 - w) - S.W / 2, S.H / 2 - (R.y + R.h) + half + (c.tx.length > 1 ? j / (c.tx.length - 1) : 0) * Math.max(0, H - half * 2), 1 + j * 0.14, -0.2, 0, (rnd(i, 2) - 0.5) * 0.24, w]); }); });
  return from(S, pos);
}
export function bubbles(S, cats, Q) {
  const m = S.W < 760;
  const box = { x: Q.x + Q.w / 2, y: Q.y + Q.h / 2, w: Q.w, h: Q.h };
  const sum = cats.reduce((s, c) => s + val(S, c), 0), R = Math.sqrt(box.w * box.h * 0.62 / Math.PI / sum);
  const c = cats.map((k, i) => ({ k, r: Math.max(m ? 13 : 20, Math.sqrt(val(S, k)) * R), x: Math.cos(i * 2.4) * Math.sqrt(i) * box.w * 0.1, y: Math.sin(i * 2.4) * Math.sqrt(i) * box.h * 0.12 }));
  for (let it = 0; it < 500; it++) {
    for (const a of c) { a.x *= 0.985; a.y *= 0.985; }
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const a = c[i], b = c[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = a.r + b.r + 8 - d; if (o > 0) { const s = o / d / 2; a.x -= dx * s; a.y -= dy * s; b.x += dx * s; b.y += dy * s; } }
    for (const a of c) { a.x = Math.max(-box.w / 2 + a.r, Math.min(box.w / 2 - a.r, a.x)); a.y = Math.max(-box.h / 2 + a.r, Math.min(box.h / 2 - a.r, a.y)); }
  }
  return c.map(a => ({ ...a, g: a.k, x: a.x + box.x, y: a.y + box.y }));
}
export function clusters(S, bubs, idx) {
  const pos = new Map();
  for (const b of bubs) {
    const l = [...b.k.tx].sort((a, z) => z.out - a.out);
    l.forEach((t, j) => { const i = idx(t), w = Math.min(S.sizeOf(t.out), b.r * 0.72), r = (b.r - w * 0.4) * Math.sqrt((j + 0.3) / l.length), a = j * 2.39996; pos.set(i, [b.x + Math.cos(a) * r - S.W / 2, S.H / 2 - b.y + Math.sin(a) * r, (l.length - j) * 0.08, 0, 0, (rnd(i) - 0.5) * 1.3, w]); });
  }
  return from(S, pos);
}
export function peopleBox(S, n, R) { const m = S.W < 760, step = Math.min(R.h / n, 92), x0 = m ? R.x : R.x + 250; return { m, step, x0, w: R.x + R.w - x0 - (m ? 70 : 170), bar: Math.min(step * (m ? 0.42 : 0.62), 54), y: (r) => R.y + step * (r + (m ? 0.72 : 0.5)) }; }
export function people(S, rows, idx, B) {
  const max = Math.max(...rows.map(r => r.val)), pos = new Map();
  rows.forEach((p, r) => { const l = [...p.tx].sort((a, b) => a.date < b.date ? -1 : 1), len = B.w * p.val / max; l.forEach((t, j) => { const i = idx(t), w = Math.min(S.sizeOf(t.out) * 0.9, B.bar * 2); pos.set(i, [B.x0 + Math.min(w, len) / 2 + (l.length > 1 ? j / (l.length - 1) : 0) * Math.max(0, len - w) - S.W / 2, S.H / 2 - B.y(r), j * 0.12, 0, 0.15, (rnd(i) - 0.5) * 0.2, w]); }); });
  return from(S, pos);
}
export const calBox = (S, R) => { const pad = S.W < 760 ? 34 : 48; return { x0: R.x + pad, cw: (R.w - pad) / 31, y0: R.y, ch: R.h / 12 }; };
export function calendar(S, list, idx, B) {
  const pos = new Map(), n = {};
  for (const t of list) { const k = t.date, j = n[k] = (n[k] || 0) + 1, i = idx(t); pos.set(i, [B.x0 + B.cw * (+k.slice(8) - 0.5) + (rnd(i) - 0.5) * B.cw * 0.3 - S.W / 2, S.H / 2 - (B.y0 + B.ch * (+k.slice(5, 7) - 0.5)) + (rnd(i, 2) - 0.5) * B.ch * 0.4, j * 0.5, 0, 0, (rnd(i, 3) - 0.5) * 0.7, Math.min(B.cw * 1.2, S.sizeOf(t.out) * 0.6)]); }
  return from(S, pos);
}
/** Notes that settle into the shape of a word or a number, inside R. */
export function word(S, ids, text, font, R) {
  const w = 900, h = 260, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); let fs = 250; g.font = `900 ${fs}px ${font}`; fs *= Math.min(1, 860 / g.measureText(text).width); g.font = `900 ${fs}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2);
  const d = g.getImageData(0, 0, w, h).data, pts = []; let area = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) area++;
  const st = Math.sqrt(area / ids.length); for (let y = st / 2; y < h; y += st) for (let x = st / 2; x < w; x += st) if (d[((y | 0) * w + (x | 0)) * 4 + 3] > 128) pts.push([x - w / 2, h / 2 - y]);
  const k = Math.min(R.w / 880, R.h / 215), pos = new Map(), ord = [...ids].sort((a, b) => S.notes[b].amount - S.notes[a].amount);
  ord.forEach((i, j) => { const p = pts[Math.floor(rnd(i) * 0.999 * pts.length)], q = pts[j] || p; pos.set(i, [R.x + 440 * k + q[0] * k - S.W / 2, S.H / 2 - R.y - R.h / 2 + q[1] * k, j * 0.012, 0, 0, (rnd(i, 3) - 0.5) * 0.7, st * k * 1.75]); });
  return from(S, pos);
}
