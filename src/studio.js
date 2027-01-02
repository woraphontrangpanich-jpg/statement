// A card you arrange yourself. One draw function serves the screen and the saved image,
// so what is saved is exactly what was seen.
import { CATS } from './categorize.js';
import { MSHORT } from './analyze.js';
import { drawNote, FACE, NW, NH } from './note.js';
import { TONES, FONTS, fromColour, swatches, loadFont, over, inkFor, mix, ratio, catColour } from './theme.js';
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const W = 1080, SIZES = { '9:16': 1920, '4:5': 1350, '1:1': 1080 };
export function makeStudio({ el, ctx }) {
  // ctx(): { A, person, period, persona, guess, crown, sceneList, setScenes }
  let S = { size: '9:16', col: null, tone: null, face: null, mode: 'real', blocks: [] }, sel = null, boxes = [], drag = null, guide = [], nid = 1;
  const D = () => ctx(), font = (g, px, w = 900) => { const big = w >= 850; const f = FONTS[S.face || D().face]; g.font = `${w} ${big ? Math.round(px * 1.08) : px}px ${big ? f.head : f.body}`; g.fontStretch = big ? 'extra-condensed' : 'normal'; };
  // What a group is worth on the card: baht, times, a share, or nothing.
  const count_ = (k) => k.n ?? k.tx?.length ?? 0;
  const size = (k) => S.mode === 'n' ? count_(k) : k.sum, ranked = (l) => [...l].sort((a, b) => size(b) - size(a));
  const amt = (k) => S.mode === 'real' ? Math.round(k.sum).toLocaleString('en-US') : S.mode === 'n' ? count_(k).toLocaleString('en-US') + ' ครั้ง' : S.mode === 'pct' ? Math.round(k.sum / D().A.total * 100) + '%' : 'ไม่บอก';
  const unit = () => S.mode === 'real' ? ' บาท' : '';
  const toneOf = () => { const k = S.tone || D().tone; return k === 'mine' ? fromColour(D().mine) : TONES[k]; };
  const pals = () => swatches(toneOf()), trio = () => S.col || pals()[0];
  const col = () => { const [bg, ink, hot] = trio(); return { bg, ink, hot }; };
  const wrap = (g, s, max) => { const out = []; for (const para of String(s).split('\n')) { let line = ''; const words = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(para)].map(x => x.segment); for (const w of words) { if (line && g.measureText(line + w).width > max) { out.push(line.trim()); line = w.trimStart(); } else line += w; } out.push(line); } return out; };
  const lines = (g, ls, x, y, lh) => { let w = 0; ls.forEach((l, i) => { g.fillText(l, x, y + i * lh); w = Math.max(w, g.measureText(l).width); }); return { w, h: ls.length * lh }; };
  const hue = (k, c) => { const q = catColour(toneOf(), k); return ratio(q, c.bg) < 1.12 ? mix(q, c.ink, 0.28) : q; };
  // Drawn once at full size, then stamped: a card can hold a hundred of them.
  let press = {}; const plate = (d) => { const t = toneOf(), f = FONTS[S.face || D().face].head, k = d + t.name + f; if (press[k]) return press[k]; const c = document.createElement('canvas'); c.width = NW / 2; c.height = Math.round(NH / 2); const q = c.getContext('2d'); q.scale(0.5, 0.5); drawNote(q, FACE.indexOf(String(d)), f, t.notes); if (document.fonts.check(`900 20px ${f}`)) press[k] = c; return c; };
  const note = (g, x, y, w, r, d) => { const h = w * 0.46; g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = 'rgb(20 22 30 / .15)'; g.fillRect(-w / 2 + w * 0.02, -h / 2 + w * 0.035, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(plate(d), -w / 2, -h / 2, w, h); g.restore(); };

  // Each draws at the origin, going right and down, and says how big it was.
  const KIND = {
    title: { name: 'หัวข้อ', text: () => `${D().period}\nเงินไปไหนหมด`, draw(g, b, c) { font(g, 118); g.fillStyle = c.ink; return lines(g, wrap(g, b.t, 900), 0, 100, 132); }, pad: 10 },
    total: { name: 'ยอดทั้งปี', looks: 2, draw(g, b, c) { const n = S.mode === 'real' ? amt({ sum: D().A.total }) : S.mode === 'n' ? D().A.spend.length.toLocaleString('en-US') + ' ครั้ง' : '฿฿฿,฿฿฿'; if (b.v) { font(g, 44, 650); g.fillStyle = c.ink; g.fillText('จ่ายออกไปทั้งหมด', 0, 44); font(g, S.mode === 'n' ? 170 : 230); g.fillText(n, -8, 250); const w = g.measureText(n).width; g.fillText('', 0, 0); return { w, h: 270 }; } font(g, 150); const w = g.measureText(n).width + 80; g.fillStyle = c.ink; g.fillRect(0, 0, w, 236); g.fillStyle = c.bg; g.fillText(n, 38, 196); font(g, 36, 700); g.fillText('จ่ายออกไปทั้งหมด', 42, 56); return { w, h: 236 }; } },
    persona: { name: 'คุณคือสาย', looks: 2, draw(g, b, c) { const p = D().persona; font(g, 40, 700); g.fillStyle = c.ink; g.fillText('ปีนี้ฉันคือ', 0, 40); const from = p.top.length > 1 ? 'ผสมจาก ' + p.top.map(t => t.name).join(' + ') : p.mean; if (b.v) { font(g, 104); font(g, Math.min(104, 104 * 840 / g.measureText(p.name).width)); g.fillText(p.name, -4, 150); const l = p.top.length ? p.top : p.all.slice(0, 1), w = 860, ks = { give: 'people', cart: 'shop', door: 'deliver', eat: 'food', fly: 'travel', card: 'card', home: 'home', play: 'sub', small: 'mart', night: 'other' }; let y = 200; l.forEach((t) => { const h = Math.max(74, 330 * (t.part ?? 100) / 100), f = hue(ks[t.id] || 'other', c); g.fillStyle = f; g.fillRect(0, y, w, h - 4); g.fillStyle = over(f); font(g, 46, 700); g.fillText(t.name, 24, y + 54); g.textAlign = 'right'; g.fillText((t.part ?? 100) + '%', w - 24, y + 54); g.textAlign = 'left'; y += h; }); return { w, h: y - 4 }; } font(g, 132); const r = lines(g, wrap(g, p.name, 920), -4, 170, 144); g.globalAlpha = 0.85; font(g, 40, 550); const q = lines(g, wrap(g, from, 860), 0, 170 + r.h - 60, 56); g.globalAlpha = 1; return { w: Math.max(r.w, q.w), h: 120 + r.h + q.h - 20 }; } },
    cats: { name: 'หมดกับอะไร', looks: 3, draw(g, b, c) { const l = ranked(D().A.cats).slice(0, 5), max = size(l[0]), w = 860; if (b.v === 2) { let x = 0; const tot = l.reduce((s, k) => s + size(k), 0), pal = l.map(k => hue(k.key, c)); l.forEach((k, i) => { const q = w * size(k) / tot; g.fillStyle = pal[i]; g.fillRect(x, 0, q - 6, 120); x += q; }); font(g, 38, 700); l.forEach((k, i) => { const y = 180 + i * 58; g.fillStyle = pal[i]; g.fillRect(0, y - 30, 34, 34); g.fillStyle = c.ink; g.textAlign = 'left'; g.fillText(k.short, 54, y); g.textAlign = 'right'; g.fillText(amt(k), w, y); g.textAlign = 'left'; }); return { w, h: 440 }; } l.forEach((k, i) => { const y = i * (b.v ? 100 : 112); g.fillStyle = c.ink; if (b.v) { font(g, 92 - i * 11); g.fillText(`${i + 1} ${k.short}`, 0, y + 78); } else { font(g, 42, 750); g.fillText(k.short, 0, y + 40); g.textAlign = 'right'; g.fillText(amt(k), w, y + 40); g.textAlign = 'left'; g.fillStyle = i ? c.ink : c.hot; g.fillRect(0, y + 58, Math.max(8, w * size(k) / max), 26); } }); return { w: b.v ? 760 : w, h: l.length * (b.v ? 100 : 112) - 16 }; } },
    months: { name: 'รายเดือน', looks: 2, draw(g, b, c) { const m = D().A.months, max = Math.max(...m.map(size)), w = 860, h = 300, q = w / 12; font(g, 38, 700); g.fillStyle = c.ink; g.fillText('จ่ายทุกอย่างรวมกัน แต่ละเดือน', 0, -96); m.forEach((x, i) => { const hh = Math.max(3, h * size(x) / max), top = size(x) === max; g.fillStyle = top ? c.hot : c.ink; if (b.v) { const n = Math.max(1, Math.round(hh / 22)); for (let k = 0; k < n && x.sum; k++) note(g, i * q + q / 2 + (rnd(i * 31 + k) - 0.5) * 8, h - k * 22 - 14, 62, (rnd(i * 7 + k) - 0.5) * 0.24, [1000, 500, 100][(i + k) % 3]); } else g.fillRect(i * q + 4, h - hh, q - 8, hh); g.fillStyle = c.ink; font(g, 27, 700); g.textAlign = 'center'; g.fillText(MSHORT[i], i * q + q / 2, h + 42); if (top) { font(g, 34, 850); g.fillText(amt(x), Math.max(70, Math.min(w - 70, i * q + q / 2)), h - hh - (b.v ? 34 : 16)); } g.textAlign = 'left'; }); return { w, h: h + 54, top: -136 }; } },
    top: { name: 'คนที่โอนให้เยอะสุด', looks: 2, ok: () => D().A.people.length, draw(g, b, c) { const p = ranked(D().A.people)[0], n = D().person(p.key); font(g, 46, 750); const t = D().crown; font(g, 64); g.fillStyle = c.hot; g.fillText(t, 0, 56); const tw = g.measureText(t).width; g.fillStyle = c.ink; font(g, b.v ? 150 : 108); const r = lines(g, wrap(g, n, 900), -4, b.v ? 216 : 190, b.v ? 156 : 118); font(g, 44, 650); const s = S.mode === 'real' ? `รับไป ${amt(p)} บาท จาก ${p.n} ครั้ง` : `รับไป ${p.n} ครั้ง`, y = (b.v ? 216 : 190) + r.h - (b.v ? 80 : 56); g.fillText(s, 0, y); return { w: Math.max(tw, r.w, g.measureText(s).width), h: y + 14 }; } },
    top5: { name: '5 คนที่โอนให้เยอะสุด', ok: () => D().A.people.length > 1, draw(g, b, c) { const l = ranked(D().A.people).slice(0, 5), w = 820; g.fillStyle = c.ink; l.forEach((p, i) => { const y = i * 82 + 52; font(g, 54, i ? 750 : 900); let n = D().person(p.key); while (g.measureText(`${i + 1} ${n}`).width > w - 230) n = n.slice(0, -1); g.fillText(`${i + 1} ${n}`, 0, y); g.textAlign = 'right'; font(g, 46, 750); g.fillText(S.mode === 'real' ? amt(p) : p.n + ' ครั้ง', w, y); g.textAlign = 'left'; g.fillRect(0, y + 18, w, 4); }); return { w, h: l.length * 82 }; } },
    place: { name: 'จ่ายให้ที่ไหนเยอะสุด', ok: () => D().A.places.length, draw(g, b, c) { const p = D().A.places[0]; g.fillStyle = c.ink; font(g, 42, 650); g.fillText('จ่ายให้บ่อยจนน่าจะมีหุ้น', 0, 42); font(g, 120); const r = lines(g, wrap(g, p.key, 880), -4, 158, 128); font(g, 46, 700); const s = `${p.n} ครั้ง ${/hide|n$/.test(S.mode) ? '' : amt(p) + unit()}`; g.fillText(s, 0, 158 + r.h - 60); return { w: Math.max(r.w, g.measureText(s).width, 460), h: 112 + r.h }; } },
    clock: { name: 'จ่ายตอนกี่โมง', ok: () => D().A.timed > 20, draw(g, b, c) { const h = D().A.hours, max = Math.max(...h.map(x => x.n)), pk = h.findIndex(x => x.n === max), R = 220; g.save(); g.translate(R, R); h.forEach((x, i) => { const a = i / 24 * 6.2832 - 1.5708, r = 84 + (R - 84) * x.n / max; g.beginPath(); g.moveTo(84 * Math.cos(a), 84 * Math.sin(a)); g.arc(0, 0, r, a, a + 0.236); g.arc(0, 0, 84, a + 0.236, a, true); g.fillStyle = i === pk ? c.hot : c.ink; g.fill(); }); g.fillStyle = c.ink; g.textAlign = 'center'; font(g, 56); g.fillText(pk + ':00', 0, 20); g.restore(); g.textAlign = 'left'; return { w: R * 2, h: R * 2 }; } },
    deliver: { name: 'สั่งเดลิเวอรี', ok: () => D().A.cats.some(x => x.key === 'deliver'), draw: (g, b, c) => count(g, c, 'deliver', 'สั่งเดลิเวอรี') },
    shop: { name: 'ช้อปออนไลน์', ok: () => D().A.cats.some(x => x.key === 'shop'), draw: (g, b, c) => count(g, c, 'shop', 'ช้อปออนไลน์') },
    guess: { name: 'ผลทายเงินตัวเอง', ok: () => D().guess, draw(g, b, c) { const r = D().guess; g.fillStyle = c.ink; font(g, 42, 650); g.fillText('ทายเงินตัวเองถูก', 0, 42); font(g, 190); g.fillText(`${r.hit}/${r.n}`, -6, 214); font(g, 42, 650); g.fillText(r.text, 0, 278); return { w: Math.max(g.measureText(r.text).width, 380), h: 296 }; } },
    notes: { name: 'กองแบงก์', looks: 3, draw(g, b) { const ds = [1000, 500, 100, 100, 50, 20], n = [16, 34, 7][b.v]; for (let i = 0; i < n; i++) { const u = (rnd(i * 3) + rnd(i * 5 + 1)) / 2; note(g, 90 + u * 620, 330 - (1 - Math.abs(u - 0.5) * 2) * 230 * rnd(i * 11 + 2), 180, (rnd(i * 17) - 0.5) * 1.2, ds[i * 7 % 6]); } return { w: 800, h: 400 }; } },
    text: { name: 'ข้อความ', text: () => 'พิมพ์อะไรก็ได้', looks: 2, draw(g, b, c) { font(g, 72, 850); const ls = wrap(g, b.t || ' ', 860); if (!b.v) { g.fillStyle = c.ink; return lines(g, ls, 0, 68, 92); } const w = Math.max(...ls.map(l => g.measureText(l).width)) + 56; g.fillStyle = c.ink; g.fillRect(0, 0, w, ls.length * 92 + 26); g.fillStyle = c.bg; lines(g, ls, 28, 84, 92); return { w, h: ls.length * 92 + 26 }; } },
  };
  function count(g, c, k, label) { const x = D().A.cats.find(q => q.key === k) || { n: 0, sum: 0 }; g.fillStyle = c.ink; font(g, 42, 650); g.fillText(label, 0, 42); font(g, 190); g.fillText(x.n, -6, 210); const w = g.measureText(x.n).width; font(g, 60); g.fillText('ครั้ง', w + 10, 210); const w2 = w + 10 + g.measureText('ครั้ง').width; let h = 226; if (!/hide|n$/.test(S.mode)) { font(g, 46, 700); g.fillText(amt(x) + unit(), 0, 276); h = 292; } return { w: Math.max(w2, 300), h }; }

  const TEMPLATES = { 'สรุปปี': [['title', 90, 110, 1], ['total', 90, 420, 1, 1], ['cats', 90, 740, 1], ['months', 90, 1425, 0.95, 1]], 'ฉันคือสายไหน': [['persona', 90, 150, 1.045, 1], ['notes', 90, 840, 1, 0], ['title', 90, 1400, 0.9]], 'คนนี้ได้ไปเยอะสุด': [['top', 90, 190, 1.1, 1], ['notes', 90, 760, 1, 0], ['top5', 90, 1290, 1.09]], 'ช้อปกับสั่งข้าว': [['title', 90, 110, 0.9], ['shop', 90, 450, 1.02], ['deliver', 570, 450, 1.02], ['notes', 90, 800, 1, 0], ['months', 90, 1400, 1, 1]] };
  const add = (k, x, y, s = 1, v = 0) => { const K = KIND[k]; if (K.ok && !K.ok()) return null; const b = { id: nid++, k, x, y, s, r: 0, v, t: K.text?.() }; S.blocks.push(b); return b; };
  function template(name) { S.blocks = []; const f = SIZES[S.size] / 1920; for (const [k, x, y, s, v] of TEMPLATES[name]) add(k, x, y * f, s * f, v || 0); sel = null; paint(); panel(); }

  function render(g, clean) {
    const c = col(), H = SIZES[S.size]; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = c.bg; g.fillRect(0, 0, W, H); if (!clean) boxes = [];
    for (const b of S.blocks) { g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(b.s, b.s); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const q = KIND[b.k].draw(g, b, c); g.restore(); if (!clean) boxes.push({ b, w: q.w * b.s, h: q.h * b.s, top: (q.top || 0) * b.s }); }
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; font(g, 30, 700); g.fillStyle = c.ink; g.globalAlpha = 0.8; g.fillText(/^(localhost|127\.)/.test(location.hostname) ? 'ปีนี้เงินไปไหนหมด' : 'ปีนี้เงินไปไหนหมด ' + (location.host + location.pathname).replace(/\/(index\.html)?$/, ''), 60, H - 48); g.globalAlpha = 1;
    if (clean) return;
    g.strokeStyle = c.hot; g.lineWidth = 3; for (const [ax, v] of guide) { g.beginPath(); if (ax === 'x') { g.moveTo(v, 0); g.lineTo(v, H); } else { g.moveTo(0, v); g.lineTo(W, v); } g.stroke(); }
    const q = boxes.find(o => o.b === sel); if (q) { g.save(); g.translate(q.b.x, q.b.y); g.rotate(q.b.r); g.strokeStyle = c.ink; g.setLineDash([14, 10]); g.lineWidth = 4; g.strokeRect(-14, q.top - 14, q.w + 28, q.h - q.top + 28); g.setLineDash([]); g.fillStyle = '#fff'; g.beginPath(); g.arc(q.w + 14, q.h + 14, 26, 0, 7); g.fill(); g.stroke(); g.restore(); }
  }
  let cv, g, tab = 'card';
  const paint = () => { if (!cv) return; if (cv.height !== SIZES[S.size]) { cv.height = SIZES[S.size]; cv.style.aspectRatio = `${W} / ${cv.height}`; } render(g); };
  const local = (q, p) => { const dx = p.x - q.b.x, dy = p.y - q.b.y, c = Math.cos(-q.b.r), s = Math.sin(-q.b.r); return { x: dx * c - dy * s, y: dx * s + dy * c }; };
  const at = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
  const clamp = (b) => { b.x = Math.max(-500, Math.min(W - 60, b.x)); b.y = Math.max(-120, Math.min(SIZES[S.size] - 60, b.y)); };

  function down(e) {
    const p = at(e), q = boxes.find(o => o.b === sel); cv.setPointerCapture(e.pointerId); cv.focus({ preventScroll: true });
    if (q) { const l = local(q, p); if (Math.hypot(l.x - q.w - 14, l.y - q.h - 14) < 60) { drag = { size: true, s0: sel.s, d0: Math.max(40, Math.hypot(l.x, l.y)) }; return; } }
    const hit = boxes.findLast(o => { const l = local(o, p); return l.x > -20 && l.x < o.w + 20 && l.y > o.top - 20 && l.y < o.h + 20; });
    const was = sel; sel = hit?.b || null; if (hit) drag = { dx: p.x - sel.x, dy: p.y - sel.y, moved: false, again: was === sel }; paint(); if (was !== sel) panel();
  }
  function move(e) {
    if (!drag || !sel) return; const p = at(e), q = boxes.find(o => o.b === sel); guide = [];
    if (drag.size) { const l = local(q, p); sel.s = Math.max(0.25, Math.min(3, drag.s0 * Math.hypot(l.x, l.y) / drag.d0)); }
    else { const nx = p.x - drag.dx, ny = p.y - drag.dy; if (Math.hypot(nx - sel.x, ny - sel.y) > 4) drag.moved = true; sel.x = nx; sel.y = ny; const H = SIZES[S.size]; for (const [v, o] of [[W / 2, q.w / 2], [80, 0], [W - 80, q.w]]) if (Math.abs(sel.x + o - v) < 14) { sel.x = v - o; guide.push(['x', v]); break; } if (Math.abs(sel.y + q.h / 2 - H / 2) < 14) { sel.y = H / 2 - q.h / 2; guide.push(['y', H / 2]); } clamp(sel); }
    paint();
  }
  function up() { if (drag && !drag.moved && !drag.size && drag.again) look(); drag = null; guide = []; paint(); }
  const look = () => { const n = KIND[sel?.k]?.looks; if (n) { sel.v = (sel.v + 1) % n; paint(); } };
  const kill = () => { S.blocks = S.blocks.filter(b => b !== sel); sel = null; paint(); panel(); };
  function key(e) { if (!sel) return; const st = e.shiftKey ? 40 : 10, m = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]; if (m) { sel.x += m[0]; sel.y += m[1]; clamp(sel); } else if (e.key === 'Delete' || e.key === 'Backspace') return e.preventDefault(), kill(); else if (e.key === '+' || e.key === '=') sel.s = Math.min(3, sel.s * 1.08); else if (e.key === '-') sel.s = Math.max(0.25, sel.s / 1.08); else if (e.key === 'Enter') look(); else return; e.preventDefault(); e.stopPropagation(); paint(); }

  const png = () => new Promise(async res => { const c = document.createElement('canvas'); c.width = W; c.height = SIZES[S.size]; render(c.getContext('2d'), true); c.toBlob(res, 'image/png'); });
  async function save(share) {
    const blob = await png(), file = new File([blob], 'เงินไปไหนหมด.png', { type: 'image/png' });
    if (share && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* closed the sheet */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('บันทึกรูปแล้ว');
  }
  const say = (t) => { const s = el.querySelector('.say'); if (s) s.textContent = t; };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const btn = (a, v, t, on) => `<button type="button" data-${a}="${v}" ${on == null ? '' : `aria-pressed="${on}"`}>${t}</button>`;

  function panel() {
    const p = el.querySelector('.sp'); if (!p) return; const K = sel && KIND[sel.k];
    el.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab)); cv.hidden = tab !== 'card'; el.classList.toggle('scenes', tab !== 'card');
    if (tab === 'scenes') {
      const l = D().sceneList(); p.innerHTML = `<h3>เลือกฉากที่จะเล่า</h3><p>ติ๊กออกเพื่อซ่อน กดลูกศรเพื่อสลับลำดับ เว็บจำที่เลือกไว้ในเครื่องนี้</p><ol class="slist">${l.map((s, i) => `<li><label><input type="checkbox" data-on="${s.id}" ${s.on ? 'checked' : ''}><span>${s.nav}</span></label><button type="button" data-mv="${i}" data-by="-1" aria-label="เลื่อน ${s.nav} ขึ้น" ${i ? '' : 'disabled'}>ขึ้น</button><button type="button" data-mv="${i}" data-by="1" aria-label="เลื่อน ${s.nav} ลง" ${i < l.length - 1 ? '' : 'disabled'}>ลง</button></li>`).join('')}</ol><button type="button" data-reset="1">กลับไปแบบเดิม</button>`;
      p.querySelectorAll('[data-on]').forEach(c => c.onchange = () => { const q = D().sceneList(); q.find(s => s.id === c.dataset.on).on = c.checked; if (!q.some(s => s.on)) { c.checked = true; return; } D().setScenes(q); });
      p.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const q = D().sceneList(), i = +b.dataset.mv, j = i + +b.dataset.by; [q[i], q[j]] = [q[j], q[i]]; D().setScenes(q); panel(); (el.querySelector(`[data-mv="${j}"][data-by="${b.dataset.by}"]:not(:disabled)`) || el.querySelector(`[data-mv="${j}"]:not(:disabled)`))?.focus(); });
      p.querySelector('[data-reset]').onclick = () => { D().setScenes(null); panel(); }; return;
    }
    p.innerHTML = `${sel ? `<section class="one"><h3>${K.name}</h3>${K.text ? `<textarea rows="2" aria-label="ข้อความ">${esc(sel.t)}</textarea>` : ''}<div class="bs">${K.looks ? btn('do', 'look', 'เปลี่ยนแบบ') : ''}${btn('do', 'big', 'ใหญ่ขึ้น')}${btn('do', 'small', 'เล็กลง')}${btn('do', 'tilt', 'เอียง')}${btn('do', 'front', 'ไว้หน้าสุด')}${btn('do', 'kill', 'เอาออก')}</div></section>` : `<p class="hint">ลากของบนการ์ดได้เลย ดึงวงกลมเพื่อย่อขยาย แตะซ้ำเพื่อเปลี่ยนแบบ</p>`}
      <section><h3>เริ่มจากแบบ</h3><div class="bs">${Object.keys(TEMPLATES).filter(t => t !== 'คนนี้ได้ไปเยอะสุด' || KIND.top.ok()).map(t => btn('tpl', t, t)).join('')}</div></section>
      <section><h3>ใส่เพิ่ม</h3><div class="bs">${Object.entries(KIND).filter(([, k]) => !k.ok || k.ok()).map(([k, v]) => btn('add', k, v.name)).join('')}</div></section>
      <section><h3>ยอดเงิน</h3><div class="bs">${[['real', 'โชว์ยอดจริง'], ['n', 'โชว์เป็นครั้ง'], ['pct', 'โชว์เป็น %'], ['hide', 'ไม่บอกยอด']].map(([k, t]) => btn('mode', k, t, S.mode === k)).join('')}</div></section>
      <section><h3>โทนสี</h3><div class="bs">${Object.entries(TONES).map(([k, t]) => btn('tone', k, t.name, (S.tone || D().tone) === k)).join('')}</div><div class="bs pals">${pals().map((q, i) => `<button type="button" data-pal="${i}" aria-label="สีแบบที่ ${i + 1}" aria-pressed="${trio()[0] === q[0]}" style="background:linear-gradient(135deg, ${q[0]} 55%, ${q[1]} 55% 80%, ${q[2]} 80%)"></button>`).join('')}<label class="mix">สีพื้นเอง<input type="color" value="${trio()[0]}"></label></div></section>
      <section><h3>ฟอนต์</h3><div class="bs fs">${Object.entries(FONTS).map(([k, f]) => `<button type="button" data-face="${k}" aria-pressed="${(S.face || D().face) === k}" style="font-family:${f.head};font-weight:900">${f.name}</button>`).join('')}</div></section>
      <section><h3>ขนาด</h3><div class="bs">${[['9:16', 'สตอรี่ 9:16'], ['4:5', 'โพสต์ 4:5'], ['1:1', 'จัตุรัส 1:1']].map(([k, t]) => btn('size', k, t, S.size === k)).join('')}</div></section>`;
    const on = (a, fn) => p.querySelectorAll(`[data-${a}]`).forEach(b => b.onclick = () => fn(b.dataset[a]));
    on('tpl', template); on('add', (k) => { const H = SIZES[S.size]; sel = add(k, 110, H * (0.2 + (S.blocks.length % 5) * 0.12), 0.8); paint(); panel(); });
    on('mode', (m) => { S.mode = m; paint(); panel(); }); on('pal', (i) => { S.col = pals()[+i]; paint(); panel(); }); on('tone', (k) => { S.tone = k; S.col = null; paint(); panel(); });
    on('face', async (k) => { S.face = k; await loadFont(FONTS[k]); paint(); panel(); }); const own = p.querySelector('.mix input'); own.oninput = () => { S.col = [own.value, inkFor(own.value), toneOf().hot]; paint(); }; own.onchange = panel;
    on('size', (z) => { const f = SIZES[z] / SIZES[S.size]; S.size = z; for (const b of S.blocks) { b.y *= f; if (f < 1) b.s *= Math.max(0.7, f); else b.s = Math.min(1.6, b.s * Math.min(f, 1.35)); } paint(); panel(); });
    on('do', (a) => { if (a === 'look') look(); if (a === 'big') sel.s = Math.min(3, sel.s * 1.12); if (a === 'small') sel.s = Math.max(0.25, sel.s / 1.12); if (a === 'tilt') sel.r = [0, -0.06, 0.06, -0.14][([0, -0.06, 0.06, -0.14].indexOf(sel.r) + 1) % 4]; if (a === 'front') S.blocks = [...S.blocks.filter(b => b !== sel), sel]; if (a === 'kill') return kill(); paint(); });
    const ta = p.querySelector('textarea'); if (ta) ta.oninput = () => { sel.t = ta.value; paint(); };
  }

  function open(name, first = 'card') {
    tab = first;
    el.innerHTML = `<div class="sh"><div class="seg" role="group" aria-label="แต่งอะไร">${btn('tab', 'card', 'แต่งการ์ด')}${btn('tab', 'scenes', 'เลือกฉาก')}</div><span class="say" role="status"></span><button type="button" class="go" data-save="0">บันทึกรูป</button>${navigator.canShare ? '<button type="button" class="go" data-save="1">แชร์</button>' : ''}<button type="button" data-close="1">ปิด</button></div><div class="sb"><div class="cw"><canvas width="${W}" height="10" tabindex="0" role="application" aria-label="การ์ดที่กำลังแต่ง ใช้ลูกศรเลื่อนของที่เลือก"></canvas></div><div class="sp"></div></div>`;
    cv = el.querySelector('canvas'); g = cv.getContext('2d'); cv.onpointerdown = down; cv.onpointermove = move; cv.onpointerup = cv.onpointercancel = up; cv.onkeydown = key;
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; panel(); paint(); }); el.querySelectorAll('[data-save]').forEach(b => b.onclick = () => save(b.dataset.save === '1')); el.querySelector('[data-close]').onclick = () => el.close();
    if (!el.open) el.showModal(); S.blocks = S.blocks.filter(b => !KIND[b.k].ok || KIND[b.k].ok()); if (name || !S.blocks.length) template(name || 'สรุปปี'); else { paint(); panel(); }
  }
  return { open, png, reset() { S.blocks = []; sel = null; S.col = null; }, get state() { return S; }, get boxes() { return boxes; } };
}
