/* DISTRIBUTOR ERP SYSTEM – المحرك المشترك (لوحة الإدارة + تطبيق المندوب)
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
const DEV = { name: 'Mohammad Aldeeb', brand: 'ALDEEB Data Analysis', mobile: '01066660553', whatsapp: '01508666176', email: 'info@aldeebdata.com', site: 'aldeebdata.com', line: 'Developed and provided by : Mohammad Aldeeb' };
const SYS = { name: 'DISTRIBUTOR ERP SYSTEM', ver: '1.0', family: 'DEEB ERP' };
const KEY_MAIN = 'DEEB_DEMO_DIST_MAIN_v1', KEY_LIVE = 'DEEB_DEMO_DIST_LIVE_v1', KEY_REV = 'DEEB_DEMO_DIST_REV_v1', KEY_Q = 'DEEB_DEMO_DIST_QUEUE_v1';
const LIVE_COLS = ['track'];
const COLS = ['settings', 'users', 'companies', 'groups', 'items', 'warehouses', 'vans', 'reps', 'routes', 'customers', 'special', 'promos', 'batches', 'moves', 'invoices', 'payments', 'visits', 'track', 'expenses', 'purchases', 'supPays', 'treasury', 'settlements', 'targets', 'orders', 'employees', 'attend', 'advances', 'hradj', 'leaves', 'payrolls', 'repacks', 'branches'];
const CID = 'c' + Math.random().toString(36).slice(2, 9);

let DB = {}; let MODE = 'local'; let ONLINE = true; let myRev = 0; let QUEUE = [];
const listeners = [];
function onData(fn) { listeners.push(fn); }
function emit(cols, remote) { _idx = {}; _stock = null; _bal = null; listeners.forEach(f => { try { f(cols, remote); } catch (e) { console.error(e); } }); }

/* ===== أدوات عامة ===== */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = x => Math.round((+x || 0) * 100) / 100;
const pad = (n, l) => String(n).padStart(l, '0');
const dstr = d => { d = new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); };
const bizDay = ts => window.DEEB && DEEB.bizDay ? DEEB.bizDay(ts) : dstr(ts == null ? new Date() : ts);
const TODAY = () => bizDay(Date.now());
const addD = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return dstr(d); };
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5);
const money = x => (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = x => (+x || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const kfmt = x => { x = +x || 0; return Math.abs(x) >= 1e6 ? (x / 1e6).toFixed(2) + ' م' : Math.abs(x) >= 1e3 ? (x / 1e3).toFixed(1) + ' ألف' : num(x); };
const tm = ts => new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
const dateAr = s => { const d = new Date(s + 'T00:00:00'); return d.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); };
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const GRP_DAYS = [[6, 2, 5], [0, 3], [1, 4]];
const REPK = { van: 'مندوب بيع مباشر (سيارة)', presell: 'مندوب أوردر تيكر (بيع مسبق)', delivery: 'مندوب تسليم', collector: 'مندوب تحصيل' };
const FREQ = { 2: 'مرتان أسبوعيًا', 1: 'أسبوعيًا', 0.5: 'كل أسبوعين' };
const ORDST = { new: 'جديد', approved: 'معتمد', assigned: 'مُسند للتسليم', delivered: 'تم التسليم', cancelled: 'ملغى' };
const dayNum = s => { const d = new Date(s + 'T00:00:00'); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const weekNo = s => Math.floor((dayNum(s) - 2) / 7);
const custDays = c => c.days || GRP_DAYS[c.grp || 0];
const custFreq = c => c.freq != null ? c.freq : custDays(c).length >= 2 ? 2 : 1;
function visitDue(c, s) { s = s || TODAY(); const dow = new Date(s + 'T00:00:00').getDay(); if (!custDays(c).includes(dow)) return false; return custFreq(c) !== 0.5 || weekNo(s) % 2 === (c.wk || 0); }
const repKind = r => (r && r.kind) || 'van';
const uid = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const CUR = 'ج.م';

/* ===== الفهارس ===== */
let _idx = {};
function byId(col, id) { if (!_idx[col]) { _idx[col] = new Map(); (DB[col] || []).forEach(d => _idx[col].set(d.id, d)); } return _idx[col].get(id); }
const S = () => DB.settings[0];
const nameOf = (col, id) => { const d = byId(col, id); return d ? d.name : (id || ''); };

/* ===== التخزين والمزامنة ===== */
function persist(cols) {
  if (MODE !== 'local') { try { localStorage.setItem(KEY_MAIN + '_srv', JSON.stringify(DB)); } catch (e) { } return; }
  const live = cols && cols.every(c => LIVE_COLS.includes(c));
  try {
    if (!live) { const m = {}; COLS.forEach(c => { if (!LIVE_COLS.includes(c)) m[c] = DB[c]; }); localStorage.setItem(KEY_MAIN, JSON.stringify(m)); }
    const l = {}; LIVE_COLS.forEach(c => l[c] = DB[c]); localStorage.setItem(KEY_LIVE, JSON.stringify(l));
    myRev = Date.now() + Math.random(); localStorage.setItem(KEY_REV, String(myRev));
  } catch (e) { (window.DEEB && DEEB.toast ? DEEB.toast('تعذر الحفظ في ذاكرة المتصفح: ' + e.message, 1) : alert('تعذر الحفظ في ذاكرة المتصفح: ' + e.message)); }
}
function loadLocal() {
  const m = localStorage.getItem(KEY_MAIN);
  if (!m) return false;
  const o = JSON.parse(m); const l = JSON.parse(localStorage.getItem(KEY_LIVE) || '{}');
  COLS.forEach(c => DB[c] = o[c] || l[c] || []);
  myRev = +localStorage.getItem(KEY_REV) || 0;
  if (extSeed()) persist();
  return true;
}
function seedLocal() { const _n = new Date(); DB = buildSeed(dstr(_n) !== TODAY() ? new Date(TODAY() + 'T23:30:00').getTime() : Date.now()); COLS.forEach(c => DB[c] = DB[c] || []); extSeed(); persist(); }
function applyOp(o) {
  const arr = DB[o.col] || (DB[o.col] = []);
  if (o.op === 'put') { const i = arr.findIndex(d => d.id === o.doc.id); if (i >= 0) arr[i] = o.doc; else arr.push(o.doc); }
  else if (o.op === 'del') { const i = arr.findIndex(d => d.id === o.id); if (i >= 0) arr.splice(i, 1); }
}
function commit(ops) {
  if (MODE === 'local' && (+localStorage.getItem(KEY_REV) || 0) !== myRev) loadLocal();
  ops.forEach(applyOp);
  const cols = [...new Set(ops.map(o => o.col))];
  persist(cols);
  if (MODE === 'server') { ops.forEach(o => QUEUE.push(Object.assign({ cid: CID, qid: uid('q') }, o))); saveQueue(); flush(); }
  emit(cols, false);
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
    if (r.ok) { const ids = new Set(batch.map(o => o.qid)); QUEUE = QUEUE.filter(o => !ids.has(o.qid)); saveQueue(); setOnline(true); }
    else setOnline(false);
  } catch (e) { setOnline(false); }
  flushing = false;
  if (QUEUE.length && ONLINE) setTimeout(flush, 300);
}
function setOnline(v) { if (ONLINE !== v) { ONLINE = v; emit(['_net'], true); } }
async function initStore() {
  if (typeof buildSeed !== 'function') throw new Error('seed.js غير محمل');
  if (!window.DEEB_DEMO && location.protocol.startsWith('http')) {
    try {
      const r = await fetch('api/state', { cache: 'no-store' });
      if (r.ok) {
        MODE = 'server'; DB = await r.json();
        QUEUE = JSON.parse(localStorage.getItem(KEY_Q) || '[]'); QUEUE.forEach(applyOp);
        startStream(); flush(); setInterval(flush, 5000);
        window.addEventListener('online', flush);
        return;
      }
    } catch (e) {
      const cached = localStorage.getItem(KEY_MAIN + '_srv');
      if (cached) { MODE = 'server'; DB = JSON.parse(cached); ONLINE = false; QUEUE = JSON.parse(localStorage.getItem(KEY_Q) || '[]'); QUEUE.forEach(applyOp); startStream(); setInterval(flush, 5000); return; }
    }
  }
  MODE = 'local';
  if (!loadLocal()) seedLocal();
  window.addEventListener('storage', e => { if (e.key === KEY_REV) { loadLocal(); emit(['*'], true); } });
}
function startStream() {
  let es;
  const open = () => {
    es = new EventSource('api/stream');
    es.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.type === 'ops') { const mine = m.cid === CID; if (!mine) { m.ops.forEach(applyOp); persist(); emit([...new Set(m.ops.map(o => o.col))], true); } }
      else if (m.type === 'reset') { fetch('api/state').then(r => r.json()).then(d => { DB = d; persist(); emit(['*'], true); }); }
    };
    es.onopen = async () => { setOnline(true); try { const r = await fetch('api/state', { cache: 'no-store' }); DB = await r.json(); QUEUE.forEach(applyOp); emit(['*'], true); flush(); } catch (e) { } };
    es.onerror = () => { setOnline(false); };
  };
  open();
}
async function resetDemo() {
  if (MODE === 'server') { await fetch('api/reset', { method: 'POST' }); QUEUE = []; saveQueue(); const r = await fetch('api/state'); DB = await r.json(); persist(); }
  else seedLocal();
  emit(['*'], false);
}

