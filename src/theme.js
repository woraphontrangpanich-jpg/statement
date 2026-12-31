// A tone is one paper, one ink and a set of colours that belong to the data.
// The paper stays the same on every page: colour only ever says what the money went on.
const ORDER = ['start', 'total', 'accts', 'guess', 'months', 'what', 'duel', 'people', 'when', 'days', 'trip', 'cut', 'type', 'find', 'end'];
// notes: paper, ink, deep for 20, 50, 100, 500, 1000. Left out, the notes keep their usual colours.
const T = (name, bg, ink, hot, pal, notes) => ({ name, bg, ink, hot, pal, notes, c: Object.fromEntries(ORDER.map(k => [k, [bg, ink]])) });
// pal: shopping, people, eating out, delivery, home, travel, cards and bills, subscriptions.
export const TONES = {
  candy: T('แท็กซี่', '#e3e8eb', '#15191e', '#c4200f', ['#ff5a2b', '#f0438d', '#ffc31f', '#00a363', '#2350e0', '#39b4e6', '#7a3fd9', '#8b5e44']),
  night: T('กลางคืน', '#12161b', '#eef1f2', '#ff6a57', ['#ff7448', '#ff6fab', '#ffd04a', '#2cc98a', '#5b83ff', '#6accf2', '#a57bff', '#c59a7d']),
  pastel: T('แป้งฝุ่น', '#f4f1f6', '#3a3346', '#b8405e', ['#f3a58c', '#eea3c0', '#f0d38a', '#9bcdb0', '#9db2e6', '#a5d3e6', '#c0a9e4', '#cdb5a4'], [['#e6f6e3', '#7fc098', '#3f7a57'], ['#e2effb', '#86b4dd', '#3f6d96'], ['#fde6e6', '#ea9aa4', '#a34a58'], ['#efe6fa', '#b79adb', '#6d4a9a'], ['#f6eee0', '#cdb18a', '#806238']]),
  ink: T('ขาวดำ', '#ffffff', '#000000', '#d8141e', ['#111111', '#d8141e', '#8c8c8c', '#4a4a4a', '#2b2b2b', '#b5b5b5', '#6a6a6a', '#cfcfcf'], [['#ffffff', '#8a8a8a', '#3a3a3a'], ['#ececec', '#6c6c6c', '#222222'], ['#e0e0e0', '#5a5a5a', '#111111'], ['#c6c6c6', '#444444', '#000000'], ['#1c1c1c', '#5c5c5c', '#ffffff']]),
  sea: T('ทะเล', '#dcecee', '#0b2a38', '#b92e20', ['#ff7f5c', '#f2a7a0', '#f4d58a', '#1f9e8f', '#0f4f73', '#57b9d6', '#35708f', '#a68a64']),
  neon: T('ป้ายไฟ', '#0b0b12', '#f4f4f8', '#ff4d6d', ['#ff5a1f', '#ff3ea5', '#f4ff3a', '#1fe08a', '#5a6bff', '#23d0ff', '#b45cff', '#ff9d5c']),
  film: T('หนังไทยเก่า', '#ece2c8', '#2f1712', '#a81f24', ['#c9502b', '#d98873', '#e0aa3e', '#54794a', '#1f5c5a', '#7fa9a3', '#74405c', '#8a5f2c'], [['#dfe3bf', '#5b7a3a', '#304418'], ['#c9d9d3', '#3f6f77', '#1d3f46'], ['#efc9ae', '#a8402c', '#661d12'], ['#d9c0c4', '#74405c', '#45203a'], ['#ead8b0', '#8a5f2c', '#50330f']]),
};
// Neighbouring categories share a colour family; the second one is the paler of the two.
const FAMILY = { shop: [0], store: [0, 1], people: [1], give: [1, 1], food: [2], mart: [2, 1], deliver: [3], health: [3, 1], home: [4], loan: [4, 1], travel: [5], move: [5, 1], card: [6], bill: [6, 1], sub: [7], fun: [7, 1] };
export const catColour = (t, k) => { const f = FAMILY[k]; return !f ? mix(t.ink, t.bg, 0.62) : f[1] ? mix(t.pal[f[0]], t.bg, 0.42) : t.pal[f[0]]; };

/* colour sums */
const hex = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const lum = (c) => { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const over = (c) => ratio(c, '#ffffff') >= 4.5 ? '#ffffff' : ratio(c, '#101216') >= 4.5 ? '#101216' : '#000000';
const hsl = (h, s, l) => { h = (h + 720) % 360; const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
const toHsl = (c) => { const [r, g, b] = hex(c).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; return [d ? (M === r ? (g - b) / d + 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
/** The dark or light partner that reads clearly on a background. */
export function inkFor(bg) { const [h, s] = toHsl(bg), dark = lum(bg) > 0.18; for (let l = dark ? 0.16 : 0.86; l >= 0 && l <= 1; l += dark ? -0.02 : 0.02) { const c = hsl(h + (dark ? 0 : 20), Math.min(s, 0.75), l); if (ratio(c, bg) >= 7) return c; } return dark ? '#000000' : '#ffffff'; }
/** A whole tone grown from one colour someone picked. */
export function fromColour(c) {
  const [h, s, l] = toHsl(c), bg = hsl(h, Math.min(0.45, s * 0.5), 0.92), L = Math.max(0.42, Math.min(0.62, l)), q = Math.max(0.35, s);
  let hot = hsl(h + 180, 0.75, 0.42); while (ratio(hot, bg) < 4.5) hot = mix(hot, '#000000', 0.1);
  return T('สีของคุณ', bg, inkFor(bg), hot, [c, ...[150, 45, 200, 255, 90, 300, 20].map((d, i) => hsl(h + d, q * (i % 2 ? 0.75 : 0.95), L + (i % 3 - 1) * 0.09))]);
}

/* Fonts. head is for headlines and numbers, body for sentences. */
export const FONTS = {
  noto: { name: 'หนาแน่น', head: "'Noto Sans Thai Variable'", body: "'Noto Sans Thai Variable'", flex: true },
  kanit: { name: 'ทันสมัย', head: "'H Kanit'", body: "'B Kanit'" },
  looped: { name: 'มีหัว', head: "'H Looped'", body: "'B Looped'" },
  mali: { name: 'ลายมือ', head: "'H Mali'", body: "'B Mali'" },
  pattaya: { name: 'ป้ายร้าน', head: "'H Pattaya'", body: "'Noto Sans Thai Variable'" },
  chakra: { name: 'เหลี่ยม', head: "'H Chakra'", body: "'B Chakra'" },
  chonburi: { name: 'หรูหรา', head: "'H Chonburi'", body: "'Noto Sans Thai Variable'" },
  charm: { name: 'ลายไทย', head: "'H Charm'", body: "'Noto Sans Thai Variable'" },
};
export const loadFont = (f) => Promise.all(['ปีนี้เงินไปไหนหมด', '฿0123456789,'].flatMap(s => [document.fonts.load(`900 40px ${f.head}`, s), document.fonts.load(`700 20px ${f.body}`, s), document.fonts.load(`400 20px ${f.body}`, s)]));
/** Card colours that belong to a tone: background, ink, accent. */
export const swatches = (t) => [[t.bg, t.ink, t.hot], ...t.pal.map(p => { const k = over(p); return [p, k, [t.bg, t.ink, ...t.pal].find(c => c !== p && ratio(c, p) > 2 && c !== k) || k]; })];
