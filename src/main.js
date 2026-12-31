import './fonts.css';
import './style.css';
import gsap from 'gsap';
import { Stage, denomOf } from './stage.js';
import * as L from './layouts.js';
import { classify, teach, CATS, ASIDE, NONAME } from './categorize.js';
import { analyze, group, payPace, sincePay, MONTHS, MSHORT, WANTS } from './analyze.js';
import { persona, TYPES, CROWNS, THINGS } from './persona.js';
import { val } from './layouts.js';
import { bankName, bankColor } from './banks.js';
import { makeStudio } from './studio.js';
import { demo } from './demo.js';
import { TONES, FONTS, fromColour, loadFont, lum, over as onto } from './theme.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let mask = false;
const baht = (n) => mask ? '•••' : Math.round(n).toLocaleString('en-US');
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const thDate = (d) => `${+d.slice(8)} ${MSHORT[+d.slice(5, 7) - 1]}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const mobile = () => innerWidth < 760;

const S = new Stage($('#stage'));
/* appearance: a tone and a font, remembered on this device */
const look = { tone: 'candy', font: 'noto', mine: '#e4572e', ...store('look') };
if (!FONTS[look.font]) look.font = 'noto'; if (look.tone !== 'mine' && !TONES[look.tone]) look.tone = 'candy';
const tone = () => look.tone === 'mine' ? fromColour(look.mine) : TONES[look.tone];
let skin = tone(), face = FONTS[look.font];
S.papers = skin.notes; S.by = store('by') === 'n' ? 'n' : 'sum';
let A, raw, owner = [], over = {}, notes = [], where = new Map(), scene = -1, hide = false;
let sel = { month: 0, cat: null, week: false, q: '', cut: null, pct: 50, thing: 0 }, trip = {}, passTx = null, places = [], who = null;
let rz = 0, accounts = [], on = new Set(), year = 0, years = [], known = [], quiz = null, order = [];
let crown = CROWNS[0]; const nick = new Map();
const idx = (t) => where.get(t.id);

/* names */
const personNo = new Map();
const nameOf = (t) => t.cat === 'people' ? person(t.who) : (t.who || t.desc);
function person(n) { if (nick.has(n)) return nick.get(n); if (!hide || n === NONAME) return n; if (!personNo.has(n)) personNo.set(n, A.people.findIndex(p => p.key === n) + 1); return `คนที่ ${personNo.get(n)}`; }

/* baht or times */
const V = (g) => val(S, g), byN = () => S.by === 'n', num = (n) => Math.round(n).toLocaleString('en-US');
const fmt = (v) => byN() ? num(v) : baht(v), uw = () => byN() ? 'ครั้ง' : 'บาท', other = (g) => byN() ? baht(g.sum) + ' บาท' : num(g.n) + ' ครั้ง';
const unit = () => `<div class="seg unit" role="group" aria-label="ดูเป็น"><button type="button" data-by="sum" aria-pressed="${!byN()}">บาท</button><button type="button" data-by="n" aria-pressed="${byN()}">ครั้ง</button></div>`;
// ok: whether this statement has enough in it for the scene to say anything true.
const SCENES = [
  { id: 'total', nav: 'ทั้งปี', ok: () => true }, { id: 'accts', nav: 'แต่ละบัญชี', ok: () => on.size > 1 }, { id: 'guess', nav: 'ทายดู', ok: () => quiz.list.length > 1 }, { id: 'months', nav: 'รายเดือน', ok: () => A.live.length > 1 },
  { id: 'what', nav: 'หมดกับอะไร', ok: () => A.cats.length > 1 }, { id: 'duel', nav: 'ช้อปกับสั่งข้าว', ok: () => cat('shop').n && cat('deliver').n }, { id: 'people', nav: 'โอนให้ใคร', ok: () => A.people.length > 0 },
  { id: 'when', nav: 'กี่โมง', ok: () => A.timed > A.spend.length * 0.4 }, { id: 'days', nav: 'วันไหน', ok: () => A.days > 25 }, { id: 'trip', nav: 'อยู่ไทยไหม', ok: () => A.days > 60 && A.trips.runs.some(r => r.level > 0) },
  { id: 'cut', nav: 'ถ้าลดลง', ok: () => A.cats.some(c => CUTS.includes(c.key)) }, { id: 'find', nav: 'ค้นดู', ok: () => A.spend.length > 20 }, { id: 'type', nav: 'คุณคือสาย', ok: () => true }, { id: 'end', nav: 'สรุป', ok: () => true },
];
const CUTS = [...WANTS, 'mart', 'wallet', 'people', 'sub'];
const period = () => { const a = A.first, b = A.last; return A.days >= 330 ? `ปี ${A.year + 543}` : a.slice(0, 7) === b.slice(0, 7) ? `${MONTHS[+b.slice(5, 7) - 1]} ${A.year + 543}` : `${MSHORT[+a.slice(5, 7) - 1]} ถึง ${MSHORT[+b.slice(5, 7) - 1]} ${A.year + 543}`; };
/** Every scene in the visitor's order, with whether they want it. */
function sceneList() { const saved = store('scenes') || [], at = (id) => { const i = saved.findIndex(x => x.id === id); return i < 0 ? 99 : i; }; const l = SCENES.map((x, i) => ({ id: x.id, nav: x.nav, i, on: saved.find(y => y.id === x.id)?.on ?? true })); return saved.length ? l.sort((a, b) => at(a.id) - at(b.id) || a.i - b.i) : l; }
const plan = () => { const l = sceneList().filter(x => x.on && SCENES[x.i].ok()).map(x => x.id); return ['start', ...(l.length ? l : ['total'])]; };

/* ---------- start ---------- */
const slides = $('#slides');
slides.innerHTML = [{ id: 'start' }, ...SCENES].map(s => `<section class="slide" id="s-${s.id}"></section>`).join('');
$('#s-start').innerHTML = `
  <h1><span>ปีนี้เงิน</span><span>ไปไหนหมด</span></h1>
  <div class="intro">
    <label id="drop"><input type="file" accept=".pdf,.csv,.tsv,application/pdf,text/csv" multiple><strong>เลือกไฟล์ statement</strong><small><span class="dk">หรือลากมาวางตรงไหนก็ได้ในหน้านี้ </span>ใส่ได้หลายไฟล์ หลายธนาคาร</small></label>
    <div id="reading" aria-live="polite"><div class="big" id="rn">0</div><p id="rt">กำลังเปิดไฟล์</p><div class="bar"><i id="rb"></i></div><ul id="rf"></ul></div>
    <p class="err" id="err" role="alert"></p>
    <div class="ways"><button id="kept" class="alt" type="button" hidden>เปิดข้อมูลที่จำไว้</button><button id="demo" class="alt" type="button">ลองกับข้อมูลสมมติ</button><button id="sample" class="alt" type="button" hidden>ดูของฉัน ปี 2569</button><button id="back" class="alt" type="button" hidden>กลับไปดูต่อ</button></div>
    <button id="safe" type="button"><b>ไม่เก็บข้อมูลใดๆ</b><span>ไฟล์อยู่ในเครื่องคุณ ไม่ถูกส่งไปไหน</span><u>ดูว่าทำงานยังไง</u></button>
  </div>`;

const fakeNotes = () => Array.from({ length: 230 }, () => { const a = [20, 50, 100, 500, 1000][Math.random() * 5 | 0]; return { amount: a, denom: denomOf(a) }; });

/* ---------- data in ---------- */
let demoOn = false;
function label() { for (const a of accounts) { const twins = accounts.filter(b => b.bank === a.bank && !b.name); a.label = a.name || (bankName(a.bank) + (a.type === 'card' ? ' บัตร' : '') + (twins.length > 1 && a.no ? ' ' + a.no.replace(/\D/g, '').slice(-4) : '')); } }
function build(tx, own, accts, more) {
  if (!more) { over = {}; trip = {}; nick.clear(); raw = []; accounts = []; owner = []; known = []; }
  const key = (t) => [t.acct, t.date, t.time, t.out, t.in, t.balance, t.balance == null ? t.desc : ''].join('|'), seen = new Set(raw.map(key)), had = seen.size;
  // The same file dropped twice adds nothing.
  for (const t of tx) { const q = { ...t, acct: t.acct || t.bank }; if (more && seen.has(key(q))) continue; raw.push(q); }
  raw.sort((a, b) => a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1); if (more) over = {};
  owner = [...new Set([...owner, ...own])];
  for (const id of new Set(raw.map(t => t.acct))) if (!accounts.some(a => a.id === id)) { const a = (accts || []).find(a => a.id === id) || { id, bank: id }; accounts.push({ ...a }); }
  label();
  on = new Set(accounts.map(a => a.id)); year = 0; quiz = null; studio.reset();
  recompute(); $('#nav').hidden = false; $('#back').hidden = false; document.body.classList.remove('lock', 'nodata'); keep();
}
/* remembering, only when asked */
const slim = ({ acct, bank, date, time, out, in: i, balance, kind, desc, card, src }) => ({ acct, bank, date, time, out, in: i, balance, kind, desc, card, src });
const keeping = () => !!store('keep');
/** Save what is open now. Says whether it really got written. */
function keep(want = keeping()) { if (!want || demoOn || !raw) return false; const d = { tx: raw.map(slim), owner, accounts, nick: [...nick], crown }; store('keep', d); const ok = store('keep')?.tx?.length === raw.length; if (!ok) store('keep', null); drawKeep(); return ok; }
function drawKeep() { const k = store('keep'), b = $('#kept'); $('#keep').setAttribute('aria-pressed', !!k); b.hidden = !k; if (k) b.textContent = `เปิดข้อมูลที่จำไว้ ${k.tx.length.toLocaleString()} รายการ`; }
function recompute() {
  who = classify(raw, owner); for (const t of who) if (over[t.id]) t.cat = over[t.id];
  const picked = who.filter(t => on.has(t.acct)), hasCard = picked.some(t => t.card);
  if (!hasCard) for (const t of picked) if (t.cat === 'cardpay' && t.out) t.cat = 'card';
  years = [...new Set(picked.filter(t => t.out).map(t => +t.date.slice(0, 4)))].sort();
  if (!years.includes(year)) { const n = (y) => picked.filter(t => +t.date.slice(0, 4) === y).length; year = years.toSorted((a, b) => n(b) - n(a))[0] || new Date().getFullYear(); }
  const list = picked.filter(t => +t.date.slice(0, 4) === year);
  A = analyze(list); A.list = list; A.persona = persona(A); A.pace = payPace(A); personNo.clear();
  const pass = A.aside.filter(t => t.cat === 'pass').sort((a, b) => b.out - a.out)[0];
  const all = A.spend;
  where = new Map(all.map((t, i) => [t.id, i])); passTx = pass || null;
  notes = all.map(t => ({ amount: t.out, denom: denomOf(t.out), t }));
  S.setNotes(notes, face.head);
  sel.month = A.most.i; sel.cat = A.cats[0].key; if (!A.cats.some(c => c.key === sel.cut)) sel.cut = (['shop', 'deliver', 'food'].map(k => A.cats.find(c => c.key === k)).filter(Boolean).sort((a, b) => b.sum - a.sum)[0] || A.cats.find(c => CUTS.includes(c.key)) || A.cats[0]).key;
  if (!quiz || quiz.at === 0 && !quiz.shown) quiz = makeQuiz();
  order = plan(); render(); size();
}
const size = () => { $('#track').style.height = order.length * 115 + 'vh'; };
// The part of the screen that can be seen. On phones vh also counts what the browser's own bars cover.
const seen = () => root.style.setProperty('--vh', innerHeight / 100 + 'px'); seen();
/** On a phone the front page's notes fall only below its words. */
const rain = () => { S.rainTop = mobile() ? Math.min(0.9, ($('#safe').getBoundingClientRect().bottom + 40) / innerHeight) : 0; };
/** Rebuild after a choice changed and stay on the same scene if it still exists. */
function refresh() { const id = order[scene]; recompute(); const i = Math.max(1, order.indexOf(id) < 0 ? Math.min(scene, order.length - 1) : order.indexOf(id)); scene = -1; hold(i); }
function hold(i) { rz = 1; scrollTo(0, i * span()); enter(i); requestAnimationFrame(() => requestAnimationFrame(() => { rz = 0; })); }

/* ---------- accounts ---------- */
function drawAccounts() {
  const all = on.size === accounts.length, el = $('#accts'), many = accounts.length > 1, ys = years.length > 1 ? `<select aria-label="ปี" id="yr">${years.map(y => `<option value="${y}" ${y === year ? 'selected' : ''}>${y + 543}</option>`).join('')}</select>` : '';
  $('#tunit').innerHTML = mobile() ? unit() : '';
  if (mobile()) {
    const one = !all && on.size === 1 ? [...on][0] : '';
    el.innerHTML = (many ? `<select aria-label="บัญชี" id="ac"><option value="">รวม ${accounts.length} บัญชี</option>${accounts.map(a => `<option value="${esc(a.id)}" ${a.id === one ? 'selected' : ''}>${esc(a.label)}</option>`).join('')}</select>` : `<b>${esc(accounts[0]?.label)}</b>`) + ys;
    const c = $('#ac'), y = $('#yr'); if (c) c.onchange = () => { on = new Set(accounts.map(a => a.id)); if (c.value) pickAccount(c.value); else pickAccount(''); }; if (y) y.onchange = () => { year = +y.value; refresh(); }; return;
  }
  el.innerHTML = (many ? `<button type="button" data-a="" aria-pressed="${all}">รวม ${accounts.length} บัญชี</button>` : '') + accounts.map((a, i) => `<button type="button" data-a="${esc(a.id)}" aria-pressed="${many ? !all && on.has(a.id) : true}"><i style="background:${bankColor(a.bank, i)}"></i>${esc(a.label)}</button>`).join('') + ys;
  $$('[data-a]', el).forEach(b => b.onclick = () => pickAccount(b.dataset.a)); const y = $('select', el); if (y) y.onchange = () => { year = +y.value; refresh(); };
}
// First press shows one account alone; pressing others adds them to it.
function pickAccount(id) {
  if (accounts.length < 2) return; const all = on.size === accounts.length;
  if (!id) on = new Set(accounts.map(a => a.id)); else if (all) on = new Set([id]); else if (on.has(id)) { on.delete(id); if (!on.size) on = new Set(accounts.map(a => a.id)); } else on.add(id);
  if (!who.some(t => on.has(t.acct) && t.out && CATS[t.cat])) { on = new Set(accounts.map(a => a.id)); }
  // Leaving the side-by-side view for one account: start that account's year from its total.
  const both = order[scene] === 'accts'; refresh(); if (both && !order.includes('accts') && order.includes('total')) { scene = -1; hold(order.indexOf('total')); }
}

/* ---------- guessing game ---------- */
const FIXED = ['home', 'loan', 'bill']; // rent is no fun to guess
const nice = (n) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, n))); return Math.ceil(n / p * 2) / 2 * p; };
/** Everything this statement can ask about, grouped for the dropdown. */
function topics() {
  const sum = (l) => l.reduce((s, t) => s + t.out, 0), eat = [...cat('food').tx, ...cat('deliver').tx], late = A.spend.filter(t => t.time && (t.time >= '22' || t.time < '04')), weekend = A.spend.filter(t => [0, 6].includes(new Date(t.date + 'T12:00').getDay()));
  const T = (id, pre, label, tx, post = 'ไปเท่าไหร่', times) => ({ id, pre, label, post, tx, unit: times ? 'ครั้ง' : 'บาท', real: times ? tx.length : sum(tx), after: times ? `รวมเป็นเงิน ${baht(sum(tx))} บาท` : `จ่ายไป ${num(tx.length)} ครั้ง` });
  return [
    ['ร้านและแอป', A.places.filter(p => p.n > 2 && !FIXED.includes(p.tx[0].cat)).slice(0, 14).map(p => T('p:' + p.key, 'จ่ายให้', p.key, p.tx))],
    ['หมวด', A.cats.filter(c => c.n > 2 && c.key !== 'other').map(c => T('c:' + c.key, 'หมดกับ', c.short, c.tx))],
    ['คน', A.people.filter(p => p.n > 2 && p.key !== NONAME).slice(0, 10).map(p => T('w:' + p.key, 'โอนให้', person(p.key), p.tx))],
    ['อื่น ๆ', [eat.length > 9 && T('eat', 'หมดกับ', 'ของกินทั้งหมด', eat), late.length > 9 && T('late', 'จ่ายเงิน', 'หลังสี่ทุ่ม', late, 'ไปกี่ครั้ง', true), weekend.length > 9 && T('weekend', 'หมดไปกับ', 'เสาร์อาทิตย์', weekend)].filter(Boolean)],
  ].filter(g => g[1].length);
}
// The end of the slider sits a different distance past each answer, so it gives nothing away.
const ask = (t) => ({ ...t, max: nice(t.real * (1.5 + Math.abs(Math.sin([...t.id].reduce((s, c) => s * 7 + c.charCodeAt(0) & 65535, 7))) * 2)) });
function makeQuiz(skip = []) {
  const all = topics(), flat_ = all.flatMap(g => g[1]).filter(t => !skip.includes(t.id)), by = (f) => flat_.find(f), l = [by(t => t.id.startsWith('p:')), by(t => t.id === 'eat'), by(t => t.id === 'late')].filter(Boolean);
  for (const t of flat_.filter(t => /^[wc]:/.test(t.id))) if (l.length < 3 && !l.includes(t)) l.push(t);
  return { list: l.map(ask), at: 0, shown: false, val: 0, got: [] };
}
/** Swap the open question, or line up the next one when this one is already answered. */
function pickTopic(id) {
  const t = topics().flatMap(g => g[1]).find(t => t.id === id); if (!t) return;
  if (quiz.shown) { quiz.at++; quiz.shown = false; } quiz.val = 0; quiz.list[quiz.at] = ask(t);
  drawQuiz(); S.go(LAY.guess(), 0.5); $('#qt').focus({ preventScroll: true });
}
const close = (g, r) => Math.abs(g - r) <= r * 0.25;
const quizText = () => { const h = quiz.got.filter(Boolean).length; return h === quiz.got.length ? 'รู้จักเงินตัวเองดีมาก' : h ? 'พอรู้ แต่ยังมีเซอร์ไพรส์' : 'เงินไปไหนไม่รู้เลยจริง ๆ'; };
function drawQuiz() {
  const el = $('#s-guess'), q = quiz.list[quiz.at]; if (!q) return;
  if (quiz.done) { el.innerHTML = `<div class="text"><h2>ทายถูก ${quiz.got.filter(Boolean).length} จาก ${quiz.got.length}</h2><p class="lead">${quizText()} (นับว่าถูกเมื่อห่างจากของจริงไม่เกิน 25%)</p><div class="acts"><button type="button" class="go" id="qagain">ทายเรื่องอื่นต่อ</button><button type="button" class="go" id="qcard">เอาไปทำการ์ด</button></div></div>`; $('#qagain').onclick = () => { const next = makeQuiz(quiz.list.map(t => t.id)); quiz = next.list.length ? next : makeQuiz(); drawQuiz(); S.focus(null); S.go(LAY.guess(), 0.6); }; $('#qcard').onclick = () => studio.open('ฉันคือสายไหน'); return; }
  const f = (n) => Math.round(n).toLocaleString('en-US'), m = (n) => q.unit === 'บาท' ? baht(n) : f(n), last = quiz.at >= quiz.list.length - 1;
  const pick = `<h2 class="ask">${q.pre} <select id="qt" aria-label="เลือกเรื่องที่จะทาย">${topics().map(([g, l]) => `<optgroup label="${g}">${l.map(t => `<option value="${esc(t.id)}" ${t.id === q.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</optgroup>`).join('')}</select> ${q.post}</h2>`;
  const head = `<p class="round">ข้อ ${quiz.at + 1} จาก ${quiz.list.length} ${quiz.shown ? '' : 'กดที่ชื่อเพื่อเปลี่ยนเรื่องที่จะทาย'}</p>${pick}`;
  if (quiz.shown) {
    const gap = Math.abs(quiz.val - q.real), off = gap / q.real, kind = off <= 0.25 ? 'hit' : 'miss', far = quiz.val * 3 < q.real || quiz.val > q.real * 3, say = off <= 0.1 ? 'แม่นมาก' : off <= 0.25 ? 'เกือบเป๊ะ' : far ? 'คนละเรื่องเลย' : 'ยังไม่ใช่';
    const x = q.real / quiz.val, how = off < 0.005 ? 'ตรงพอดี' : `ทาย${quiz.val < q.real ? 'ต่ำ' : 'สูง'}ไป <b>${m(gap)} ${q.unit}</b>`, times = x >= 1.95 ? `ของจริงมากกว่าที่คิด ${x.toFixed(1)} เท่า` : x <= 0.51 ? `ของจริงน้อยกว่าที่คิด ${(1 / x).toFixed(1)} เท่า` : off < 0.005 ? '' : `ห่างจากของจริง ${Math.max(1, Math.round(off * 100))}%`;
    el.innerHTML = `<div class="text">${head}<p class="real">จริง ๆ แล้ว</p><div class="big ans"><span id="qreal">${m(q.real)}</span> <small>${q.unit}</small></div>
      <div class="verdict ${kind}" role="status"><b class="stamp">${say}</b> <span>${how}</span></div>
      <p class="lead">${times} ${q.after}</p><div class="acts"><button type="button" class="go" id="qnext">${last ? 'ดูคะแนน' : 'ข้อต่อไป'}</button></div></div><div id="gbox" class="${quiz.val > q.real ? 'over' : ''}"><span>คุณทาย ${m(quiz.val)}</span></div>`;
    $('#qnext').onclick = () => { if (last) quiz.done = true; else { quiz.at++; quiz.shown = false; quiz.val = 0; } drawQuiz(); S.go(LAY.guess(), 0.5); };
  } else {
    el.innerHTML = `<div class="text">${head}<div class="big ans"><output id="qv">${f(quiz.val)}</output> <small>${q.unit}</small></div><input id="qr" type="range" min="0" max="${q.max}" step="${notch(q.max / 200)}" value="${quiz.val}" aria-label="ทายว่า${esc(q.pre + q.label + q.post)}"><div class="acts"><button type="button" class="go" id="qok" ${quiz.val ? '' : 'disabled'}>เฉลย</button></div></div>`;
    const r = $('#qr'); let wait = 0; const p = () => r.style.setProperty('--p', quiz.val / q.max * 100 + '%'); p();
    r.oninput = () => { quiz.val = +r.value; $('#qv').textContent = f(quiz.val); $('#qok').disabled = !quiz.val; p(); if (!wait) wait = setTimeout(() => { wait = 0; if (order[scene] === 'guess') S.go(LAY.guess(), 0.22); }, 60); };
    $('#qok').onclick = () => { clearTimeout(wait); quiz.shown = true; quiz.got.push(close(quiz.val, q.real)); const was = guessTop(quiz.val, q.max); drawQuiz(); S.go(LAY.guess(), 0.8); $('#qnext').focus({ preventScroll: true }); reveal(q, was); };
  }
  $('#qt').onchange = (e) => pickTopic(e.target.value);
}
// Whole, round steps: a guess of 20,000 should be possible to land on.
const notch = (v) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, v))); return Math.max(1, [1, 2, 5, 10].findLast(k => k * p <= v) * p); };
const beside = (sel, gap = 0.05) => { const b = $(sel).getBoundingClientRect(); return mobile() ? below(sel) : L.box(Math.max(S.W * 0.46, b.right + S.W * gap), 76, S.W - edge() - Math.max(S.W * 0.46, b.right + S.W * gap), S.H - NAV - 100); };
// One stack of notes; its height is the amount, so a guess is just a line across it.
const guessRoom = () => { const r = beside('#s-guess .text'), w = Math.min(r.w, 520); return L.box(r.x + (r.w - w) / 2, r.y, w, r.h); };
const guessTop = (v, max) => { const r = guessRoom(); return r.y + r.h * (1 - Math.min(1, v / max)); };
function placeGuess(y = guessTop(quiz.val, Math.max(quiz.val, quiz.list[quiz.at].real))) { const e = $('#gbox'), r = guessRoom(); if (e) Object.assign(e.style, { left: r.x - 24 + 'px', width: r.w + 48 + 'px', top: y + 'px' }); return y; }
/** The answer lands: your guess stays as a line while the real stack climbs past it or falls short. */
function reveal(q, was) {
  const to = placeGuess(); roll($('#qreal'), $('#qreal').textContent, 0.8); if (calm) return;
  gsap.fromTo('#gbox', { y: was - to }, { y: 0, duration: 0.8, ease: 'power4.inOut' });
  gsap.fromTo('.verdict, .verdict ~ .lead', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.45, delay: 0.75, stagger: 0.1, ease: 'power4.out', clearProps: 'clipPath' });
}
/** What the guess is drawn with: mixed payments up to the amount, so running out of the real ones gives nothing away. */
function quizTx() {
  const q = quiz.list[quiz.at]; if (!q || quiz.done) return A.spend; if (quiz.shown) return q.tx;
  const mixed = quiz.mix ??= [...A.spend].sort((a, b) => Math.sin(a.id * 99.7) - Math.sin(b.id * 99.7)), out = []; let c = 0;
  for (const t of mixed) { if (c >= quiz.val) break; out.push(t); c += q.unit === 'บาท' ? t.out : 1; } return out;
}
/** The full scale behind the guess, so an empty page already shows what there is to fill. */
function ghost() { const e = $('#gmax'), q = quiz?.list?.[quiz.at], on = order[scene] === 'guess' && q && !quiz.shown && !quiz.done; e.hidden = !on; if (!on) return; const r = guessRoom(); Object.assign(e.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); e.textContent = `เต็มช่องคือ ${Math.round(q.max).toLocaleString('en-US')} ${q.unit}`; }
function guessLayout() {
  ghost(); const q = quiz.list[quiz.at], tx = quizTx(); if (!q || quiz.done) return L.heaps(S, [{ tx: A.spend }], [beside('#s-guess .text')], idx); if (quiz.shown) placeGuess();
  const r = guessRoom(), top = quiz.shown ? guessTop(q.real, Math.max(q.real, quiz.val)) : guessTop(quiz.val, q.max); return L.stack(S, tx, L.box(r.x, top, r.w, r.y + r.h - top), idx);
}

