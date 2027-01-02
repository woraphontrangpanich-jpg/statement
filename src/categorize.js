// Who was paid, and what for. Matching is fuzzy on purpose: scanned statements
// come back with a wrong letter here and there.
import { WORDS, MORE } from './words.js';
export const CATS = {
  shop:    { name: 'ช้อปออนไลน์', short: 'ช้อปออนไลน์' },
  deliver: { name: 'สั่งเดลิเวอรี', short: 'เดลิเวอรี' },
  food:    { name: 'กินข้าว คาเฟ่ ของหวาน', short: 'กินนอกบ้าน' },
  mart:    { name: 'ซูเปอร์และร้านสะดวกซื้อ', short: 'ซูเปอร์' },
  card:    { name: 'จ่ายบิลบัตรเครดิต', short: 'บัตรเครดิต' },
  travel:  { name: 'เที่ยวและแลกเงิน', short: 'เที่ยว' },
  people:  { name: 'โอนให้คน', short: 'โอนให้คน' },
  wallet:  { name: 'เติมวอลเล็ต', short: 'วอลเล็ต' },
  linepay: { name: 'LINE Pay ไม่บอกร้าน', short: 'LINE Pay' },
  fun:     { name: 'เกม หนัง โดเนต', short: 'บันเทิง' },
  store:   { name: 'ห้างและหน้าร้าน', short: 'หน้าร้าน' },
  move:    { name: 'รถไฟฟ้า น้ำมัน ที่จอดรถ', short: 'เดินทาง' },
  bill:    { name: 'มือถือ ประกัน ราชการ', short: 'บิลประจำ' },
  home:    { name: 'บ้าน ค่าเช่า ของแต่งบ้าน', short: 'บ้าน' },
  health:  { name: 'หมอ ยา ฟิตเนส ความงาม', short: 'สุขภาพ' },
  loan:    { name: 'ผ่อนของ คืนเงินกู้', short: 'ผ่อน/หนี้' },
  sub:     { name: 'แอปและบริการรายเดือน', short: 'รายเดือน' },
  learn:   { name: 'ค่าเทอม คอร์ส หนังสือ', short: 'เรียน' },
  give:    { name: 'ทำบุญ บริจาค', short: 'ทำบุญ' },
  cash:    { name: 'ถอนเงินสด', short: 'เงินสด' },
  other:   { name: 'statement ไม่บอกว่าอะไร', short: 'ไม่ระบุ' },
};
// Not spending: money that only moved between the owner's own pockets.
export const ASIDE = { own: 'โอนเข้าบัญชีตัวเอง', pass: 'เงินก้อนที่ผ่านบัญชีเฉย ๆ', invest: 'ลงทุน', cardpay: 'จ่ายบิลบัตรที่ใส่ใบแจ้งยอดมาแล้ว' };