/* ===== الوحدات والأسعار والعروض ===== */
const UNITS = { carton: 'كرتونة', dozen: 'دستة', piece: 'قطعة' };
const factor = (it, u) => u === 'carton' ? it.cpc : u === 'dozen' ? 12 : 1;
const unitsOf = it => ['carton'].concat(it.dz ? ['dozen'] : [], ['piece']);
const LISTS = { C: 'سلاسل', W: 'جملة', H: 'نصف جملة', R: 'قطاعي' };
function piecePrice(it, cust) {
  if (cust) { const sp = DB.special.find(x => x.customer === cust.id && x.item === it.id); if (sp) return sp.price; const p = it['p' + (cust.list || 'R')]; return p != null ? p : it.pW; }
  return it.pR;
}
const activePromos = (d) => DB.promos.filter(p => p.active && (!p.from || p.from <= d) && (!p.to || p.to >= d));
function calcLine(it, cust, unit, q, date) {
  const f = factor(it, unit); const pcs = q * f; const price = r2(piecePrice(it, cust) * f);
  let bonus = 0, disc = 0; const notes = [];
  activePromos(date || TODAY()).filter(p => p.item === it.id).forEach(p => {
    if (p.kind === 'bonus') {
      if (p.unit === 'carton' && unit === 'carton' && q >= p.buy) { bonus += Math.floor(q / p.buy) * p.get * it.cpc; notes.push(p.name); }
      if (p.unit !== 'carton' && pcs >= p.buy) { bonus += Math.floor(pcs / p.buy) * p.get; notes.push(p.name); }
    }
    if (p.kind === 'qty' && pcs >= p.min) { disc = Math.max(disc, p.pct); notes.push(p.name); }
  });
  return { item: it.id, unit, q, pcs, bonus, price, disc, total: r2(price * q * (1 - disc / 100)), notes };
}
function invDiscPct(sub, date) { let p = 0; activePromos(date || TODAY()).filter(x => x.kind === 'inv' && sub >= x.min).forEach(x => p = Math.max(p, x.pct)); return p; }