/* free space on the page, measured from the words that are really there */
const NAV = 60, edge = () => S.W * 0.05;
const below = (sel, gap = 22, foot = 14) => { const y = Math.min($(sel).getBoundingClientRect().bottom + gap, S.H * 0.72); return L.box(edge(), y, S.W - edge() * 2, S.H - NAV - foot - y); };

/* ---------- slides ---------- */
const cmp = (a, b) => V(b) - V(a);
const bars = (items, max) => `<ul class="rows">${items.map(([n, v, x]) => `<li><span>${esc(n)}</span><b>${fmt(v)}${x ? ` <small>${x}</small>` : ''}</b><i style="width:${Math.max(1, v / max * 100)}%"></i></li>`).join('')}</ul>`;
const list = (items) => `<ul class="rows">${items.map(([n, v]) => `<li><span>${esc(n)}</span><b>${v}</b></li>`).join('')}</ul>`;
const mood = (m) => m.ratio >= 1.4 ? 'ฟุ่มเฟือย' : m.ratio <= 0.6 ? 'ประหยัด' : 'ปกติ';
const cat = (k) => A.cats.find(c => c.key === k) || { ...CATS[k], key: k, sum: 0, n: 0, tx: [], who: [] };

function render() {
  drawAccounts();
  const top = [...A.spend].sort((a, b) => b.out - a.out)[0], pass = passTx;
  const N = A.spend.length, tv = byN() ? N : A.total, live = [...A.live].sort(cmp), hi = A.hi = live[0], lo = live.at(-1);
  $('#s-total').innerHTML = `<div class="text"><h2>${period()} ${byN() ? 'จ่ายเงินไปทั้งหมดกี่ครั้ง' : 'จ่ายออกไปทั้งหมด'}</h2><div class="big" data-n="${Math.round(tv)}">${fmt(tv)}</div>
    <div class="factrow">${unit()}<dl class="facts"><div><dt>เฉลี่ยเดือนละ</dt><dd>${fmt(tv / live.length)} ${uw()}</dd></div><div><dt>เฉลี่ยวันละ</dt><dd>${byN() ? (N / A.days).toFixed(1) : baht(A.avgDay)} ${uw()}</dd></div><div><dt>${byN() ? 'รวมเป็นเงิน' : 'จ่ายไปทั้งหมด'}</dt><dd>${byN() ? baht(A.total) + ' บาท' : num(N) + ' ครั้ง'}</dd></div><div><dt>${byN() ? 'ครั้งละประมาณ' : 'ก้อนใหญ่สุด'}</dt><dd>${baht(byN() ? A.total / N : top.out)} บาท</dd></div></dl></div>
    <p class="lead">แบงก์หนึ่งใบคือจ่ายหนึ่งครั้ง ใบใหญ่แปลว่าจ่ายเยอะ${pass ? ` ไม่นับ ${baht(pass.out)} บาทที่เข้ามาแล้วออกไปวันเดียวกัน (${thDate(pass.date)})` : ''}</p></div>`;

  const G = accounts.filter(a => on.has(a.id)).map((a, i) => { const tx = A.spend.filter(t => t.acct === a.id), c = group(tx, t => t.cat)[0]; return { ...a, i: accounts.indexOf(a), tx, sum: tx.reduce((s, t) => s + t.out, 0), n: tx.length, top: c }; }).filter(g => g.tx.length); A.byAcct = G;
  const gt = [...G].sort(cmp)[0];
  $('#s-accts').innerHTML = G.length ? `<div class="text"><h2>${esc(gt.label)} จ่าย${byN() ? 'บ่อย' : 'หนัก'}${G.length > 2 ? 'สุด' : 'กว่า'}</h2><div class="row1">${unit()}<p>กดบัญชีไหน ก็ดูทั้งปีของบัญชีนั้นอย่างเดียว</p></div></div>${G.map((g, k) => `<button type="button" class="pile" data-a="${esc(g.id)}"><b><i style="background:${bankColor(g.bank, g.i)}"></i>${esc(g.label)}</b><span class="big">${fmt(V(g))}</span><span class="sub">${other(g)}${mobile() ? '<br>' : ' หมดกับ'}${g.top ? CATS[g.top.key].short : '-'}มากสุด</span></button>`).join('')}` : '';
  $$('.pile').forEach(b => b.onclick = () => pickAccount(b.dataset.a));
  drawQuiz();

  $('#s-months').innerHTML = `<div class="split-head"><div><h2>${hi.name}${byN() ? 'บ่อยสุด' : 'หนักสุด'} ${lo.name}${byN() ? 'น้อยสุด' : 'เบาสุด'}</h2>${unit()}<p class="lead">ต่างกัน ${(V(hi) / V(lo)).toFixed(1)} เท่า เส้นคือค่าเฉลี่ย ${fmt(tv / live.length)} ${uw()} กดที่เดือนไหนก็ได้เพื่อดูข้างใน</p></div><div class="panel" id="mp" aria-live="polite"></div></div><div id="avg"><span>เฉลี่ย</span></div>${A.months.map(m => `<button class="mhit ${m === hi || m === lo ? 'x' : ''}" data-m="${m.i}" type="button" aria-label="${m.name} ${fmt(V(m))} ${uw()}"><span class="v">${m.n ? fmt(V(m)) : ''}</span><span class="m">${mobile() ? m.i + 1 : m.short}</span></button>`).join('')}`;
  $$('.mhit').forEach(b => b.onclick = () => pickMonth(+b.dataset.m));

  const [c0, c1] = [...A.cats].sort(cmp), top0 = A.cats[0];
  $('#s-what').innerHTML = `<div class="text"><h2>${Math.round(V(c0) / tv * 100)}% ${byN() ? 'ของที่จ่ายคือ' : 'หมดไปกับ'}${c0.short}</h2>${unit()}<p class="lead">รองลงมาคือ${c1 ? `${c1.short} ${Math.round(V(c1) / tv * 100)}%` : '-'} กดกองไหนก็ได้เพื่อดูว่าจ่ายให้ใคร</p><div class="panel" id="wp" aria-live="polite"></div></div><div id="tags"></div>`;

  const sh = cat('shop'), dl = cat('deliver'), peak = (c) => { const by = MONTHS.map((n, i) => ({ n, l: c.tx.filter(t => +t.date.slice(5, 7) === i + 1) })).sort((a, b) => b.l.length - a.l.length)[0]; return by; };
  const side = (c, verb) => { const p = peak(c), w = c.who[0]; return `<div class="half"><h3>${verb}</h3><div class="big" data-n="${Math.round(V(c))}">${fmt(V(c))}</div><p class="sub">${c.n ? `${other(c)} ครั้งละประมาณ ${baht(c.sum / c.n)} บาท ${p.n}ถี่สุด ${p.l.length} ครั้ง ส่วนใหญ่คือ ${esc(w.key)} ${Math.round(w.sum / c.sum * 100)}%` : 'ไม่เจอรายการแบบนี้'}</p></div>`; };
  const dw = V(sh) >= V(dl), dx = Math.max(V(sh), V(dl)) / Math.max(1, Math.min(V(sh), V(dl)));
  $('#s-duel').innerHTML = `<div class="text"><h2>${dw ? 'ช้อปออนไลน์' : 'สั่งข้าว'}ชนะ${dx >= 1.15 ? ` ${dx.toFixed(1)} เท่า` : 'เฉียดฉิว'}</h2>${unit()}</div>` + side(sh, 'ช้อปออนไลน์') + side(dl, 'สั่งเดลิเวอรี');

  $('#s-people').innerHTML = `<div class="text"><h2 id="ph"></h2><label class="crown"><span class="sr">ฉายาของอันดับ 1</span><input id="crown" maxlength="34" value="${esc(crown)}"></label><div class="row1">${unit()}<button type="button" class="txt" id="cspin">เปลี่ยนฉายา</button><button type="button" class="txt" id="ccard">ทำการ์ดให้คนนี้</button></div></div><div id="prows"></div>`;
  const cr = $('#crown'), fit = () => { cr.style.width = Math.max(8, [...cr.value.replace(/[ัิ-ฺ็-๎]/g, '')].length * 0.62 + 1.6) + 'em'; }; fit(); cr.oninput = () => { crown = cr.value || CROWNS[0]; fit(); };
  $('#cspin').onclick = () => { crown = CROWNS[(CROWNS.indexOf(crown) + 1) % CROWNS.length]; cr.value = crown; fit(); if (!calm) gsap.fromTo('.crown', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.35, ease: 'power4.out', clearProps: 'clipPath' }); };
  $('#ccard').onclick = () => studio.open('คนนี้ได้ไปเยอะสุด');

  const timed = A.hours.reduce((s, h) => s + h.n, 0), pk = [...A.hours].sort(cmp)[0], late = [22, 23, 0, 1, 2, 3].reduce((s, h) => s + A.hours[h].n, 0), lateShop = sh.tx.filter(t => t.time && (t.time < '04' || t.time >= '22')).length;
  $('#s-when').innerHTML = `<div class="split-head"><div><h2>${pk.h >= 21 || pk.h < 4 ? 'กระเป๋าเปิดตอนดึก' : (byN() ? 'จ่ายบ่อยสุดตอน ' : 'จ่ายหนักสุดตอน ') + pk.h + ' โมง'}</h2>${unit()}<p class="lead">${Math.round(late / timed * 100)}% ของการจ่ายทั้งปีเกิดช่วงสี่ทุ่มถึงตีสี่ ในนั้นมี<span class="nw">ช้อปออนไลน์ ${lateShop} ครั้ง</span></p></div><div class="panel"><h3>ดึก ๆ จ่ายให้ใคร</h3>${list(group(A.spend.filter(t => t.time && (t.time < '04' || t.time >= '22')), t => t.cat === 'people' ? 'โอนให้คน' : t.who).sort(cmp).slice(0, 5).map(g => [g.key, `${fmt(V(g))} ${uw()}`]))}</div></div><div id="hours"></div>`;

  $('#s-trip').innerHTML = `<div class="text"><h2></h2><p class="lead"></p><ul class="trips"></ul></div><div id="cal"></div>`;

  drawDays(); drawCut(); drawFind();
  const P = A.persona;
  const T3 = P.top.length ? P.top : P.all.slice(0, 1);
  $('#s-type').innerHTML = `<div class="text"><h2>${P.name}</h2><p class="lead">${P.mean}</p><div class="acts"><button type="button" class="go" id="tcard">ทำเป็นการ์ด</button><button type="button" class="txt" id="tall">ดูครบทั้ง ${TYPES.length} สาย</button></div></div>
    ${T3.map((t, i) => `<div class="part"><b class="pc">${t.part ?? 100}%</b><b class="pn">${t.name}</b><span>${P.top.length ? 'เพราะ' + (/^\d/.test(t.why) ? ' ' : '') : 'ใกล้สุด '}${t.why}</span></div>`).join('')}`;
  $('#tall').onclick = kinds;
  $('#tcard').onclick = () => studio.open('ฉันคือสายไหน');

  const big = A.people[0], place = A.places[0], wild = A.wild;
  $('#s-end').innerHTML = `<div class="text"><div class="endh"><h2>${period()} ในหน้าเดียว</h2><button type="button" class="go" id="ecard">แต่งเป็นรูปไว้แชร์</button></div><dl class="sum">
    <div><dt>เดือนที่จ่ายเยอะสุด</dt><dd>${A.most.name} ${baht(A.most.sum)}</dd></div><div><dt>เดือนที่จ่ายน้อยสุด</dt><dd>${A.least.name} ${baht(A.least.sum)}</dd></div>
    <div><dt>เดือนที่ฟุ่มเฟือยสุด</dt><dd>${wild.name} ${wild.ratio.toFixed(1)} เท่าของปกติ</dd></div><div><dt>หมดกับอะไรมากสุด</dt><dd>${esc(top0.short)} ${baht(top0.sum)}</dd></div>
    <div><dt>จ่ายให้ที่ไหนมากสุด</dt><dd>${place ? `${esc(place.key)} ${baht(place.sum)}` : '-'}</dd></div><div><dt>โอนให้ใครมากสุด</dt><dd id="endwho">${big ? `${esc(person(big.key))} ${baht(big.sum)}` : '-'}</dd></div>
    <div><dt>สั่งเดลิเวอรี</dt><dd>${dl.n} ครั้ง ${baht(dl.sum)}</dd></div><div><dt>เฉลี่ยต่อวัน</dt><dd>${baht(A.avgDay)} บาท</dd></div></dl></div>`;
  $('#ecard').onclick = () => studio.open('สรุปปี');

  $('#nav').innerHTML = order.map((id, i) => i ? `<button type="button" data-i="${i}">${SCENES.find(s => s.id === id).nav}</button>` : '').join('');
  $('#nav').insertAdjacentHTML('afterbegin', '<i id="here" aria-hidden="true"></i>'); $$('#nav button').forEach(b => b.onclick = () => jump(+b.dataset.i)); mark(true);
  place_();
}