// here: true = the payer was physically in Thailand when this happened.
const M = (label, cat, pats, here) => ({ label, cat, here: !!here, pats: pats.map(squash) });
function squash(s) { return s.toLowerCase().replace(/[^a-z0-9ก-๙]/g, ''); }
const RULES = [
  M('Shopee', 'shop', ['ชำระสินค้าช้อปปี้', 'paymenttoshopee', 'paymentloshop', 'paymentioshapes', 'payment105', 'shopeepay']),
  M('TikTok Shop', 'shop', ['tiktokshopseller', 'tiktoklive', 'บิลtiktok']),
  M('Lazada', 'shop', ['lazada']), M('Flash Pay', 'shop', ['flashpayco']),
  M('LINE MAN', 'deliver', ['linemanqrby', 'บิลlineman'], true),
  M('Grab', 'deliver', ['grabpay', 'grabtaxi', 'grabfood'], true), M('foodpanda', 'deliver', ['foodpanda'], true), M('Robinhood', 'deliver', ['purpleventures'], true), M('ShopeeFood', 'deliver', ['shopeefood'], true),
  M('PLANET SCB (บัตรเที่ยว)', 'travel', ['planetscbcard']), M('Agoda', 'travel', ['agoda']), M('Klook', 'travel', ['klooktravel']),
  M('ซูเปอร์ริช แลกเงิน', 'travel', ['ซุปเปอร์ริชเคอเรนซี่', 'superrich'], true), M('YouTrip', 'travel', ['youtrip']), M('Booking.com', 'travel', ['bookingcom']), M('Trip.com', 'travel', ['tripcom']), M('AirAsia', 'travel', ['airasia']), M('การบินไทย', 'travel', ['thaiairways', 'การบินไทย']),
  M('บัตรเครดิต CardX', 'card', ['ddrcardx', 'cardxcompay']), M('บัตรเครดิต SCB', 'card', ['creditcarddivision']), M('บัตรเครดิต KTC', 'card', ['krungthaicard']),
  M('Wongnai Merchant', 'food', ['wongnaimerchant'], true), M('LINE Pay ที่ร้าน', 'food', ['linepaymerchant'], true),
  M('Dairy Queen', 'food', ['minordqlimited'], true), M("Swensen's", 'food', ['swensensthai'], true), M('Mister Donut / Dunkin', 'food', ['goldendonuts'], true), M('Minor Food', 'food', ['minorfoodholding'], true),
  M('โจนส์สลัด', 'food', ['โจนส์สลัด'], true), M('ครีมเมอรี่', 'food', ['บิลครีมเมอรี่'], true), M('แมคโดนัลด์', 'food', ['แมคโดนัลด์', 'mcdonald'], true), M('ฮะจิบัง ราเมน', 'food', ['thaihachiban'], true), M('MK สุกี้', 'food', ['เอ็มเคสุกี้'], true), M('มอสเบอร์เกอร์', 'food', ['มอสเบอร์เกอร์'], true), M('สุกียะ', 'food', ['สุคิยะ'], true), M('แบร์เฮาส์', 'food', ['แบร์เฮาส์'], true), M('Subway', 'food', ['mcpsubway'], true), M('โยกุรุโตะ', 'food', ['yoguruto', 'โยกุรุโตะ'], true), M('KFC', 'food', ['kfc'], true), M('สตาร์บัคส์', 'food', ['starbucks'], true), M('คาเฟ่ อเมซอน', 'food', ['อเมซอนqr', 'cafeamazon'], true),
  M('Terminal 21 พระราม 3', 'food', ['terminal21rama3', 'foodcourtt21'], true), M('เฮลตี้ แคล ช็อป', 'food', ['เฮลตี้แคลช็อป'], true), M('โทบิยะ ราเมน', 'food', ['โทบิยะราเมน'], true),
  M('Tops', 'mart', ['ท็อปส์เดลี่', 'topssco', 'topsc2b'], true), M('วิลล่า มาร์เก็ท', 'mart', ['วิลล่ามาร์เก็ท'], true), M('แม็คโคร / โลตัส', 'mart', ['cpaxtrapublic', 'บิลโลตัส'], true), M('Foodland', 'mart', ['foodlandsupermarket'], true), M('DON DON DONKI', 'mart', ['donkithailand'], true), M('ลอว์สัน', 'mart', ['ลอว์สัน', 'lawsonthai'], true), M('ตู้บุญเติม', 'mart', ['ร้านเวนดิ้งบายบุญเติม'], true), M('7-Eleven', 'mart', ['เคาน์เตอร์เซอร์วิส', 'cpall', 'เซเว่น'], true), M('CJ', 'mart', ['cj05'], true), M('Max Mart', 'mart', ['maxmart'], true), M('เลมอนฟาร์ม', 'mart', ['เลมอนฟาร์ม'], true), M('Big C', 'mart', ['bigcsuper'], true), M('Super Turtle', 'mart', ['superturtle'], true),
  M('The Mall', 'store', ['themallgroup', 'citymallgroup'], true), M('MUJI', 'store', ['mujiretail'], true), M('COM7', 'store', ['com7public'], true), M('ศูนย์การค้าเซ็นทรัล', 'store', ['centralpattana'], true), M('มินิโซ', 'store', ['มินิโซ'], true), M('โฟกัส สโตร์', 'store', ['โฟกัสสโตร์'], true), M('โซลสท', 'store', ['โซลสทเซ็นทรัล'], true), M('Asiatique (AWC)', 'store', ['awclifestyle'], true),
  M('BTS', 'move', ['btstimtvm'], true), M('MRT', 'move', ['qrpaymentatticket'], true), M('ปั๊มบางจาก', 'move', ['bangchakretail', 'bcmbcp'], true), M('ค่าที่จอดรถ', 'move', ['ksherparking', 'smartparking', 'parkingpha'], true),
  M('TIPME โดเนต', 'fun', ['tipme']), M('เติมเกม Xsolla', 'fun', ['kgpxsolla', 'บิลkgp']), M('เติมเกม MOL', 'fun', ['sipsmolpayment']), M('CYBERCLASHER', 'fun', ['cyberclasher']), M('SF Cinema', 'fun', ['sfcinema', 'เอสเอฟซีเนม่า'], true), M('EGV', 'fun', ['อีจีวีเอ็นเตอร์เทนเมนท์'], true), M('พิกเคิลบอล', 'fun', ['pickleball'], true), M('Zipevent', 'fun', ['zipevent']), M('AONA', 'fun', ['บิลaona', 'aona']), M('PERSEC3', 'fun', ['ksherpersec']), M('ลอตเตอรี่', 'fun', ['สำนักงานสลากกินแบ่ง']),
  M('ดีแทค', 'bill', ['dtacpostpaid']), M('AIS mPAY', 'bill', ['advancedmpay']), M('เมืองไทยประกันภัย', 'bill', ['เมืองไทยประกันภัย', 'เมืองไทยประกันภัยซื้อผ่าน']), M('กรมการขนส่ง', 'bill', ['สำนักงานขนส่ง'], true), M('ภาษีดอกเบี้ย', 'bill', ['จากระบบเงินฝาก']),
  M('LINE Pay', 'linepay', ['linepayqrby', 'บิลlinepay']),
  M('TrueMoney', 'wallet', ['truemoneywallet', 'truemoneycoltd', 'ทรูมันนี่']),
];
// Words that give a restaurant or stall away when no brand matched.
const FOODISH = ['ชา', 'ข้าว', 'กาแฟ', 'คาเฟ่', 'ก๋วย', 'หมู', 'ไก่', 'ชาบู', 'ราเมน', 'บุฟเฟ่', 'ขนม', 'ไข่หวาน', 'ซูชิ', 'อาหาร', 'ครัว', 'ตำ', 'ผัด', 'เต้าหู้', 'มะพร้าว', 'สุกี้', 'ฟู้ด', 'ฟู๊ด', 'เบเกอรี', 'ถุงเงิน', 'มณีshop', 'มั่งมีช้อป', 'linepay', 'truemoneyshop', 'food', 'cafe', 'coffee', 'bakery', 'mookata', 'shabu', 'eat', 'namcha', 'market', 'cheese', 'juic', 'salapao', 'catering', 'dessert', 'donut', 'baron', 'kitchen', 'restaurant', 'เบเวอเรจ', 'เบฟเวอเรจ', 'อัมพวา', 'ตะโก้', 'กะเพรา', 'ข้าวต้ม', 'khaotom', 'หมาล่า', 'พูราดัก', 'นายอ้วน', 'บีนส์', 'momandson', 'sousaku', 'isan', 'เพลิดาน่า', 'eatory', 'ealory', 'โทสต์', 'สเต็ก', 'ลิ้มฮะเฮง', 'samkok', 'krubkrop', 'silomedge', 'beverage', 'pizza', 'noodle', 'sushi', 'ramen', 'burger', 'ปิ้งย่าง', 'สตรีทฟู้ด', 'โภชนา', 'ดริ้งค์', 'บาร์', 'บุฟ', 'มั่งม'];

