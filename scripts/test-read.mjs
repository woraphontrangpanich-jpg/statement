// Prints made-up statements in many layouts and checks that every row is read back exactly.
import { toLines, readTable, csvLines } from '../src/table.js';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[rnd() * a.length | 0];
const p2 = (n) => String(n).padStart(2, '0'), fmt = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATES = { 'dd/mm/yy': (y, m, d) => `${p2(d)}/${p2(m)}/${p2(y % 100)}`, 'dd-mm-yy': (y, m, d) => `${p2(d)}-${p2(m)}-${p2(y % 100)}`, 'dd/mm/BBBB': (y, m, d) => `${p2(d)}/${p2(m)}/${y + 543}`, 'dd/mm/BB': (y, m, d) => `${p2(d)}/${p2(m)}/${p2((y + 543) % 100)}`, 'd ม.ค. BB': (y, m, d) => `${d} ${TH[m - 1]} ${p2((y + 543) % 100)}`, 'dd Mon yyyy': (y, m, d) => `${p2(d)} ${EN[m - 1]} ${y}`, 'iso': (y, m, d) => `${y}-${p2(m)}-${p2(d)}`, 'dd Mon': (y, m, d) => `${p2(d)} ${EN[m - 1].toUpperCase()}`, 'dd.mm.yyyy': (y, m, d) => `${p2(d)}.${p2(m)}.${y}` };
const DESC = ['โอนไป SCB X1234 นาย สมชาย ใจดี', 'Payment to Shopee', 'PromptPay x4444 น.ส. มานี มีนา', 'TRF TO OTH BK', 'จ่ายบิล LINE MAN (QR by', 'PMT. GOODS', 'ร้านข้าวมันไก่ป้าแดง', 'ค่าไฟฟ้า การไฟฟ้านครหลวง'];
function truth(n) { let bal = 5000 + Math.round(rnd() * 9e5) / 100, open = bal, d = new Date(Date.UTC(2026, 0, 2)); const tx = []; for (let i = 0; i < n; i++) { d = new Date(+d + (rnd() * 4 | 0) * 864e5); const isIn = bal < 3000 || rnd() < 0.2, a = Math.round((isIn ? 1000 + rnd() * 30000 : 10 + rnd() * Math.min(2500, bal - 20)) * (rnd() < 0.5 ? 1 : 100)) / (rnd() < 0 ? 1 : 100) || 50; const amt = Math.max(1, Math.round((isIn ? 1000 + rnd() * 30000 : 10 + rnd() * Math.min(2500, bal - 20)) * 100) / 100); bal = Math.round((bal + (isIn ? amt : -amt)) * 100) / 100; tx.push({ date: d.toISOString().slice(0, 10), time: `${p2(rnd() * 24 | 0)}:${p2(rnd() * 60 | 0)}`, amt, isIn, bal, desc: isIn ? pick(['รับโอนจาก KBANK x1111 น.ส. ชูใจ', 'เงินเดือน SALARY', 'CASH DEP']) : pick(DESC) }); } return { open, tx }; }
function print({ open, tx }, L) {
  const items = [], put = (x, y, s, right) => { s = String(s); const w = s.replace(/[ัิีึืฺุู็่้๊๋์ํ]/g, '').length * 4.6; items.push({ x: right ? x - w : x, y, w, s }); };
  let y = 40; put(40, y, L.head); y += 16; put(40, y, `ชื่อบัญชี นาย ทดสอบ ระบบ เลขที่บัญชี 123-4-56789-0`); y += 16; put(40, y, 'รอบระหว่างวันที่ 01/01/2026 - 31/12/2026'); y += 20;
  const X = L.split ? { out: 380, in: 450, bal: 530 } : { amt: 420, bal: 520 }; const dx = L.descAfter ? 545 : 130;
  put(40, y, 'วันที่'); if (L.split) { put(X.out, y, L.en ? 'Withdrawal' : 'ถอนเงิน', 1); put(X.in, y, L.en ? 'Deposit' : 'ฝากเงิน', 1); } else put(X.amt, y, L.en ? 'Amount' : 'จำนวนเงิน', 1); put(X.bal, y, L.en ? 'Balance' : 'ยอดคงเหลือ', 1); y += 20;
  if (L.open && !L.desc) { put(40, y, DATES[L.date](2026, 1, 1)); put(130, y, 'ยอดยกมา'); put(X.bal, y, fmt(open), 1); y += 20; }
  for (const t of L.desc ? [...tx].reverse() : tx) {
    const [Y, M, D] = t.date.split('-').map(Number), yc = L.center ? y + 6 : y; put(L.no ? 60 : 40, yc, DATES[L.date](Y, M, D)); if (L.no) put(30, yc, items.length % 90 + 1);
    if (L.time === 'same') put(L.no ? 125 : 105, yc, t.time); if (L.time === 'below') put(40, yc + 11, t.time + ':09');
    const a = fmt(t.amt); if (L.split) { put(t.isIn ? X.in : X.out, yc, a, 1); if (L.zero) put(t.isIn ? X.out : X.in, yc, '0.00', 1); } else put(X.amt, yc, (L.sign === '+-' ? (t.isIn ? '+' : '-') : '') + a + (L.sign === 'cr' ? (t.isIn ? ' CR' : ' DR') : ''), 1);
    put(X.bal, yc, fmt(t.bal), 1); if (L.wrap && t.desc.includes(' ')) { const k = t.desc.lastIndexOf(' '); put(dx, y, t.desc.slice(0, k)); put(dx, y + 12, t.desc.slice(k + 1)); } else put(dx, yc, t.desc); y += L.wrap || L.time === 'below' ? 30 : 17;
  }
  return toLines(items);
}
let bad = 0, runs = 0, rows = 0; const fails = [];
for (let i = 0; i < 400; i++) {
  const L = { head: pick(['ธนาคารกรุงไทย จำกัด (มหาชน)', 'BANGKOK BANK', 'ธนาคารออมสิน', 'ธนาคารกรุงศรีอยุธยา', 'ttb statement', 'SIAM COMMERCIAL BANK']), date: pick(Object.keys(DATES)), split: rnd() < 0.6, zero: rnd() < 0.3, desc: rnd() < 0.3, open: rnd() < 0.6, time: pick(['same', 'below', 'none']), wrap: rnd() < 0.4, center: rnd() < 0.3, descAfter: rnd() < 0.5, en: rnd() < 0.4, no: rnd() < 0.2, sign: pick(['', '+-', 'cr']) }; if (!L.wrap) L.center = false;
  const T = truth(25), [a] = readTable([print(T, L)]); runs++; const got = a ? a.tx : [];
  T.tx.forEach((t, k) => { rows++; const g = got[k], ok = g && g.date === t.date && (L.time === 'none' || g.time === t.time) && Math.abs((t.isIn ? g.in : g.out) - t.amt) < 0.006 && (g.kind + g.desc).replace(/\s/g, '').includes(t.desc.replace(/\s/g, '').slice(-6)); if (!ok) { bad++; if (fails.length < 6 && fails.at(-1)?.i !== i) fails.push({ i, k, L: JSON.stringify(L), t, g, n: got.length }); } });
}
console.log(`random layouts ${runs}, rows ${rows}, wrong ${bad}`); for (const f of fails) console.log(f);