/* ===== المخزون والتشغيلات ===== */
let _stock = null;
function stockIdx() {
  if (_stock) return _stock;
  const m = new Map();
  const add = (loc, it, b, q) => { const k = loc + '|' + it + '|' + b; m.set(k, (m.get(k) || 0) + q); };
  DB.moves.forEach(x => { if (x.from) add(x.from, x.item, x.batch, -x.qty); if (x.to) add(x.to, x.item, x.batch, x.qty); });
  DB.invoices.forEach(inv => {
    const loc = (byId('reps', inv.rep) || {}).van || inv.loc;
    inv.lines.forEach(l => (l.alloc || []).forEach(([b, q]) => add(inv.loc || loc, l.item, b, inv.kind === 'S' ? -q : q)));
  });
  return (_stock = m);
}
function stockBatches(loc, item) {
  const m = stockIdx(); const out = [];
  m.forEach((q, k) => { const [l, i, b] = k.split('|'); if (l === loc && i === item && Math.abs(q) > 1e-9) out.push({ batch: b, qty: q, exp: (byId('batches', b) || {}).exp || '9999' }); });
  return out.sort((a, b) => a.exp < b.exp ? -1 : 1);
}
function stockAt(loc, item) { let t = 0; stockIdx().forEach((q, k) => { const p = k.split('|'); if (p[0] === loc && p[1] === item) t += q; }); return t; }
function stockMap(loc) { const r = {}; stockIdx().forEach((q, k) => { const p = k.split('|'); if (p[0] === loc) r[p[1]] = (r[p[1]] || 0) + q; }); return r; }
function fefo(loc, item, q) { const out = []; let rem = q; for (const b of stockBatches(loc, item)) { if (rem <= 0) break; if (b.qty <= 0) continue; const t = Math.min(b.qty, rem); out.push([b.batch, t]); rem -= t; } return rem > 1e-9 ? null : out; }
const pcsTxt = (it, p) => { p = isKg(it) ? r2(p) : Math.round(p); if (!it) return num(p); const c = Math.floor(p / it.cpc + 1e-9), r = r2(p - c * it.cpc); return (c ? c + ' كرتونة' : '') + (c && r ? ' + ' : '') + (r || !c ? num(r) + (isKg(it) ? ' كجم' : ' قطعة') : ''); };