/** All the types, strongest first, with what each means and how close this year came to it. */
function kinds() {
  const d = $('#kinds'), P = A.persona, max = Math.max(...P.all.map(t => t.score), 1);
  d.innerHTML = `<div class="lh"><h3>สายใช้เงินทั้ง ${TYPES.length} แบบ</h3><button type="button" class="txt" data-close>ปิด</button></div><div class="lt"><p class="how">แต่ละสายมีเส้นที่เราตั้งไว้ ยิ่งแถบยาวเลยขีด แปลว่าปีนี้คุณเป็นสายนั้นชัด ไม่ได้เทียบกับคนอื่น</p><ul class="kinds">${P.all.map(t => { const r = P.top.indexOf(t); return `<li class="${r < 0 ? '' : 'on'}"><h4>${t.name}${r < 0 ? '' : ` <em>อันดับ ${r + 1} ของคุณ</em>`}</h4><p>${t.mean} ได้สายนี้เมื่อ${t.rule}</p><div class="meter"><i style="width:${Math.min(100, t.score / max * 100)}%"></i><u style="left:${100 / max}%"></u></div><p class="you">ของคุณ: ${t.why}</p></li>`; }).join('')}</ul></div>`;
  $('[data-close]', d).onclick = () => d.close(); d.showModal();
}

