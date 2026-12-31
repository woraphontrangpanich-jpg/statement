// Turns raw table rows into transactions. The running balance is the referee:
// every amount must equal the change in balance. A small beam search picks the
// reading of the whole page that needs the fewest digit corrections.
const r2 = (n) => Math.round(n * 100) / 100;

export function parseDate(s) {
  const d = s.replace(/[^\d]/g, '');
  if (d.length < 6) return null;
  const dd = d.slice(0, 2), mm = d.slice(2, 4); let yy = +d.slice(-2);
  if (yy > 60) yy -= 43; // Buddhist year
  if (+mm < 1 || +mm > 12 || +dd < 1 || +dd > 31) return null;
  return `20${String(yy).padStart(2, '0')}-${mm}-${dd}`;
}
const parseTime = (s) => { const d = s.replace(/[^\d]/g, ''); return d.length === 4 && +d < 2400 && +d.slice(2) < 60 ? `${d.slice(0, 2)}:${d.slice(2)}` : null; };

// Digits this font makes OCR confuse cost less to swap.
const ALIKE = ['90', '93', '98', '94', '95', '96', '80', '83', '86', '85', '60', '65', '35'];
const swap = (a, b) => a === b ? 0 : ALIKE.includes(a + b) || ALIKE.includes(b + a) ? 0.5 : 1;
function variants(amt) {
  const s = String(Math.round(amt * 100)), out = [[amt, 0]];
  for (let i = 0; i < s.length; i++) for (const d of '0123456789') if (d !== s[i] && !(i === 0 && d === '0')) out.push([+(s.slice(0, i) + d + s.slice(i + 1)) / 100, 0.3 + swap(s[i], d)]);
  // A stray digit read into the number (101 -> 1071).
  for (let i = 0; i < s.length - 2; i++) out.push([+(s.slice(0, i) + s.slice(i + 1)) / 100, 0.8]);
  return out;
}

function edits(a, b) {
  const s = String(Math.round(a * 100)), t = String(Math.round(b * 100));
  let p = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= s.length; i++) {
    const c = [i];
    for (let j = 1; j <= t.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + swap(s[i - 1], t[j - 1]));
    p = c;
  }
  return p[t.length];
}

// Statements run in date order. Keep the longest run of dates that agrees with that,
// then settle the odd ones out from their neighbours, preferring a one-digit fix.
function settleDates(rows, lastDate) {
  const got = rows.map(r => parseDate(r.dateRaw)), n = got.length;
  const len = Array(n).fill(0), prev = Array(n).fill(-1);
  let end = -1;
  for (let i = 0; i < n; i++) {
    if (!got[i] || (lastDate && got[i] < lastDate)) continue;
    len[i] = 1;
    for (let j = 0; j < i; j++) if (len[j] && got[j] <= got[i] && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j; }
    if (end < 0 || len[i] > len[end]) end = i;
  }
  const keep = new Set();
  for (let i = end; i >= 0; i = prev[i]) keep.add(i);
  let last = lastDate;
  return got.map((d, i) => {
    if (keep.has(i)) return (last = d);
    let k = i + 1; while (k < n && !keep.has(k)) k++;
    const next = k < n ? got[k] : null, raw = rows[i].dateRaw.replace(/\D/g, '').padStart(6, '?');
    let best = last || next, bs = 9;
    if (last && next) for (let t = Date.parse(last); t <= Date.parse(next); t += 864e5) {
      const s = new Date(t).toISOString().slice(0, 10), w = s.slice(8) + s.slice(5, 7) + s.slice(2, 4);
      const e = [...w].reduce((q, c, x) => q + (c !== raw[x]), 0);
      if (e < bs) { bs = e; best = s; }
    }
    return (last = best);
  });
}

export function chainRows(bank, rows, carry = null, lastDate = null) {
  if (!rows.length) return { tx: [], issues: [], end: carry };
  // First row is the brought-forward balance: no amount.
  const open = rows[0].amount == null || rows[0].amount === 0;
  const body = open ? rows.slice(1) : rows;
  let beam = [];
  const opening = open ? rows[0].balance : carry;
  if (opening != null) beam.push({ bal: opening, cost: 0, path: null });
  if (open && carry != null && carry !== opening) beam = [{ bal: carry, cost: 0, path: null }, { bal: opening, cost: 1.5, path: null }];
  // The opening balance can be misread too: work it out backwards from the first rows.
  if (body[0]?.amount && opening != null) for (const sg of [-1, 1]) {
    const b = r2(body[0].balance - sg * body[0].amount);
    if (b > 0 && !beam.some(x => x.bal === b)) beam.push({ bal: b, cost: 0.3 + edits(b, opening), path: null });
  }
  body.forEach((r) => {
    const next = new Map();
    const push = (s, bal, cost, d, how) => {
      const c = s.cost + cost, k = Math.round(bal * 100);
      if (bal >= 0 && (!next.has(k) || next.get(k).cost > c)) next.set(k, { bal, cost: c, path: { d, how, bal, up: s.path } });
    };
    const exact = r.amount && [-1, 1].some(sg => r2(beam[0].bal + sg * r.amount) === r.balance);
    const alts = r.amount ? (exact ? [[r.amount, 0]] : variants(r.amount)) : [];
    const cap = beam[0].cost + 3;
    for (const s of beam) {
      if (s.cost > cap) break;
      for (const [amt, vc] of alts) for (const sg of [-1, 1]) {
        const b = r2(s.bal + sg * amt), e = edits(b, r.balance);
        if (vc && e > 1.5) continue;
        const side = r.side ? (r.side === sg ? 0 : 1.5) : 0;
        push(s, b, e + vc + side, sg * amt, vc ? 'amount' : e ? 'balance' : 'ok');
      }
      const d = r2(r.balance - s.bal);
      if (d) push(s, r.balance, r.amount ? 0.6 + Math.min(r.side === Math.sign(d) ? 1.4 : 9, edits(Math.abs(d), r.amount)) + (r.side && r.side !== Math.sign(d) ? 1.5 : 0) : 1.5, d, 'amount');
    }
    beam = [...next.values()].sort((a, b) => a.cost - b.cost).slice(0, 50);
  });
  const best = beam[0];
  if (!best) return { tx: [], issues: [{ i: 0, why: 'no-opening' }], end: null };
  const path = [];
  for (let p = best.path; p; p = p.up) path.unshift(p);
  const dates = settleDates(body, lastDate);
  const issues = [];
  const tx = body.map((r, i) => {
    const p = path[i], date = dates[i];
    if (parseDate(r.dateRaw) !== date) issues.push({ i, why: 'date', raw: r.dateRaw });
    if (p.how !== 'ok') issues.push({ i, why: p.how, read: [r.amount, r.balance], used: [p.d, p.bal] });
    return { bank, date, time: parseTime(r.time), out: p.d < 0 ? -p.d : 0, in: p.d > 0 ? p.d : 0, balance: p.bal, kind: r.kind, desc: r.desc };
  });
  return { tx, issues, start: r2(path[0] ? path[0].bal - path[0].d : best.bal), end: best.bal, lastDate: dates.at(-1) || lastDate, cost: best.cost };
}