/* ===== العملاء والحسابات ===== */
function custTx(cid) {
  const c = byId('customers', cid); const out = [];
  if (c && c.opening) out.push({ date: c.openingDate, ts: 0, desc: 'رصيد افتتاحي', debit: c.opening, credit: 0 });
  DB.invoices.forEach(i => { if (i.customer === cid) out.push({ date: i.date, ts: i.ts, desc: (i.kind === 'S' ? 'فاتورة بيع ' : 'مرتجع بيع ') + i.no, debit: i.kind === 'S' ? i.total : 0, credit: i.kind === 'R' ? i.total : 0, ref: i.id }); });
  DB.payments.forEach(p => { if (p.customer === cid && !(p.chq && p.chq.status === 'bounced')) out.push({ date: p.date, ts: p.ts, desc: 'سند تحصيل ' + p.no + ' (' + PAYM[p.method] + (p.chq ? ' رقم ' + p.chq.no : '') + ')', debit: 0, credit: p.amount, ref: p.id }); });
  out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts - b.ts);
  let bal = 0; out.forEach(x => { bal = r2(bal + x.debit - x.credit); x.bal = bal; });
  return out;
}
let _bal = null;
function custBal(cid) {
  if (!_bal || _bal.v !== DB.invoices.length + DB.payments.length * 7 + DB.customers.length * 13) {
    const b = {}; DB.customers.forEach(c => b[c.id] = c.opening || 0);
    DB.invoices.forEach(i => b[i.customer] = (b[i.customer] || 0) + (i.kind === 'S' ? i.total : -i.total));
    DB.payments.forEach(p => { if (!(p.chq && p.chq.status === 'bounced')) b[p.customer] = (b[p.customer] || 0) - p.amount; });
    _bal = { v: DB.invoices.length + DB.payments.length * 7 + DB.customers.length * 13, b };
  }
  return r2(_bal.b[cid] || 0);
}
function aging(cid, asOf) {
  asOf = asOf || TODAY(); const cu = byId('customers', cid);
  const debits = []; const byInv = {};
  if (cu && cu.opening) debits.push({ date: cu.openingDate, rem: cu.opening });
  DB.invoices.forEach(i => { if (i.customer === cid && i.kind === 'S') { const d = { date: i.date, rem: i.total }; debits.push(d); byInv[i.id] = d; } });
  debits.sort((a, b) => a.date < b.date ? -1 : 1);
  let cr = 0;
  DB.payments.forEach(p => { if (p.customer !== cid || (p.chq && p.chq.status === 'bounced')) return; const d = p.inv && byInv[p.inv]; if (d) { const t = Math.min(d.rem, p.amount); d.rem -= t; cr += p.amount - t; } else cr += p.amount; });
  DB.invoices.forEach(i => { if (i.customer === cid && i.kind === 'R') cr += i.total; });
  for (const d of debits) { if (cr <= 0) break; const t = Math.min(d.rem, cr); d.rem -= t; cr -= t; }
  const b = { a0: 0, a30: 0, a60: 0, a90: 0, total: 0 };
  debits.forEach(d => { if (d.rem <= 0.005) return; const age = dayDiff(asOf, d.date); const k = age <= 30 ? 'a0' : age <= 60 ? 'a30' : age <= 90 ? 'a60' : 'a90'; b[k] += d.rem; b.total += d.rem; });
  return b;
}
const PAYM = { cash: 'نقدي', cheque: 'شيك', transfer: 'تحويل بنكي' };
const PAYT = { cash: 'نقدي', credit: 'آجل', partial: 'جزئي' };
function repCustody(rep, upTo) {
  let c = 0;
  DB.payments.forEach(p => { if (p.rep === rep && p.method === 'cash' && (!upTo || p.date <= upTo)) c += p.amount; });
  DB.expenses.forEach(e => { if (e.rep === rep && e.from === 'rep' && (!upTo || e.date <= upTo)) c -= e.amount; });
  DB.settlements.forEach(s => { if (s.rep === rep && (!upTo || s.date <= upTo)) c -= s.cashReceived; });
  return r2(c);
}
const acctBal = acct => r2(DB.treasury.filter(t => t.acct === acct).reduce((a, t) => a + t.dir * t.amount, 0));
function invCost(inv) { return inv.lines.reduce((a, l) => { const it = byId('items', l.item); return a + (it ? it.cost : 0) * ((l.pcs || 0) + (inv.kind === 'S' ? (l.bonus || 0) : 0)); }, 0); }
function agg(invs, keyFn) {
  const m = {};
  invs.forEach(inv => {
    const lineMode = keyFn.length === 2;
    if (lineMode) {
      const share = inv.sub ? inv.total / inv.sub : 1;
      inv.lines.forEach(l => { const k = keyFn(inv, l); if (k == null) return; const it = byId('items', l.item); const o = m[k] || (m[k] = { key: k, sales: 0, returns: 0, cost: 0, qty: 0, count: 0 }); const v = l.total * share; const cost = (it ? it.cost : 0) * (l.pcs + (inv.kind === 'S' ? l.bonus || 0 : 0)); if (inv.kind === 'S') { o.sales += v; o.cost += cost; o.qty += l.pcs; } else { o.returns += v; o.cost -= cost; o.qty -= l.pcs; } o.count++; });
    } else {
      const k = keyFn(inv); if (k == null) return; const o = m[k] || (m[k] = { key: k, sales: 0, returns: 0, cost: 0, qty: 0, count: 0 });
      if (inv.kind === 'S') { o.sales += inv.total; o.cost += invCost(inv); o.count++; } else { o.returns += inv.total; o.cost -= invCost(inv); }
    }
  });
  return Object.values(m).map(o => Object.assign(o, { net: r2(o.sales - o.returns), profit: r2(o.sales - o.returns - o.cost) })).sort((a, b) => b.net - a.net);
}
function nextNo(col, prefix, filter) { let mx = 0; DB[col].forEach(d => { if (filter && !filter(d)) return; const m = String(d.no || '').match(/(\d+)$/); if (m && String(d.no).startsWith(prefix)) mx = Math.max(mx, +m[1]); }); return prefix + pad(mx + 1, 5); }
function repPos(repId) { const t = DB.track.filter(x => x.rep === repId).sort((a, b) => a.date < b.date ? 1 : -1)[0]; if (!t || !t.pts.length) return null; const p = t.pts[t.pts.length - 1]; return { lat: p[0], lng: p[1], ts: p[2], date: t.date }; }
function addTrackPt(repId, lat, lng, ts) {
  const d = TODAY(); const id = repId + '_' + d; const t = byId('track', id) || { id, rep: repId, date: d, pts: [] };
  const pts = t.pts.slice(); pts.push([Math.round(lat * 1e6) / 1e6, Math.round(lng * 1e6) / 1e6, ts || Date.now()]); if (pts.length > 400) pts.splice(1, pts.length - 400);
  put('track', Object.assign({}, t, { pts }));
}

