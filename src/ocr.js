// Reads a statement page image. Runs the same in the browser and in Node.
// env = { makeCanvas(w,h), toInput(canvas) }

// Both banks draw a 7-column table. Boundaries as a fraction of table width.
const LAYOUT = {
  SCB:   { x: [0, .061, .106, .159, .232, .499, .662, 1], date: 0, time: 1, kind: 2, amount: 4, balance: 5, desc: 6 },
  KBANK: { x: [0, .060, .118, .289, .435, .566, .718, 1], date: 0, time: 1, kind: 2, amount: 3, balance: 4, desc: 6 },
};

function grayOf(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data;
  const g = new Uint8Array(w * h);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 10;
  return g;
}

// Longest dark vertical run per x: table rules are the only things that tall.
function findTable(g, w, h) {
  const best = new Int32Array(w), top = new Int32Array(w), bot = new Int32Array(w);
  const gapMax = Math.round(h * 0.004);
  for (let x = 0; x < w; x++) {
    let start = -1, last = -1;
    for (let y = 0; y <= h; y++) {
      const dark = y < h && g[y * w + x] < 190;
      if (dark) { if (start < 0) start = y; last = y; }
      else if (start >= 0 && (y - last > gapMax || y === h)) {
        if (last - start > best[x]) { best[x] = last - start; top[x] = start; bot[x] = last; }
        start = -1;
      }
    }
  }
  const tall = Math.max(...best);
  if (tall < h * 0.05) return null;
  const lines = [];
  for (let x = 0; x < w; x++) {
    if (best[x] < tall * 0.8) continue;
    const l = lines[lines.length - 1];
    if (l && x - l.x1 < w * 0.006) l.x1 = x; else lines.push({ x0: x, x1: x, top: top[x], bot: bot[x] });
  }
  if (lines.length < 5) return null;
  const L = lines[0].x0, R = lines[lines.length - 1].x1;
  const fr = lines.map(l => ((l.x0 + l.x1) / 2 - L) / (R - L));
  let pick = null;
  for (const [bank, lay] of Object.entries(LAYOUT)) {
    const err = fr.reduce((s, f) => s + Math.min(...lay.x.map(v => Math.abs(v - f))), 0) / fr.length;
    if (!pick || err < pick.err) pick = { bank, err };
  }
  if (pick.err > 0.02) return null;
  const xs = LAYOUT[pick.bank].x.map(v => {
    const want = L + v * (R - L);
    const hit = lines.find(l => Math.abs((l.x0 + l.x1) / 2 - want) < (R - L) * 0.012);
    return hit ? [hit.x0, hit.x1] : [want, want];
  });
  return { bank: pick.bank, xs, top: Math.min(...lines.map(l => l.top)), bot: Math.max(...lines.map(l => l.bot)) };
}

export function analysePage(canvas, env) {
  const w = canvas.width, h = canvas.height;
  const g = grayOf(canvas.getContext('2d'), w, h);
  const t = findTable(g, w, h);
  if (!t) return null;
  const lay = LAYOUT[t.bank];
  const crop = (i) => {
    const pad = Math.round(w * 0.0012), m = 24;
    const x0 = Math.ceil(t.xs[i][1]) + pad, x1 = Math.floor(t.xs[i + 1][0]) - pad;
    const cw = x1 - x0, ch = t.bot - t.top;
    const c = env.makeCanvas(cw + m * 2, ch);
    const cx = c.getContext('2d');
    const img = cx.createImageData(c.width, ch);
    img.data.fill(255);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      // Stretch contrast so the pale watermark behind the table disappears.
      const v = Math.max(0, Math.min(255, (g[(y + t.top) * w + x + x0] - 40) * 255 / 165));
      const o = (y * c.width + x + m) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
    }
    cx.putImageData(img, 0, 0);
    return c;
  };
  return { bank: t.bank, h: t.bot - t.top, cols: Object.fromEntries(['date', 'time', 'kind', 'amount', 'balance', 'desc'].map(k => [k, crop(lay[k])])) };
}

