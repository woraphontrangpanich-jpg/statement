// Which bank a page is from. Only text above the first transaction counts: rows name other banks all the time.
export const BANKS = {
  KBANK: { name: 'กสิกรไทย', short: 'KBank', color: '#12a150', re: /กสิกร|kasikorn|kbank|k\s?plus/i },
  SCB: { name: 'ไทยพาณิชย์', short: 'SCB', color: '#6a3fb5', re: /ไทยพาณิชย์|siam commercial|\bscb\b/i },
  BBL: { name: 'กรุงเทพ', short: 'BBL', color: '#1e3f9e', re: /ธนาคารกรุงเทพ|bangkok bank|bualuang|\bbbl\b/i },
  KTB: { name: 'กรุงไทย', short: 'กรุงไทย', color: '#0a9fd8', re: /กรุงไทย|krung\s?thai|\bktb\b/i },
  BAY: { name: 'กรุงศรี', short: 'กรุงศรี', color: '#d9a400', re: /กรุงศรี|ayudhya|krungsri/i },
  TTB: { name: 'ทีทีบี', short: 'ttb', color: '#1a5fd0', re: /ทหารไทยธนชาต|tmbthanachart|\bttb\b|ทีทีบี/i },
  GSB: { name: 'ออมสิน', short: 'ออมสิน', color: '#e0418a', re: /ออมสิน|government savings|\bgsb\b|mymo/i },
  BAAC: { name: 'ธ.ก.ส.', short: 'ธ.ก.ส.', color: '#3f7d1f', re: /ธ\.?ก\.?ส|เพื่อการเกษตร|\bbaac\b/i },
  GHB: { name: 'อาคารสงเคราะห์', short: 'ธอส.', color: '#e07a1f', re: /อาคารสงเคราะห์|\bghb\b/i },
  KKP: { name: 'เกียรตินาคินภัทร', short: 'KKP', color: '#5a4a9c', re: /เกียรตินาคิน|kiatnakin|\bkkp\b|\bdime\b/i },
  LHB: { name: 'แลนด์ แอนด์ เฮ้าส์', short: 'LH Bank', color: '#4c6b7a', re: /แลนด์ แอนด์ เฮ้าส์|land and houses/i },
  CIMB: { name: 'ซีไอเอ็มบี', short: 'CIMB', color: '#a01f2d', re: /cimb|ซีไอเอ็มบี/i },
  UOB: { name: 'ยูโอบี', short: 'UOB', color: '#0b3a86', re: /\buob\b|ยูโอบี|united overseas/i },
  TISCO: { name: 'ทิสโก้', short: 'TISCO', color: '#2f6fb0', re: /tisco|ทิสโก้/i },
  KTC: { name: 'เคทีซี', short: 'KTC', color: '#c81e32', re: /\bktc\b|เคทีซี|บัตรกรุงไทย/i },
};
export function bankOf(head) {
  let best = null, at = Infinity;
  for (const [k, b] of Object.entries(BANKS)) { const m = head.search(b.re); if (m >= 0 && m < at) { at = m; best = k; } }
  return best || 'BANK';
}
export const bankName = (k) => BANKS[k]?.short || 'บัญชี';
const SPARE = ['#e4572e', '#2a7f9e', '#7a5c1e', '#8b3f8f'];
export const bankColor = (k, i = 0) => BANKS[k]?.color || SPARE[i % SPARE.length];
export const ACCT = /\d{3}-\d-\d{5}-\d|\d{3}-\d{6}-\d|[\dxX*]{3}-?[\dxX*]-?[\dxX*]{5}-?[\dxX*](?![\dxX*])|\b\d{12}\b/;
