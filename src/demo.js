// An invented person, so anyone can play before trusting the page with a real statement.
export function demo() {
  let s = 20690; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = (a) => a[r() * a.length | 0], p2 = (n) => String(n).padStart(2, '0');
  const tx = [], add = (acct, m, d, h, amt, desc, isIn, kind = '') => { const last = new Date(2026, m + 1, 0).getDate(); d = Math.floor(d); tx.push({ bank: acct, acct, date: `2026-${p2(m + 1)}-${p2(Math.min(d, last))}`, time: `${p2(h)}:${p2(r() * 60 | 0)}`, out: isIn ? 0 : Math.round(amt), in: isIn ? Math.round(amt) : 0, balance: null, kind, desc }); };
  const pals = ['น.ส. ใบบัว สมมติ', 'นาย ต้นกล้า สมมติ', 'น.ส. มะลิ สมมติ', 'นาย ภูผา สมมติ', 'น.ส. ฟ้าใส สมมติ'], eats = ['ร้านก๋วยเตี๋ยวเรือสมมติ', 'คาเฟ่ อเมซอน', 'ชานมสมมติ', 'สุกี้ตี๋น้อย', 'ร้านข้าวแกงสมมติ', 'MIXUE'];
  const evening = () => { const h = 11 + (r() * r() * 5 | 0) + (r() < 0.6 ? 8 : 0); return h > 23 ? h - 24 : h; };
  for (let m = 0; m < 12; m++) {
    const wild = [1, 1.1, 1.0, 1.5, 0.9, 0.7, 1, 0.95, 1.1, 1.2, 1.6, 1.9][m];
    add('KBANK', m, 25, 8, 32000 + (m === 11 ? 18000 : 0), 'เงินเดือน SALARY บริษัทสมมติ', true, 'เงินเดือน');
    add('KBANK', m, 26, 9, 9000, 'โอนไป SCB X2045 น.ส. มีนา ตัวอย่าง', false); add('SCB', m, 26, 9, 9000, 'รับโอนจาก KBANK x7781 น.ส. มีนา ตัวอย่าง', true);
    add('KBANK', m, 1, 10, 7500, 'ค่าเช่า หอพักสมมติ'); add('KBANK', m, 5, 12, 700 + r() * 500, 'การไฟฟ้านครหลวง'); add('KBANK', m, 6, 12, 599, 'ADVANCED INFO SERVICE'); add('SCB', m, 3, 7, 419, 'NETFLIX.COM'); add('SCB', m, 9, 7, 149, 'SPOTIFY');
    add('KBANK', m, 28, 20, 3000, 'โอนไป X9012 นาง แม่จ๋า ตัวอย่าง');
    for (let i = 0; i < 9 * wild; i++) add('SCB', m, 1 + r() * 30, r() < 0.45 ? pick([22, 23, 0, 1]) : evening(), 60 + r() * r() * 1900, 'Payment to Shopee');
    for (let i = 0; i < 8; i++) add('SCB', m, 1 + r() * 30, pick([12, 18, 19, 20, 21]), 90 + r() * 260, 'จ่ายบิล LINE MAN');
    for (let i = 0; i < 13; i++) add(pick(['KBANK', 'KBANK', 'SCB']), m, 1 + r() * 30, pick([8, 12, 12, 13, 17, 18, 19]), 45 + r() * 320, pick(eats));
    for (let i = 0; i < 9; i++) add('KBANK', m, 1 + r() * 30, evening(), 30 + r() * 210, '7-ELEVEN');
    for (let i = 0; i < 6; i++) { const w = r() < 0.5 ? 0 : r() * 5 | 0; add('KBANK', m, 1 + r() * 30, evening(), 80 + r() * 700, `โอนไป X${1200 + w * 17} ${pals[w]}`); }
    for (let i = 0; i < 3; i++) add('KBANK', m, 1 + r() * 30, 8, 100 + r() * 150, 'BTS SKYTRAIN rabbit card');
    if (r() < 0.5) add('SCB', m, 1 + r() * 30, 19, 250 + r() * 200, 'MAJOR CINEPLEX');
  }
  add('SCB', 3, 8, 21, 9800, 'AGODA'); add('SCB', 3, 9, 13, 12000, 'ซุปเปอร์ริชเคอเรนซี่ แลกเงิน'); add('SCB', 10, 11, 0, 4300, 'Payment to Shopee'); add('SCB', 11, 12, 0, 5200, 'Payment to Shopee');
  const kept = tx.filter(t => !(t.date > '2026-04-10' && t.date < '2026-04-17')).sort((a, b) => a.date + a.time < b.date + b.time ? -1 : 1);
  return { tx: kept, owner: ['น.ส. มีนา ตัวอย่าง'], accounts: [{ id: 'KBANK', bank: 'KBANK', type: 'bank', name: 'เงินเดือน' }, { id: 'SCB', bank: 'SCB', type: 'bank', name: 'ไว้ใช้' }], demo: true };
}
