/* ELLAMSA ERP SYSTEM – المحرك المشترك (لوحة الإدارة + شاشة الكاشير + تطبيق المندوب)
   نظام تصنيع وتجارة مستحضرات التجميل: بيع قطاعي بالفروع، وبيع جملة للموزعين والصيدليات والمحلات، وتوزيع بالمناديب
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
const DEV = { name: 'Mohammad Aldeeb', brand: 'ALDEEB Data Analysis', mobile: '01066660553', whatsapp: '01508666176', email: 'info@aldeebdata.com', site: 'aldeebdata.com', line: 'Developed and provided by : Mohammad Aldeeb' };
const SYS = { name: 'ELLAMSA ERP SYSTEM', ver: '1.0', family: 'DEEB ERP' };
const KEY = 'DEEB_DEMO_LMS_v1', KEY_SEED = KEY + '_seed', KEY_OPS = KEY + '_ops', KEY_REV = KEY + '_rev', KEY_Q = KEY + '_queue', KEY_SRV = KEY + '_srv';
const CID = 'c' + Math.random().toString(36).slice(2, 9);
let DB = {}; let MODE = 'local'; let ONLINE = true; let QUEUE = []; let OPSN = 0;
const listeners = [];
function onData(fn) { listeners.push(fn); }
function emit(cols, remote) { _idx = {}; _stock = null; _bal = null; listeners.forEach(f => { try { f(cols, remote); } catch (e) { console.error(e); } }); }

/* ===== أدوات عامة ===== */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = x => Math.round((+x || 0) * 100) / 100;
const r3 = x => Math.round((+x || 0) * 1000) / 1000;
const pad = (n, l) => String(n).padStart(l, '0');
const dstr = d => { d = new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); };
const bizDay = ts => window.DEEB && DEEB.bizDay ? DEEB.bizDay(ts) : dstr(ts == null ? new Date() : ts);
const TODAY = () => bizDay(Date.now());
const addD = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return dstr(d); };
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5);
const money = x => (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = x => (+x || 0).toLocaleString('en-US', { maximumFractionDigits: 3 });
const kfmt = x => { x = +x || 0; return Math.abs(x) >= 1e6 ? (x / 1e6).toFixed(2) + ' مليون' : Math.abs(x) >= 1e3 ? (x / 1e3).toFixed(1) + ' ألف' : num(Math.round(x)); };
const tm = ts => new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
const dtm = ts => dstr(ts) + ' ' + tm(ts);
const dateAr = s => new Date(s + 'T00:00:00').toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const uid = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const CUR = 'ج.م';
const ROLES = { gm: 'المدير العام', manager: 'مدير الفرع', accountant: 'محاسب', treasurer: 'أمين الخزينة', store: 'أمين المخزن', supervisor: 'مشرف الصالة', cashier: 'كاشير', rep: 'مندوب مبيعات جملة' };
const PAYM = { cash: 'نقدي', visa: 'فيزا / بطاقة بنكية', insta: 'إنستاباي', voda: 'فودافون كاش', credit: 'آجل (على حساب العميل)', points: 'نقاط الولاء', coupon: 'كوبون' };
const PAYK = ['cash', 'visa', 'insta', 'voda', 'credit', 'points'];

/* ===== الفهارس ===== */
let _idx = {};
function byId(col, id) { if (!_idx[col]) { _idx[col] = new Map(); (DB[col] || []).forEach(d => _idx[col].set(d.id, d)); } return _idx[col].get(id); }
const S = () => DB.settings[0];
const nameOf = (col, id) => { const d = byId(col, id); return d ? d.name : (id || ''); };
let _bc = null;
function barcodeIdx() { if (_idx._bc) return _idx._bc; const m = new Map(); DB.items.forEach(it => { (it.bc || []).forEach(b => m.set(b, { it, unit: 'pc' })); if (it.cbc) m.set(it.cbc, { it, unit: 'ctn' }); if (it.plu) m.set('PLU' + it.plu, { it, unit: 'kg' }); }); return (_idx._bc = m); }

/* ===== التخزين والمزامنة =====
   الوضع المحلي: البيانات الأساسية تُولد حتميًا من تاريخ التهيئة، ويُحفظ سجل العمليات فقط (يوفر مساحة المتصفح).
   وضع السيرفر: السيرفر يحفظ قاعدة البيانات كاملة ويبث التغييرات لحظيًا لكل الأجهزة. */
function applyOp(o) {
  const arr = DB[o.col] || (DB[o.col] = []);
  if (o.op === 'put') { const i = arr.findIndex(d => d.id === o.doc.id); if (i >= 0) arr[i] = o.doc; else arr.push(o.doc); }
  else if (o.op === 'del') { const i = arr.findIndex(d => d.id === o.id); if (i >= 0) arr.splice(i, 1); }
}
function readOps() { try { return JSON.parse(localStorage.getItem(KEY_OPS) || '[]'); } catch (e) { return []; } }
function loadLocal() {
  const sd = +localStorage.getItem(KEY_SEED);
  if (!sd) return false;
  DB = buildSeed(sd); const ops = readOps(); ops.forEach(applyOp); OPSN = ops.length; return true;
}
function seedLocal() { const t = dstr(new Date()) !== TODAY() ? new Date(TODAY() + 'T23:30:00').getTime() : Date.now(); localStorage.setItem(KEY_SEED, String(t)); localStorage.setItem(KEY_OPS, '[]'); DB = buildSeed(t); OPSN = 0; bumpRev(); }
function bumpRev() { try { localStorage.setItem(KEY_REV, String(Date.now()) + CID); } catch (e) { } }
function catchUpLocal() { const ops = readOps(); if (ops.length < OPSN) { loadLocal(); return true; } if (ops.length === OPSN) return false; ops.slice(OPSN).forEach(applyOp); OPSN = ops.length; return true; }
function commit(ops) {
  if (MODE === 'local') {
    catchUpLocal(); ops.forEach(applyOp);
    const all = readOps().concat(ops);
    try { localStorage.setItem(KEY_OPS, JSON.stringify(all)); OPSN = all.length; bumpRev(); }
    catch (e) { (window.DEEB && DEEB.toast ? DEEB.toast : alert)('امتلأت ذاكرة المتصفح. اضغط «إعادة البيانات التجريبية» أعلى الشاشة.', 1); }
  } else {
    ops.forEach(applyOp);
    ops.forEach(o => QUEUE.push(Object.assign({ cid: CID, qid: uid('q') }, o))); saveQueue(); flush();
  }
  emit([...new Set(ops.map(o => o.col))], false);
}
const put = (col, doc) => commit([{ op: 'put', col, doc }]);
const putMany = list => commit(list.map(([col, doc]) => ({ op: 'put', col, doc })));
const del = (col, id) => commit([{ op: 'del', col, id }]);
function saveQueue() { try { localStorage.setItem(KEY_Q, JSON.stringify(QUEUE)); } catch (e) { } }
let flushing = false;
async function flush() {
  if (MODE !== 'server' || flushing || !QUEUE.length) return;
  flushing = true;
  try {
    const batch = QUEUE.slice(0, 200);
    const r = await fetch('api/ops', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cid: CID, ops: batch }) });
    if (r.ok) { const ids = new Set(batch.map(o => o.qid)); QUEUE = QUEUE.filter(o => !ids.has(o.qid)); saveQueue(); setOnline(true); } else setOnline(false);
  } catch (e) { setOnline(false); }
  flushing = false;
  if (QUEUE.length && ONLINE) setTimeout(flush, 300);
}
function setOnline(v) { if (ONLINE !== v) { ONLINE = v; emit(['_net'], true); } }
async function initStore() {
  if (typeof buildSeed !== 'function') throw new Error('ملف البيانات seed.js غير محمل');
  if (!window.DEEB_DEMO && location.protocol.startsWith('http')) {
    try {
      const r = await fetch('api/state', { cache: 'no-store' });
      if (r.ok) {
        MODE = 'server'; DB = await r.json();
        QUEUE = JSON.parse(localStorage.getItem(KEY_Q) || '[]'); QUEUE.forEach(applyOp);
        startStream(); flush(); setInterval(flush, 5000); window.addEventListener('online', flush);
        return;
      }
    } catch (e) {
      const cached = await idbGet('db');
      if (cached) { MODE = 'server'; ONLINE = false; DB = JSON.parse(cached); QUEUE = JSON.parse(localStorage.getItem(KEY_Q) || '[]'); QUEUE.forEach(applyOp); startStream(); setInterval(flush, 5000); return; }
    }
  }
  MODE = 'local';
  if (!loadLocal()) seedLocal();
  window.addEventListener('storage', e => { if (e.key === KEY_REV && catchUpLocal()) emit(['*'], true); });
}
function startStream() {
  const open = () => {
    const es = new EventSource('api/stream');
    es.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.type === 'ops') { if (m.cid !== CID) { m.ops.forEach(applyOp); emit([...new Set(m.ops.map(o => o.col))], true); } }
      else if (m.type === 'reset') fetch('api/state').then(r => r.json()).then(d => { DB = d; QUEUE = []; saveQueue(); emit(['*'], true); });
    };
    es.onopen = async () => { setOnline(true); try { const r = await fetch('api/state', { cache: 'no-store' }); DB = await r.json(); QUEUE.forEach(applyOp); emit(['*'], true); flush(); } catch (e) { } };
    es.onerror = () => setOnline(false);
  };
  open();
}
async function resetDemo() {
  if (MODE === 'server') { await fetch('api/reset', { method: 'POST' }); QUEUE = []; saveQueue(); const r = await fetch('api/state'); DB = await r.json(); }
  else seedLocal();
  emit(['*'], false);
}