/* day of month, or days since payday */
const WEEK = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
function dayCols() { if (sel.week) { const c = WEEK.map((w, i) => ({ i, sum: 0, tx: [] })); for (const t of A.spend) { const k = (new Date(t.date + 'T00:00:00Z').getUTCDay() + 6) % 7; c[k].tx.push(t); c[k].sum += t.out; } return c; } const pay = A.salary; const n = 31, cols = Array.from({ length: n }, (_, i) => ({ i, sum: 0, tx: [] })); for (const t of A.spend) { const k = pay ? sincePay(A, t.date) : +t.date.slice(8) - 1; if (k == null || k >= n) continue; cols[k].tx.push(t); cols[k].sum += t.out; } return cols; }
function drawDays() {
  const c = A.dayCols = dayCols(), top = [...c].sort(cmp)[0], wk = sel.week, pay = !wk && A.salary, left = A.income - A.total, B = 0, step = mobile() && !wk ? 5 : 1, how = byN() ? 'จ่ายบ่อยสุด' : 'จ่ายหนักสุด';
  const head = wk ? `วัน${WEEK[top.i]}${how}` : pay && A.pace ? `เงินเดือนเข้า ${A.pace}\u00a0วัน หมดไปครึ่งนึง` : pay ? 'หลังเงินเดือนเข้า' : `วันที่ ${top.i + 1} ของเดือน ${how}`;
  $('#s-days').innerHTML = `<div class="split-head"><div><h2>${head}</h2><div class="row1">${unit()}<div class="seg" role="group" aria-label="แบ่งตาม"><button type="button" data-week="" aria-pressed="${!wk}">วันที่</button><button type="button" data-week="1" aria-pressed="${wk}">วันในสัปดาห์</button></div></div><p class="lead">${wk ? `วันนี้วันเดียวรวมทั้งปี ${fmt(V(top))} ${uw()} ส่วนวัน${WEEK[[...c].sort(cmp).at(-1).i]}น้อยสุด` : pay ? `ช่องซ้ายสุดคือวันที่เงินเดือนเข้า (ราววันที่ ${pay.day}) นับไปทีละวัน รวมทุกเดือนไว้ด้วยกัน` : 'รวมทุกเดือนไว้ด้วยกัน แต่ละช่องคือวันที่ 1 ถึง 31'}</p></div><div class="panel"><h3>เข้าเท่าไหร่ ออกเท่าไหร่</h3><ul class="rows"><li><span>เงินเข้า</span><b>${baht(A.income)}</b></li><li><span>ใช้ไป</span><b>${baht(A.total)}</b></li><li><span>${left >= 0 ? 'เหลือ' : 'ใช้เกินที่เข้ามา'}</span><b>${baht(Math.abs(left))}</b></li></ul>${A.repeats.length ? `<h3>จ่ายซ้ำทุกเดือน</h3>${list(A.repeats.slice(0, 3).map(r => [r.who, `${baht(r.price)} × ${r.n}`]))}` : ''}</div></div>${c.map((x, k) => k % step ? '' : `<span class="dayn" style="left:${(5 + 90 * (k + 0.5) / c.length).toFixed(3)}%">${wk ? (mobile() ? ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'][k] : WEEK[k]) : pay ? k : k + 1}</span>`).join('')}`;
  $$('[data-week]').forEach(b => b.onclick = () => { sel.week = !!b.dataset.week; drawDays(); S.go(LAY.days(), 0.7); posts(); $(`[data-week="${b.dataset.week}"]`).focus(); });
}
/* what if */
function cutSplit() { const l = [...cat(sel.cut).tx].sort((a, b) => Math.sin(a.id * 12.9) - Math.sin(b.id * 12.9)), want = cat(sel.cut).sum * sel.pct / 100, save = [], keep = []; let c = 0; for (const t of l) if (c + t.out / 2 < want) { save.push(t); c += t.out; } else keep.push(t); return { keep, save }; }
const price = store('prices') || {};
function drawCut() {
  const cs = A.cats.filter(c => CUTS.includes(c.key)).slice(0, 7), c = cat(sel.cut);
  $('#s-cut').innerHTML = `<div class="text"><h2>ถ้าลด${c.short}<span id="cpn"></span></h2><div class="seg cs" role="group" aria-label="ลดอะไร">${cs.map(x => `<button type="button" data-k="${x.key}" aria-pressed="${x.key === sel.cut}">${x.short}</button>`).join('')}</div>
    <div class="swap"><input id="cr" type="range" min="0" max="100" step="5" value="${sel.pct}" aria-label="ลดกี่เปอร์เซ็นต์"><span id="ps"></span><span id="pk"></span></div>
    <div class="two"><div><p>เก็บได้</p><div class="big" id="csave"></div><p class="eq">ได้<button type="button" id="cth" title="กดเพื่อเปลี่ยนของ"></button><b id="cn"></b> <span id="cu"></span> <span class="nw">ราคา<input id="cpr" type="number" min="1" inputmode="numeric" aria-label="ราคาต่อหน่วย">บาท</span> <span id="cday"></span></p></div><div><p>ยังจ่ายอยู่</p><div class="big" id="ckeep"></div><p id="cq"></p></div></div></div>`;
  const say = () => {
    const P = sel.pct, v = c.sum * P / 100, [n, u, p] = THINGS[sel.thing], each = price[n] || p, k = v / each, narrow = mobile() ? 35 : 15;
    $('#cpn').textContent = ` ${P}%`; $('#ckeep').textContent = baht(c.sum - v); $('#csave').textContent = baht(v); $('#cr').style.setProperty('--p', P + '%');
    $('#ps').textContent = P < narrow ? '' : `เก็บ ${P}%`; $('#pk').textContent = 100 - P < narrow ? '' : `จ่ายต่อ ${100 - P}%`;
    $('#cth').textContent = n; $('#cu').textContent = u; $('#cn').textContent = mask ? '•••' : k >= 10 ? num(Math.floor(k)) : Math.floor(k * 10) / 10; if (document.activeElement !== $('#cpr')) $('#cpr').value = each;
    $('#cday').textContent = !mask && /แก้ว|ชาม|มื้อ/.test(u) && k >= 1 ? `กินวันละ${u}ได้ ${k >= 60 ? `ราว ${num(Math.round(k / 30.4))} เดือน` : `${Math.floor(k)} วัน`}` : '';
    $('#cq').textContent = !P ? 'ลากแถบไปทางขวาเพื่อเริ่มเก็บ' : P <= 25 ? 'ลดนิดเดียว แทบไม่รู้สึก' : P <= 50 ? 'ยังได้ใช้อยู่ แค่เลือกมากขึ้น' : P < 100 ? 'เริ่มเอาจริงแล้ว' : 'เลิกขาดเลย เก็บได้ทั้งหมด';
  };
  let wait = 0; const go = (d) => { if (order[scene] === 'cut') S.go(LAY.cut(), d); };
  $('#cr').oninput = (e) => { sel.pct = +e.target.value; say(); if (!wait) wait = setTimeout(() => { wait = 0; go(0.25); }, 60); };
  $$('.cs button').forEach(b => b.onclick = () => { sel.cut = b.dataset.k; drawCut(); go(0.6); $(`.cs [data-k="${sel.cut}"]`).focus(); });
  $('#cth').onclick = () => { sel.thing = (sel.thing + 1) % THINGS.length; say(); go(0.3); }; $('#cpr').oninput = (e) => { const n = THINGS[sel.thing][0]; if (+e.target.value > 0) { price[n] = +e.target.value; store('prices', price); say(); go(0.3); } };
  say();
}

/* positions that depend on the window */
function place_() {
  if (!A) return; const max = V(A.hi);
  const M = monthRoom(), cw = M.w / 12; $$('.mhit').forEach((b, i) => { const h = M.h * V(A.months[i]) / max; Object.assign(b.style, { left: M.x + cw * i + 'px', width: cw + 'px', top: M.y + M.h - h - 34 + 'px', height: h + 62 + 'px' }); });
  $('#avg').style.top = M.y + M.h * (1 - (byN() ? A.spend.length : A.total) / A.live.length / max) + 'px';
  places = L.bubbles(S, A.cats, roomWhat());
  $('#tags').innerHTML = places.map(b => { const small = b.r < (mobile() ? 44 : 56); return b.r < (mobile() ? 12 : 28) ? '' : `<button type="button" class="tag ${small ? 's' : ''}" data-c="${b.g.key}" style="left:${b.x}px;top:${b.y}px"><span>${b.g.short}${small ? '' : `<b>${fmt(V(b.g))}</b>`}</span></button>`; }).join('');
  // Biggest first; a name that would sit on another one waits until its pile is pressed.
  if (mobile()) { const put = []; for (const t of $$('.tag').sort((a, b) => places.find(p => p.g.key === b.dataset.c).r - places.find(p => p.g.key === a.dataset.c).r)) { const r = t.firstElementChild.getBoundingClientRect(), hit = put.some(p => r.left < p.right + 3 && r.right > p.left - 3 && r.top < p.bottom + 3 && r.bottom > p.top - 3) || r.right > S.W || r.left < 0; if (hit) t.classList.add('mute'); else put.push(r); } }
  $$('.tag').forEach(t => t.onclick = () => pickCat(t.dataset.c));
  const H = hourRoom(), hw = H.w / 24, pk = [...A.hours].sort(cmp)[0];
  $('#hours').innerHTML = Array.from({ length: 24 }, (_, h) => mobile() && h !== pk.h && (h % 3 || Math.abs(h - pk.h) < 2) ? '' : `<span class="hr ${h === pk.h ? 'k' : ''}" style="left:${H.x + hw * (h + 0.5)}px;top:${H.y + H.h + 8}px">${h}</span>`).join('') + `<span id="peak" style="left:${Math.min(H.x + hw * pk.h, S.W - 150)}px;top:${H.y - 32}px">${fmt(V(pk))} ${uw()}</span>`;
  const put = (els, bs, up = labelH) => els.forEach((e, k) => bs[k] && Object.assign(e.style, { left: bs[k].x + 'px', width: bs[k].w + 'px', top: bs[k].y - up + 'px', height: up + 'px' }));
  if (A.byAcct?.length) put($$('.pile'), acctRooms()); put($$('.half'), duelRooms(), halfH());
  const tr = typeRooms(); $$('.part').forEach((e, k) => Object.assign(e.style, { left: tr[k].x + 'px', top: tr[k].y - partH() + 'px', width: tr[k].w + 'px', height: partH() + 'px' }));
  drawPeople(); drawTrips(); pickMonth(sel.month, true); pickCat(sel.cat, true);
}
/* rooms: the free area each scene gives its blocks */
const labelH = 118, partH = () => mobile() ? 96 : 128, halfH = () => mobile() ? 76 : 118;
const lower = (r, by) => L.box(r.x, r.y + by, r.w, Math.max(40, r.h - by));
const monthRoom = () => { const r = below('#s-months .split-head > div:first-child', mobile() ? 44 : 60, 40); return mobile() ? L.box(r.x, r.y, r.w, Math.max(60, S.H - NAV - 196 - 40 - r.y)) : r; };
const hourRoom = () => mobile() ? below('#s-when .split-head', 40, 34) : below('#s-when .split-head > div:first-child', 60, 34);
const dayRoom = () => mobile() ? below('#s-days .split-head', 26, 34) : below('#s-days .split-head > div:first-child', 30, 34);
const roomWhat = () => { if (mobile()) { const r = below('#s-what h2', 14); return L.box(r.x, r.y, r.w, S.H - NAV - 168 - r.y); } const x = S.W * 0.38; return L.box(x, 70, S.W - edge() - x, S.H - NAV - 84); };
const same = () => 1;
const acctRooms = () => L.sides(S, A.byAcct, lower(below('#s-accts .text', 20), labelH), same, 40);
const duelRooms = () => L.sides(S, [cat('shop'), cat('deliver')], lower(below('#s-duel .text', 20), halfH()), same, 40);
const typeOf = { give: t => t.cat === 'people' || t.cat === 'give', cart: t => t.cat === 'shop', door: t => t.cat === 'deliver', eat: t => t.cat === 'food', fly: t => t.cat === 'travel', card: t => t.cat === 'card', home: t => t.cat === 'home' || t.cat === 'bill' || t.cat === 'loan', night: t => t.time && (t.time < '04' || t.time >= '22'), small: t => t.out <= 100, play: t => t.cat === 'fun' || t.cat === 'sub' };
/** Each type is shown with the very payments that earned it. */
function typeRooms() { const l = A.persona.top.length ? A.persona.top : A.persona.all.slice(0, 1), used = new Set(), g = l.map(t => { const tx = A.spend.filter(x => !used.has(x.id) && typeOf[t.id]?.(x)); tx.forEach(x => used.add(x.id)); return { tx, sum: tx.reduce((s, x) => s + x.out, 0), n: tx.length, part: t.part ?? 100 }; }); return L.sides(S, g, lower(below('#s-type .text', 24), partH()), (x) => x.part, 28); }
const cutRoom = () => below('#s-cut .text', 18);
/** Glasses seen from above, one per portion saved, always the same size: more money, more table covered. */
function drawCups(T) {
  const c = $('#cups'), d = Math.min(devicePixelRatio, 2); c.hidden = !T; if (!T) return; const W = Math.ceil(T.w * 0.64), rows = Math.max(1, Math.floor(T.h / T.cell + 0.01)), s = T.cell, n = Math.ceil(T.n);
  Object.assign(c.style, { left: T.x + 'px', top: T.y + 'px', width: W + 'px', height: T.h + 'px' }); c.width = W * d; c.height = T.h * d; const g = c.getContext('2d'); g.scale(d, d);
  for (let i = 0; i < n; i++) { const x = (Math.floor(i / rows) + 0.5) * s, y = T.h - (i % rows + 0.5) * s, r = s * 0.44 * Math.min(1, Math.sqrt(T.n - i)); g.fillStyle = skin.ink; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (s < 6) continue; g.fillStyle = '#c08a57'; g.beginPath(); g.arc(x, y, r * 0.78, 0, 7); g.fill(); g.fillStyle = skin.ink; g.beginPath(); g.arc(x + r * 0.28, y - r * 0.22, r * 0.17, 0, 7); g.fill(); }
}
function cutLayout() {
  const R = cutRoom(), c = cat(sel.cut), P = sel.pct / 100, [n, , p] = THINGS[sel.thing], each = price[n] || p, k = c.sum / each, q = k > R.w * R.h / 64 ? 10 : 1, cell = Math.min(R.h, Math.sqrt(R.w * 0.62 * R.h / Math.max(0.2, k / q))), rows = Math.max(1, Math.floor(R.h / cell + 0.01));
  // Whole rows only, so the glasses reach the split line together with the slider.
  const fit = Math.min(R.h / rows, R.w * 0.62 / Math.ceil(k / q / rows)), kept = cutSplit(); drawCups(P && !mask ? { ...R, cell: fit, n: k * P / q } : null);
  const right = L.box(R.x + R.w * 0.66, R.y, R.w * 0.34, R.h), lay = L.heaps(S, [{ tx: kept.keep, all: kept.keep.length + kept.save.length }], [right], idx), gone = new Set(kept.save.map(idx));
  return (i) => gone.has(i) ? [R.x + R.w * 0.3 * P - S.W / 2, S.H / 2 - R.y - R.h * 0.6, 0, 0, 0, 0, 0] : lay(i);
}

function pickMonth(i, quiet) {
  sel.month = i; const m = A.months[i], was = A.months[i - 1];
  $$('.mhit').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === i));
  const d = m.sum / A.avgMonth - 1, tag = mood(m);
  const more = mobile() ? '' : ` และจ่ายกับของที่เลือกไม่จ่ายก็ได้ ${baht(m.wants)} บาท${was?.n ? ` เทียบ${was.name}${m.sum >= was.sum ? 'เพิ่ม' : 'ลด'} ${baht(Math.abs(m.sum - was.sum))}` : ''}`;
  $('#mp').innerHTML = m.n ? `<h3>${m.name} ${tag === 'ปกติ' ? '' : tag}</h3><p>${Math.abs(d) < 0.05 ? 'พอ ๆ กับค่าเฉลี่ย' : `${d > 0 ? 'มากกว่า' : 'น้อยกว่า'}ค่าเฉลี่ย ${Math.round(Math.abs(d) * 100)}%`}${more}</p>${(l => bars(l.slice(0, mobile() ? 3 : 5).map(c => [CATS[c.key].name, V(c)]), V(l[0])))([...m.cats].sort(cmp))}` : `<h3>${m.name}</h3><p>ไม่มีรายการในไฟล์ที่ใส่มา</p>`;
  if (!quiet && order[scene] === 'months') { S.focus(j => notes[j].t.date.slice(5, 7) === String(i + 1).padStart(2, '0')); }
}
function pickCat(k, quiet) {
  sel.cat = k; const c = cat(k);
  $$('.tag').forEach(b => b.setAttribute('aria-pressed', !quiet && b.dataset.c === k));
  $('#wp').innerHTML = `<h3>${c.name}</h3><p>${baht(c.sum)} บาท จาก ${c.n} ครั้ง</p>${c.who.length ? (l => bars(l.slice(0, mobile() ? 8 : 6).map(w => [k === 'people' ? person(w.key) : w.key, V(w), byN() || w.n > 1 ? `(${other(w)})` : '']), V(l[0])))([...c.who].sort(cmp)) : ''}`;
  if (!quiet && order[scene] === 'what') S.focus(j => notes[j].t.cat === k);
}
function peopleRows() { return [...A.people].sort(cmp).slice(0, mobile() ? (S.H < 720 ? 5 : 7) : S.H < 760 ? 5 : 7).map(p => ({ ...p, val: V(p) })); }
function drawPeople(move) {
  const rows = peopleRows(); if (!rows.length) { $('#ph').textContent = 'ปีนี้ไม่ได้โอนให้ใครเลย'; return; }
  const short = (n) => hide ? person(n) + ' ' : person(n).replace(/^(นาย|นางสาว|นาง|น\.ส\.|MR\.)\s*/, '').split(' ')[0];
  $('#ph').innerHTML = !byN() ? `${esc(short(rows[0].key))}<span class="nw">รับไปมากสุด</span> <span class="nw">${baht(rows[0].sum)}</span>` : `โอนให้${esc(short(rows[0].key))}<span class="nw">บ่อยสุด</span> <span class="nw">${rows[0].n} ครั้ง</span>`;
  const B = L.peopleBox(S, rows.length, below('#s-people .text')); // after the headline, which may wrap
  $('#prows').innerHTML = rows.map((p, r) => { const top = B.y(r), x = B.x0 + Math.max(B.bar * 1.7, B.w * p.val / rows[0].val); return `<button type="button" class="prow" data-p="${esc(p.key)}" title="ตั้งชื่อเล่น" style="top:${top}px"><span>${esc(person(p.key))}</span></button><div class="pval" style="top:${top}px;left:${Math.min(x + 14, S.W - (mobile() ? 84 : 150))}px">${!byN() ? baht(p.sum) : p.n + ' ครั้ง'}${mobile() ? '' : ` <small>${!byN() ? p.n + ' ครั้ง' : baht(p.sum)}</small>`}</div>`; }).join('');
  $$('.prow').forEach(b => b.onclick = () => rename(b.dataset.p));
  if (move) S.go(L.people(S, rows, idx, B), 0.7);
}
/** A number turns over like a counter: each digit slides to its place and stops, the last one last. */
function roll(el, text, d = 0.55) {
  if (!el) return; el.textContent = text; if (calm || !/\d/.test(text)) return; clearTimeout(el._r);
  el.setAttribute('aria-label', text); let k = 0; el.innerHTML = [...text].map(c => /\d/.test(c) ? `<span class="dg" aria-hidden="true"><i data-d="${c}" data-k="${k++}">${'0123456789'.split('').join('<br>')}</i></span>` : `<span aria-hidden="true">${c}</span>`).join('');
  $$('i', el).forEach(i => { const n = +i.dataset.d, a = (n + 10 - 4 - +i.dataset.k % 3) % 10; gsap.fromTo(i, { yPercent: -a * 10 }, { yPercent: -n * 10, duration: d * (0.7 + 0.3 * i.dataset.k / Math.max(1, k - 1)), ease: 'power4.inOut' }); });
  el._r = setTimeout(() => { el.textContent = text; el.removeAttribute('aria-label'); }, d * 1000 + 60);
}
const count = (el, d) => $$('[data-n]', el).forEach(n => roll(n, fmt(+n.dataset.n), d));
/** Switch every scene between baht and times, and stay where we are. */
function setBy(v) {
  if (v === S.by) return; S.by = v; store('by', v); const id = order[scene]; S.focus(null); sel.cat = [...A.cats].sort(cmp)[0].key; sel.month = [...A.live].sort(cmp)[0].i; render(); $(`#s-${id} [data-by="${v}"]`)?.focus({ preventScroll: true }); S.go(LAY[id](), 0.6); posts();
  if (calm) return; const el = $('#s-' + id), late = $$('.mhit .v, #avg, .tag span, .pval, #peak', el);
  if (late.length) gsap.fromTo(late, { opacity: 0 }, { opacity: 1, duration: 0.15, delay: 0.45, overwrite: true });
  count(el, 0.45);
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-by]'); if (b) setBy(b.dataset.by); });

