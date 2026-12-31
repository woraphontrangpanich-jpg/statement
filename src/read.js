// Reads statement PDFs entirely in the browser. Nothing is uploaded anywhere.
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker, OEM } from 'tesseract.js';
import { analysePage, readPage } from './ocr.js';
import { chainRows } from './chain.js';
import { toLines, readTable, csvLines, dateAt } from './table.js';
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const env = { makeCanvas: (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), toInput: (c) => c };
const base = new URL(import.meta.env.BASE_URL + 'ocr/', location.href).href;

async function pool(n, langs, params) {
  const all = await Promise.all(Array.from({ length: n }, async () => {
    const w = await createWorker(langs, OEM.LSTM_ONLY, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false });
    await w.setParameters(params);
    return w;
  }));
  const free = [...all], wait = [];
  const run = async (img) => {
    const w = free.pop() || await new Promise(r => wait.push(r));
    try { return await w.recognize(img, {}, { blocks: true }); }
    finally { if (wait.length) wait.shift()(w); else free.push(w); }
  };
  run.stop = () => all.forEach(w => w.terminate());
  return run;
}

async function open(file, askPassword) {
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  task.onPassword = async (give, reason) => {
    const p = await askPassword(file.name, reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD);
    if (p == null) task.destroy(); else give(p);
  };
  return task.promise;
}

// OCR words or PDF text runs, as items the table reader understands.
const textItems = (items, h) => items.filter(t => t.str).map(t => ({ x: t.transform[4], y: h - t.transform[5], w: t.width, h: Math.abs(t.transform[3]) || 9, s: t.str }));
const wordItems = (r) => (r.data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words.map(w => ({ x: w.bbox.x0 / 4, y: (l.bbox.y0 + l.bbox.y1) / 8, w: (w.bbox.x1 - w.bbox.x0) / 4, h: 9, s: w.text })))));

const digitsOnly = (n) => (n || '').replace(/\D/g, '');
const near = (a, b) => { a = digitsOnly(a); b = digitsOnly(b); if (!a || !b) return true; if (a.length !== b.length) return a.endsWith(b.slice(-4)) || b.endsWith(a.slice(-4)); let d = 0; for (let i = 0; i < a.length; i++) d += a[i] !== b[i]; return d <= 2; };

/**
 * files: File[] (PDF or CSV); on({done,total,rows}) reports progress.
 * Returns { tx, accounts, owner, warnings }. tx rows carry acct, the id of their account.
 */
