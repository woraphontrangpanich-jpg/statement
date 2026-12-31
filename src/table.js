// Reads any bank's transaction table without knowing its layout beforehand.
// Idea: a row starts with a date, and whichever two numbers on it continue the
// running balance from the row before are the amount and the new balance.
import { bankOf, ACCT } from './banks.js';
const r2 = (n) => Math.round(n * 100) / 100;

// Old Thai fonts keep raised vowels and tone marks in private code points.
const PUA = { 0: 'ฐ', 1: 'ิ', 2: 'ี', 3: 'ึ', 4: 'ื', 5: '่', 6: '้', 7: '๊', 8: '๋', 9: '์', 10: '่', 11: '้', 12: '๊', 13: '๋', 14: '์', 15: 'ญ', 16: 'ั', 17: 'ํ', 18: '็', 19: '่', 20: '้', 21: '๊', 22: '๋', 23: '์', 24: 'ุ', 25: 'ู', 26: 'ฺ' };
export const thai = (s) => s.normalize('NFC').replace(/[\uf700-\uf71a]/g, c => PUA[c.charCodeAt(0) - 0xf700]).replace(/ํ([่้๊๋]?)า/g, '$1ำ').replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0xe50).replace(/\u200b|\u00ad/g, '').replace(/\u00a0/g, ' ');

