import { CATS, NONAME } from './categorize.js';
export const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
export const MSHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
// Things you could have said no to. Card bills, transfers and phone bills are not in here.
export const WANTS = ['shop', 'deliver', 'food', 'fun', 'store', 'travel', 'linepay', 'sub'];
const DAY = 864e5;
const dnum = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / DAY);
const dstr = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const group = (list, key) => {
  const m = new Map();
  for (const t of list) { const k = key(t); if (!m.has(k)) m.set(k, { key: k, sum: 0, n: 0, tx: [] }); const g = m.get(k); g.sum += t.out; g.n++; g.tx.push(t); }
  return [...m.values()].sort((a, b) => b.sum - a.sum);
};

export function analyze(tx) {
  const spend = tx.filter(t => t.out > 0 && CATS[t.cat]);
  const aside = tx.filter(t => t.out > 0 && !CATS[t.cat]);
  const total = spend.reduce((s, t) => s + t.out, 0);
  const all = tx.map(t => dnum(t.date)), first = Math.min(...all), last = Math.max(...all);
  const year = +dstr(last).slice(0, 4), days = last - first + 1;

  const months = MONTHS.map((name, i) => {
    const list = spend.filter(t => +t.date.slice(0, 4) === year && +t.date.slice(5, 7) === i + 1);
    const wants = list.filter(t => WANTS.includes(t.cat)).reduce((s, t) => s + t.out, 0);
    return { i, name, short: MSHORT[i], list, n: list.length, sum: list.reduce((s, t) => s + t.out, 0), wants, cats: group(list, t => t.cat), top: [...list].sort((a, b) => b.out - a.out).slice(0, 5) };
  });
  const live = months.filter(m => m.n);
  const typical = median(live.map(m => m.wants));
  for (const m of months) m.ratio = typical ? m.wants / typical : 0;
  const bySum = [...live].sort((a, b) => b.sum - a.sum), byWant = [...live].sort((a, b) => b.wants - a.wants);

  const cats = group(spend, t => t.cat).map(c => ({ ...c, ...CATS[c.key], who: group(c.tx, t => t.who) }));
  const people = group(spend.filter(t => t.cat === 'people' && t.who !== NONAME), t => t.who);
  const places = group(spend.filter(t => !['people', 'card', 'cash', 'other'].includes(t.cat)), t => t.who);
  const hours = Array.from({ length: 24 }, (_, h) => { const l = spend.filter(t => t.time && +t.time.slice(0, 2) === h); return { h, n: l.length, sum: l.reduce((s, t) => s + t.out, 0) }; });
  const givers = group(tx.filter(t => t.in > 0 && t.cat === 'income').map(t => ({ ...t, out: t.in })), t => t.who);
  const lateN = hours.reduce((s, h) => s + (h.h >= 22 || h.h < 4 ? h.n : 0), 0), timed = hours.reduce((s, h) => s + h.n, 0);
  const income = tx.filter(t => t.in > 0 && t.cat === 'income').reduce((s, t) => s + t.in, 0);
  return { lateN, timed, lateRate: timed ? lateN / timed : 0, salary: findSalary(tx), repeats: findRepeats(spend), spend, aside, total, first: dstr(first), last: dstr(last), days, year, months, live, typical, most: bySum[0], least: bySum.at(-1), wild: byWant[0], calm: byWant.at(-1), avgMonth: total / live.length, avgDay: total / days, cats, people, places, hours, income, givers, trips: findTrips(tx, first, last) };
}