/* look someone or something up */
const flat = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
// "ช้อปปี้" should find Shopee: names people type in Thai lead to the brand on the statement.
const SAY = [[/ช[้]?[อ๊]+ป+ี้|ชอปปี้|ช็อปปี้/, 'shopee'], [/ลาซาด/, 'lazada'], [/เซเว่?น/, '7-eleven'], [/ไลน์แมน/, 'lineman'], [/แกร็?บ/, 'grab'], [/เน็?ตฟลิ/, 'netflix'], [/สปอติ|สปอร์ตติ/, 'spotify'], [/ติ[๊ก]+ต[๊อ]+[กค]/, 'tiktok'], [/อโกด้า|อะโกด้า/, 'agoda'], [/บีทีเอส|รถไฟฟ้า/, 'bts'], [/อเมซอน/, 'amazon'], [/สตาร์?บั/, 'starbucks'], [/แม็?ค(?!โคร)/, 'mcdonald'], [/ยูทู/, 'youtube']];
const hits = () => { const typed = flat(sel.q), en = SAY.find(([r]) => r.test(typed))?.[1], has = (t, q) => t.includes(q); if (!typed) return []; const text = (t) => flat(nameOf(t) + ' ' + (CATS[t.cat]?.name || '') + (hide ? '' : ' ' + t.desc)); return A.spend.filter(t => { const x = text(t); return has(x, typed) || (en && has(x, en)); }); };
function drawFind() {
  const first = (n) => hide ? person(n) : person(n).replace(/^(นาย|นางสาว|นาง|น\.ส\.|MR\.)\s*/, '').split(' ')[0], fun = A.places.filter(p => !FIXED.includes(p.tx[0].cat)), tips = [...new Set([fun[0]?.key, A.people[0] && first(A.people[0].key), A.places.find(p => /eleven|เซเว่น/i.test(p.key))?.key, 'กาแฟ', fun[1]?.key].filter(Boolean))].slice(0, 5);
  $('#s-find').innerHTML = `<div class="text"><h2><label for="fq">เคยจ่ายให้</label><input id="fq" type="search" autocomplete="off" maxlength="40" placeholder="ชื่อร้าน ชื่อคน" value="${esc(sel.q)}"></h2><div class="tips">${tips.map(t => `<button type="button">${esc(t)}</button>`).join('')}</div><div id="fr" aria-live="polite"></div></div>`;
  let wait = 0; $('#fq').oninput = (e) => { sel.q = e.target.value; clearTimeout(wait); wait = setTimeout(answer, 220); };
  $$('.tips button').forEach(b => b.onclick = () => { $('#fq').value = sel.q = b.textContent; answer(); }); answer(true);
}
function answer(quiet) {
  const l = hits(), sum = l.reduce((s, t) => s + t.out, 0), by = A.months.map(m => m.list.filter(t => l.includes(t)).reduce((s, t) => s + t.out, 0)), max = Math.max(...by, 1), days = l.map(t => t.date).sort();
  $('#fr').innerHTML = !flat(sel.q) ? '<p class="lead">พิมพ์ชื่อใครหรือร้านไหนก็ได้ แล้วทุกครั้งที่เคยจ่ายจะแยกออกมาให้เห็น</p>' : !l.length ? '<p class="lead">ปีนี้ยังไม่เคยจ่าย ลองพิมพ์สั้นลง หรือพิมพ์เป็นภาษาอังกฤษ</p>' : `<div class="big">${baht(sum)} <small>บาท</small></div><p class="lead">${l.length} ครั้ง ครั้งละประมาณ ${baht(sum / l.length)} บาท ${days.length > 1 ? `ครั้งแรก ${thDate(days[0])} ล่าสุด ${thDate(days.at(-1))}` : `เมื่อ ${thDate(days[0])}`}</p><div class="mini" aria-hidden="true">${by.map((v, i) => `<span><i style="height:${v ? Math.max(4, v / max * 100) : 0}%"></i>${MSHORT[i]}</span>`).join('')}</div>`;
  if (!quiet && order[scene] === 'find') S.go(LAY.find(), 0.6);
}
function rename(k) {
  const d = $('#pass'); d.setAttribute('aria-label', 'ตั้งชื่อเล่น');
  d.innerHTML = `<form method="dialog"><h3>เรียก ${esc(k)} ว่าอะไร</h3><label>ชื่อนี้จะไปอยู่บนการ์ดด้วย เว้นว่างเพื่อใช้ชื่อเดิม<br><input maxlength="24" value="${esc(nick.get(k) || '')}" style="width:100%"></label><button>ตกลง</button></form>`;
  $('form', d).onsubmit = () => { const v = $('input', d).value.trim(); if (v) nick.set(k, v); else nick.delete(k); names(); keep(); }; d.onclose = null; d.showModal();
}
const names = () => { drawPeople(); pickCat(sel.cat, true); const b = A.people[0]; if (b) $('#endwho').textContent = `${person(b.key)} ${baht(b.sum)}`; };
function drawTrips() {
  const runs = A.trips.runs.filter(r => r.level > 0), yes = (r) => trip[r.from] ?? r.level === 2, went = runs.filter(yes), tv = cat('travel');
  const ms = [...new Set(went.flatMap(r => [+r.from.slice(5, 7) - 1, +r.to.slice(5, 7) - 1]))];
  $('#s-trip h2').innerHTML = ms.length ? `<span>น่าจะไม่อยู่ไทย</span> ${ms.map(i => MSHORT[i]).join(' ')}` : 'ยังไม่เจอช่วงที่น่าจะไปนอก';
  $('#s-trip .lead').textContent = mobile() ? 'เดาจากวันที่เงินเงียบกับค่าเที่ยวที่จ่ายใกล้กัน เดาผิดกดแก้ได้' : 'Statement ไม่ได้บอกประเทศ ช่วงพวกนี้เดาจากวันที่เงินเงียบกับค่าเที่ยวที่จ่ายใกล้กัน เดาผิดกดแก้ได้';
  $('#s-trip .trips').innerHTML = runs.map(r => { const s = [...new Set(r.signs.map(t => t.who))]; return `<li><div><b>${thDate(r.from)} ถึง ${thDate(r.to)}</b><br>${r.soft ? 'ไม่ได้จ่ายหน้าร้านในไทย' : 'เงียบ'} ${r.len} วัน${s.length ? ` จ่าย ${esc(s.join(', '))} ใกล้กัน` : ' ไม่เจอค่าเที่ยว'}</div><div class="seg" role="group" aria-label="${thDate(r.from)}"><button type="button" data-r="${r.from}" data-v="1" aria-pressed="${yes(r)}">ไป</button><button type="button" data-r="${r.from}" data-v="" aria-pressed="${!yes(r)}">ไม่ได้ไป</button></div></li>`; }).join('');
  $$('.trips button').forEach(b => b.onclick = () => { trip[b.dataset.r] = !!b.dataset.v; const k = `.trips [data-r="${b.dataset.r}"][data-v="${b.dataset.v}"]`; drawTrips(); $(k).focus(); });
  const B = calRoom(), g = [];
  const len = (m) => new Date(A.year, m + 1, 0).getDate();
  for (let m = 0; m < 12; m++) { g.push(`<span class="cal" style="right:${S.W - B.x0 + 8}px;top:${B.y0 + B.ch * (m + 0.5) - 8}px">${MSHORT[m]}</span>`); g.push(`<div class="cell" style="left:${B.x0}px;top:${B.y0 + B.ch * m + 2}px;width:${B.cw * len(m)}px;height:${B.ch - 4}px"></div>`); }
  for (const r of runs) for (let m = +r.from.slice(5, 7) - 1; m <= +r.to.slice(5, 7) - 1; m++) {
    const a = m === +r.from.slice(5, 7) - 1 ? +r.from.slice(8) : 1, b = m === +r.to.slice(5, 7) - 1 ? +r.to.slice(8) : len(m);
    g.push(`<div class="run ${yes(r) ? '' : 'no'}" style="left:${B.x0 + B.cw * (a - 1)}px;top:${B.y0 + B.ch * m + 2}px;width:${B.cw * (b - a + 1)}px;height:${B.ch - 4}px">${m === +r.from.slice(5, 7) - 1 && yes(r) && b - a > 2 ? '<b>ไม่อยู่</b>' : ''}</div>`);
  }
  $('#cal').innerHTML = g.filter(x => x.startsWith('<span')).join(''); $('#ucal').innerHTML = g.filter(x => x.startsWith('<div')).join('');
}

