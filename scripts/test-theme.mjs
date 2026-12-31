// Every tone has to stay readable in every scene, including tones grown from a picked colour.
import { TONES, fromColour, ratio, swatches } from '../src/theme.js';
let bad = 0, n = 0; const see = (name, t) => { for (const [k, [bg, ink]] of Object.entries(t.c)) { n++; if (ratio(bg, ink) < 4.5) { bad++; console.log('FAIL', name, k, ratio(bg, ink).toFixed(2)); } } for (const [bg, ink, hot] of swatches(t)) { n += 2; if (ratio(bg, ink) < 4.5) { bad++; console.log('FAIL', name, 'card', bg, ink); } if (ratio(bg, hot) < 1.7) { bad++; console.log('FAIL', name, 'accent', bg, hot); } } n++; if (ratio(t.hot, t.bg) < 4.5) { bad++; console.log('FAIL', name, 'hot', ratio(t.hot, t.bg)); } };
for (const [k, t] of Object.entries(TONES)) see(k, t);
for (let i = 0; i < 400; i++) { const c = '#' + (i * 41943 % 16777216).toString(16).padStart(6, '0'); see(c, fromColour(c)); }
console.log(n - bad, 'of', n, 'colour pairs readable');