export async function readStatements(files, { on, askPassword }) {
  const docs = [], warnings = [], parts = [], owner = new Set();
  for (const f of files) {
    if (/\.(csv|tsv|txt)$/i.test(f.name)) {
      const buf = await f.arrayBuffer(); let text = new TextDecoder('utf-8').decode(buf); if (text.includes('\ufffd')) text = new TextDecoder('windows-874').decode(buf);
      const got = readTable([csvLines(text)], f.name); if (!got.length) warnings.push(`${f.name} ไม่เจอแถวที่มีวันที่กับจำนวนเงิน`); parts.push(...got.map(g => ({ ...g, file: f.name }))); continue;
    }
    try { docs.push({ name: f.name, doc: await open(f, askPassword) }); }
    catch { warnings.push(`เปิดไฟล์ ${f.name} ไม่ได้ ลองเช็กรหัสผ่านหรือดาวน์โหลดไฟล์ใหม่จากแอปธนาคาร`); }
  }
  const total = docs.reduce((s, d) => s + d.doc.numPages, 0) || 1;
  let done = 0, digits, thai, latin;
  const scans = [], jobs = [], n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) >> 2));
  const tick = (rows) => { done++; on({ done, total, rows }); };
  on({ done: 0, total, rows: parts.reduce((s, p) => s + p.tx.length, 0) });
  const ocr = async () => { if (!digits) [digits, thai, latin] = await Promise.all([
    pool(n, 'eng', { tessedit_pageseg_mode: '6', tessedit_char_whitelist: '0123456789.,:/-' }),
    pool(n + 1, ['tha', 'eng'], { tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }),
    pool(1, 'eng', { tessedit_pageseg_mode: '6' })]); };
  try {
    for (const { name, doc } of docs) {
      const loose = [], file = { name, pages: [], no: null }; let drawn = 0;
      for (let i = 1; i <= doc.numPages; i++) {
        const p = await doc.getPage(i), text = await p.getTextContent(), h = p.getViewport({ scale: 1 }).height;
        const lines = toLines(textItems(text.items, h));
        // Printed emails carry a text header around a picture, so a dated line alone proves nothing.
        const dated = lines.filter(l => dateAt(l.t.trim())).length;
        if (dated && lines.filter(l => /\d\.\d{2}(?!\d)/.test(l.t)).length > 1) { loose[i] = lines; tick(dated); continue; }
        // No text in this page: it is a picture, so read it with OCR.
        drawn++; const vp = p.getViewport({ scale: 300 / 72 }), c = env.makeCanvas(vp.width | 0, vp.height | 0);
        await p.render({ canvas: c, viewport: vp }).promise;
        const a = analysePage(c, env); await ocr();
        if (a) { loose[i] = null; if (i === 1) jobs.push(headerFrom(c, thai).then(o => { if (o.owner) owner.add(o.owner); file.no = o.no; })); jobs.push(readPage(a, digits, thai, latin, env).then(r => { file.pages.push({ i, ...r }); tick(r.rows.length); })); }
        else jobs.push(thai(c).then(r => { const l = toLines(wordItems(r), 5); loose[i] = l; tick(l.filter(x => dateAt(x.t.trim())).length); }));
      }
      jobs.push(0); scans.push({ file, loose, name });
    }
    await Promise.all(jobs);
  } finally { [digits, thai, latin].forEach(p => p?.stop()); }

  for (const { file, loose, name } of scans) {
    const pages = loose.filter(Boolean); let got = 0;
    if (pages.length) for (const g of readTable(pages, name)) { parts.push({ ...g, file: name }); got++; }
    if (!got && !file.pages.length) warnings.push(`${name} ไม่เจอตารางรายการที่มีวันที่กับจำนวนเงิน`);
  }
  parts.forEach(p => p.owner?.forEach(o => owner.add(o)));

  // Files of the same account join up; a different account number keeps them apart.
  const accounts = [], tx = [];
  const place = (bank, no, type) => { let a = accounts.find(a => a.bank === bank && a.type === type && near(a.no, no)); if (!a) { a = { id: bank + (no ? '-' + digitsOnly(no).slice(-4) : '') + (type === 'card' ? '-card' : ''), bank, no, type }; while (accounts.some(x => x.id === a.id)) a.id += '+'; accounts.push(a); } a.no ||= no; return a; };
  for (const p of parts) {
    const a = place(p.bank, p.no, p.type); a.sure = (a.sure ?? true) && p.chained && p.loose === 0; a.loose = (a.loose || 0) + p.loose;
    tx.push(...p.tx.map(t => ({ bank: p.bank, acct: a.id, ...(p.type === 'card' ? { card: true } : {}), ...t })));
  }
  // Scanned pages: line each account's files up by date, then let the balance correct the digits.
  const groups = new Map();
  for (const { file } of scans) if (file.pages.length) { const a = place(file.pages[0].bank, file.no, 'bank'); if (!groups.has(a)) groups.set(a, []); groups.get(a).push(file.pages.sort((x, y) => x.i - y.i)); }
  for (const [a, byFile] of groups) {
    const key = (ps) => { const d = ps.flatMap(p => p.rows).map(r => r.dateRaw.replace(/\D/g, '')).find(d => d.length >= 6) || ''; return d.slice(4) + d.slice(2, 4) + d.slice(0, 2); };
    byFile.sort((x, y) => key(x) < key(y) ? -1 : 1);
    let end = null, last = null; a.scan = true;
    for (const p of byFile.flat()) { const r = chainRows(p.bank, p.rows, end, last); end = r.end; last = r.lastDate || last; tx.push(...r.tx.map(t => ({ ...t, acct: a.id }))); }
  }
  return { tx: tx.filter(t => t.date), accounts, owner: [...owner], warnings };
}

async function headerFrom(c, thai) {
  const h = env.makeCanvas(c.width, c.height * 0.2 | 0);
  h.getContext('2d').drawImage(c, 0, -c.height * 0.06);
  const r = await thai(h), t = r.data.text || r.data.blocks?.map(b => b.text).join('\n') || '', q = t.replace(/ /g, '');
  return { owner: q.match(/(นาย|นางสาว|นาง|น\.ส\.)([ก-๙]{4,})/)?.[0].replace(/เลขที่.*|เลขทอ.*|สาขา.*/, '') || null, no: q.match(/\d{3}-\d-\d{5}-\d|\d{3}-\d{6}-\d/)?.[0] || null, raw: t };
}
