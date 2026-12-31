// The banknote, drawn from scratch: our own pattern, not a copy of any real note.
// One drawing serves the 3D notes and the share cards.
import { mix } from './theme.js';
// paper, ink, deep
export const PAPERS = [['#e4f2d3', '#3f9a4d', '#14532d'], ['#d9ebfa', '#2f7fd0', '#123f7c'], ['#fde0d8', '#e0483f', '#8c1420'], ['#eadcf8', '#8650c8', '#45207a'], ['#f6e6c4', '#b9812f', '#5c3812']];
export const FACE = ['20', '50', '100', '500', '1000'];
const WORD = ['ยี่สิบบาท', 'ห้าสิบบาท', 'หนึ่งร้อยบาท', 'ห้าร้อยบาท', 'หนึ่งพันบาท'];
export const NW = 1024, NH = 471;

/** Draws note i (0 to 4) with its top left corner at the origin, NW by NH. */
export function drawNote(g, i, font, skin) {
  const [paper, ink, deep] = (skin || PAPERS)[i], cy = NH / 2, M = 20, white = mix(paper, '#ffffff', 0.72), line = (f, a, b, s) => { g.beginPath(); for (let t = a; t <= b; t += s) g.lineTo(...f(t)); g.stroke(); };
  g.save(); g.beginPath(); g.rect(0, 0, NW, NH); g.clip(); g.fillStyle = white; g.fillRect(0, 0, NW, NH); // the unprinted edge
  g.beginPath(); g.rect(M, M, NW - M * 2, NH - M * 2); g.clip();
  const wash = g.createLinearGradient(0, 0, NW, 0); wash.addColorStop(0, mix(paper, ink, 0.2)); wash.addColorStop(0.42, mix(paper, '#ffffff', 0.25)); wash.addColorStop(1, mix(paper, ink, 0.42)); g.fillStyle = wash; g.fillRect(0, 0, NW, NH);
  // Lace: one wave drawn many times, its phase sliding a little each time.
  g.strokeStyle = ink; g.lineWidth = 1.5; g.globalAlpha = 0.34;
  for (let k = 0; k < 26; k++) { const p = k / 26 * Math.PI * 2; line(x => [x, cy + Math.sin(x / (88 + i * 9) + p) * (118 + 52 * Math.sin(x / 210 + i)) + Math.sin(x / 31 + p * 2) * 15], 0, NW, 7); }
  // Medallion: petals thrown round a circle, then a solid coin.
  const mx = 770, spin = (r, amp, n, c, w, a, turns = 1) => { g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = a; line(t => { const q = r + amp * Math.sin(t * n); return [mx + q * Math.cos(t), cy + q * Math.sin(t)]; }, 0, Math.PI * 2 * turns + 0.02, 0.012); };
  g.globalAlpha = 1; g.fillStyle = mix(paper, '#ffffff', 0.35); g.beginPath(); g.arc(mx, cy, 176, 0, 7); g.fill();
  const petals = [11, 13, 9, 15, 17][i]; for (let k = 0; k < 6; k++) spin(150 - k * 7, 24 - k, petals + 1 / 7, ink, 1.6, 0.5, 7 / 6); spin(172, 5, petals * 4, deep, 3, 0.9); spin(120, 9, petals * 2, deep, 2.5, 0.8); spin(120, -9, petals * 2, deep, 2.5, 0.8);
  g.globalAlpha = 1; g.fillStyle = deep; g.beginPath(); g.arc(mx, cy, 98, 0, 7); g.fill(); g.strokeStyle = paper; g.lineWidth = 4; g.beginPath(); g.arc(mx, cy, 86, 0, 7); g.stroke();
  g.fillStyle = white; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `800 132px ${font}`; let m = g.measureText('฿'); g.fillText('฿', mx, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  // Security thread.
  g.fillStyle = ink; g.fillRect(538, 0, 30, NH); g.fillStyle = white; for (let y = 6; y < NH; y += 44) { g.beginPath(); g.moveTo(553, y); g.lineTo(563, y + 15); g.lineTo(553, y + 30); g.lineTo(543, y + 15); g.fill(); }
  // The value, large enough to read when the note is a thumbnail.
  g.textAlign = 'left'; g.fillStyle = deep; let px = 292; g.font = `900 ${px}px ${font}`; px *= Math.min(1, 446 / g.measureText(FACE[i]).width); g.font = `900 ${px}px ${font}`; m = g.measureText(FACE[i]); const top = cy - 26 - m.actualBoundingBoxAscent / 2; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = white; g.strokeText(FACE[i], 58, top + m.actualBoundingBoxAscent); g.fillText(FACE[i], 58, top + m.actualBoundingBoxAscent);
  g.font = `700 50px ${font}`; g.lineWidth = 10; g.strokeText(WORD[i], 60, NH - 58); g.fillText(WORD[i], 60, NH - 58);
  g.font = `800 46px ${font}`; g.textAlign = "right"; g.fillText(FACE[i], NW - 36, 70);
  g.restore();
}