/* نسخة محلية كاملة في IndexedDB لتعمل شاشة الكاشير دون اتصال حتى بعد إعادة فتح المتصفح */
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('ELLAMSA_ERP', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbSet(k, v) { try { const d = await idb(); d.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { } }
async function idbGet(k) { try { const d = await idb(); return await new Promise(res => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch (e) { return null; } }
let _cacheT = null; function cacheDB() { if (MODE !== 'server') return; if (_cacheT) return; _cacheT = setTimeout(() => { _cacheT = null; idbSet('db', JSON.stringify(DB)); }, 5000); }
onData(() => cacheDB());

/* ===== الأسعار والعروض ===== */
const TIERS = { office: 'الموزعين', trader: 'الصيدليات والسوبر ماركت', shop: 'محلات التجميل والعطارة' };
const TIERF = { office: 'wp', trader: 'tp', shop: 'sp' };
/* السعر حسب العميل: عميل الجملة يأخذ سعر شريحته (مكتب جملة / تاجر / محل)، والعميل القطاعي يأخذ سعر الفرع أو السعر الأساسي */
function tierOf(cust) { const c = cust && typeof cust === 'object' ? cust : cust ? byId('customers', cust) : null; return c && c.kind === 'credit' && c.cls ? c.cls : null; }
function priceOf(it, br, cust) { const tr = tierOf(cust); if (tr && it[TIERF[tr]]) return it[TIERF[tr]]; if (br) { const b = DB.bprices.find(p => p.br === br && p.item === it.id); if (b) return b.price; } return it.price; }
const varLabel = it => it ? (it.size || it.color ? `${esc(it.base || it.name)} <small style="color:#6d2a5a">${esc(it.color || '')}${it.size ? ' – عبوة ' + esc(it.size) : ''}</small>` : esc(it.name)) : '';
const modelItems = mid => DB.items.filter(i => i.model === mid);
function activePromos(br, ts) {
  ts = ts || Date.now(); const d = dstr(ts), h = new Date(ts).getHours();
  return DB.promos.filter(p => p.active && (!p.br || p.br === br) && (!p.from || p.from <= d) && (!p.to || p.to >= d) && (p.kind !== 'happy' || (h >= p.h1 && h < p.h2)));
}
const promoHits = (p, it) => p.target === 'item' ? p.ref === it.id : p.target === 'model' ? p.ref === it.model : p.target === 'dept' ? p.ref === it.dept : p.target === 'all';
/* حساب سلة البيع: الأسطر {item, qty, price, mdisc}، يعيد الخصومات وأسماء العروض لكل سطر */
function priceCart(lines, br, ts, cust) {
  /* عروض القطاعي لا تُطبق على فواتير الجملة: عميل الجملة يأخذ سعر شريحته فقط */
  const promos = tierOf(cust) ? [] : activePromos(br, ts);
  const out = lines.map(l => {
    const it = byId('items', l.item); const gross = r2(l.qty * l.price); let disc = 0; const notes = [];
    promos.forEach(p => {
      if (!promoHits(p, it)) return;
      if (p.kind === 'pct' || p.kind === 'happy') { const v = r2(gross * p.val / 100); if (v > disc) { disc = v; notes[0] = p.name; } }
      else if (p.kind === 'amt') { const v = r2(Math.min(gross, p.val * l.qty)); if (v > disc) { disc = v; notes[0] = p.name; } }
      else if (p.kind === 'bxgy' && !it.w) { const free = Math.floor(l.qty / (p.buy + p.get)) * p.get; const v = r2(free * l.price); if (v > disc) { disc = v; notes[0] = p.name; } }
    });
    const md = r2(l.mdisc || 0);
    return Object.assign({}, l, { gross, pdisc: disc, disc: r2(disc + md), net: r2(gross - disc - md), promo: notes[0] || '' });
  });
  const sub = r2(out.reduce((a, l) => a + l.gross, 0)); const ldisc = r2(out.reduce((a, l) => a + l.disc, 0));
  return { lines: out, sub, ldisc, net: r2(sub - ldisc) };
}
function couponValue(code, amount) {
  const c = DB.coupons.find(x => x.code.toUpperCase() === String(code || '').trim().toUpperCase());
  if (!c) throw new Error('رمز الكوبون غير صحيح.');
  if (!c.active || (c.to && c.to < TODAY())) throw new Error('الكوبون منتهي الصلاحية أو موقوف.');
  if (c.uses >= c.max) throw new Error('تم استنفاد الحد الأقصى لاستخدام الكوبون.');
  if (amount < c.min) throw new Error('الحد الأدنى للفاتورة لاستخدام الكوبون ' + money(c.min) + ' ' + CUR + '.');
  const v = c.kind === 'pct' ? Math.min(r2(amount * c.val / 100), c.cap || 1e9) : c.val;
  return { c, v: r2(v) };
}

/* ===== باركود الميزان: 21 + كود الصنف (5) + الوزن بالجرام (5) + رقم تحقق ===== */
function eanCheck(p) { let t = 0; for (let i = 0; i < 12; i++) t += +p[i] * (i % 2 ? 3 : 1); return (10 - t % 10) % 10; }
function makeScaleCode(plu, kg) { const p = (S().scale.prefix || '21') + pad(plu, 5) + pad(Math.round(kg * 1000), 5); return p + eanCheck(p); }
function parseCode(code) {
  code = String(code || '').trim(); if (!code) return null;
  const pre = S().scale.prefix || '21';
  if (code.length === 13 && code.startsWith(pre)) {
    const h = barcodeIdx().get('PLU' + code.slice(2, 7));
    if (h) return { it: h.it, qty: r3(+code.slice(7, 12) / 1000), unit: 'kg', scale: 1 };
  }
  const h = barcodeIdx().get(code); if (h) return { it: h.it, qty: h.unit === 'ctn' ? h.it.cpc : 1, unit: h.unit };
  const byCode = DB.items.find(i => i.id === code.toUpperCase() || i.plu === code); if (byCode) return { it: byCode, qty: 1, unit: byCode.w ? 'kg' : 'pc' };
  return null;
}

/* ===== المخزون: الحركات + المبيعات (تُخصم من مخزن العرض بأسلوب FEFO) ===== */
let _stock = null;
function stockIdx() {
  if (_stock) return _stock;
  const mv = new Map(); const add = (loc, it, b, q) => { const k = loc + '|' + it; let o = mv.get(k); if (!o) mv.set(k, o = { b: new Map(), sold: 0 }); o.b.set(b, (o.b.get(b) || 0) + q); };
  DB.moves.forEach(x => { if (x.from) add(x.from, x.item, x.batch, -x.qty); if (x.to) add(x.to, x.item, x.batch, x.qty); });
  /* البيع يُخصم من مخزن البيع بالفرع، والمرتجع (بطريقة الباهي) يدخل «مخزن المرتجعات» بالفرع ولا يعود للصالة إلا بعد الفحص والتحويل */
  DB.sales.forEach(s => { s.lines.forEach(l => { if (s.kind === 'R') { add(s.br + 'R', l[0], 'BT-' + l[0], l[1]); return; } const k = s.br + 'S|' + l[0]; let o = mv.get(k); if (!o) mv.set(k, o = { b: new Map(), sold: 0 }); o.sold += l[1]; }); });
  const res = new Map();
  mv.forEach((o, k) => {
    const bl = [...o.b.entries()].map(([b, q]) => ({ batch: b, qty: q, exp: (byId('batches', b) || {}).exp || '9999-12-31' })).sort((a, b) => a.exp < b.exp ? -1 : a.exp > b.exp ? 1 : 0);
    let rem = o.sold;
    for (const b of bl) { if (rem <= 0) break; const t = Math.min(Math.max(b.qty, 0), rem); b.qty -= t; rem -= t; }
    if (rem > 0 && bl.length) bl[bl.length - 1].qty -= rem; else if (rem > 0) bl.push({ batch: '', qty: -rem, exp: '9999-12-31' });
    if (rem < 0 && bl.length) bl[bl.length - 1].qty -= rem;
    res.set(k, { total: r3(bl.reduce((a, b) => a + b.qty, 0)), batches: bl.filter(b => Math.abs(b.qty) > 1e-6) });
  });
  return (_stock = res);
}
const stockAt = (loc, item) => (stockIdx().get(loc + '|' + item) || { total: 0 }).total;
const batchesAt = (loc, item) => (stockIdx().get(loc + '|' + item) || { batches: [] }).batches;
const branchStock = (br, item) => r3(stockAt(br + 'S', item) + stockAt(br + 'B', item));
const qtyTxt = (it, q) => it && it.w ? num(r3(q)) + ' كجم' : num(Math.round(q * 1000) / 1000) + ' ' + (it ? it.unit : '');
const locName = id => id === 'TRANSIT' ? 'بضاعة بالطريق' : nameOf('locations', id);
const retStock = (br, item) => stockAt(br + 'R', item);
function reorderList(br) {
  const out = [];
  DB.items.forEach(it => { if (!it.active) return; const q = branchStock(br, it.id); if (q <= it.min) out.push({ it, q, need: r3(Math.max(it.max - q, it.cpc || 1)) }); });
  return out;
}

/* ===== المبيعات والورديات ===== */
function saleCost(s) { return s.lines.reduce((a, l) => { const it = byId('items', l[0]); return a + (it ? it.cost : 0) * l[1]; }, 0); }
function nextNo(col, prefix, len) { let mx = 0; const field = 'no'; DB[col].forEach(d => { const v = String(d[field] || ''); if (v.startsWith(prefix)) { const m = v.match(/(\d+)$/); if (m) mx = Math.max(mx, +m[1]); } }); return prefix + pad(mx + 1, len || 6); }
function openShiftOf(reg) { return DB.shifts.find(s => s.reg === reg && s.status === 'open'); }
function openShift(o) {
  if (openShiftOf(o.reg)) throw new Error('توجد وردية مفتوحة على نقطة البيع هذه. يجب إقفالها أولًا.');
  const other = DB.shifts.find(s => s.cashier === o.cashier && s.status === 'open'); if (other) throw new Error('لدى الكاشير وردية مفتوحة على ' + nameOf('registers', other.reg) + '.');
  const sh = { id: uid('SH'), no: nextNo('shifts', 'و-', 5), br: o.br, reg: o.reg, cashier: o.cashier, date: TODAY(), openTs: Date.now(), opening: r2(o.opening), status: 'open' };
  put('shifts', sh); return sh;
}
function shiftSummary(sh) {
  const sales = DB.sales.filter(s => s.shift === sh.id);
  const o = { n: 0, nR: 0, gross: 0, ret: 0, disc: 0, items: 0, pays: {}, voids: DB.log.filter(l => l.shift === sh.id && l.kind === 'void').length, cust: 0 };
  PAYK.forEach(k => o.pays[k] = 0);
  sales.forEach(s => { const sg = s.kind === 'R' ? -1 : 1; if (s.kind === 'R') { o.nR++; o.ret += s.total; } else { o.n++; o.gross += s.total; o.disc += (s.ldisc || 0) + (s.idisc || 0); o.items += s.lines.length; if (s.cust) o.cust++; } PAYK.forEach(k => o.pays[k] += sg * (s.pays[k] || 0)); });
  Object.keys(o.pays).forEach(k => o.pays[k] = r2(o.pays[k]));
  o.feeCust = r2(sales.reduce((a, s) => a + (s.feeCust || 0), 0)); o.feeBiz = r2(sales.reduce((a, s) => a + (s.feeBiz || 0), 0));
  o.dexp = r2((DB.expenses || []).filter(e => e.shift === sh.id).reduce((a, e) => a + e.amount, 0));
  o.cpay = r2((DB.custPays || []).filter(p => p.shift === sh.id).reduce((a, p) => a + p.amount, 0));
  o.drawerLog = (DB.log || []).filter(l => l.shift === sh.id && l.kind === 'drawer'); o.drawers = o.drawerLog.length;
  o.net = r2(o.gross - o.ret); o.avg = o.n ? r2(o.gross / o.n) : 0; o.expected = r2(sh.opening + o.pays.cash + o.cpay - o.dexp);
  return o;
}
function closeShift(id, counted, denoms, note) {
  const sh = byId('shifts', id); if (!sh || sh.status !== 'open') throw new Error('الوردية غير مفتوحة.');
  const sm = shiftSummary(sh); const diff = r2(counted - sm.expected);
  const d = Object.assign({}, sh, { status: 'closed', closeTs: Date.now(), expected: sm.expected, counted: r2(counted), diff, denoms: denoms || null, note: note || '' });
  put('shifts', d); return d;
}
function handOver(id, treasurer) {
  const sh = byId('shifts', id); if (!sh || sh.status !== 'closed') throw new Error('يجب إقفال الوردية قبل تسليم النقدية.');
  if (sh.handTo) throw new Error('تم تسليم نقدية هذه الوردية من قبل.');
  const amt = r2(sh.counted - sh.opening); const ts = Date.now();
  putMany([['shifts', Object.assign({}, sh, { handTo: treasurer, handTs: ts, handed: amt })], ['treasury', { id: uid('T'), date: TODAY(), ts, acct: 'BX' + sh.br, dir: 1, amount: amt, cat: 'تسليم نقدية وردية', ref: sh.id, note: 'استلام من الكاشير ' + nameOf('users', sh.cashier) }]]);
}
/* حفظ فاتورة البيع أو المرتجع من الكاشير أو المحاكاة */
function saveSale(o) {
  const sh = byId('shifts', o.shift); if (!sh || sh.status !== 'open') throw new Error('لا توجد وردية مفتوحة. يرجى فتح الوردية أولًا.');
  if (!o.lines || !o.lines.length) throw new Error('الفاتورة لا تحتوي على أصناف.');
  const kind = o.kind || 'S'; const ts = o.ts || Date.now();
  const lines = o.lines.map(l => [l.item, r3(l.qty), r2(l.price), r2(l.disc || 0)]);
  const sub = r2(lines.reduce((a, l) => a + l[1] * l[2], 0)); const ldisc = r2(lines.reduce((a, l) => a + l[3], 0));
  const idisc = r2(o.idisc || 0); const total = r2(sub - ldisc - idisc);
  const pays = {}; let paid = 0; PAYK.forEach(k => { if (o.pays && +o.pays[k]) { pays[k] = r2(o.pays[k]); paid += pays[k]; } });
  paid = r2(paid);
  /* رسوم الفيزا والمحافظ: ما يدفعه العميل منها يُحصَّل فوق الفاتورة ولا يُعدّ ربحًا، وما يتحمله النشاط مصروف */
  const fees = {}; let feeCust = 0, feeBiz = 0;
  if (kind === 'S' && o.fees) Object.keys(o.fees).forEach(k => { const f = o.fees[k]; const a = r2(f && f.amt); if (!(a > 0)) return; if (!pays[k]) throw new Error('رسوم ' + (PAYM[k] || k) + ' بدون مبلغ مدفوع بهذه الطريقة.'); fees[k] = { amt: a, by: f.by === 'cust' ? 'cust' : 'biz' }; if (fees[k].by === 'cust') feeCust += a; else feeBiz += a; });
  feeCust = r2(feeCust); feeBiz = r2(feeBiz);
  if (kind === 'S') {
    if (paid + 0.009 < r2(total + feeCust)) throw new Error('المبلغ المدفوع أقل من قيمة الفاتورة' + (feeCust ? ' شاملة رسوم الدفع على العميل.' : '.'));
    const change = r2(paid - total - feeCust); if (change > 0) { if ((pays.cash || 0) < change) throw new Error('الباقي لا يُرد إلا من الدفع النقدي.'); pays.cash = r2(pays.cash - change); }
    const cu = o.cust ? byId('customers', o.cust) : null;
    if (pays.credit) { if (!cu || cu.kind !== 'credit') throw new Error('البيع الآجل متاح لعملاء الجملة (الموزعين والصيدليات والمحلات) فقط.'); if (custBal(cu.id) + pays.credit > cu.limit) throw new Error('تجاوز حد الائتمان للعميل (' + money(cu.limit) + ').'); }
    if (pays.points) { if (!cu || cu.kind !== 'loyal') throw new Error('الدفع بالنقاط يتطلب اختيار عميل برنامج الولاء.'); }
    o.change = change;
  }
  const br = sh.br; const no = nextNo('sales', br + '-');
  const cu = o.cust ? byId('customers', o.cust) : null;
  const earn = kind === 'S' && cu && cu.kind === 'loyal' ? Math.floor((total - (pays.points || 0)) / S().loyalty.earnPer) : 0;
  const redeemPts = pays.points ? Math.ceil(pays.points / S().loyalty.pointValue) : 0;
  const sale = { id: uid('S'), no, kind, br, reg: sh.reg, cashier: sh.cashier, shift: sh.id, ts, date: bizDay(ts), lines, sub, ldisc, idisc, total, pays, cust: o.cust || null, earn, redeem: redeemPts, src: o.src || 'pos', coupon: o.coupon || null, ref: o.ref || null, approvedBy: o.approvedBy || null, reason: o.reason || '', change: o.change || 0, fees: Object.keys(fees).length ? fees : null, feeCust, feeBiz, seller: o.seller || null, tier: tierOf(o.cust) || null, gps: o.gps || null, eta: kind === 'S' ? etaUUID(no, ts, total) : null, offline: MODE === 'server' && !ONLINE ? 1 : 0 };
  const ops = [['sales', sale]];
  if (cu && cu.kind === 'loyal' && (earn || redeemPts)) { const pts = (cu.points || 0) + earn - redeemPts; ops.push(['customers', Object.assign({}, cu, { points: pts, tier: pts > 450 ? 'ذهبي' : pts > 200 ? 'فضي' : 'برونزي' })]); }
  if (kind === 'R' && cu && cu.kind === 'loyal') { const orig = byId('sales', o.ref); const back = orig && orig.earn ? Math.min(cu.points, Math.floor(total / S().loyalty.earnPer)) : 0; if (back) ops.push(['customers', Object.assign({}, cu, { points: cu.points - back })]); }
  if (o.coupon) { const c = DB.coupons.find(x => x.code === o.coupon); if (c) ops.push(['coupons', Object.assign({}, c, { uses: c.uses + 1 })]); }
  if (o.approvedBy) ops.push(['log', { id: uid('L'), ts, kind: kind === 'R' ? 'return' : 'discount', shift: sh.id, br, user: sh.cashier, by: o.approvedBy, ref: sale.id, amount: kind === 'R' ? total : r2(ldisc + idisc), note: o.reason || '' }]);
  putMany(ops);
  return sale;
}
function etaUUID(no, ts, total) { let h = 0; const s = no + ts + total; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; let u = ''; let x = h; for (let i = 0; i < 32; i++) { x = (x * 1103515245 + 12345) >>> 0; u += '0123456789ABCDEF'[x >>> 28]; } return u.slice(0, 8) + '-' + u.slice(8, 12) + '-' + u.slice(12, 16) + '-' + u.slice(16, 20) + '-' + u.slice(20); }
function returnedQty(saleId, item) { let q = 0; DB.sales.forEach(s => { if (s.kind === 'R' && s.ref === saleId) s.lines.forEach(l => { if (l[0] === item) q += l[1]; }); }); return r3(q); }

/* ===== العملاء والموردون ===== */
let _bal = null;
function custBal(cid) {
  if (!_bal) { _bal = {}; DB.customers.forEach(c => _bal[c.id] = c.opening || 0); DB.sales.forEach(s => { if (s.pays.credit && s.cust) _bal[s.cust] = (_bal[s.cust] || 0) + (s.kind === 'R' ? -1 : 1) * s.pays.credit; }); DB.custPays.forEach(p => _bal[p.cust] = (_bal[p.cust] || 0) - p.amount); }
  return r2(_bal[cid] || 0);
}
function custTx(cid) {
  const c = byId('customers', cid); const out = [];
  if (c && c.opening) out.push({ date: c.openingDate, ts: 0, desc: 'رصيد افتتاحي', debit: c.opening, credit: 0 });
  DB.sales.forEach(s => { if (s.cust === cid && s.pays.credit) out.push({ date: s.date, ts: s.ts, desc: (s.kind === 'S' ? 'فاتورة بيع آجل ' : 'مرتجع ') + s.no + ' – ' + nameOf('branches', s.br), debit: s.kind === 'S' ? s.pays.credit : 0, credit: s.kind === 'R' ? s.pays.credit : 0 }); });
  DB.custPays.forEach(p => { if (p.cust === cid) out.push({ date: p.date, ts: 1, desc: 'سند تحصيل ' + p.no + ' ' + (p.note || ''), debit: 0, credit: p.amount }); });
  out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts - b.ts);
  let bal = 0; out.forEach(x => { bal = r2(bal + x.debit - x.credit); x.bal = bal; }); return out;
}
function supTx(sid) {
  const s = byId('suppliers', sid); const out = [];
  if (s && s.opening) out.push({ date: addD(DB.pos[0] ? DB.pos[0].date : TODAY(), -3), desc: 'رصيد افتتاحي', debit: 0, credit: s.opening });
  DB.grns.forEach(g => { if (g.sup === sid) out.push({ date: g.date, desc: 'استلام بضاعة ' + g.no + ' – فاتورة المورد ' + g.supInv, debit: 0, credit: g.total, due: addD(g.date, s.terms || 0) }); });
  DB.preturns.forEach(p => { if (p.sup === sid) out.push({ date: p.date, desc: 'مرتجع مشتريات ' + p.no, debit: p.total, credit: 0 }); });
  DB.supPays.forEach(p => { if (p.sup === sid) out.push({ date: p.date, desc: 'سداد ' + p.no + ' ' + (p.note || ''), debit: p.amount, credit: 0 }); });
  out.sort((a, b) => a.date < b.date ? -1 : 1); let bal = 0; out.forEach(x => { bal = r2(bal + x.credit - x.debit); x.bal = bal; }); return out;
}
const supBal = sid => { const t = supTx(sid); return t.length ? t[t.length - 1].bal : 0; };
function supAging(sid) {
  const s = byId('suppliers', sid); const tx = supTx(sid); let paid = tx.reduce((a, x) => a + x.debit, 0); const b = { a0: 0, a30: 0, a60: 0, a90: 0, total: 0, overdue: 0 };
  tx.filter(x => x.credit > 0).forEach(x => { let rem = x.credit; const t = Math.min(rem, paid); rem -= t; paid -= t; if (rem <= 0.005) return; const age = dayDiff(TODAY(), x.date); const k = age <= 30 ? 'a0' : age <= 60 ? 'a30' : age <= 90 ? 'a60' : 'a90'; b[k] += rem; b.total += rem; if (x.due && x.due < TODAY()) b.overdue += rem; });
  return b;
}
const acctBal = acct => r2(DB.treasury.filter(t => t.acct === acct).reduce((a, t) => a + t.dir * t.amount, 0));

/* ===== تجميعات التحليل ===== */
function aggSales(sales, keyFn) {
  const m = {};
  sales.forEach(s => {
    const sg = s.kind === 'R' ? -1 : 1; const share = s.sub - s.ldisc > 0 ? (s.total) / (s.sub - s.ldisc) : 1;
    s.lines.forEach(l => {
      const k = keyFn(s, l); if (k == null) return; const it = byId('items', l[0]) || { cost: 0 };
      const o = m[k] || (m[k] = { key: k, sales: 0, cost: 0, qty: 0, lines: 0, ret: 0 });
      const v = (l[1] * l[2] - l[3]) * share; o.sales += sg * v; o.cost += sg * it.cost * l[1]; o.qty += sg * l[1]; o.lines++; if (sg < 0) o.ret += v;
    });
  });
  return Object.values(m).map(o => Object.assign(o, { sales: r2(o.sales), cost: r2(o.cost), profit: r2(o.sales - o.cost), margin: o.sales ? r2(100 * (o.sales - o.cost) / o.sales) : 0 })).sort((a, b) => b.sales - a.sales);
}
function totals(sales) {
  const o = { n: 0, net: 0, ret: 0, nR: 0, cost: 0, disc: 0, cust: 0 };
  sales.forEach(s => { if (s.kind === 'R') { o.nR++; o.ret += s.total; o.net -= s.total; o.cost -= saleCost(s); } else { o.n++; o.net += s.total; o.cost += saleCost(s); o.disc += s.ldisc + s.idisc; if (s.cust) o.cust++; } });
  o.net = r2(o.net); o.profit = r2(o.net - o.cost); o.avg = o.n ? r2((o.net + o.ret) / o.n) : 0; o.margin = o.net ? r2(100 * o.profit / o.net) : 0; return o;
}

/* ===== الهوية والطباعة والتصدير ===== */
function companyBlock(small) {
  const c = S().company;
  return `<div class="cobox"><img src="logo.svg" alt="ELLAMSA" style="width:${small ? 40 : 60}px;height:${small ? 40 : 60}px"><div><b style="font-size:${small ? 13 : 18}px">${esc(c.name)} – ${esc(c.en)}</b><div style="font-size:11px">${esc(c.slogan)}</div>${small ? '' : `<div style="font-size:11px">${esc(c.address)} – الخط الساخن ${esc(c.hotline)}</div>`}</div></div>`;
}
function devFooter() { return `<div class="devfoot"><img src="aldeeb.jpg" alt="ALDEEB Data Analysis"><div><b>${DEV.line}</b><div>ALDEEB Data Analysis – <a href="https://${DEV.site}">${DEV.site}</a> – <a href="mailto:${DEV.email}">${DEV.email}</a> – موبايل <a href="tel:+2${DEV.mobile}">${DEV.mobile}</a> – واتساب <a href="https://wa.me/2${DEV.whatsapp}">${DEV.whatsapp}</a></div></div></div>`; }
/* بلوك المطور: في النسخة التجريبية يأتي من demo.js، وفي النسخة الحقيقية من devFooter */
function devHTMLf(small) { return window.DEEB_DEMO && DEEB_DEMO.devHTML ? DEEB_DEMO.devHTML(small) : devFooter(); }
const PRINT_CSS = `*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}.devfoot a{color:#0b5c8a;text-decoration:none}body{font-family:Tahoma,Arial,sans-serif;direction:rtl;margin:0;padding:14px;color:#111}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #999;padding:4px 6px;text-align:right}th{background:#6d2a5a;color:#fff}tfoot td{font-weight:bold;background:#f3f3f3}.cobox{display:flex;gap:10px;align-items:center}.head{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #c9935a;padding-bottom:8px;margin-bottom:10px}.devfoot{display:flex;gap:8px;align-items:center;border-top:2px solid #c9a227;margin-top:14px;padding-top:6px;font-size:10px;color:#333}.devfoot img{width:70px;height:44px;object-fit:cover;border-radius:4px}h2{margin:4px 0;font-size:17px;color:#6d2a5a}.meta{font-size:12px;margin:6px 0}@media print{.noprint{display:none}}`;
function openPrint(title, body, opts) {
  opts = opts || {};
  const w = window.open('', '_blank'); if (!w) { alert('يرجى السماح بالنوافذ المنبثقة للطباعة.'); return; }
  const base = location.href.replace(/[^/]*$/, '').replace(/#.*$/, '');
  w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="${base}"><title>${esc(title)}</title><style>${PRINT_CSS}${opts.css || ''}</style></head><body>${opts.raw ? body : `<div class="head">${companyBlock()}<div style="text-align:left"><h2>${esc(title)}</h2><div class="meta">تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}${opts.sub ? '<br>' + opts.sub : ''}</div></div></div>${body}${devFooter()}`}<div class="noprint" style="margin-top:12px;text-align:center"><button onclick="print()" style="padding:8px 26px;font-size:15px">طباعة / حفظ PDF</button></div></body></html>`);
  w.document.close(); if (window.DEEB) DEEB.watchPrint(w, opts.autoClose != null ? opts.autoClose : (opts.raw && /80mm/.test(opts.css || ''))); if (!opts.noAuto) setTimeout(() => { try { w.focus(); w.print(); } catch (e) { } }, 700);
}
function tableHTML(cols, rows, foot) {
  const v = (c, r) => c.x ? c.x(r) : c.m ? money(r[c.k]) : c.n ? num(r[c.k]) : esc(r[c.k]);
  return `<table><thead><tr>${cols.map(c => `<th>${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${v(c, r)}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${cols.map(c => `<td>${foot[c.k] == null ? '' : c.m ? money(foot[c.k]) : esc(foot[c.k])}</td>`).join('')}</tr></tfoot>` : ''}</table>`;
}
function exportXLS(title, cols, rows, foot) {
  const c = S().company;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>تقرير</x:Name><x:WorksheetOptions><x:DisplayRightToLeft/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--><style>th{background:#6d2a5a;color:#fff}td,th{border:1px solid #999}</style></head><body dir="rtl"><table><tr><td colspan="${cols.length}" style="font-size:16px;font-weight:bold">${esc(c.name)} – ${esc(title)}</td></tr><tr><td colspan="${cols.length}">تاريخ الاستخراج: ${new Date().toLocaleString('ar-EG')}</td></tr></table>${tableHTML(cols.map(x => Object.assign({}, x, { x: null })), rows, foot)}<table><tr><td colspan="${cols.length}">${DEV.line} – ${DEV.mobile} – ${DEV.email}</td></tr></table></body></html>`;
  const blob = new Blob(['﻿' + html], { type: 'application/vnd.ms-excel' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = title.replace(/[\\/:*?"<>|]/g, '-') + '.xls'; document.body.appendChild(a); a.click(); a.remove();
}
function qrSVG(text, cell) {
  try { const q = qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(text))); q.make(); return q.createSvgTag({ cellSize: cell || 2, margin: 0 }); } catch (e) { return ''; }
}
function etaQRText(s) { const c = S().company; return `https://invoicing.eta.gov.eg/receipts/search/${s.eta}/share/${s.ts}#Total=${s.total}&Seller=${c.taxNo.replace(/-/g, '')}`; }
function receiptHTML(s) {
  const c = S().company; const b = byId('branches', s.br) || {}; const cu = s.cust ? byId('customers', s.cust) : null; const R = s.kind === 'R';
  const L = s.lines.map(l => { const it = byId('items', l[0]) || {}; return `<div class="rl"><div>${esc(it.base || it.name)}${it.size ? ' – ' + esc(it.color) + ' – ' + esc(it.size) : ''}</div><div class="rr"><span>${it.w ? num(l[1]) + ' كجم' : num(l[1])} × ${money(l[2])}</span><b>${money(l[1] * l[2])}</b></div>${l[3] ? `<div class="rr ds"><span>خصم</span><span>-${money(l[3])}</span></div>` : ''}</div>`; }).join('');
  const P = PAYK.filter(k => s.pays[k]).map(k => `<div class="rr"><span>${PAYM[k]}</span><span>${money(s.pays[k])}</span></div>`).join('');
  return `<div class="rc"><div style="text-align:center"><img src="logo.svg" style="width:54px;height:54px"><div style="font-size:15px"><b>${esc(c.name)} – ${esc(c.en)}</b></div><div>${esc(b.name)} – ${esc(b.addr || '')}</div><div>هاتف ${esc(b.phone || '')} – الخط الساخن ${esc(c.hotline)}</div><div>رقم التسجيل الضريبي: ${esc(c.taxNo)}</div>
  <div class="dl"></div><b style="font-size:13px">${R ? 'إيصال مرتجع مبيعات' : 'إيصال بيع'} رقم ${esc(s.no)}</b><div>${dtm(s.ts)} – ${esc(nameOf('registers', s.reg))}</div><div>الكاشير: ${esc(nameOf('users', s.cashier))}${s.seller && s.seller !== s.cashier ? ' – البائع: ' + esc(nameOf('users', s.seller)) : ''}</div>${R && s.ref ? `<div>عن الفاتورة: ${esc((byId('sales', s.ref) || {}).no || '')}</div>` : ''}</div>
  <div class="dl"></div>${L}<div class="dl"></div>
  <div class="rr"><span>الإجمالي قبل الخصم</span><span>${money(s.sub)}</span></div>${s.ldisc ? `<div class="rr"><span>خصومات العروض</span><span>-${money(s.ldisc)}</span></div>` : ''}${s.idisc ? `<div class="rr"><span>خصم الفاتورة${s.coupon ? ' (كوبون ' + esc(s.coupon) + ')' : ''}</span><span>-${money(s.idisc)}</span></div>` : ''}
  <div class="rr big"><span>الصافي</span><b>${money(s.total)} ${CUR}</b></div>${s.feeCust ? `<div class="rr"><span>رسوم الدفع الإلكتروني</span><span>${money(s.feeCust)}</span></div><div class="rr"><span>الإجمالي المدفوع</span><b>${money(r2(s.total + s.feeCust))}</b></div>` : ''}<div class="dl"></div>${P}${s.change ? `<div class="rr"><span>الباقي للعميل</span><span>${money(s.change)}</span></div>` : ''}
  ${cu ? `<div class="dl"></div><div>العميل: ${esc(cu.name)}${s.tier ? ' – ' + esc(TIERS[s.tier]) : ''}</div>${cu.kind === 'loyal' ? `<div class="rr"><span>نقاط مكتسبة</span><span>${s.earn}</span></div>${s.redeem ? `<div class="rr"><span>نقاط مستبدلة</span><span>${s.redeem}</span></div>` : ''}<div class="rr"><span>رصيد النقاط</span><span>${cu.points}</span></div>` : `<div class="rr"><span>رصيد الحساب</span><span>${money(custBal(cu.id))}</span></div>`}` : ''}
  <div class="dl"></div><div style="text-align:center">${s.eta ? `<div style="font-size:10px">الإيصال الإلكتروني – منظومة الإيصال الإلكتروني المصرية</div><div class="qr">${qrSVG(etaQRText(s), 2)}</div><div style="font-size:8.5px;direction:ltr">UUID: ${s.eta}</div>` : ''}
  <div style="margin-top:4px;font-size:10px">كود الفاتورة للإرجاع (يُمسح بالإسكانر)</div><div class="qr" style="width:20mm;margin:auto">${qrSVG(s.no, 2)}</div><div style="margin-top:4px">الأسعار شاملة ضريبة القيمة المضافة</div><div>الاستبدال والاسترجاع خلال ${(S().returns || {}).days || 14} يومًا بالإيصال وبحالة العبوة الأصلية</div><b>شكرًا لتسوقكم معنا</b><div class="dl"></div><div style="font-size:9px">Developed and provided by : Mohammad Aldeeb<br>ALDEEB Data Analysis – ${DEV.site} – ${DEV.mobile}</div></div></div>`;
}
const RECEIPT_CSS = `@page{size:80mm auto;margin:2mm}body{padding:0}.rc{width:74mm;margin:auto;font-size:11.5px;line-height:1.45}.dl{border-top:1px dashed #000;margin:5px 0}.rr{display:flex;justify-content:space-between;gap:6px}.rr.big{font-size:15px;margin-top:3px}.rr.ds{color:#444;font-size:10.5px}.rl{margin:2px 0}.qr svg{width:30mm;height:30mm;margin:4px auto;display:block}`;
function printReceipt(s) { openPrint('إيصال ' + s.no, receiptHTML(s), { raw: true, css: RECEIPT_CSS }); }
/* فاتورة الجملة A5 (العبوة الافتراضي لفواتير الجملة والمناديب): الأصناف مجمعة بالمنتج والنوع مع توزيع العبوات */
function invoiceA5HTML(s) {
  const c = S().company; const b = byId('branches', s.br) || {}; const cu = s.cust ? byId('customers', s.cust) : null; const R = s.kind === 'R';
  const g = {}; s.lines.forEach(l => { const it = byId('items', l[0]) || { name: l[0] }; const k = (it.model || it.id) + '|' + (it.color || '') + '|' + l[2]; const o = g[k] || (g[k] = { name: it.base || it.name, color: it.color || '', price: l[2], sizes: [], qty: 0, disc: 0 }); o.sizes.push((it.size || '') + '×' + num(l[1])); o.qty += l[1]; o.disc += l[3]; });
  const rows = Object.values(g); const pcs = rows.reduce((a, r) => a + r.qty, 0);
  const bal = cu && cu.kind === 'credit' ? custBal(cu.id) : null;
  return `<div class="a5">
  <div class="hd"><img src="logo.svg"><div><b style="font-size:16px">${esc(c.name)} – ${esc(c.en)}</b><div>${esc(b.name)} – ${esc(b.addr || '')} – هاتف ${esc(b.phone || '')}</div><div>رقم التسجيل الضريبي: ${esc(c.taxNo)} – ${esc(c.cr)}</div></div>
  <div class="tt">${R ? 'فاتورة مرتجع جملة' : 'فاتورة بيع جملة'}<br><b>${esc(s.no)}</b></div><div style="width:17mm;flex:0 0 17mm" title="كود الفاتورة للإرجاع">${qrSVG(s.no, 2).replace('<svg', '<svg style="width:17mm;height:17mm"')}</div></div>
  <table class="inf"><tr><td>التاريخ: <b>${dtm(s.ts)}</b></td><td>العميل: <b>${esc(cu ? cu.name : 'نقدي')}</b>${s.tier ? ' – شريحة ' + esc(TIERS[s.tier]) : ''}</td></tr>
  <tr><td>${s.src === 'rep' ? 'المندوب' : 'المحرر'}: <b>${esc(nameOf('users', s.cashier))}</b></td><td>${cu && cu.phone ? 'الهاتف: ' + esc(cu.phone) : ''}${R && s.ref ? ' – عن الفاتورة: <b>' + esc((byId('sales', s.ref) || {}).no || '') + '</b>' : ''}</td></tr></table>
  <table class="ln"><thead><tr><th>م</th><th>المنتج</th><th>النوع</th><th>العبوات × الكمية</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.color)}</td><td style="direction:ltr;text-align:right">${esc(r.sizes.join('  '))}</td><td>${num(r.qty)}</td><td>${money(r.price)}</td><td><b>${money(r.qty * r.price - r.disc)}</b></td></tr>`).join('')}</tbody></table>
  <table class="tot"><tr><td>عدد العبوات: <b>${num(pcs)}</b></td><td>الإجمالي: <b>${money(s.sub)}</b></td>${s.ldisc + s.idisc ? `<td>الخصم: <b>${money(s.ldisc + s.idisc)}</b></td>` : ''}<td class="net">الصافي: <b>${money(s.total)} ${CUR}</b></td></tr>
  <tr><td colspan="4">${PAYK.filter(k => s.pays[k]).map(k => PAYM[k] + ': <b>' + money(s.pays[k]) + '</b>').join(' – ')}${bal != null ? ` – رصيد حساب العميل بعد الفاتورة: <b>${money(bal)} ${CUR}</b>` : ''}</td></tr></table>
  <div class="sg"><span>توقيع المستلم: ..................</span><span>توقيع ${s.src === 'rep' ? 'المندوب' : 'المحرر'}: ..................</span></div>
  ${devFooter()}</div>`;
}
const A5_CSS = `@page{size:A5;margin:7mm}body{padding:0}.a5{font-size:11px}.a5 .hd{display:flex;gap:8px;align-items:center;border-bottom:2px solid #6d2a5a;padding-bottom:6px}.a5 .hd img{width:52px;height:52px}.a5 .hd>div{flex:1}.a5 .tt{text-align:center;background:#6d2a5a;color:#fff;border-radius:6px;padding:5px 9px;font-size:12px}.a5 table{width:100%;border-collapse:collapse;margin-top:6px}.a5 .inf td{padding:2px 4px}.a5 .ln th{background:#f3e3ee;border:1px solid #bba;padding:4px;font-size:10.5px}.a5 .ln td{border:1px solid #ccc;padding:3px 4px}.a5 .tot td{padding:4px;border:1px solid #ccc}.a5 .tot .net{background:#e6f1f3;font-size:13px}.a5 .sg{display:flex;justify-content:space-between;margin:14px 0 6px}`;
function printInvoice(s) { if (s.cust && (byId('customers', s.cust) || {}).kind === 'credit') openPrint('فاتورة ' + s.no, invoiceA5HTML(s), { raw: true, css: A5_CSS }); else printReceipt(s); }
function waInvoiceText(s) { const cu = byId('customers', s.cust) || {}; return (s.kind === 'R' ? 'فاتورة مرتجع ' : 'فاتورة بيع ') + s.no + ' – ' + S().company.name + '\nالعميل: ' + (cu.name || '') + '\nالتاريخ: ' + dtm(s.ts) + '\n' + s.lines.map(l => { const it = byId('items', l[0]) || {}; return '• ' + (it.base || it.name) + ' ' + (it.color || '') + ' ' + (it.size || '') + ' × ' + num(l[1]) + ' = ' + money(l[1] * l[2] - l[3]); }).join('\n') + '\nالصافي: ' + money(s.total) + ' ' + CUR + (cu.kind === 'credit' ? '\nرصيد حسابكم: ' + money(custBal(cu.id)) + ' ' + CUR : '') + '\n—\n' + DEV.line + ' – ' + DEV.site; }
function waLink(phone, text) { const p = String(phone || '').replace(/\D/g, ''); const n = p.startsWith('0') ? '2' + p : p; return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text); }
function shiftReportHTML(sh, kind) {
  const sm = shiftSummary(sh); const Z = kind === 'Z';
  const row = (a, b) => `<div class="rr"><span>${a}</span><b>${b}</b></div>`;
  return `<div class="rc"><div style="text-align:center"><img src="logo.svg" style="width:46px"><div><b>${esc(S().company.name)} – ${esc(nameOf('branches', sh.br))}</b></div><div class="dl"></div><b style="font-size:15px">${Z ? 'تقرير Z – إقفال الوردية' : 'تقرير X – قراءة أثناء الوردية'}</b><div>رقم الوردية ${esc(sh.no)} – ${esc(nameOf('registers', sh.reg))}</div><div>الكاشير: ${esc(nameOf('users', sh.cashier))}</div><div>الفتح: ${dtm(sh.openTs)}${sh.closeTs ? '<br>الإقفال: ' + dtm(sh.closeTs) : '<br>وقت القراءة: ' + dtm(Date.now())}</div></div><div class="dl"></div>
  ${row('عدد فواتير البيع', sm.n)}${row('إجمالي المبيعات', money(sm.gross))}${row('عدد المرتجعات', sm.nR)}${row('قيمة المرتجعات', money(sm.ret))}${row('الخصومات الممنوحة', money(sm.disc))}${row('صافي المبيعات', money(sm.net))}${row('متوسط قيمة الفاتورة', money(sm.avg))}${row('الأسطر الملغاة', sm.voids)}${sm.feeCust ? row('رسوم دفع مُحصَّلة من العملاء (ليست ربحًا)', money(sm.feeCust)) : ''}${sm.feeBiz ? row('رسوم دفع يتحملها النشاط', money(sm.feeBiz)) : ''}<div class="dl"></div><b>تحليل طرق الدفع</b>
  ${PAYK.map(k => row(PAYM[k], money(sm.pays[k]))).join('')}<div class="dl"></div>${row('رصيد الدرج الافتتاحي', money(sh.opening))}${row('تحصيلات نقدية من العملاء', money(sm.cpay))}${row('مصروفات من الدرج', money(sm.dexp))}${row('النقدية المتوقعة بالدرج', money(sm.expected))}<div class="dl"></div><b>فتح الدرج دون بيع: ${sm.drawers} مرة</b>${sm.drawerLog.map(l => `<div style="font-size:10.5px">${tm(l.ts)} – بموافقة ${esc(l.byName || nameOf('users', l.by))} – ${esc(l.reason || '')}</div>`).join('')}
  ${Z ? row('النقدية الفعلية (الجرد)', money(sh.counted)) + row(sh.diff < 0 ? 'العجز' : sh.diff > 0 ? 'الزيادة' : 'الفرق', money(sh.diff)) + (sh.handTo ? row('سُلمت لأمين الخزينة', esc(nameOf('users', sh.handTo))) + row('المبلغ المسلم', money(sh.handed)) : '') : ''}
  <div class="dl"></div><div style="display:flex;justify-content:space-between;margin-top:14px"><span>توقيع الكاشير</span><span>توقيع ${Z ? 'أمين الخزينة' : 'المشرف'}</span></div><div class="dl"></div><div style="text-align:center;font-size:9px">Developed and provided by : Mohammad Aldeeb<br>ALDEEB Data Analysis – ${DEV.site} – ${DEV.mobile}</div></div>`;
}
function printShift(sh, kind) { openPrint((kind === 'Z' ? 'تقرير Z ' : 'تقرير X ') + sh.no, shiftReportHTML(sh, kind), { raw: true, css: RECEIPT_CSS }); }
function toast(msg, bad) { let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(t._h); t._h = setTimeout(() => t.className = '', 2800); }