const calRoom = () => L.calBox(S, mobile() ? below('#s-trip .text', 14) : L.box(S.W * 0.4, 78, S.W - edge() - S.W * 0.4, S.H - NAV - 96));

/* ---------- scenes ---------- */
const LAY = {
  start: () => null,
  total: () => L.heaps(S, [{ tx: A.spend }], [(r => L.box(-S.W * 0.08, r.y, S.W * 1.16, S.H - NAV - r.y))(below('#s-total .text', 34))], idx),
  accts: () => L.heaps(S, A.byAcct, acctRooms(), idx),
  guess: guessLayout,
  months: () => L.columns(S, A.months.map(m => ({ ...m, tx: m.list })), idx, monthRoom()),
  what: () => L.clusters(S, places, idx),
  duel: () => L.heaps(S, [cat('shop'), cat('deliver')], duelRooms(), idx),
  people: () => { const l = peopleRows(); return l.length ? L.people(S, l, idx, L.peopleBox(S, l.length, below('#s-people .text'))) : L.hidden(S); },
  when: () => L.columns(S, A.hours.map(h => ({ ...h, tx: A.spend.filter(t => t.time && +t.time.slice(0, 2) === h.h) })), idx, hourRoom()),
  days: () => L.columns(S, A.dayCols, idx, dayRoom()),
  trip: () => L.calendar(S, A.spend, idx, calRoom()),
  cut: cutLayout,
  type: () => { const r = typeRooms(); return L.heaps(S, r.map(x => ({ tx: x.g.tx })), r, idx); },
  find: () => { const l = hits(), q = flat(sel.q); return L.heaps(S, [{ tx: q ? l : A.spend, all: q ? Math.max(120, l.length) : 0 }], [beside('#s-find .text', 0.02)], idx); },
  end: () => mobile() && S.H - NAV - $('#s-end .text').getBoundingClientRect().bottom < 130 ? L.hidden(S) : L.word(S, A.spend.map(idx), mask ? 'ความลับ' : mobile() ? baht(A.total).replace(/,/g, ' ') : baht(A.total), face.head, (r => L.box(r.x, r.y, r.w, S.H - NAV - 24 - r.y))(below('#s-end .text', 24))),
};
function paintBg() { root.dataset.dark = lum(skin.bg) < 0.2 ? '1' : ''; vars({ bg: skin.bg, ink: skin.ink }); S.bg.setStyle(skin.bg, ''); }
const vars = (o) => { for (const [k, v] of Object.entries(o)) root.style.setProperty('--' + k, v); };
async function dress() {
  skin = tone(); face = FONTS[look.font]; store('look', look); vars({ head: face.head, body: face.body, hot: skin.hot, onhot: onto(skin.hot) });
  paintBg(); drawLook(); await loadFont(face); S.dress(face.head, skin.notes);
  if (A) { place_(); mark(true); posts(); if (scene > 0) S.go(LAY[order[scene]](), order[scene] === 'end' ? 0.6 : 0.01); } rain();
}
function enter(i, instant) {
  if (i === scene || (!A && i)) return; scene = i; const id = order[i], el = $('#s-' + id); root.dataset.scene = id;
  $$('.slide').forEach(s => { s.classList.toggle('on', s === el); s.inert = s !== el; });
  $$('#nav button').forEach(b => +b.dataset.i === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  const cur = $('#nav [aria-current]'); if (cur && mobile()) $('#nav').scrollTo({ left: cur.offsetLeft - innerWidth / 2 + cur.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' });
  $('#tip').classList.remove('on'); mark(instant); ghost(); posts(); $('#tunit').hidden = !$('.unit', el); if (!i) rain(); if (id !== 'cut') drawCups(null);
  S.focus(id === 'trip' ? j => notes[j].t.cat === 'travel' : null); 
  S.go(LAY[id](), instant ? 0.01 : 0.85);
  gsap.set('#ucal', { autoAlpha: id === 'trip' ? 1 : 0 });
  if (calm) return;
  // The headline is uncovered from its baseline while the blocks travel, and is still before they stop.
  gsap.fromTo($$('h1 span, h2', el), { clipPath: 'inset(0 0 100% 0)', yPercent: 40 }, { clipPath: 'inset(-20% -10% -20% -10%)', yPercent: 0, duration: 0.45, ease: 'power4.out', stagger: 0.07, overwrite: true, clearProps: 'clipPath,transform' });
  count(el, 0.6);
  // Labels appear once the blocks they name have stopped.
  const late = $$('.mhit .v, #avg, .tag span, .pval, #peak, .part, .pile .sub, .half .sub', el);
  if (late.length) gsap.fromTo(late, { opacity: 0 }, { opacity: 1, duration: 0.15, delay: 0.7, overwrite: true });
  if (id === 'trip') gsap.fromTo('.run', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.5, delay: 0.7, ease: 'power4.inOut' });
}
/** A pale bar behind each column on a phone, where a few big payments would otherwise float apart. */
function posts() {
  const id = order[scene], e = $('#ubar'); if (!mobile() || !['when', 'days'].includes(id)) { e.innerHTML = ''; return; }
  const c = id === 'when' ? A.hours : A.dayCols, R = id === 'when' ? hourRoom() : dayRoom(), w = R.w / c.length, max = Math.max(...c.map(x => V(id === 'when' ? x : { ...x, n: x.tx.length }))) || 1;
  e.innerHTML = c.map((x, k) => { const h = R.h * V(id === 'when' ? x : { ...x, n: x.tx.length }) / max; return h < 2 ? '' : `<i style="left:${R.x + w * k + w * 0.12}px;top:${R.y + R.h - h}px;width:${w * 0.76}px;height:${h}px"></i>`; }).join('');
  if (!calm) gsap.fromTo($$('i', e), { opacity: 0 }, { opacity: 1, duration: 0.2, delay: 0.6 });
}
/** The marker under the tabs slides to where you are. */
function mark(now) { const c = $(`#nav [data-i="${scene}"]`), h = $('#here'); if (!h) return; if (!c) { h.style.opacity = 0; return; } c.setAttribute('aria-current', 'true'); if (now) h.style.transition = 'none'; h.style.opacity = 1; h.style.width = c.offsetWidth + 'px'; h.style.transform = `translateX(${c.offsetLeft}px)`; if (now) requestAnimationFrame(() => { h.style.transition = ''; }); }
const span = () => ($('#track').offsetHeight - innerHeight) / Math.max(1, order.length - 1);
// Straight to the page asked for, without flicking through the ones in between.
const jump = (i) => { clearTimeout(rz); rz = 1; scrollTo(0, i * span()); enter(i); requestAnimationFrame(() => requestAnimationFrame(() => { rz = 0; })); };
addEventListener('scroll', () => { if (A && !rz) enter(Math.max(0, Math.min(order.length - 1, Math.round(scrollY / span())))); }, { passive: true });
addEventListener('keydown', (e) => { if (!A || $('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); jump(Math.max(0, Math.min(order.length - 1, scene + d))); } });
new ResizeObserver(() => rain()).observe($('.ways'));
let wide = innerWidth, phone = mobile();
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { seen(); S.resize(); rain(); if (!A) { rz = 0; return; } const turned = innerWidth !== wide, swap = mobile() !== phone; wide = innerWidth; phone = mobile(); if (swap) render(); drawDays(); place_(); posts(); mark(true); if (turned || !mobile()) scrollTo(0, scene * span()); requestAnimationFrame(() => { rz = 0; }); S.go(LAY[order[scene]](), 0.5); }, 120); });

/* hover a note */
const tip = $('#tip');
const point = (e) => {
  S.mouse.x = e.clientX - S.W / 2; S.mouse.y = S.H / 2 - e.clientY;
  if (!A || scene < 1 || $('dialog[open]')) return tip.classList.remove('on');
  const i = S.pick(e.clientX, e.clientY); if (i < 0) return tip.classList.remove('on');
  const t = notes[i].t; tip.innerHTML = `<b>${mask ? '•••' : t.out.toLocaleString('en-US')} บาท</b>${esc(nameOf(t))}<br>${thDate(t.date)}${t.time ? ' ' + t.time : ''} ${esc(CATS[t.cat]?.short || ASIDE[t.cat])}${on.size > 1 ? '<br>' + esc(accounts.find(a => a.id === t.acct)?.label) : ''}`;
  tip.classList.add('on'); const r = tip.getBoundingClientRect();
  tip.style.transform = `translate(${Math.min(e.clientX + 18, S.W - r.width - 8)}px, ${e.clientY > S.H - r.height - 40 ? e.clientY - r.height - 14 : e.clientY + 20}px)`;
};
addEventListener('pointermove', point); addEventListener('pointerdown', point);
document.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch') return; S.mouse.x = 1e6; tip.classList.remove('on'); });

/* tools */
const studio = makeStudio({ el: $('#studio'), ctx: () => ({ A, tone: look.tone === 'mine' ? 'mine' : look.tone, mine: look.mine, face: look.font, person: (k) => person(k), period: period(), persona: A.persona, crown, guess: quiz?.done ? { hit: quiz.got.filter(Boolean).length, n: quiz.list.length, text: quizText() } : null, sceneList: () => sceneList().filter(s => SCENES[s.i].ok()), setScenes: (l) => { if (l) { const rest = sceneList().filter(s => !l.some(x => x.id === s.id)); store('scenes', [...l, ...rest].map(({ id, on }) => ({ id, on }))); } else store('scenes', null); refresh(); } }) });
/* appearance panel */
const lookEl = $('#looks');
function drawLook() {
  const strip = (t) => `<span class="strip">${[t.bg, t.ink, ...t.pal.slice(0, 6)].map(c => `<i style="background:${c}"></i>`).join('')}</span>`, had = document.activeElement?.dataset;
  const at = had?.tone ? `[data-tone="${had.tone}"]` : had?.font ? `[data-font="${had.font}"]` : null;
  lookEl.innerHTML = `<div class="lt0"><h3>โทนสี</h3><button type="button" class="txt" id="dice">สุ่มให้หน่อย</button></div><div class="tones">${Object.entries(TONES).map(([k, t]) => `<button type="button" data-tone="${k}" aria-pressed="${look.tone === k}">${strip(t)}${t.name}</button>`).join('')}<label class="own" data-on="${look.tone === 'mine'}">${strip(fromColour(look.mine))}<span>เลือกสีเอง</span><input type="color" value="${look.mine}" aria-label="เลือกสีเอง"></label></div><h3>ฟอนต์</h3><div class="faces">${Object.entries(FONTS).map(([k, f]) => `<button type="button" data-font="${k}" aria-pressed="${look.font === k}"><b style="font-family:${f.head}">เงินไปไหน 12</b>${f.name}</button>`).join('')}</div>`;
  $$('[data-tone]', lookEl).forEach(b => b.onclick = () => { look.tone = b.dataset.tone; dress(); }); $$('[data-font]', lookEl).forEach(b => b.onclick = () => { look.font = b.dataset.font; dress(); });
  const c = $('input', lookEl); c.onclick = () => { if (look.tone !== 'mine') { look.tone = 'mine'; skin = tone(); paintBg(); } }; c.oninput = () => { look.mine = c.value; look.tone = 'mine'; skin = tone(); paintBg(); }; c.onchange = () => { look.mine = c.value; look.tone = 'mine'; dress(); };
  $('#dice').onclick = () => { const r = (o, no) => { const l = Object.keys(o).filter(k => k !== no); return l[Math.random() * l.length | 0]; }; look.tone = r(TONES, look.tone); look.font = r(FONTS, look.font); dress(); }; if (at) $(at, lookEl)?.focus({ preventScroll: true }); else if (had && document.activeElement === document.body && lookEl.matches(':popover-open')) $('#dice').focus();
}

/* play by itself, one scene after another */
let auto = 0; const SKIP = ['guess', 'find'];
function stop() { clearTimeout(auto); auto = 0; root.classList.remove('playing'); $('#play').textContent = 'เล่น'; $('#play').setAttribute('aria-pressed', false); }
function play() {
  if (auto) return stop(); if (scene === order.length - 1) jump(1); root.classList.add('playing'); $('#play').textContent = 'หยุด'; $('#play').setAttribute('aria-pressed', true);
  const next = () => { let i = scene + 1; while (SKIP.includes(order[i])) i++; if (i >= order.length) return stop(); jump(i); auto = setTimeout(next, 5600); }; auto = setTimeout(next, scene < 1 ? 50 : 4200);
}
$('#play').onclick = play; for (const e of ['wheel', 'touchmove']) addEventListener(e, () => auto && stop(), { passive: true }); addEventListener('pointerdown', (e) => auto && !e.target.closest('#play, #looks, #look') && stop()); addEventListener('keydown', (e) => auto && !['Tab', 'Enter', ' '].includes(e.key) && stop());

const menu = $('#menu'), shut = () => menu.hidePopover?.();
$('#hide').onclick = (e) => { hide = !hide; e.target.setAttribute('aria-pressed', hide); names(); };
$('#mask').onclick = (e) => { mask = !mask; e.target.setAttribute('aria-pressed', mask); refresh(); };
$('#play2').onclick = () => { shut(); play(); };
$('#keep').onclick = () => { if (keeping()) { store('keep', null); drawKeep(); return; } if (demoOn) { $('#keep').textContent = 'นี่คือข้อมูลสมมติ ไม่ต้องจำ'; return; } if (!keep(true)) $('#keep').textContent = 'เครื่องนี้ไม่มีที่ว่างพอให้จำ'; };
$('#kept').onclick = () => { const k = store('keep'); if (!k) return; demoOn = false; build(k.tx, k.owner, k.accounts); for (const [a, b] of k.nick) nick.set(a, b); crown = k.crown; render(); jump(1); };
$('#label').onclick = () => {
  shut(); const d = $('#pass'); d.setAttribute('aria-label', 'ตั้งชื่อบัญชี');
  d.innerHTML = `<form method="dialog"><h3>เรียกแต่ละบัญชีว่าอะไร</h3>${accounts.map((a, i) => `<label>${esc(bankName(a.bank))}${a.no ? ' ' + esc(a.no) : ''}<br><input data-i="${i}" maxlength="18" value="${esc(a.name || '')}" placeholder="เช่น เงินเดือน ไว้ใช้ เงินเก็บ" style="width:100%"></label>`).join('')}<button>ตกลง</button></form>`;
  $('form', d).onsubmit = () => { $$('input', d).forEach(x => { accounts[+x.dataset.i].name = x.value.trim() || undefined; }); label(); render(); keep(); }; d.onclose = null; d.showModal();
};
$('#make').onclick = () => studio.open(); $('#make2').onclick = () => { shut(); studio.open(); }; $('#look2').onclick = () => { shut(); lookEl.showPopover(); }; $('#pickscenes').onclick = () => { shut(); studio.open(null, 'scenes'); };
$('#again').onclick = () => { shut(); scrollTo(0, 0); }; $('#more').onclick = () => { shut(); adding = true; $('#drop input').click(); };
$('#back').onclick = () => jump(1);
let adding = false;

/* sort out the ones no rule knew */
$('#sort').onclick = () => {
  shut(); const d = $('#sorter'), l = group(A.list.filter(t => t.out && t.cat === 'other' && t.who !== 'รายการผ่าน INTERNET'), t => t.who), n = l.length; let i = 0, done = 0;
  const draw = () => {
    const g = l[i]; if (!g) { d.innerHTML = `<div class="srt"><h3>${n ? `จัดแล้ว ${done} จาก ${n} ร้าน` : 'ไม่มีร้านที่ไม่รู้จัก'}</h3><p>${n ? 'เว็บจำไว้ในเครื่องนี้ ครั้งหน้าเจอร้านเดิมจะเข้าหมวดให้เอง' : 'ทุกรายการมีหมวดแล้ว'}</p><button type="button" class="go">เสร็จ</button></div>`; $('button', d).onclick = () => d.close(); $('button', d).focus(); return; }
    d.innerHTML = `<div class="srt"><p>ร้านที่ ${i + 1} จาก ${n}</p><h3>${esc(g.key)}</h3><p>${baht(g.sum)} บาท ${g.n} ครั้ง ล่าสุด ${thDate(g.tx.at(-1).date)}${g.tx.at(-1).time ? ' ' + g.tx.at(-1).time : ''}</p><p>จ่ายค่าอะไร</p><div class="bs">${Object.entries(CATS).filter(([k]) => !['other', 'linepay', 'cash'].includes(k)).map(([k, c]) => `<button type="button" data-k="${k}">${c.short}</button>`).join('')}<button type="button" data-k="own">โอนให้ตัวเอง</button><button type="button" data-k="invest">ลงทุน</button></div><div class="acts"><button type="button" class="txt" data-skip>จำไม่ได้ ข้าม</button><button type="button" class="txt" data-end>พอแค่นี้</button></div></div>`;
    $$('[data-k]', d).forEach(b => b.onclick = () => { teach(g.key, b.dataset.k); done++; i++; draw(); }); $('[data-skip]', d).onclick = () => { i++; draw(); }; $('[data-end]', d).onclick = () => d.close();
  };
  draw(); d.onclose = () => { if (done) refresh(); }; d.showModal();
};
const dlg = $('#list');
$('#openlist').onclick = () => {
  shut();
  dlg.innerHTML = `<div class="lh"><h3>ทุกรายการที่จ่ายออก</h3><input type="search" placeholder="ค้นชื่อร้านหรือคน" aria-label="ค้นหา"><select aria-label="หมวด"><option value="">ทุกหมวด</option>${Object.entries({ ...CATS, ...Object.fromEntries(Object.entries(ASIDE).map(([k, n]) => [k, { short: n }])) }).map(([k, c]) => `<option value="${k}">${c.short}</option>`).join('')}</select><button type="button" id="csv">โหลดเป็น CSV</button><button type="button" data-shut>ปิด</button></div><div class="lt"><table><thead><tr><th>วันที่</th><th>จ่ายให้</th><th>หมวด</th><th>ข้อความใน statement</th><th class="r">บาท</th></tr></thead><tbody></tbody></table></div>`;
  const opts = [...Object.entries(CATS).map(([k, c]) => [k, c.short]), ...Object.entries(ASIDE)];
  let dirty = false;
  const draw = () => { const q = $('input', dlg).value.trim().toLowerCase(), c = $('.lh select', dlg).value; const hit = A.list.filter(t => t.out && (!c || t.cat === c) && (!q || (nameOf(t) + (hide ? '' : t.desc)).toLowerCase().includes(q))).sort((a, b) => a.date + a.time < b.date + b.time ? 1 : -1);
    $('tbody', dlg).innerHTML = hit.map(t => `<tr><td>${thDate(t.date)} ${t.time || ''}</td><td>${esc(nameOf(t))}</td><td><select data-id="${t.id}" aria-label="หมวดของรายการนี้">${opts.map(([k, n]) => `<option value="${k}" ${k === t.cat ? 'selected' : ''}>${n}</option>`).join('')}</select></td><td>${hide && t.cat === 'people' ? '' : esc(t.desc)}</td><td class="r">${mask ? '•••' : t.out.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>`).join('') || '<tr><td colspan="5">ไม่เจอรายการที่ค้น ลองคำอื่นหรือเลือกทุกหมวด</td></tr>'; };
  draw(); $('input', dlg).oninput = draw; $('.lh select', dlg).onchange = draw; $('[data-shut]', dlg).onclick = () => dlg.close();
  $('#csv').onclick = () => { const q = (v) => { v = String(v ?? ''); if (/^[=+@-]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }, bank = (t) => accounts.find(a => a.id === t.acct)?.label; const rows = [['วันที่', 'เวลา', 'บัญชี', 'จ่ายให้', 'หมวด', 'บาท', 'ข้อความใน statement'], ...A.list.filter(t => t.out).map(t => [t.date, t.time, bank(t), nameOf(t), CATS[t.cat]?.short || ASIDE[t.cat], t.out.toFixed(2), hide && t.cat === 'people' ? '' : t.desc])]; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'เงินไปไหนหมด.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  $('tbody', dlg).onchange = (e) => { const id = +e.target.dataset.id, t = A.list.find(t => t.id === id), c = e.target.value; dirty = true; over[id] = t.cat = c; let n = 1; if (t.who && t.who !== NONAME) { teach(t.who, c); for (const x of A.list) if (x.out && x.who === t.who && x !== t) { over[x.id] = x.cat = c; n++; } } const y = $('.lt', dlg).scrollTop; draw(); $('.lt', dlg).scrollTop = y; $('.lh h3', dlg).textContent = n > 1 ? `ย้ายทั้ง ${n} รายการของ ${nameOf(t)} แล้ว` : 'ย้ายหมวดแล้ว'; };
  dlg.onclose = () => { if (dirty) refresh(); };
  dlg.showModal();
};

/* what this page does with a file, shown once and always one tap away */
function about() {
  const d = $('#about');
  d.innerHTML = `<div class="ab"><h3 id="ah" tabindex="-1" autofocus>เว็บนี้ไม่เก็บ<span class="nw">ข้อมูลใดๆ</span> ของคุณ</h3>
    <p>statement ของคุณถูกอ่านในเบราว์เซอร์บนเครื่องนี้เลย ไม่มีการอัปโหลด ไม่ต้องสมัคร และเราไม่มีฐานข้อมูลให้เก็บ</p>
    <ol><li><b>โหลด statement จากแอปธนาคาร</b>ใช้ไฟล์ PDF หรือ CSV</li><li><b>ใส่ไฟล์ในหน้านี้</b>มีหลายบัญชีหรือหลายธนาคารก็ใส่พร้อมกันได้</li><li><b>เลื่อนดูทีละฉาก</b>ทายยอด ลองลดรายจ่าย แล้วทำการ์ดเก็บไว้แชร์ได้</li></ol>
    <p class="fine">ปิดหน้านี้แล้วรายการหายหมด เว้นแต่คุณกด “จำข้อมูลไว้ในเครื่องนี้” ในเมนู ส่วนสี ฟอนต์ และการตั้งค่าอื่นจะจำไว้ในเบราว์เซอร์นี้ ผู้ให้บริการโฮสต์เห็นแค่ว่ามีคนเปิดเว็บ ไม่เห็นไฟล์ <a href="https://github.com/woraphontrangpanich-jpg/statement" target="_blank" rel="noopener noreferrer">ดูโค้ดทั้งหมดบน GitHub</a></p>
    <div class="ways"><button type="button" class="go" data-close>เข้าใจแล้ว</button>${scene > 0 ? '' : '<button type="button" class="alt" data-demo>ลองกับข้อมูลสมมติ</button>'}</div></div>`;
  $('[data-close]', d).onclick = () => d.close(); const t = $('[data-demo]', d); if (t) t.onclick = () => { d.close(); $('#demo').click(); };
  d.onclose = () => store('seen', 1); d.onclick = (e) => { if (e.target === d) d.close(); }; d.showModal();
}
$('#safe').onclick = about; $('#howto').onclick = () => { shut(); about(); };

/* files */
const askPassword = (name, wrong) => new Promise(res => {
  const d = $('#pass'); let out = null;
  d.innerHTML = `<form method="dialog"><h3>ไฟล์ ${esc(name)} ใส่รหัสไว้</h3><label>${wrong ? 'รหัสไม่ตรง ลองใหม่' : 'รหัสที่ธนาคารตั้งให้ มักเป็นวันเดือนปีเกิด'}<br><input type="password" autocomplete="off" required style="width:100%"></label><button>เปิดไฟล์</button></form>`;
  $('form', d).onsubmit = () => { out = $('input', d).value; }; d.onclose = () => res(out); d.showModal();
});
async function take(files) {
  files = [...files].filter(f => /pdf$/i.test(f.type) || /\.(pdf|csv|tsv|txt)$/i.test(f.name)); const more = adding && A; adding = false; if (more) scrollTo(0, 0); const err = $('#err'); err.textContent = '';
  if (!files.length) { err.textContent = 'ใช้ได้เฉพาะไฟล์ PDF หรือ CSV ดาวน์โหลด statement จากแอปธนาคารแล้วลองอีกครั้ง'; return; }
  const box = $('#s-start'); box.classList.add('busy'); rain(); S.speed = 5; let rows = 0; $('#rn').textContent = '0'; $('#rt').textContent = 'กำลังเปิดไฟล์'; $('#rb').style.width = 0; $('#rf').innerHTML = files.slice(0, 6).map(f => `<li>${esc(f.name)}</li>`).join('') + (files.length > 6 ? `<li>และอีก ${files.length - 6} ไฟล์</li>` : '');
  try {
    const { readStatements } = await import('./read.js');
    const r = await readStatements(files, { askPassword, on: (p) => { rows += p.rows || 0; $('#rn').textContent = rows.toLocaleString(); $('#rt').textContent = `เจอแล้ว ${rows} แถว อ่านไป ${p.done} จาก ${p.total} หน้า`; $('#rb').style.width = p.done / Math.max(1, p.total) * 100 + '%'; } });
    if (r.tx.filter(t => t.out).length < 2) throw new Error([...r.warnings, 'ไม่เจอรายการเดินบัญชีในไฟล์นี้ ลองใช้ไฟล์ PDF ต้นฉบับจากแอปธนาคาร แทนภาพถ่ายหรือไฟล์ที่พิมพ์แล้วสแกน'].join(' '));
    if (import.meta.env.DEV) window.__last = r; demoOn = false; build(r.tx, r.owner, r.accounts, more); err.textContent = r.warnings.join(' '); jump(1);
  } catch (e) { console.error(e); err.textContent = e.message; }
  finally { box.classList.remove('busy'); S.speed = 1; rain(); }
}
const drop = $('#drop');
$('input', drop).onchange = (e) => { const f = [...e.target.files]; e.target.value = ''; take(f); }; $('input', drop).oncancel = () => { adding = false; };
$('#demo').onclick = () => { const d = demo(); demoOn = true; build(d.tx, d.owner, d.accounts); jump(1); };
addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
addEventListener('dragleave', () => drop.classList.remove('over'));
addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); if (scene === 0 || !A) take(e.dataTransfer.files); });

/* go */
document.body.classList.add('lock', 'nodata');
drawKeep(); await loadFont(face);
order = ['start']; paintBg(); S.setNotes(fakeNotes(), face.head); enter(0); dress();
let last = performance.now();
S.r.setAnimationLoop((n) => { S.frame((n - last) / 1000); last = n; });
if (import.meta.env.DEV) fetch(import.meta.env.BASE_URL + 'my-statement.json').then(r => r.ok && /json/.test(r.headers.get('content-type')) ? r.json() : null).then(d => {
  if (!d) return; const b = $('#sample'); b.hidden = false; b.onclick = () => { demoOn = false; build(d.tx, d.owner, d.accounts); jump(1); };
}).catch(() => {});
if (import.meta.env.DEV) window.__app = { S, get A() { return A; }, get order() { return order; }, get accounts() { return accounts; }, get quiz() { return quiz; }, studio, enter, take, look, dress, get scene() { return order[scene]; } };

if (!store('seen')) about();

// A statement should never be opened on an unencrypted page.
if (location.protocol === 'http:' && location.hostname === '2minwithoutsleep.com') location.replace('https:' + location.href.slice(5));