// Smallest number of edits to find pat inside text (Sellers' algorithm).
function within(text, pat) {
  let p = Array.from({ length: pat.length + 1 }, (_, i) => i), best = pat.length;
  for (let j = 1; j <= text.length; j++) {
    const c = [0];
    for (let i = 1; i <= pat.length; i++) c[i] = Math.min(p[i] + 1, c[i - 1] + 1, p[i - 1] + (pat[i - 1] === text[j - 1] ? 0 : 1));
    if (c[pat.length] < best) best = c[pat.length];
    p = c;
  }
  return best;
}
for (const [label, cat, pats, here] of MORE) RULES.push({ ...M(label, cat, pats, here), strict: true });
const KEYS = Object.entries(WORDS).flatMap(([cat, ws]) => ws.map(w => [squash(w), cat])).sort((a, b) => b[0].length - a[0].length);
// Short Latin words must stand alone, so "gas" does not match "Vegas".
const keyword = (d) => { const sq = squash(d), words = new Set(d.toLowerCase().split(/[^a-z0-9]+/)); const k = KEYS.find(([w]) => /^[a-z0-9]{1,5}$/.test(w) ? words.has(w) : sq.includes(w)); return k?.[1] || null; };
const COMPANY = /บจก|บริษัท|หจก|จำกัด|มหาชน|ห้างหุ้นส่วน|ร้าน|\bco\.?,?\s?ltd|limited|\bltd\b|\bplc\b|\bpcl\b|\binc\b|\bshop\b|\bstore\b|company|group|enterprise/i;
const cache = new Map();
function brand(sq) {
  if (cache.has(sq)) return cache.get(sq);
  let hit = null, score = 9;
  for (const r of RULES) for (const p of r.pats) {
    let e;
    if (sq.includes(p)) e = -p.length / 100;
    else if (p.length < (r.strict ? 12 : 6)) continue;
    else if (p === 'payment105') continue; // a known misreading, only as it stands
    // "payment" is in many names, so only the letters after it count as evidence.
    else { e = within(sq, p) / (p.startsWith('payment') ? p.length - 7 : p.length); if (e > (r.strict ? 0.15 : p.length > 9 ? 0.3 : 0.17)) continue; }
    if (e < score) { score = e; hit = r; }
  }
  cache.set(sq, hit);
  return hit;
}
const TITLES = /(นางสาว|นาง|นาย|น\.?\s?ส\.?|MR\.?|MISS|MS\.?)\s*/i;
const nameKey = (s) => s.replace(TITLES, '').replace(/[^a-zA-Zก-ฮ]/g, '').toLowerCase();