// Layouts copied from how real statements print (KBank, SCB, BBL).
const real = (name, text, want) => { const [a] = readTable([toLines(text.split('\n').map((s, i) => ({ x: 0, y: i * 16, w: s.length * 5, s })))]); const got = a?.tx.map(t => `${t.date} ${t.time || '-'} ${t.in - t.out} ${t.desc}`), ok = JSON.stringify(got) === JSON.stringify(want) && a.bank === name; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : [a?.bank, got]); };
real('KBANK', `ธนาคารกสิกรไทย\nชื่อบัญชี นาย ณัฐ ทดสอบ เลขที่บัญชีเงินฝาก 123-4-56789-0\nรอบระหว่างวันที่ 01/09/2026 - 30/09/2026\n01-09-26 ยอดยกมา 222,012.40\n03-09-26 20:22 ชำระเงิน 175.00 221,837.40 K PLUS เพื่อชำระ Ref X3333 SCB มณี SHOP\n04-09-26 09:10 รับโอนเงิน 500.00 222,337.40 K PLUS จาก X2222 นาย ก ข`, ['2026-09-03 20:22 -175 เพื่อชำระ Ref X3333 SCB มณี SHOP', '2026-09-04 09:10 500 จาก X2222 นาย ก ข']);
real('SCB', `SIAM COMMERCIAL BANK\nBALANCE BROUGHT FORWARD 45,542.00\n01/04/24 19:20 X2 ENET 3,470.00 42,072.00 PromptPay x4444 นาย สมมติ\n02/04/24 08:00 X1 ENET 100.00 42,172.00 รับโอนจาก KBANK x1 นาย ก`, ['2024-04-01 19:20 -3470 PromptPay x4444 นาย สมมติ', '2024-04-02 08:00 100 รับโอนจาก KBANK x1 นาย ก']);
real('BBL', `Bangkok Bank\nAccount No. 123-4-56789-0\nDate Particulars Chq.No. Withdrawal Deposit Balance Via\n01/11/25 B/F 831,099.60\n01/11/25 TRF TO OTH BK 48,755.00 782,344.60 mPhone\n04/11/25 CASH DEP NBK 10,000.00 792,344.60 BR0001 SOMMUT`, ['2025-11-01 - -48755 TRF TO OTH BK', '2025-11-04 - 10000 CASH DEP NBK']);
{ const [a] = readTable([csvLines('ธนาคารกรุงไทย\nวันที่,เวลา,รายการ,ถอน,ฝาก,คงเหลือ\n01/02/2569,10:00,"ร้าน ก, ข",100,,900\n02/02/2569,11:00,เงินเดือน,,"5,000",5900')]); const ok = a.tx.length === 2 && a.tx[0].out === 100 && a.tx[1].in === 5000 && a.tx[0].date === '2026-02-01' && a.bank === 'KTB'; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', 'CSV', ok ? '' : a.tx); }
{ const [a] = readTable([toLines(`KTC ใบแจ้งยอดบัตรเครดิต\n21 DEC 22 DEC SHOPEE BANGKOK TH 1,250.00\n22 DEC 23 DEC NETFLIX.COM 419.00\n28 DEC 28 DEC PAYMENT - THANK YOU -5,000.00\n01/12/2026`.split('\n').map((s, i) => ({ x: 0, y: i * 16, w: s.length * 5, s })))]); const ok = a.type === 'card' && a.tx.map(t => t.in - t.out).join() === '-1250,-419,5000' && a.tx[0].desc.startsWith('SHOPEE'); if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', 'credit card', ok ? '' : [a.type, a.tx]); }
process.exitCode = bad ? 1 : 0;