const TH = ['มค', 'กพ', 'มีค', 'เมย', 'พค', 'มิย', 'กค', 'สค', 'กย', 'ตค', 'พย', 'ธค'], THF = ['มกรา', 'กุมภา', 'มีนา', 'เมษา', 'พฤษภา', 'มิถุนา', 'กรกฎา', 'สิงหา', 'กันยา', 'ตุลา', 'พฤศจิกา', 'ธันวา'], EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const mon = (s) => { const k = s.toLowerCase().replace(/[.\s]/g, ''); let i = EN.indexOf(k.slice(0, 3)); if (i < 0) i = TH.indexOf(k); if (i < 0) i = THF.findIndex(f => k.startsWith(f)); return i + 1; };
const iso = (d, m, y) => { d = +d; m = +m; y = +y; if (y < 100) y += y > 60 - 17 && y >= 50 ? 1957 : 2000; else if (y > 2400) y -= 543; if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && y > 1990 && y < 2100)) return null; return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
/** Date at the start of a line: { date, len } (date may be 'MM-DD' when the year is not printed). */
export function dateAt(s) {
  let m = s.match(/^(?:\d{1,4}\s+)?(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/);
  if (m) { const date = iso(m[1], m[3], m[4]); return date && { date, len: m[0].length }; }
  m = s.match(/^(?:\d{1,4}\s+)?(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?!\d)/);
  if (m) { const date = iso(m[3], m[2], m[1]); return date && { date, len: m[0].length }; }
  m = s.match(/^(?:\d{1,4}\s+(?=\d{1,2}[\s/-]))?(\d{1,2})[\s/-]*([ก-ฮ][ก-๙]?\.?\s?[ก-ฮ]\.?|[ก-๙]{4,10}|[A-Za-z]{3,9})\.?[\s/-]*(\d{4}|\d{2}(?!\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|[ก-ฮ][ก-๙]?\.?\s?[ก-ฮ]\.))|)(?![\d.,:])/i);
  if (m && mon(m[2])) { const mm = mon(m[2]); if (m[3]) { const date = iso(m[1], mm, m[3]); return date && { date, len: m[0].length }; } return { date: `${String(mm).padStart(2, '0')}-${m[1].padStart(2, '0')}`, len: m[0].length, partial: true }; }
  m = s.match(/^(\d{2})[/-](\d{2})(?=\s)/);
  if (m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return { date: `${m[2]}-${m[1]}`, len: m[0].length, partial: true };
  return null;
}
const TIME = /(?:^|\s)([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?(?![\d:])/;
const MONEY = /(?<=^|[\s(+\-฿])([(+\-]?)((?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})(?![\d.])\s?(\)|-(?=\s|$)|CR\b|DR\b)?/gi;
const OUTH = /ถอน|เงินออก|หักบัญชี|withdraw|debit|money out|paid out/i, INH = /ฝาก|เงินเข้า|deposit|credit|money in|paid in/i, BALH = /คงเหลือ|balance/i;
const OPEN = /ยกมา|brought forward|beginning balance|opening|\bB\/F\b|previous balance/i, CLOSE = /ยกไป|carried forward|ending balance|\bC\/F\b|ยอดรวม|รวมรายการ|รวมถอน|รวมฝาก|^\s*(total|รวม)/i;
const INWORD = /รับโอน|เงินเข้า|ฝาก|เงินเดือน|ดอกเบี้ย(?!.*ภาษี)|deposit|salary|payroll|interest|refund|คืนเงิน|cash dep|trf fr|transfer from|รับเงิน/i;

/** items: [{x, y, w, s}] with y growing downwards. Returns text lines. */
export function toLines(items, tol = 3) {
  const lines = [];
  for (const it of items) { if (!it.s.trim()) continue; const l = lines.findLast(l => Math.abs(l.y - it.y) <= tol); if (l) l.items.push(it); else lines.push({ y: it.y, items: [it] }); }
  lines.sort((a, b) => a.y - b.y);
  for (const l of lines) {
    l.items.sort((a, b) => a.x - b.x); l.t = ''; l.at = []; let end = null;
    for (const it of l.items) {
      const s = thai(it.s); if (end != null && it.x - end > (it.h || 9) * 0.16 && !/\s$/.test(l.t)) { l.t += ' '; l.at.push(end); }
      for (let i = 0; i < s.length; i++) l.at.push(it.x + it.w * (i + 1) / s.length);
      l.t += s; end = it.x + it.w;
    }
  }
  return lines.filter(l => l.t.trim());
}
const moneyIn = (l, from = 0) => { const out = []; for (const m of l.t.slice(from).matchAll(MONEY)) { const at = from + m.index + m[1].length, end = at + m[2].length; const lead = m[1] || (/[-+(]\s?$/.exec(l.t.slice(0, at))?.[0] || '').trim(), neg = lead === '-' || lead === '(' || m[3] === '-'; out.push({ v: +m[2].replace(/,/g, ''), neg, pos: lead === '+', cr: /cr/i.test(m[3] || ''), dr: /dr/i.test(m[3] || ''), at: from + m.index, end: from + m.index + m[0].length, x: l.at[Math.min(end, l.at.length) - 1] }); } return out; };

/** One page of lines to raw rows. ctx carries the header knowledge to the next page. */
export function readLines(lines, ctx = {}) {
  const heads = []; let first = -1;
  lines.forEach((l, i) => { const lead = l.t.length - l.t.trimStart().length, d = dateAt(l.t.trimStart()); if (d) { l.d = { ...d, len: d.len + lead }; l.m = moneyIn(l, l.d.len); if (first < 0 && (l.m.length || OPEN.test(l.t))) first = i; } });
  const head = lines.slice(0, first < 0 ? Math.min(lines.length, 25) : first);
  // Column headings say which side is which when the balance cannot.
  for (const l of head) { const cols = []; for (const [k, re] of [['out', OUTH], ['in', INH], ['bal', BALH]]) { const m = l.t.match(re); if (m) cols.push([k, l.at[Math.min(l.at.length - 1, m.index + m[0].length - 1)]]); } if (cols.length > 1) ctx.cols = Object.fromEntries(cols); else if (cols.length) ctx.half = { ...ctx.half, ...Object.fromEntries(cols) }; }
  const headText = head.map(l => l.t).join('\n');
  if (first < 0) return { rows: [], headText };
  const starts = []; for (let i = first; i < lines.length; i++) if (lines[i].d && (lines[i].m.length || !starts.length)) starts.push(i); else if (lines[i].d) { const near = [lines[i - 1], lines[i + 1]].some(n => n && !n.d && Math.abs(n.y - lines[i].y) < 14 && moneyIn(n).length); if (near) starts.push(i); }
  const gaps = starts.slice(1).map((s, k) => lines[s].y - lines[starts[k]].y).sort((a, b) => a - b), pitch = gaps[gaps.length >> 1] || 24;
  const rows = [], opening = [];
  for (let i = 0; i < first; i++) if (OPEN.test(lines[i].t)) { const m = moneyIn(lines[i]); if (m.length === 1) opening.push(m[0].v); }
  const extra = new Map(starts.map(s => [s, []]));
  for (let i = Math.max(0, first - 2); i < lines.length; i++) {
    if (starts.includes(i)) continue;
    const prev = starts.findLast(s => s < i), next = starts.find(s => s > i), dp = prev == null ? 1e9 : lines[i].y - lines[prev].y, dn = next == null ? 1e9 : lines[next].y - lines[i].y;
    if (CLOSE.test(lines[i].t) || /หน้า(ที่)?\s*\d|page\s*\d/i.test(lines[i].t)) continue;
    // Cells centred on the row put a line just above the date as well as below it.
    if (dn < dp * 0.8 && dn < 9) extra.get(next).unshift(lines[i]); else if (dp < Math.max(pitch * 1.3, 34) && dp < 60) extra.get(prev).push(lines[i]);
  }
  for (const s of starts) {
    const l = lines[s], more = extra.get(s), all = [l, ...more];
    if (CLOSE.test(l.t) && l.m.length <= 1) continue;
    let time = ''; for (const q of all) { const m = q.t.slice(q === l ? l.d.len : 0).match(TIME); if (m) { time = m[1].padStart(2, '0') + ':' + m[2]; break; } }
    const nums = [...l.m, ...more.flatMap(q => dateAt(q.t) ? [] : moneyIn(q))].map((m, k) => ({ ...m, k }));
    if (!nums.length) continue;
    const strip = (t) => t.replace(TIME, ' ').replace(MONEY, ' ').replace(/\s+/g, ' ').trim(), cut = l.m.length ? l.m[0].at : l.t.length;
    let before = l.t.slice(l.d.len, cut), after = l.m.length ? l.t.slice(l.m.at(-1).end) : '';
    // A second date is the posting date.
    before = before.trimStart(); const d2 = dateAt(before.replace(/^\S*:\S*\s+/, '')); if (d2) before = before.slice(before.search(/\S/) + d2.len);
    before = strip(before); after = strip(after);
    const xCut = l.m.length ? l.m[0].x : 1e9;
    for (const q of more) for (const right of [false, true]) { const cut = q.items.findIndex(i => i.x >= xCut), at = cut < 0 ? q.items.length : cut, t = strip((right ? q.items.slice(at) : q.items.slice(0, at)).map(i => thai(i.s)).join(' ')); if (!t || /^[\d\s.,:/-]+$/.test(t)) continue; if (right) after += ' ' + t; else before += ' ' + t; }
    const text = (before + ' ' + after).trim();
    if (nums.length === 1 && OPEN.test(text)) { opening.push(nums[0].v); continue; }
    if (CLOSE.test(text) && nums.length <= 2 && !/โอน|ชำระ/.test(text)) continue;
    rows.push({ date: l.d.date, partial: l.d.partial, time, nums, before: before.trim(), after: after.trim(), text });
  }
  return { rows, headText, opening: opening[0] ?? null };
}

const CHAN = /^(?:\s*(?:K\s?PLUS(?:\s?SME)?|K-?Mobile\S*|K-?Cash\S*|EDC\/K SHOP\/MYQR|EDC|K SHOP|MYQR|Internet\/Mobile(?:\s\S{2,6}(?=\s))?|SCB EASY|EASY|ENET|mPhone|mBanking|Mobile Banking|Krungthai NEXT|NEXT|KMA|KRUNGSRI|MyMo|ttb touch|ATS|SIPS|BCMS|CDM\/ATM|CDM|ATM|หักบัญชีอัตโนมัติ|โอนเข้า\/หักบัญชีอัตโนมัติ|อัตโนมัติ|Automatic|Gtway|Counter|BR\d{4}\s?[A-Z]*)(?=\s|$))+/i;
const letters = (s) => (s.match(/[A-Za-zก-๙]/g) || []).length;
function describe(r) {
  const before = r.before.replace(/^X[12]\s+/, '').replace(CHAN, '').trim(), after = r.after.replace(CHAN, '').trim();
  const place = /^(สาขา|branch|br\d|teller|\d{3,5}\b)/i.test(after);
  if (letters(after) >= 3 && !place) return { kind: before, desc: after };
  return { kind: '', desc: before || after || r.after };
}

/** Rows of one account in printed order, to transactions. */
export function solve(rows, { opening = null, cols = null, card = false } = {}) {
  if (!rows.length) return { tx: [], ok: 0, total: 0 };
  const run = (list, desc) => {
    let states = [{ bal: opening && !desc ? opening : null, cost: 0, path: null }];
    for (const r of list) {
      const next = new Map();
      const n = r.nums, pairs = [];
      for (let b = 0; b < n.length; b++) { const bal = n[b].neg && b === n.length - 1 ? -n[b].v : n[b].v; for (let a = 0; a < n.length; a++) if (a !== b && n[a].v) pairs.push([n[a], bal, (n.length - 1 - b) * 0.02 + (a > b ? 0.3 : 0)]); if (n.length === 1) pairs.push([null, bal, 0.5]); }
      for (const s of states) for (const [a, bal, c0] of pairs) {
        let c = s.cost + c0, d = 0, ok = false;
        if (s.bal != null) { d = r2(bal - s.bal); ok = a ? Math.abs(Math.abs(d) - a.v) < 0.006 : d !== 0; if (!ok) { c += 1; d = 0; } }
        const k = bal, old = next.get(k); if (!old || old.cost > c) next.set(k, { bal, cost: c, path: { a, d, ok, bal, up: s.path } });
      }
      states = [...next.values()].sort((a, b) => a.cost - b.cost).slice(0, 12);
      if (!states.length) states = [{ bal: null, cost: 1, path: { a: n.at(-1), d: 0, ok: false, bal: null, up: null } }];
    }
    const path = []; for (let p = states[0].path; p; p = p.up) path.unshift(p);
    return { list, path, cost: states[0].cost, ok: path.filter(p => p.ok).length };
  };
  let best = card ? null : run(rows, false);
  if (!card) { const back = run([...rows].reverse(), true); if (back.ok > best.ok) best = back; }
  const chained = best && best.ok >= Math.max(1, (rows.length - 1) * 0.4);
  // Rows the balance settled show where each column really sits, for the ones it could not.
  if (chained) { const xs = (sg) => { const l = best.path.filter(p => p.ok && p.a && Math.sign(p.d) === sg).map(p => p.a.x).sort((a, b) => a - b); return l.length ? l[l.length >> 1] : null; }, o = xs(-1), i = xs(1); if (o != null && i != null) cols = { ...cols, out: o, in: i }; }
  const src = chained ? best.list : rows, tx = []; let loose = 0;
  src.forEach((r, i) => {
    const p = chained ? best.path[i] : null, n = r.nums, text = r.text;
    let amt, sign, sure = !!p?.ok;
    if (p?.ok) { amt = p.a ? p.a.v : Math.abs(p.d); sign = Math.sign(p.d); }
    else {
      const a = chained ? p?.a : card ? n.at(-1) : (cols?.bal != null && n.length > 1 ? n.filter(m => m.v).slice(0, -1)[0] : n.find(m => m.v));
      if (!a) return; amt = a.v; if (!amt) return;
      const near = (k) => cols?.[k] != null ? Math.abs(cols[k] - a.x) : 1e9;
      sign = a.neg ? (card ? 1 : -1) : a.pos ? 1 : a.cr ? 1 : a.dr ? -1 : /\bX1\b/.test(r.before) ? 1 : /\bX2\b/.test(r.before) ? -1 : card ? -1 : cols?.out != null && cols?.in != null && Math.abs(near('out') - near('in')) > 8 ? (near('in') < near('out') ? 1 : -1) : INWORD.test(text) ? 1 : -1;
      if (!(i === 0 && chained)) loose++;
    }
    tx.push({ date: r.date, time: r.time || null, out: sign < 0 ? amt : 0, in: sign > 0 ? amt : 0, balance: p?.bal ?? null, sure, ...describe(r) });
  });
  return { tx, chained: !!chained, loose, total: rows.length };
}

/** Dates printed without a year take it from the statement period, or count back from the newest. */
export function fillYears(tx, headText) {
  const ds = [...headText.matchAll(/\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{1,2}\s*[ก-๙.]{3,12}\s*\d{4}|\d{1,2}\s*[A-Za-z]{3,9}\.?\s*\d{4}/g)].map(m => dateAt(m[0])?.date).filter(d => d?.length === 10).sort();
  const end = ds.at(-1) || new Date().toISOString().slice(0, 10);
  for (const t of tx) if (t.date.length === 5) { const y = +end.slice(0, 4); t.date = (`${y}-${t.date}` <= end ? y : y - 1) + '-' + t.date; }
  return tx;
}

/** Pages of one file (each a list of lines) to one or more accounts. */
export function readTable(pages, fileName = '') {
  const accts = []; let cur = null, ctx = {};
  for (const lines of pages) {
    const { rows, headText, opening } = readLines(lines, ctx);
    const top = headText || '', no = top.match(ACCT)?.[0] || null;
    if (!cur || (no && cur.no && no !== cur.no)) { cur = { no, head: top, rows: [], opening, bank: 'BANK' }; accts.push(cur); }
    cur.no ||= no; if (cur.rows.length === 0) { cur.opening ??= opening; cur.head += '\n' + top; }
    cur.rows.push(...rows);
  }
  return accts.filter(a => a.rows.length).map(a => {
    const card = /บัตรเครดิต|credit card/i.test(a.head) && !/ยอด(เงิน)?คงเหลือ|เลขที่บัญชีเงินฝาก|ออมทรัพย์|saving/i.test(a.head);
    const cols = ctx.cols || (ctx.half && Object.keys(ctx.half).length > 1 ? ctx.half : null), s = solve(a.rows, { opening: a.opening, cols, card });
    const own = [...a.head.matchAll(/(?:นางสาว|นาง|นาย|น\.ส\.)\s*[ก-๙]+\s+[ก-๙]+|\b(?:MR|MRS|MS|MISS)\.?\s+[A-Z]+\s+[A-Z]+/g)].map(m => m[0].replace(/\s+(เลขที่|สาขา|รอบ).*$/, ''));
    const plain = a.head.match(/(?:ชื่อบัญชี|Account Name|ชื่อ-?นามสกุล)\s*[:/]?\s*([ก-๙A-Z][ก-๙A-Za-z.]+\s+[ก-๙A-Za-z]+)/); if (plain) own.push(plain[1]);
    const bank = bankOf(a.head); return { bank: bank === 'BANK' ? bankOf(fileName) : bank, no: a.no, type: card ? 'card' : 'bank', owner: own, tx: fillYears(s.tx, a.head), chained: s.chained, loose: s.loose, total: s.total };
  });
}

/** CSV or TSV: cells become items on a grid, then the same reader applies. */
export function csvLines(text) {
  text = text.replace(/^\ufeff/, ''); const sep = [',', '\t', ';'].map(s => [s, text.split('\n').slice(0, 12).join('').split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [[]]; let cell = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += c; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === sep) { rows.at(-1).push(cell); cell = ''; } else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); } else if (c !== '\r') cell += c; }
  rows.at(-1).push(cell);
  // Whole-number amounts are fine in a spreadsheet; give them satang so they read as money.
  const headRow = rows.findIndex(r => r.filter(c => OUTH.test(c) || INH.test(c) || BALH.test(c) || /จำนวน|amount/i.test(c)).length > 1), numCols = new Set(headRow < 0 ? [] : rows[headRow].flatMap((c, i) => OUTH.test(c) || INH.test(c) || BALH.test(c) || /จำนวน|amount/i.test(c) ? [i] : []));
  return toLines(rows.flatMap((r, y) => r.flatMap((c, x) => { let s = c.trim(); if (!s) return []; if (y > headRow && numCols.has(x) && /^[+-]?[\d,]+(\.\d)?$/.test(s)) s = (s[0] === '-' ? '-' : '') + (+s.replace(/[,+-]/g, '')).toFixed(2); return [{ x: x * 200, y: y * 20, w: Math.min(190, s.length * 5), s }]; })));
}