/** tx: [{bank,date,time,out,in,desc,kind}], owner: names on the statement */
export const NONAME = 'อ่านชื่อไม่ออก';
export function classify(tx, owner = []) {
  const own = owner.map(n => { const bare = n.replace(TITLES, '').trim(), first = bare.split(/\s+/)[0]; return { k: nameKey(n), first: squash(/\s/.test(bare) ? first : bare.slice(0, 5)) }; }).filter(o => o.k);
  // Families share a surname, so the first name has to match by itself.
  const sameFirst = (n, o) => { const t = squash(n.replace(TITLES, '')).slice(0, o.first.length + 1); return within(t, o.first) <= Math.floor(o.first.length * 0.3); };
  const isOwn = (n) => { const k = nameKey(n); return k.length > 5 && own.some(o => sameFirst(n, o) && within(k.length < o.k.length ? o.k : k, k.length < o.k.length ? k : o.k) <= Math.max(2, Math.min(k.length, o.k.length) * 0.25)); };
  const people = new Map();
  const list = tx.map((t, id) => {
    const r = { id, ...t }, d = t.desc, sq = squash(d), head = sq.slice(0, 14);
    const acct = d.match(/[xX×»«%*]\s?([0-9A-Z]{4})\b/)?.[1];
    if (t.in > 0) {
      r.who = d.replace(/^(รับ\S*\s?จาก|จาก|Transfer from)\s*/i, '').replace(/^([A-Z]{3,5}\s)?[xX]\d{4}\s*/, '');
      r.cat = isOwn(r.who) ? 'own' : 'income';
      return r;
    }
    const b = brand(sq);
    const toPerson = /^promptpay/.test(head) || within(head, 'promptpay') <= 3 || within(head, 'โอนไป') <= 1 || /^(transferto|transferout|trfto|โอนเงินออก|โอนเงินให้|โอนให้)/.test(head) || (acct && TITLES.test(d) && !/บิล|ชำระ|wid/i.test(d));
    if (toPerson && !(b && b.cat === 'move')) {
      let nm = d.search(TITLES) >= 0 ? d.slice(d.search(TITLES)) : acct ? d.slice(d.lastIndexOf(acct) + 4) : d.replace(/^\s*(promptpay|พร้อมเพย์|transfer to|transfer out|trf to( oth bk)?|โอนเงินออก|โอนเงินให้|โอนไป|โอนให้)\s*/i, '');
      nm = nm.replace(/^\s*(KBANK|SCB|BBL|KTB|BAY|TTB|GSB|BAAC|GHB|KKP|CIMB|UOB|LHB|พร้อมเพย์|PromptPay)\s+/i, '').replace(/\s+(ref|รหัสอ้างอิง).*$/i, '').trim();
      if (isOwn(nm)) { r.cat = 'own'; r.who = 'บัญชีตัวเอง'; return r; }
      const ds = d.replace(/\s/g, '');
      if (/บลจ|หลักทรัพย์จัดการ/.test(ds)) { r.cat = 'invest'; r.who = 'กองทุน'; return r; }
      if (COMPANY.test(nm)) { const hit = brand(squash(nm)); r.cat = hit?.cat || keyword(nm) || (/ร้าน/.test(nm) && FOODISH.some(w => squash(nm).includes(squash(w))) ? 'food' : 'other'); r.who = hit?.label || nm; r.here = hit?.here; return r; }
      const key = acct || nameKey(nm) || '?' + id;
      r.cat = 'people'; r.pkey = key;
      if (!people.has(key)) people.set(key, []);
      people.get(key).push(nm);
      return r;
    }
    if (within(sq, 'cardlessatm') <= 3 || /^terminalno/.test(sq) || /ถอนเงิน/.test(t.kind || '')) { r.cat = 'cash'; r.who = 'ตู้ ATM'; r.here = true; return r; }
    const inner = /line\s?pay|^\S*บิล/i.test(d) && d.match(/[({\[]\s*((?!ประเทศ)[ก-๙][ก-๙\s]{4,})/)?.[1];
    if (inner && (!b || b.cat === 'linepay' || b.cat === 'food' || b.cat === 'mart')) { r.cat = 'food'; r.who = b?.cat === 'food' && !/linepay/i.test(sq) ? b.label : inner.trim(); r.here = true; return r; }
    if (b) { r.cat = b.cat; r.who = b.label; r.here = b.here; return r; }
    if (/ดอกเบี้ย|ภาษี/.test(t.kind || '')) { r.cat = 'bill'; r.who = 'ภาษีดอกเบี้ย'; return r; }
    if (within(head, 'เติมเงิน') <= 3 ) { r.cat = 'wallet'; r.who = /plus/i.test(d) ? 'K PLUS Wallet' : /true/i.test(d) ? 'TrueMoney' : 'วอลเล็ตกรุงไทย'; return r; }
    if (within(sq, 'internet') <= 2 && sq.length < 26) { r.cat = 'other'; r.who = 'รายการผ่าน INTERNET'; return r; }
    if (/^(trftoothbk|trftosame|transfer|โอนเงิน|trf|โอน)$/.test(sq) || (!sq && /โอน/.test(t.kind || ''))) { r.cat = 'people'; r.who = NONAME; return r; }
    const key = keyword(d + ' ' + (t.kind || ''));
    const nm = d.replace(/^\S*?บิล\s*/, '').replace(/^เพื่อชำระ\s*Ref\s*\S+\s*/, '').trim();
    const sn = squash(nm);
    r.who = nm || 'ไม่ระบุ';
    if (key && !(key === 'store' && FOODISH.some(w => sn.includes(squash(w))))) { r.cat = key; r.here = ['mart', 'move', 'health'].includes(key); }
    else if (FOODISH.some(w => sn.includes(squash(w)))) { r.cat = 'food'; r.here = true; } else r.cat = 'other';
    return r;
  });
  // One spelling per person: the reading closest to all the others.
  const label = new Map();
  for (const [k, names] of people) {
    let best = names[0], bs = Infinity;
    for (const n of new Set(names)) { const s = names.reduce((a, m) => a + within(m + n, m === n ? n : n + '~') + (m.includes('+') ? 0 : 0) + (n.endsWith('+') ? 5 : 0), 0); if (s < bs) { bs = s; best = n; } }
    label.set(k, best.replace(/\+$/, '').trim() || NONAME);
  }
  // The same person can appear under two account numbers.
  const alias = new Map();
  for (const [k, n] of label) {
    if (n === NONAME) { alias.set(k, n); continue; }
    const nk = nameKey(n);
    const twin = [...alias.values()].find(v => { const a = nk, b = nameKey(v); const [s, l] = a.length < b.length ? [a, b] : [b, a]; return s.length > 5 && within(l, s) <= 1; });
    alias.set(k, twin || n);
  }
  for (const r of list) if (r.pkey) r.who = alias.get(r.pkey);
  // A single withdrawal funded by same-day deposits of the same size just passed through.
  for (const r of list) {
    if (!(r.out >= 200000)) continue;
    const inflow = list.filter(x => (x.acct ?? x.bank) === (r.acct ?? r.bank) && x.in && Math.abs(new Date(x.date) - new Date(r.date)) <= 2 * 864e5);
    const big = inflow.filter(x => x.in >= r.out * 0.1);
    if (Math.abs(big.reduce((s, x) => s + x.in, 0) - r.out) < r.out * 0.02) { r.cat = 'pass'; r.who = 'ถอนที่สาขา'; big.forEach(x => { x.cat = 'pass'; }); }
  }
  pairAccounts(list); applyLearned(list);
  // A card statement lists what the card bought, so the bill that paid it would count twice.
  const cards = new Set(list.filter(t => t.card).map(t => t.bank)), issuer = (w) => /cardx|scb/i.test(w) ? 'SCB' : /ktc/i.test(w) ? 'KTC' : /กสิกร|kbank/i.test(w) ? 'KBANK' : /กรุงศรี|ayudhya|first choice/i.test(w) ? 'BAY' : /ttb/i.test(w) ? 'TTB' : /กรุงเทพ|bbl/i.test(w) ? 'BBL' : /uob/i.test(w) ? 'UOB' : null;
  if (cards.size) for (const r of list) { if (r.cat === 'card' && cards.has(issuer(r.who))) r.cat = 'cardpay'; if (r.card && r.in) r.cat = 'cardpay'; }
  return list;
}

// Money leaving one uploaded account and landing in another is the owner's own, whatever the names say.
function pairAccounts(list) {
  const ins = list.filter(t => t.in && t.cat !== 'pass' && !t.card), mins = (t) => t.time ? +t.time.slice(0, 2) * 60 + +t.time.slice(3) : null, used = new Set();
  for (const o of [...list].sort((a, b) => (b.cat === 'own') - (a.cat === 'own'))) {
    if (!o.out || o.card || !['people', 'own', 'other'].includes(o.cat)) continue;
    const hit = ins.find(i => !used.has(i) && (i.acct ?? i.bank) !== (o.acct ?? o.bank) && i.date === o.date && Math.abs(i.in - o.out) < 0.006 && (mins(i) == null || mins(o) == null ? o.out >= 100 : Math.abs(mins(i) - mins(o)) <= 3));
    if (hit) { used.add(hit); o.cat = hit.cat = 'own'; o.who = hit.who = 'บัญชีตัวเอง'; delete o.pkey; }
  }
}

// What the visitor taught it. Only a scrambled number of the name is kept, never the name.
const STORE = 'learned-cats';
const hash = (s) => { let h = 2166136261; for (const c of squash(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
const learned = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
export function teach(who, cat) { const l = learned(); l[hash(who)] = cat; try { localStorage.setItem(STORE, JSON.stringify(l)); } catch { /* private window */ } }
function applyLearned(list) { const l = learned(); if (Object.keys(l).length) for (const t of list) if (t.out && t.who && t.who !== NONAME) { const c = l[hash(t.who)]; if (c && (CATS[c] || ASIDE[c])) t.cat = c; } }