const linesOf = (r) => (r.data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines))
  .map(l => ({ y: (l.bbox.y0 + l.bbox.y1) / 2, x1: l.bbox.x1, words: l.words.map(w => ({ t: w.text, c: w.confidence, x0: w.bbox.x0, x1: w.bbox.x1 })), t: l.text.trim() })).filter(l => l.t);

// The Thai model garbles Latin names and the English one cannot see Thai, so read
// the description twice and keep, word by word, whichever model was surer.
function mergeWords(th, en) {
  if (!en) en = { words: [] };
  const latin = en.words.filter(w => w.c > 55 && /^[\x20-\x7e]+$/.test(w.t));
  const used = new Set(), out = [];
  for (const w of th.words) {
    const over = latin.filter(e => Math.min(e.x1, w.x1) - Math.max(e.x0, w.x0) > 0.5 * Math.min(e.x1 - e.x0, w.x1 - w.x0));
    const conf = over.reduce((s, e) => s + e.c, 0) / (over.length || 1);
    // An English guess may only replace Thai letters when it is a long, sure word.
    const thaiWord = /[ก-๛]/.test(w.t), long = over.some(e => e.t.replace(/\W/g, '').length > 3 && e.c > 78);
    if (over.length && (thaiWord ? long && conf > w.c : conf > w.c - 25)) { for (const e of over) if (!used.has(e)) { used.add(e); out.push(e); } }
    else out.push(w);
  }
  // Thai comes back one glyph per word: only a real gap in the ink is a space.
  return out.reduce((s, w, i) => s + (i && w.x0 - out[i - 1].x1 > 9 ? ' ' : '') + w.t, '');
}

export const money = (s) => {
  const d = s.replace(/[^\d]/g, '');
  return d.length >= 3 ? +d / 100 : null;
};

// digits / thai: functions (input) => tesseract result
export async function readPage(page, digits, thai, latin, env) {
  const I = (k) => env.toInput(page.cols[k]);
  const [date, time, amount, balance, kind, desc, descEn] = (await Promise.all([
    digits(I('date')), digits(I('time')), digits(I('amount')), digits(I('balance')),
    page.bank === 'KBANK' ? thai(I('kind')) : { data: {} }, thai(I('desc')), latin(I('desc')),
  ])).map(linesOf);
  const near = (list, y, tol) => {
    let b = null;
    for (const l of list) if (Math.abs(l.y - y) < tol && (!b || Math.abs(l.y - y) < Math.abs(b.y - y))) b = l;
    return b || { t: '' };
  };
  const bal = balance.map(l => ({ y: l.y, v: money(l.t) })).filter(l => l.v != null).sort((a, b) => a.y - b.y);
  const gaps = bal.slice(1).map((b, i) => b.y - bal[i].y).sort((a, b) => a - b);
  const pitch = gaps[gaps.length >> 1] || 40;
  const tol = pitch * 0.5;
  const rows = bal.map((b, i) => {
    const next = bal[i + 1]?.y ?? Infinity;
    const a = near(amount, b.y, tol), v = money(a.t);
    return {
      y: b.y, balance: b.v, dateRaw: near(date, b.y, tol).t, time: near(time, b.y, tol).t,
      amount: v,
      // Withdrawals print left of deposits inside the amount column, in both banks.
      side: v == null ? 0 : (a.x1 - 24) / (page.cols.amount.width - 48) > 0.85 ? 1 : -1,
      kind: near(kind, b.y, tol).t,
      desc: desc.filter(l => l.y > b.y - tol && l.y < next - tol && l.y < b.y + pitch * 2.6).map(l => mergeWords(l, near(descEn, l.y, tol).words && near(descEn, l.y, tol))).join(' '),
    };
  });
  return { bank: page.bank, rows };
}