/* ===== الهوية والطباعة والتصدير ===== */
function companyBlock(small) {
  const c = S().company;
  return `<div class="cobox"><img src="madar.svg" alt="${esc(c.en)}" style="width:${small ? 40 : 58}px;height:${small ? 40 : 58}px"><div><b style="font-size:${small ? 13 : 17}px">${esc(c.name)}</b><div style="font-size:11px;letter-spacing:.5px">${esc(c.en)}</div>${small ? '' : `<div style="font-size:11px">${esc(c.address)} – هاتف ${esc(c.phone)}</div>`}</div></div>`;
}
function devFooter() {
  return `<div class="devfoot"><img src="aldeeb.jpg" alt="ALDEEB Data Analysis"><div><b>${DEV.line}</b><div>ALDEEB Data Analysis – <a href="https://${DEV.site}">${DEV.site}</a> – <a href="mailto:${DEV.email}">${DEV.email}</a> – موبايل <a href="tel:+2${DEV.mobile}">${DEV.mobile}</a> – واتساب <a href="https://wa.me/2${DEV.whatsapp}">${DEV.whatsapp}</a></div></div></div>`;
}
const PRINT_CSS = `*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}.devfoot a{color:#0b5c8a;text-decoration:none}body{font-family:Tahoma,Arial,sans-serif;direction:rtl;margin:0;padding:14px;color:#111}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #999;padding:4px 6px;text-align:right}th{background:#0e4d64;color:#fff}tfoot td{font-weight:bold;background:#f3f3f3}.cobox{display:flex;gap:10px;align-items:center}.head{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #f5a623;padding-bottom:8px;margin-bottom:10px}.devfoot{display:flex;gap:8px;align-items:center;border-top:2px solid #c9a227;margin-top:14px;padding-top:6px;font-size:10px;color:#333}.devfoot img{width:70px;height:44px;object-fit:cover;border-radius:4px}h2{margin:4px 0;font-size:17px;color:#0e4d64}.meta{font-size:12px;margin:6px 0}.tot{font-size:13px;margin-top:8px}.tot td{border:none}@media print{.noprint{display:none}}`;
function openPrint(title, body, opts) {
  opts = opts || {};
  const w = window.open('', '_blank'); if (!w) { alert('يرجى السماح بالنوافذ المنبثقة للطباعة.'); return; }
  const base = location.href.replace(/[^/]*$/, '');
  w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="${base}"><title>${esc(title)}</title><style>${PRINT_CSS}${opts.css || ''}</style></head><body>${opts.raw ? body : `<div class="head">${companyBlock()}<div style="text-align:left"><h2>${esc(title)}</h2><div class="meta">تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}</div></div></div>${body}${devFooter()}`}<div class="noprint" style="margin-top:12px;text-align:center"><button onclick="print()" style="padding:8px 26px;font-size:15px">طباعة / حفظ PDF</button></div></body></html>`);
  w.document.close(); if (window.DEEB) DEEB.watchPrint(w, opts.autoClose != null ? opts.autoClose : /size:(58|80)mm/.test(opts.css || '')); setTimeout(() => { try { w.focus(); w.print(); } catch (e) { } }, 600);
}
function tableHTML(cols, rows, foot) {
  return `<table><thead><tr>${cols.map(c => `<th>${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${c.m ? money(r[c.k]) : c.n ? num(r[c.k]) : esc(r[c.k])}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${cols.map(c => `<td>${foot[c.k] == null ? '' : c.m ? money(foot[c.k]) : esc(foot[c.k])}</td>`).join('')}</tr></tfoot>` : ''}</table>`;
}
function exportXLS(title, cols, rows, foot) {
  const c = S().company;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>تقرير</x:Name><x:WorksheetOptions><x:DisplayRightToLeft/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--><style>th{background:#0e4d64;color:#fff}td,th{border:1px solid #999}</style></head><body dir="rtl"><table><tr><td colspan="${cols.length}" style="font-size:16px;font-weight:bold">${esc(c.name)} – ${esc(title)}</td></tr><tr><td colspan="${cols.length}">تاريخ الاستخراج: ${new Date().toLocaleString('ar-EG')}</td></tr></table>${tableHTML(cols, rows, foot)}<table><tr><td colspan="${cols.length}">${DEV.line} – ${DEV.mobile} – ${DEV.email}</td></tr></table></body></html>`;
  const blob = new Blob(['﻿' + html], { type: 'application/vnd.ms-excel' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = title.replace(/[\\/:*?"<>|]/g, '-') + '.xls'; document.body.appendChild(a); a.click(); a.remove();
}
function invoiceHTML(inv, size) {
  const c = byId('customers', inv.customer) || {}; const rep = byId('reps', inv.rep) || {}; const R = inv.kind === 'R';
  const lines = inv.lines.map((l, i) => { const it = byId('items', l.item) || {}; return `<tr><td>${i + 1}</td><td>${esc(it.name)}</td><td>${uName(l.item, l.unit)}</td><td>${num(l.q)}</td><td>${l.bonus ? num(l.bonus) + ' ق' : '-'}</td><td>${money(l.price)}</td><td>${l.disc ? l.disc + '%' : '-'}</td><td>${money(l.total)}</td></tr>`; }).join('');
  const bal = custBal(inv.customer);
  if (size === 'A5') {
    return `<div class="head">${companyBlock()}<div style="text-align:left"><h2>${R ? 'مرتجع مبيعات' : 'فاتورة مبيعات'}</h2><div class="meta">رقم: <b>${esc(inv.no)}</b><br>التاريخ: ${inv.date} ${inv.ts ? tm(inv.ts) : ''}</div></div></div>
    <table style="margin-bottom:8px"><tr><td>العميل: <b>${esc(c.name)}</b></td><td>الكود: ${esc(c.code)}</td><td>الهاتف: ${esc(c.phone)}</td></tr><tr><td>المندوب: ${esc(rep.name || '')}</td><td>خط السير: ${esc(nameOf('routes', c.route))}</td><td>طريقة السداد: ${PAYT[inv.pay] || ''}</td></tr></table>
    <table><thead><tr><th>م</th><th>الصنف</th><th>الوحدة</th><th>الكمية</th><th>بونص</th><th>السعر</th><th>خصم</th><th>الإجمالي</th></tr></thead><tbody>${lines}</tbody></table>
    <table class="tot"><tr><td>الإجمالي قبل الخصم: <b>${money(inv.sub)}</b></td><td>خصم الفاتورة: <b>${inv.idisc || 0}%</b></td><td>الصافي: <b style="font-size:15px">${money(inv.total)} ${CUR}</b></td></tr><tr><td>المدفوع من الفاتورة: <b>${money(inv.paid)}</b>${inv.collect ? `<br>محصّل من المديونية السابقة: <b>${money(inv.collect)}</b>` : ''}</td><td>المتبقي: <b>${money(r2(inv.total - inv.paid))}</b></td><td>رصيد العميل الحالي: <b>${money(bal)}</b></td></tr></table>
    <div style="display:flex;justify-content:space-between;margin-top:22px;font-size:12px"><span>توقيع المستلم: ..................</span><span>توقيع المندوب: ..................</span></div>${devFooter()}`;
  }
  const w = size === '58' ? 58 : 80;
  return `<div style="width:${w - 6}mm;font-size:${w === 58 ? 10 : 11.5}px;margin:auto"><div style="text-align:center"><img src="madar.svg" style="width:38px;height:38px"><div><b>${esc(S().company.name)}</b></div><div>${esc(S().company.phone)}</div><div style="border-top:1px dashed #000;margin:4px 0"></div><b>${R ? 'إيصال مرتجع' : 'إيصال بيع'} ${esc(inv.no)}</b><div>${inv.date} ${inv.ts ? tm(inv.ts) : ''}</div></div>
  <div>العميل: ${esc(c.name)}</div><div>المندوب: ${esc(rep.name || '')}</div><div style="border-top:1px dashed #000;margin:4px 0"></div>
  ${inv.lines.map(l => { const it = byId('items', l.item) || {}; return `<div>${esc(it.name)}</div><div style="display:flex;justify-content:space-between"><span>${num(l.q)} ${uName(l.item, l.unit)} × ${money(l.price)}${l.bonus ? ' +' + num(l.bonus) + 'ق' : ''}</span><b>${money(l.total)}</b></div>`; }).join('')}
  <div style="border-top:1px dashed #000;margin:4px 0"></div><div style="display:flex;justify-content:space-between"><span>الصافي</span><b>${money(inv.total)}</b></div><div style="display:flex;justify-content:space-between"><span>المدفوع</span><span>${money(inv.paid)}</span></div>${inv.collect ? `<div style="display:flex;justify-content:space-between"><span>تحصيل من المديونية</span><span>${money(inv.collect)}</span></div>` : ''}<div style="display:flex;justify-content:space-between"><span>رصيد العميل</span><span>${money(bal)}</span></div>
  <div style="border-top:1px dashed #000;margin:4px 0"></div><div style="text-align:center;font-size:9px">شكرًا لتعاملكم معنا<br>Developed and provided by : Mohammad Aldeeb<br>${DEV.site} – ${DEV.mobile}</div></div>`;
}
function printInvoice(inv, size) {
  if (size === 'A5') openPrint('فاتورة ' + inv.no, invoiceHTML(inv, 'A5'), { raw: true, css: '@page{size:A5;margin:8mm}' });
  else openPrint('إيصال ' + inv.no, invoiceHTML(inv, size), { raw: true, css: `@page{size:${size}mm auto;margin:2mm}body{padding:0}` });
}
function waInvoice(inv) {
  const c = byId('customers', inv.customer) || {};
  const t = `*${S().company.name}*\n${inv.kind === 'S' ? 'فاتورة مبيعات' : 'مرتجع مبيعات'} رقم ${inv.no}\nالتاريخ: ${inv.date}\nالعميل: ${c.name}\n` + inv.lines.map(l => `- ${nameOf('items', l.item)}: ${num(l.q)} ${uName(l.item, l.unit)} = ${money(l.total)}`).join('\n') + `\nالصافي: ${money(inv.total)} ${CUR}\nالمدفوع: ${money(inv.paid)}${inv.collect ? '\nتحصيل من المديونية السابقة: ' + money(inv.collect) : ''}\nرصيد حسابكم: ${money(custBal(c.id))} ${CUR}\nشكرًا لتعاملكم معنا.`;
  let ph = String(c.phone || '').replace(/\D/g, ''); if (ph.startsWith('0')) ph = '2' + ph;
  window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(t), '_blank');
}
function statementHTML(cid, from, to) {
  const c = byId('customers', cid); let tx = custTx(cid); from = from || '0000'; to = to || '9999';
  const before = tx.filter(x => x.date < from); const ob = before.length ? before[before.length - 1].bal : 0;
  tx = tx.filter(x => x.date >= from && x.date <= to);
  const ag = aging(cid);
  return `<table style="margin-bottom:8px"><tr><td>العميل: <b>${esc(c.name)}</b></td><td>الكود: ${c.code}</td><td>النوع: ${c.type}</td><td>حد الائتمان: ${money(c.limit)}</td></tr></table>
  ${tableHTML([{ t: 'التاريخ', k: 'date' }, { t: 'البيان', k: 'desc' }, { t: 'مدين', k: 'debit', m: 1 }, { t: 'دائن', k: 'credit', m: 1 }, { t: 'الرصيد', k: 'bal', m: 1 }], [{ date: from === '0000' ? '' : from, desc: 'رصيد ما قبل الفترة', debit: 0, credit: 0, bal: ob }].concat(tx))}
  <table class="tot" style="margin-top:8px"><tr><td>أعمار الديون: حتى 30 يومًا <b>${money(ag.a0)}</b></td><td>31–60 يومًا <b>${money(ag.a30)}</b></td><td>61–90 يومًا <b>${money(ag.a60)}</b></td><td>أكثر من 90 يومًا <b>${money(ag.a90)}</b></td><td>الرصيد المستحق <b>${money(custBal(cid))}</b></td></tr></table>`;
}
function toast(msg, bad) { let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(t._h); t._h = setTimeout(() => t.className = '', 2600); }
function haversine(a, b) { const R = 6371, dLa = (b[0] - a[0]) * Math.PI / 180, dLo = (b[1] - a[1]) * Math.PI / 180; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
function trackKm(pts) { let k = 0; for (let i = 1; i < pts.length; i++) k += haversine(pts[i - 1], pts[i]); return k; }

/* ===== حفظ الفواتير والزيارات (مشترك بين الإدارة والمندوب والمحاكاة) ===== */
/* توزيع المبلغ المستلم مع الفاتورة: جزء يسدد الفاتورة نفسها، وجزء يُحصَّل من المديونية السابقة بسند مستقل.
   أي زيادة عن قيمة الفاتورة تُحوَّل تلقائيًا إلى تحصيل من المديونية ولا تضيع. حد الائتمان يُقارن بالرصيد بعد الفاتورة والتحصيل. */
function payPlan(cid, total, pay, paidIn, collectIn) {
  const c = byId('customers', cid) || {}; const before = custBal(cid); let paid = pay === 'cash' ? total : 0, collect = r2(Math.max(0, +collectIn || 0));
  if (pay === 'partial') { const p = r2(Math.max(0, +paidIn || 0)); paid = Math.min(total, p); collect = r2(collect + p - paid); }
  const onAcct = r2(total - paid), after = r2(before + onAcct - collect);
  const debt = r2(Math.max(0, before) + onAcct);
  const err = collect > debt + 0.005 ? 'المبلغ المحصّل (' + money(collect) + ') أكبر من مديونية العميل (' + money(debt) + '). يرجى مراجعة المبلغ.' : '';
  return { before, paid, collect, onAcct, after, received: r2(paid + collect), over: onAcct > 0 && after > (c.limit || 0) + 0.005, err };
}
function payPlanHTML(cid, total, pay, paidIn, collectIn) {
  if (!cid || !PAYT[pay]) return ''; const p = payPlan(cid, total, pay, paidIn, collectIn); const L = (byId('customers', cid) || {}).limit || 0;
  const row = (t, v, b) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:2px 0;${b ? 'font-weight:700' : ''}"><span>${t}</span><span>${money(v)}</span></div>`;
  const bad = p.err || p.over;
  return `<div style="background:${bad ? '#fdeaea' : '#eef8f2'};border:1px solid ${bad ? '#f0b4b4' : '#9bd8b5'};border-radius:10px;padding:8px 10px;margin-top:8px;font-size:13px;line-height:1.7">${row('الرصيد السابق', p.before)}${row('قيمة الفاتورة', total)}${row('المستلم من العميل الآن', p.received, 1)}${p.paid ? row('— سداد الفاتورة', p.paid) : ''}${p.collect ? row('— تحصيل من المديونية', p.collect) : ''}${row('الرصيد بعد الحفظ', p.after, 1)}<div style="color:${bad ? '#b02a2a' : '#16794a'};font-weight:600">${p.err ? esc(p.err) : p.over ? 'يتجاوز حد الائتمان ' + money(L) : 'حد الائتمان ' + money(L) + (p.after <= L ? ' – المتبقي من الحد ' + money(r2(L - p.after)) : '')}</div></div>`;
}
function saveInvoice(o) {
  const rep = byId('reps', o.rep); const cust = byId('customers', o.customer);
  if (!cust) throw new Error('يرجى اختيار العميل.');
  if (!o.lines || !o.lines.length) throw new Error('يرجى إضافة صنف واحد على الأقل.');
  const loc = o.loc || (rep && rep.van);
  if (!loc) throw new Error('لم يتم تحديد مكان الصرف.');
  const kind = o.kind || 'S';
  if (kind === 'S' && !PAYT[o.pay]) throw new Error('يرجى اختيار طريقة السداد.');
  if (kind === 'S' && o.pay === 'partial' && !(+o.paid > 0)) throw new Error('يرجى إدخال المبلغ المدفوع في السداد الجزئي.');
  const lines = o.lines.map(l => Object.assign({}, l));
  if (kind === 'S') {
    const need = {}; lines.forEach(l => need[l.item] = (need[l.item] || 0) + l.pcs + (l.bonus || 0));
    for (const it in need) { const have = stockAt(loc, it); if (have + 1e-9 < need[it]) throw new Error('الكمية غير متاحة: ' + nameOf('items', it) + ' – المتاح ' + pcsTxt(byId('items', it), have)); }
    const tmp = {};
    lines.forEach(l => {
      if (!tmp[l.item]) tmp[l.item] = stockBatches(loc, l.item).filter(b => b.qty > 0).map(b => [b.batch, b.qty]);
      let rem = l.pcs + (l.bonus || 0); l.alloc = [];
      for (const b of tmp[l.item]) { if (rem <= 0) break; const t = Math.min(b[1], rem); if (t > 0) { l.alloc.push([b[0], t]); b[1] -= t; rem -= t; } }
    });
  } else {
    lines.forEach(l => { const bs = DB.batches.filter(b => b.item === l.item).sort((a, b) => a.exp < b.exp ? 1 : -1); const b = l.batch || (bs[0] && bs[0].id); l.alloc = b ? [[b, l.pcs]] : []; l.bonus = 0; });
  }
  const sub = r2(lines.reduce((a, l) => a + l.total, 0));
  const idisc = kind === 'S' ? (o.idisc != null ? o.idisc : invDiscPct(sub)) : 0;
  const total = r2(sub * (1 - idisc / 100));
  const pp = kind === 'R' ? { paid: 0, collect: 0 } : payPlan(cust.id, total, o.pay, o.paid, o.collect);
  const paid = pp.paid, collect = pp.collect;
  if (pp.err) throw new Error(pp.err);
  if (kind === 'S' && !o.force && pp.over) throw new Error('تجاوز حد الائتمان للعميل (' + money(cust.limit) + '). الرصيد الحالي ' + money(pp.before) + '، وسيصبح ' + money(pp.after) + ' بعد الفاتورة والتحصيل. حصّل ' + money(r2(pp.after - cust.limit)) + ' إضافية على الأقل من المديونية لإتمام البيع الآجل.');
  const ts = o.ts || Date.now(); const date = o.date || bizDay(ts);
  const pre = (kind === 'S' ? 'ف-' : 'م-') + (rep ? rep.id : 'AD') + '-';
  const inv = { id: uid('in'), no: nextNo('invoices', pre), kind, date, ts, rep: rep ? rep.id : null, customer: cust.id, lines, sub, idisc, total, paid, pay: kind === 'R' ? 'credit' : o.pay, lat: o.lat || null, lng: o.lng || null, src: o.src || 'admin', note: o.note || '', ref: o.ref || null };
  if (o.loc) inv.loc = o.loc;
  if (kind === 'S') { inv.balBefore = pp.before; if (collect > 0) inv.collect = collect; }
  if (o.taker) inv.taker = o.taker;
  if (o.order) inv.order = o.order;
  const ops = [['invoices', inv]];
  const payPre = 'ت-' + (rep ? rep.id : 'AD') + '-'; const payNo = nextNo('payments', payPre);
  if (paid > 0) ops.push(['payments', { id: uid('pa'), no: payNo, date, ts: ts + 1000, customer: cust.id, rep: rep ? rep.id : null, amount: paid, method: 'cash', inv: inv.id, note: 'سداد فاتورة ' + inv.no }]);
  if (collect > 0) ops.push(['payments', { id: uid('pa'), no: paid > 0 ? payPre + pad(+payNo.slice(payPre.length) + 1, 5) : payNo, date, ts: ts + 2000, customer: cust.id, rep: rep ? rep.id : null, amount: collect, method: 'cash', inv: null, withInv: inv.id, note: 'تحصيل من المديونية السابقة مع فاتورة ' + inv.no }]);
  if (!rep && paid + collect > 0) ops.push(['treasury', { id: uid('t'), date, acct: 'MAIN', dir: 1, amount: r2(paid + collect), cat: 'تحصيل من عميل', ref: cust.name, note: inv.no }]);
  if (rep && o.visit !== false) ops.push(['visits', { id: uid('v'), date, ts, rep: rep.id, customer: cust.id, result: kind === 'S' ? 'sale' : 'return', inv: inv.id, lat: o.lat || cust.lat, lng: o.lng || cust.lng }]);
  putMany(ops);
  return inv;
}
function savePayment(o) {
  const amt = r2(o.amount); if (!(amt > 0)) throw new Error('يرجى إدخال مبلغ صحيح.');
  const rep = o.rep ? byId('reps', o.rep) : null; const date = o.date || TODAY(); const ts = Date.now();
  const p = { id: uid('pa'), no: nextNo('payments', 'ت-' + (rep ? rep.id : 'AD') + '-'), date, ts, customer: o.customer, rep: o.rep || null, amount: amt, method: o.method || 'cash', note: o.note || 'تحصيل مديونية', inv: o.inv || null };
  const ops = [['payments', p]];
  if (p.method === 'cheque') p.chq = { no: o.chqNo || '', bank: o.bank || '', due: o.due || date, status: 'pending' };
  if (p.method === 'transfer') ops.push(['treasury', { id: uid('t'), date, acct: 'BANK', dir: 1, amount: amt, cat: 'تحويل بنكي من عميل', ref: nameOf('customers', o.customer), note: p.no }]);
  if (rep && o.visit !== false) ops.push(['visits', { id: uid('v'), date, ts, rep: rep.id, customer: o.customer, result: 'collect', lat: o.lat, lng: o.lng }]);
  putMany(ops); return p;
}

/* ===== أوامر البيع (أوردر تيكر) والتسليم ===== */
function saveOrder(o) {
  const rep = byId('reps', o.rep); const cust = byId('customers', o.customer);
  if (!cust) throw new Error('يرجى اختيار العميل.');
  if (!o.lines || !o.lines.length) throw new Error('يرجى إضافة صنف واحد على الأقل.');
  const sub = r2(o.lines.reduce((a, l) => a + l.total, 0)); const idisc = invDiscPct(sub); const total = r2(sub * (1 - idisc / 100));
  if (!o.force && custBal(cust.id) + total > cust.limit) throw new Error('تجاوز حد الائتمان للعميل (' + money(cust.limit) + '). الرصيد الحالي ' + money(custBal(cust.id)) + '.');
  const ts = o.ts || Date.now(); const date = o.date || bizDay(ts);
  const ord = { id: uid('or'), no: nextNo('orders', 'أ-' + (rep ? rep.id : 'AD') + '-'), date, ts, rep: rep ? rep.id : null, customer: cust.id, lines: o.lines.map(l => Object.assign({}, l)), sub, idisc, total, status: 'new', ...(o.ext || {}), note: o.note || '', deliverDate: o.deliverDate || addD(date, 1), deliveryRep: null };
  const ops = [['orders', ord]];
  if (rep && o.visit !== false) ops.push(['visits', { id: uid('v'), date, ts, rep: rep.id, customer: cust.id, result: 'order', order: ord.id, lat: o.lat || cust.lat, lng: o.lng || cust.lng }]);
  putMany(ops); return ord;
}
function deliverOrder(id, o) {
  const ord = byId('orders', id); if (!ord) throw new Error('أمر البيع غير موجود.');
  if (ord.status === 'delivered') throw new Error('تم تسليم هذا الأمر من قبل.');
  const drep = byId('reps', o.rep || ord.deliveryRep); if (!drep || !drep.van) throw new Error('لم يتم تحديد مندوب تسليم له سيارة.');
  const inv = saveInvoice({ kind: 'S', rep: drep.id, customer: ord.customer, lines: ord.lines, idisc: ord.idisc, pay: o.pay, paid: o.paid, collect: o.collect, src: 'delivery', taker: ord.rep, order: ord.id, lat: o.lat, lng: o.lng, force: true, ts: o.ts });
  put('orders', Object.assign({}, byId('orders', id), { status: 'delivered', invoice: inv.id, deliveredAt: inv.ts, deliveryRep: drep.id }));
  return inv;
}
const creditRep = inv => inv.taker || inv.rep;
