import fs from 'fs'; import path from 'path';
import { createCanvas } from '@napi-rs/canvas';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker } from 'tesseract.js';
import { analysePage, readPage } from '../src/ocr.js';
import { chainRows } from '../src/chain.js';
const [,, dir, outFile, only = "", n = "8", scale = "4.1666", from = "1", to = "99"] = process.argv;
const lang = path.join(path.dirname(outFile), 'lang'); fs.mkdirSync(lang, { recursive: true });
for (const l of ['tha', 'eng']) fs.copyFileSync(`node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, path.join(lang, l + '.traineddata.gz'));
const pool = async (n, langs, params) => {
  const free = await Promise.all(Array.from({ length: n }, async () => { const w = await createWorker(langs, 1, { langPath: lang, cacheMethod: 'none' }); await w.setParameters(params); return w; }));
  const all = [...free], wait = [];
  const run = async (img) => { const w = free.pop() || await new Promise(r => wait.push(r)); try { return await w.recognize(img, {}, { blocks: true }); } finally { wait.length ? wait.shift()(w) : free.push(w); } };
  run.stop = () => Promise.all(all.map(w => w.terminate())); return run;
};
const env = { makeCanvas: createCanvas, toInput: c => c.toBuffer('image/png') };
const t0 = Date.now();
const [digits, thai, latin] = await Promise.all([pool(+n, 'eng', { tessedit_pageseg_mode: '6', tessedit_char_whitelist: '0123456789.,:/-' }), pool(+n, ['tha', 'eng'], { tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }), pool(Math.ceil(+n / 2), 'eng', { tessedit_pageseg_mode: '6' })]);
const jobs = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".pdf") && f.includes(only)).sort()) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(path.join(dir, f))), verbosity: 0 }).promise;
  for (let i = +from; i <= Math.min(+to, doc.numPages); i++) {
    const p = await doc.getPage(i), vp = p.getViewport({ scale: +scale });
    const c = createCanvas(vp.width | 0, vp.height | 0);
    await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise;
    const a = analysePage(c, env);
    if (!a) { console.log('no table', f, i); continue; }
    jobs.push(readPage(a, digits, thai, latin, env).then(r => ({ f, i, ...r })));
  }
}
const pages = await Promise.all(jobs);
await Promise.all([digits.stop(), thai.stop(), latin.stop()]);
const res = pages.map(p => ({ f: p.f, page: p.i, bank: p.bank, raw: p.rows, ...chainRows(p.bank, p.rows) }));
fs.writeFileSync(outFile, JSON.stringify(res, null, 1));
for (const p of res) console.log(p.f.slice(0, 8), p.page, p.bank, 'rows', p.raw.length, 'tx', p.tx.length, 'issues', p.issues.length, 'cost', p.cost?.toFixed(1));
const sum = (b, k) => res.filter(p => p.bank === b).flatMap(p => p.tx).reduce((s, t) => s + t[k], 0).toFixed(2);
for (const b of ['SCB', 'KBANK']) console.log(b, 'out', sum(b, 'out'), 'in', sum(b, 'in'));
console.log((Date.now() - t0) / 1000 + 's');