// A bank statement never says "abroad". What it does show is stretches where the money
// went silent, and whether travel money was bought just before. Both are clues, not proof.
export function findTrips(tx, first, last) {
  const auto = (t) => t.cat === 'card' || t.cat === 'bill';
  const busy = new Set(tx.filter(t => t.out && !t.card && !auto(t)).map(t => dnum(t.date)));
  const here = new Set(tx.filter(t => t.here).map(t => dnum(t.date)));
  const prep = tx.filter(t => t.out && (t.cat === 'travel' || /ประกันภัย/.test(t.who || '')));
  const runs = [];
  for (let d = first, from = null; d <= last + 1; d++) {
    const quiet = d <= last && !busy.has(d);
    if (quiet && from == null) from = d;
    if (!quiet && from != null) {
      const len = d - from;
      if (len >= 4) {
        const signs = prep.filter(t => { const k = dnum(t.date); return k >= from - 14 && k <= d; });
        const kinds = new Set(signs.map(t => t.who)).size;
        const level = kinds && (len >= 5 || kinds > 1) ? 2 : kinds || len >= 7 ? 1 : 0;
        runs.push({ from: dstr(from), to: dstr(d - 1), len, signs, level });
      }
      from = null;
    }
  }
  // Currency exchange or travel insurance, then no paying in person here for days:
  // a trip, even if transfers and online orders carried on from the phone.
  const firm = prep.filter(t => /แลกเงิน|ประกันภัย|superrich/i.test(t.who));
  const hs = [...here].sort((a, b) => a - b);
  for (let i = 1; i < hs.length; i++) {
    const from = hs[i - 1] + 1, to = hs[i] - 1;
    if (to - from < 3 || !firm.some(t => { const k = dnum(t.date); return k >= from - 4 && k <= from + 1; })) continue;
    if (runs.some(r => r.from <= dstr(to) && r.to >= dstr(from))) continue;
    runs.push({ from: dstr(from), to: dstr(to), len: to - from + 1, soft: true, level: 2, signs: prep.filter(t => { const k = dnum(t.date); return k >= from - 14 && k <= to; }) });
  }
  runs.sort((a, b) => a.from < b.from ? -1 : 1);
  return { runs, busy: [...busy].map(dstr), here: [...here].map(dstr), prep };
}

// Pay arrives from one payer, about the same size, about the same day, month after month.
function findSalary(tx) {
  const word = /เงินเดือน|salary|payroll/i;
  let best = null;
  for (const g of group(tx.filter(t => t.in >= 3000 && t.cat === 'income').map(t => ({ ...t, out: t.in })), t => word.test(t.desc + t.kind) ? 'เงินเดือน' : t.who)) {
    const ms = new Set(g.tx.map(t => t.date.slice(0, 7))), mid = median(g.tx.map(t => t.out)), days = g.tx.map(t => +t.date.slice(8)), md = median(days);
    const near = days.filter(d => Math.min(Math.abs(d - md), 30 - Math.abs(d - md)) <= 4).length / days.length, even = g.tx.filter(t => Math.abs(t.out - mid) <= mid * 0.35).length / g.tx.length;
    if (ms.size >= 3 && (g.key === 'เงินเดือน' || (near >= 0.8 && even >= 0.8 && g.n <= ms.size * 2)) && (!best || g.sum > best.sum)) best = { who: g.key, sum: g.sum, typical: mid, day: Math.round(md), dates: [...new Set(g.tx.map(t => t.date))].sort() };
  }
  return best;
}
// How many days after payday half of that round's spending was gone.
export function payPace(A) {
  if (!A.salary) return null;
  const ds = A.salary.dates.map(dnum), out = [];
  for (let i = 0; i < ds.length - 1; i++) { if (ds[i + 1] - ds[i] < 12) continue; const l = A.spend.filter(t => { const d = dnum(t.date); return d >= ds[i] && d < ds[i + 1]; }), tot = l.reduce((s, t) => s + t.out, 0); let c = 0; for (const t of l.sort((a, b) => a.date < b.date ? -1 : 1)) { c += t.out; if (c >= tot / 2) { out.push(dnum(t.date) - ds[i] + 1); break; } } }
  return out.length >= 2 ? Math.round(median(out)) : null;
}
export const sincePay = (A, date) => { const d = dnum(date), p = A.salary.dates.map(dnum).findLast(x => x <= d); return p == null ? null : d - p; };
// Same payee, same price, three months or more: a standing cost.
function findRepeats(spend) {
  return group(spend.filter(t => ['bill', 'sub', 'home', 'loan', 'learn', 'health', 'fun'].includes(t.cat)), t => t.who + '|' + Math.round(t.out)).map(g => ({ who: g.key.split('|')[0], price: g.sum / g.n, n: g.n, months: new Set(g.tx.map(t => t.date.slice(0, 7))).size, sum: g.sum })).filter(g => g.months >= 3 && g.n <= g.months * 1.5 && g.price >= 50).slice(0, 5);
}
