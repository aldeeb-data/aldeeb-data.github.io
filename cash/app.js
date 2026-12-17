/* DEEB CASH – دفتر النقدية والبنوك والشيكات (نسخة الموبايل الشخصية)
   يعمل على الموبايل بدون إنترنت، والبيانات محفوظة على الجهاز نفسه مع نسخة احتياطية يرسلها المستخدم لنفسه
   إيرادات ومصروفات نقدية – تحويلات وإيداعات – شيكات واردة وصادرة بتواريخ الاستحقاق – أرصدة لحظية – تقارير Excel وPDF
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
const DEV = { line: 'Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis', site: 'aldeebdata.com', email: 'info@aldeebdata.com', mobile: '01066660553', wa: '01508666176' };
const K = { db: 'dcp_db', t: 'dcp_t', dev: 'dcp_dev', act: 'dcp_act', bk: 'dcp_lastbk', un: 'dcp_unlock' };
const TRIAL_DAYS = 7, TS = 'DEEB-CASH-P-2026', AS = '|DEEB-CASH-ACT-2026|ALDEEB';
let DB = null, PAGE = 'home', ARG = {}, TRIAL = {};

/* ===== أدوات ===== */
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = x => Math.round((+x || 0) * 100) / 100;
const pad = (n, l) => String(n).padStart(l, '0');
const dstr = d => { d = new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); };
const TODAY = () => dstr(Date.now());
const addD = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return dstr(d); };
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5);
const monthStart = s => s.slice(0, 8) + '01';
const money = x => (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const uid = p => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const toEn = s => String(s || '').replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x6F0).replace(/٫/g, '.').replace(/[,،]/g, '');
const numIn = v => +toEn(v) || 0;
const CUR = 'ج.م';
const TYPES = { exp: ['مصروف', '🔻'], inc: ['إيراد', '🔺'], trf: ['تحويل', '🔁'] };
const AK = { box: 'نقدية', bank: 'حساب بنكي', wallet: 'محفظة / إنستاباي' };
const GRP = { cost: 'تكلفة النشاط', sell: 'مصروفات بيعية وتسويقية', admin: 'مصروفات إدارية وعمومية', fin: 'مصروفات تمويلية وبنكية', asset: 'أصول ثابتة (رأسمالية)', bal: 'حركات حسابات (موردون – عملاء – سلف – قروض)', equity: 'حقوق الملكية والشركاء والمسحوبات', tax: 'ضرائب مسددة', rev: 'إيرادات النشاط', orev: 'إيرادات أخرى' };
const CHQ_IN = { hold: ['في الحافظة', 'y'], dep: ['تحت التحصيل بالبنك', 'y'], paid: ['تم التحصيل', 'g'], bounced: ['مرتد', 'r'], endorsed: ['مُظهَّر لطرف آخر', ''] };
const CHQ_OUT = { issued: ['صادر لم يُصرف', 'y'], paid: ['تم الصرف', 'g'], bounced: ['مرتد', 'r'], cancelled: ['ملغى', ''] };
const byId = (col, id) => (DB[col] || []).find(d => d.id === id);
const nameOf = (col, id) => { const d = byId(col, id); return d ? d.name : ''; };
const live = col => (DB[col] || []).filter(d => d.active !== 0);
function toast(m, bad) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), bad ? 4200 : 2600); }
function modal(html) { closeM(); const m = document.createElement('div'); m.className = 'mask'; m.id = 'mask'; m.innerHTML = `<div class="mbox">${html}</div>`; m.onclick = e => { if (e.target === m) closeM(); }; document.body.appendChild(m); }
function closeM() { const m = $('#mask'); if (m) m.remove(); }
const opts = (list, v, ph) => (ph != null ? `<option value="">${esc(ph)}</option>` : '') + list.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(v) ? ' selected' : ''}>${esc(o[1])}</option>`).join('');
const devBlock = () => `<div class="dev">${esc(DEV.line)}<br><a href="https://${DEV.site}" target="_blank">${DEV.site}</a> · <a href="mailto:${DEV.email}">${DEV.email}</a> · <a href="tel:+2${DEV.mobile}">${DEV.mobile}</a> · <a href="https://wa.me/2${DEV.wa}" target="_blank">واتساب ${DEV.wa}</a></div>`;

/* ===== البيانات ===== */
function emptyDB() {
  const C = (id, name, kind, grp) => ({ id, name, kind, grp, active: 1 });
  return {
    v: 1, created: Date.now(), owner: '', pin: null, seq: {}, accounts: [], tx: [], chq: [], log: [],
    cats: [C('E01', 'خامات ومستلزمات مشتراة نقدًا', 'exp', 'cost'), C('E02', 'أجور عمال', 'exp', 'cost'), C('E03', 'نقل ومشال', 'exp', 'cost'), C('E10', 'دعاية وإعلان', 'exp', 'sell'), C('E11', 'عمولات بيع', 'exp', 'sell'), C('E12', 'وقود ومصروفات سيارات', 'exp', 'sell'),
      C('E20', 'إيجار', 'exp', 'admin'), C('E21', 'كهرباء ومياه وغاز', 'exp', 'admin'), C('E22', 'تليفونات وإنترنت', 'exp', 'admin'), C('E23', 'رواتب وأجور', 'exp', 'admin'), C('E24', 'تأمينات اجتماعية', 'exp', 'admin'), C('E26', 'صيانة وإصلاح', 'exp', 'admin'), C('E27', 'ضيافة ونثريات', 'exp', 'admin'), C('E28', 'رسوم حكومية وتراخيص', 'exp', 'admin'), C('E29', 'أتعاب مهنية ومحاسبية', 'exp', 'admin'),
      C('E30', 'مصروفات وعمولات بنكية', 'exp', 'fin'), C('E40', 'شراء أصول ثابتة', 'exp', 'asset'), C('E50', 'سداد لموردين', 'exp', 'bal'), C('E51', 'سلف وعُهد', 'exp', 'bal'), C('E52', 'مسحوبات شخصية / للشركاء', 'exp', 'equity'), C('E53', 'سداد أقساط قروض', 'exp', 'bal'),
      C('E54', 'ضرائب مسددة', 'exp', 'tax'), C('E59', 'مصروفات أخرى', 'exp', 'admin'),
      C('I01', 'إيراد مبيعات نقدية', 'inc', 'rev'), C('I02', 'تحصيل من عملاء', 'inc', 'bal'), C('I03', 'إيرادات أخرى', 'inc', 'orev'), C('I10', 'إضافة رأس مال / تمويل من المالك', 'inc', 'equity'), C('I11', 'قروض مستلمة', 'inc', 'bal'), C('I12', 'استرداد سلف وعُهد', 'inc', 'bal')]
  };
}
function save() { try { localStorage.setItem(K.db, JSON.stringify(DB)); } catch (e) { toast('مساحة التخزين على الموبايل ممتلئة. احذف صورًا قديمة أو خذ نسخة احتياطية.', 1); } idbPut('meta', 'db', JSON.stringify(DB)); }
function nextNo(k, p) { DB.seq[k] = (DB.seq[k] || 0) + 1; return p + '-' + pad(DB.seq[k], 5); }
let _idb = null;
function idb() { return _idb || (_idb = new Promise(res => { try { const r = indexedDB.open('DEEB_CASH_P', 1); r.onupgradeneeded = () => { r.result.createObjectStore('att'); r.result.createObjectStore('meta'); }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } })); }
async function idbPut(st, k, v) { const d = await idb(); if (!d) return; return new Promise(res => { try { const t = d.transaction(st, 'readwrite'); t.objectStore(st).put(v, k); t.oncomplete = () => res(true); t.onerror = () => res(false); } catch (e) { res(false); } }); }
async function idbGet(st, k) { const d = await idb(); if (!d) return null; return new Promise(res => { try { const r = d.transaction(st).objectStore(st).get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); }
async function idbAll(st) { const d = await idb(); if (!d) return {}; return new Promise(res => { const out = {}; try { const c = d.transaction(st).objectStore(st).openCursor(); c.onsuccess = () => { const x = c.result; if (x) { out[x.key] = x.value; x.continue(); } else res(out); }; c.onerror = () => res(out); } catch (e) { res(out); } }); }

/* ===== الفترة التجريبية والتفعيل ===== */
const devId = () => { let d = localStorage.getItem(K.dev); if (!d) { d = (Math.random().toString(36).slice(2, 7) + Date.now().toString(36).slice(-5)).toUpperCase(); localStorage.setItem(K.dev, d); idbPut('meta', 'dev', d); } return d; };
const actCode = d => sha256(d + AS).slice(0, 10).toUpperCase();
const tSig = o => sha256(TS + '|' + o.first + '|' + o.last + '|' + (o.dead ? 1 : 0));
async function trialInit() {
  let a = null, b = null; try { a = JSON.parse(localStorage.getItem(K.t) || 'null'); } catch (e) { } try { b = JSON.parse((await idbGet('meta', 't')) || 'null'); } catch (e) { }
  let st = null;[a, b].forEach(o => { if (!o) return; if (o.sig !== tSig(o)) { st = { first: 0, last: Date.now(), dead: 1 }; return; } if (!st) st = Object.assign({}, o); else { st.first = Math.min(st.first, o.first); st.last = Math.max(st.last, o.last); st.dead = st.dead || o.dead; } });
  if (!st) st = { first: Date.now(), last: Date.now() };
  const dv = localStorage.getItem(K.dev) || await idbGet('meta', 'dev'); if (dv) localStorage.setItem(K.dev, dv);
  const ac = localStorage.getItem(K.act) || await idbGet('meta', 'act'); if (ac) localStorage.setItem(K.act, ac);
  const now = Date.now(); if (now + 3 * 3600e3 < st.last) st.dead = 1; if (now > st.last) st.last = now;
  st.sig = tSig(st); const s = JSON.stringify(st); localStorage.setItem(K.t, s); idbPut('meta', 't', s);
  const active = localStorage.getItem(K.act) === actCode(devId());
  const ends = st.first + TRIAL_DAYS * 864e5;
  TRIAL = { active, ends, expired: !active && (!!st.dead || now >= ends), clock: !!st.dead, left: Math.max(0, Math.ceil((ends - now) / 864e5)) };
}
const RO = () => TRIAL.expired;
function trialBar() {
  const el = $('#trial'); if (!el) return;
  if (TRIAL.active) { el.innerHTML = ''; return; }
  el.innerHTML = TRIAL.expired ? `<div class="trial x">⛔ ${TRIAL.clock ? 'تم تغيير تاريخ الموبايل، فتوقفت النسخة التجريبية.' : 'انتهت الفترة التجريبية (' + TRIAL_DAYS + ' أيام).'} بياناتك محفوظة ومتاحة للاطلاع والتصدير. <a onclick="go('act')" style="cursor:pointer;text-decoration:underline">التفعيل</a></div>`
    : `<div class="trial">نسخة تجريبية: متبقٍ <b>${TRIAL.left}</b> ${TRIAL.left === 1 ? 'يوم' : TRIAL.left === 2 ? 'يومان' : 'أيام'} – <a onclick="go('act')" style="cursor:pointer;text-decoration:underline">تفعيل النسخة الكاملة</a></div>`;
}
function guard() { if (RO()) { toast('انتهت الفترة التجريبية. البرنامج متاح للاطلاع والتصدير فقط. للتفعيل: ' + DEV.mobile, 1); return false; } return true; }

/* ===== الأرصدة ===== */
const posted = () => DB.tx.filter(t => t.status !== 'void');
function balOf(acct, upTo) {
  const a = byId('accounts', acct); let b = a ? +a.opening || 0 : 0;
  posted().forEach(t => { if (upTo && t.date > upTo) return; if (t.type === 'inc' && t.acct === acct) b += t.amount; if (t.type === 'exp' && t.acct === acct) b -= t.amount; if (t.type === 'trf') { if (t.acct === acct) b -= t.amount; if (t.to === acct) b += +t.toAmount || t.amount; } });
  return r2(b);
}
const sign = (t, a) => t.type === 'inc' ? (t.acct === a ? 1 : 0) : t.type === 'exp' ? (t.acct === a ? -1 : 0) : t.acct === a ? -1 : t.to === a ? 1 : 0;
const amtFor = (t, a) => t.type === 'trf' && t.to === a ? (+t.toAmount || t.amount) : t.amount;
const chqOpenIn = () => DB.chq.filter(c => c.dir === 'in' && ['hold', 'dep'].includes(c.status));
const chqOpenOut = () => DB.chq.filter(c => c.dir === 'out' && c.status === 'issued');
const sum = (L, f) => r2(L.reduce((a, x) => a + (f ? f(x) : x.amount), 0));

/* ===== التشغيل ===== */
async function boot() {
  try { DB = JSON.parse(localStorage.getItem(K.db) || 'null'); } catch (e) { DB = null; }
  if (!DB) { try { DB = JSON.parse((await idbGet('meta', 'db')) || 'null'); if (DB) toast('تم استرجاع البيانات من التخزين الاحتياطي على الموبايل.'); } catch (e) { } }
  if (!DB) DB = emptyDB();
  ['accounts', 'tx', 'chq', 'log', 'cats'].forEach(k => DB[k] = DB[k] || []); DB.seq = DB.seq || {};
  await trialInit();
  if (!DB.owner) PAGE = 'setup'; else if (DB.pin && sessionStorage.getItem(K.un) !== '1') PAGE = 'lock';
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
}
function go(p, a) { PAGE = p; ARG = a || {}; closeM(); render(); scrollTo(0, 0); }
function render() {
  $('#hT').textContent = DB.owner ? 'DEEB CASH – ' + DB.owner : 'DEEB CASH';
  trialBar(); bkBadge();
  const nav = $('#nav');
  if (['setup', 'lock'].includes(PAGE)) nav.style.display = 'none';
  else { nav.style.display = ''; const it = [['home', '🏠', 'الأرصدة'], ['list', '📒', 'الحركات'], ['new', '+', 'جديد', 'add'], ['chq', '🧾', 'الشيكات'], ['more', '⚙️', 'المزيد']]; nav.innerHTML = it.map(x => `<a class="${PAGE === x[0] || (x[0] === 'more' && ['reports', 'rep', 'settings', 'act', 'acct'].includes(PAGE)) ? 'on' : ''} ${x[3] || ''}" onclick="${x[0] === 'new' ? 'quickNew()' : `go('${x[0]}')`}"><i>${x[1]}</i>${x[2]}</a>`).join(''); }
  const f = { setup: pSetup, lock: pLock, home: pHome, list: pList, new: pNew, chq: pChq, chqNew: pChqNew, more: pMore, reports: pReports, rep: pRep, settings: pSettings, act: pAct, acct: pAcct }[PAGE] || pHome;
  $('#main').innerHTML = f() + devBlock();
}
function bkBadge() { const n = $('#net'); if (!n) return; const last = +localStorage.getItem(K.bk) || 0, days = last ? Math.floor((Date.now() - last) / 864e5) : null; const need = DB.tx.length + DB.chq.length > 0 && (days == null || days >= 3); n.className = 'net' + (need ? ' off' : ''); n.textContent = need ? '💾 خذ نسخة احتياطية' : '💾 محفوظ'; n.style.cursor = 'pointer'; n.onclick = () => need ? backup() : go('more'); }

/* ===== الإعداد والقفل ===== */
function pSetup() {
  return `<div class="card"><h2>👋 مرحبًا بك في DEEB CASH</h2><p class="muted">دفترك للنقدية والبنوك والشيكات على الموبايل. البيانات تُحفظ على هذا الموبايل، ويمكنك أخذ نسخة احتياطية في أي وقت.</p>
  <div class="frm"><div><label>الاسم (يظهر أعلى الشاشة وفي التقارير)</label><input id="sN" placeholder="مثال: م/ عمرو"></div><div><label>رصيد النقدية معك الآن</label><input id="sC" inputmode="decimal" placeholder="0"></div>
  <div class="w"><label>الحسابات البنكية والمحافظ (حساب في كل سطر، ويمكن كتابة الرصيد بعد علامة =)</label><textarea id="sB" rows="4" placeholder="البنك الأهلي = 150000\nبنك مصر = 80000\nإنستاباي = 5000"></textarea></div>
  <div><label>رقم سري لفتح التطبيق (اختياري، 4 أرقام)</label><input id="sP" class="pin" type="password" inputmode="numeric" maxlength="8"></div></div>
  <div class="row" style="margin-top:14px"><button class="btn" style="flex:1;padding:14px" onclick="setupSave()">ابدأ</button></div></div>`;
}
function setupSave() {
  const n = $('#sN').value.trim(), pin = toEn($('#sP').value.trim()); if (!n) return toast('اكتب الاسم.', 1); if (pin && !/^\d{4,8}$/.test(pin)) return toast('الرقم السري من 4 إلى 8 أرقام.', 1);
  DB.owner = n; DB.accounts.push({ id: 'CASH', name: 'النقدية معي', kind: 'box', opening: r2(numIn($('#sC').value)), openDate: TODAY(), active: 1 });
  $('#sB').value.split('\n').map(x => x.trim()).filter(Boolean).forEach((l, i) => { const [nm, v] = l.split('='); const name = nm.trim(); if (!name) return; DB.accounts.push({ id: uid('AC'), name, kind: /انستا|إنستا|محفظ|فودافون|كاش|wallet/i.test(name) ? 'wallet' : 'bank', opening: r2(numIn(v)), openDate: TODAY(), active: 1 }); });
  if (pin) { const salt = Math.random().toString(36).slice(2, 10); DB.pin = { salt, h: sha256(salt + ':' + pin) }; sessionStorage.setItem(K.un, '1'); }
  save(); toast('تم. أرصدتك أمامك الآن.'); go('home');
}
function pLock() { return `<div class="login card"><h2>🔐 ${esc(DB.owner)}</h2><label>الرقم السري</label><input id="lP" class="pin" type="password" inputmode="numeric" maxlength="8" onkeydown="if(event.key==='Enter')unlock()" autofocus><div class="row" style="margin-top:14px"><button class="btn" style="flex:1" onclick="unlock()">فتح</button></div></div>`; }
let _f = 0;
function unlock() { if (_f >= 5) return toast('محاولات كثيرة. انتظر دقيقة.', 1); if (sha256(DB.pin.salt + ':' + toEn($('#lP').value.trim())) !== DB.pin.h) { _f++; if (_f >= 5) setTimeout(() => _f = 0, 60000); return toast('الرقم السري غير صحيح.', 1); } sessionStorage.setItem(K.un, '1'); go('home'); }

/* ===== الأرصدة (الشاشة الرئيسية) ===== */
function pHome() {
  const accs = live('accounts'), t0 = TODAY();
  const cash = sum(accs.filter(a => a.kind === 'box'), a => balOf(a.id)), bank = sum(accs.filter(a => a.kind !== 'box'), a => balOf(a.id));
  const cin = sum(chqOpenIn()), cout = sum(chqOpenOut());
  const tod = posted().filter(t => t.date === t0), mon = posted().filter(t => t.date >= monthStart(t0));
  const due = DB.chq.filter(c => ((c.dir === 'in' && ['hold', 'dep'].includes(c.status)) || (c.dir === 'out' && c.status === 'issued')) && c.due && dayDiff(c.due, t0) <= 7).sort((a, b) => a.due.localeCompare(b.due));
  const recent = DB.tx.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 6);
  return `${RO() ? '' : `<div class="big3"><button class="b-exp" onclick="go('new',{type:'exp'})">🔻 مصروف</button><button class="b-inc" onclick="go('new',{type:'inc'})">🔺 إيراد</button><button class="b-trf" onclick="go('new',{type:'trf'})">🔁 تحويل</button></div><div class="row" style="margin:-4px 0 12px"><button class="btn s" style="flex:1" onclick="go('chqNew',{dir:'in'})">📥 شيك وارد</button><button class="btn s" style="flex:1" onclick="go('chqNew',{dir:'out'})">📤 شيك صادر</button></div>`}
  <div class="card" style="background:linear-gradient(135deg,#0d3b4f,#14607d);color:#fff"><small style="opacity:.85">إجمالي النقدية والبنوك</small><div style="font-size:30px;font-weight:700;direction:ltr;text-align:right">${money(cash + bank)}</div><small style="opacity:.85">بعد الشيكات (واردة − صادرة): <b dir="ltr">${money(cash + bank + cin - cout)}</b></small></div>
  <div class="grid" style="margin-bottom:12px"><div class="kpi"><small>💵 النقدية</small><b>${money(cash)}</b></div><div class="kpi y"><small>🏦 البنوك والمحافظ</small><b>${money(bank)}</b></div><div class="kpi g" onclick="go('chq',{dir:'in'})" style="cursor:pointer"><small>📥 شيكات واردة لم تُحصَّل</small><b>${money(cin)}</b></div><div class="kpi r" onclick="go('chq',{dir:'out'})" style="cursor:pointer"><small>📤 شيكات صادرة لم تُصرف</small><b>${money(cout)}</b></div><div class="kpi g"><small>مقبوضات اليوم</small><b>${money(sum(tod.filter(t => t.type === 'inc')))}</b></div><div class="kpi r"><small>مدفوعات اليوم</small><b>${money(sum(tod.filter(t => t.type === 'exp')))}</b></div><div class="kpi g"><small>مقبوضات الشهر</small><b>${money(sum(mon.filter(t => t.type === 'inc')))}</b></div><div class="kpi r"><small>مدفوعات الشهر</small><b>${money(sum(mon.filter(t => t.type === 'exp')))}</b></div></div>
  ${due.length ? `<div class="card" style="border:2px solid var(--g)"><h3>⏰ شيكات تستحق خلال 7 أيام</h3>${due.map(chqRow).join('')}</div>` : ''}
  <div class="card"><div class="row"><h3 class="sp" style="margin:0">الحسابات</h3>${RO() ? '' : `<button class="btn s sm" onclick="acEdit()">+ حساب</button>`}</div>${accs.map(a => { const b = balOf(a.id), oo = a.kind !== 'box' ? sum(chqOpenOut().filter(c => c.acct === a.id)) : 0; return `<div class="acct" onclick="go('acct',{id:'${a.id}'})"><div><b>${a.kind === 'box' ? '💵' : a.kind === 'bank' ? '🏦' : '📱'} ${esc(a.name)}</b><br><small>${AK[a.kind]}${oo ? ' – متاح بعد الشيكات الصادرة ' + money(b - oo) : ''}</small></div><b dir="ltr" style="color:${b < 0 ? 'var(--bad)' : 'inherit'}">${money(b)}</b></div>`; }).join('') || '<div class="muted">أضف حسابًا.</div>'}</div>
  <div class="card"><div class="row"><h3 class="sp" style="margin:0">آخر الحركات</h3><a class="btn s sm" onclick="go('list')">الكل</a></div>${recent.map(txRow).join('') || '<div class="muted" style="padding:8px 0">لا توجد حركات بعد.</div>'}</div>`;
}
function txRow(t) {
  const acc = t.type === 'trf' ? nameOf('accounts', t.acct) + ' ← ' + nameOf('accounts', t.to) : nameOf('accounts', t.acct);
  const ttl = (t.type === 'trf' ? 'تحويل' : nameOf('cats', t.cat)) + (t.party ? ' – ' + t.party : '');
  return `<div class="tx ${t.status === 'void' ? 'void' : ''}" onclick="txView('${t.id}')"><div class="ic ${t.type}">${t.chq ? '🧾' : TYPES[t.type][1]}</div><div class="bd"><b>${esc(ttl)}</b><small>${t.date} · ${esc(acc)} · ${esc(t.no || '')}${t.att ? ' · 📎' : ''}</small></div><div class="am ${t.type}">${t.type === 'exp' ? '-' : t.type === 'inc' ? '+' : ''}${money(t.amount)}</div></div>`;
}

/* ===== حركة جديدة ===== */
function quickNew() { if (!guard()) return; modal(`<h3>تسجيل جديد</h3><div class="big3" style="grid-template-columns:1fr 1fr"><button class="b-exp" onclick="go('new',{type:'exp'})">🔻 مصروف</button><button class="b-inc" onclick="go('new',{type:'inc'})">🔺 إيراد</button><button class="b-trf" onclick="go('new',{type:'trf'})">🔁 تحويل / إيداع</button><button class="b-trf" style="background:#6b4e00" onclick="go('chqNew',{dir:'in'})">📥 شيك وارد</button><button class="b-trf" style="background:#6b2f00" onclick="go('chqNew',{dir:'out'})">📤 شيك صادر</button></div>`); }
let _att = null;
function pNew() {
  if (RO()) return pHome();
  const t = ARG.id ? byId('tx', ARG.id) : null, ty = t ? t.type : ARG.type || 'exp', accs = live('accounts');
  const cats = live('cats').filter(c => c.kind === (ty === 'inc' ? 'inc' : 'exp')), cg = {}; cats.forEach(c => (cg[c.grp] = cg[c.grp] || []).push(c));
  const catOpts = Object.keys(cg).map(g => `<optgroup label="${esc(GRP[g] || g)}">${cg[g].map(c => `<option value="${c.id}"${t && t.cat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('');
  const parties = [...new Set(DB.tx.map(x => x.party).concat(DB.chq.map(x => x.party)).filter(Boolean))].slice(-300);
  setTimeout(() => { _att = null; }, 0);
  return `<div class="card"><h2>${t ? 'تعديل ' + esc(t.no || '') : 'تسجيل جديد'}</h2>${t ? '' : `<div class="seg">${Object.keys(TYPES).map(k => `<a class="${k === ty ? 'on ' + k : ''}" onclick="ARG.type='${k}';render()">${TYPES[k][1]} ${TYPES[k][0]}</a>`).join('')}</div>`}
  <div class="frm"><div class="w"><label>المبلغ (${CUR})</label><input id="fA" class="amt" inputmode="decimal" placeholder="0.00" value="${t ? t.amount : ''}"></div>
  <div><label>${ty === 'inc' ? 'دخل إلى' : 'خرج من'}</label><select id="fAc">${opts(accs.map(a => [a.id, a.name + ' (' + money(balOf(a.id)) + ')']), t ? t.acct : ty === 'trf' ? 'CASH' : 'CASH')}</select></div>
  ${ty === 'trf' ? `<div><label>إلى</label><select id="fTo">${opts(accs.map(a => [a.id, a.name]), t ? t.to : '', '— اختر —')}</select></div><div><label>المبلغ الواصل (لو فيه عمولة)</label><input id="fTA" inputmode="decimal" placeholder="نفس المبلغ" value="${t && t.toAmount ? t.toAmount : ''}"></div>` : `<div><label>البند</label><select id="fC"><option value="">— اختر —</option>${catOpts}</select></div>`}
  <div><label>التاريخ</label><input id="fD" type="date" value="${t ? t.date : TODAY()}"></div>
  <div><label>${ty === 'exp' ? 'صُرف إلى' : ty === 'inc' ? 'من' : 'البيان'}</label><input id="fP" list="pl" value="${esc(t ? t.party : '')}"><datalist id="pl">${parties.map(p => `<option value="${esc(p)}">`).join('')}</datalist></div>
  <div><label>رقم الفاتورة / المستند</label><input id="fR" value="${esc(t ? t.ref : '')}"></div>
  <div class="w"><label>ملاحظات</label><textarea id="fN" rows="2">${esc(t ? t.note : '')}</textarea></div>
  <div class="w"><div class="row"><label class="btn s" style="margin:0;cursor:pointer">📷 صورة الإيصال<input type="file" accept="image/*" capture="environment" style="display:none" onchange="pickImg(this)"></label><span id="imgS" class="muted">${t && t.att ? 'مرفق صورة' : 'اختياري'}</span></div><div id="imgP" style="margin-top:8px"></div></div></div>
  <div class="row" style="margin-top:14px"><button class="btn ${ty === 'exp' ? 'bad' : ty === 'inc' ? 'ok' : ''}" style="flex:1;padding:14px" onclick="txSave()">💾 حفظ</button><button class="btn s" onclick="go('home')">إلغاء</button></div></div>`;
}
function pickImg(inp) {
  const f = inp.files && inp.files[0]; if (!f) return; $('#imgS').textContent = 'جارٍ تجهيز الصورة…'; const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => { const s = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); let q = .7, d = c.toDataURL('image/jpeg', q); while (d.length > 500000 && q > .35) { q -= .1; d = c.toDataURL('image/jpeg', q); } _att = d; URL.revokeObjectURL(url); $('#imgS').textContent = 'تم إرفاق الصورة'; $('#imgP').innerHTML = `<img class="thumb" src="${d}">`; };
  img.src = url;
}
async function txSave() {
  if (!guard()) return; const old = ARG.id ? byId('tx', ARG.id) : null, ty = old ? old.type : ARG.type || 'exp';
  const amount = r2(numIn($('#fA').value)), acct = $('#fAc').value, date = $('#fD').value;
  if (!(amount > 0)) return toast('اكتب المبلغ.', 1); if (!date) return toast('اختر التاريخ.', 1);
  const d = Object.assign({}, old || {}, { id: old ? old.id : uid('T'), type: ty, amount, acct, date, party: $('#fP').value.trim(), ref: $('#fR').value.trim(), note: $('#fN').value.trim(), status: 'ok' });
  if (ty === 'trf') { d.to = $('#fTo').value; if (!d.to) return toast('اختر الحساب المحوَّل إليه.', 1); if (d.to === acct) return toast('لا يمكن التحويل لنفس الحساب.', 1); const ta = numIn($('#fTA').value); d.toAmount = ta && ta !== amount ? r2(ta) : null; if (ta > amount) return toast('المبلغ الواصل أكبر من المحوَّل.', 1); }
  else { d.cat = $('#fC').value; if (!d.cat) return toast('اختر البند.', 1); }
  if (ty !== 'inc') { const b = balOf(acct) + (old && old.acct === acct ? old.amount : 0); if (amount > b + .001 && !confirm('المبلغ أكبر من رصيد ' + nameOf('accounts', acct) + ' (' + money(b) + '). هل تريد الحفظ رغم ذلك؟')) return; }
  if (_att) { d.att = uid('A'); await idbPut('att', d.att, _att); _att = null; }
  if (old) { d.hist = (old.hist || []).concat([{ ts: Date.now(), was: { amount: old.amount, acct: old.acct, to: old.to, cat: old.cat, date: old.date } }]); DB.log.push({ id: uid('L'), ts: Date.now(), act: 'تعديل', txt: `تعديل ${old.no}: ${money(old.amount)} ← ${money(amount)}` }); }
  else { d.no = nextNo(ty, { exp: 'صرف', inc: 'إيراد', trf: 'تحويل' }[ty]); d.ts = Date.now(); DB.tx.push(d); }
  if (old) DB.tx[DB.tx.findIndex(x => x.id === old.id)] = d;
  save(); toast('تم الحفظ: ' + TYPES[ty][0] + ' ' + money(amount) + ' ' + CUR); go('home');
}
async function txView(id) {
  const t = byId('tx', id); if (!t) return; const row = (k, v) => v ? `<tr><td class="muted" style="width:36%">${k}</td><td>${v}</td></tr>` : '';
  modal(`<div class="row"><h3 class="sp" style="margin:0">${TYPES[t.type][1]} ${TYPES[t.type][0]} ${esc(t.no || '')}</h3>${t.status === 'void' ? '<span class="badge r">ملغاة</span>' : ''}</div><div style="font-size:26px;font-weight:700;text-align:center;margin:10px 0" class="am ${t.type}" dir="ltr">${money(t.amount)} ${CUR}</div>
  <table class="t">${row('التاريخ', t.date)}${row(t.type === 'inc' ? 'إلى' : 'من', esc(nameOf('accounts', t.acct)))}${row('إلى', t.to ? esc(nameOf('accounts', t.to)) + (t.toAmount ? ' (الواصل ' + money(t.toAmount) + ')' : '') : '')}${row('البند', esc(nameOf('cats', t.cat)))}${row('الجهة', esc(t.party))}${row('المستند', esc(t.ref))}${row('الشيك', t.chq ? esc((byId('chq', t.chq) || {}).no || '') : '')}${row('ملاحظات', esc(t.note))}${row('سبب الإلغاء', t.status === 'void' ? esc(t.voidReason) : '')}</table><div id="attV"></div>
  <div class="row" style="margin-top:12px">${!RO() && t.status !== 'void' && !t.chq ? `<button class="btn s" onclick="go('new',{id:'${t.id}'})">✏️ تعديل</button><button class="btn bad" onclick="txVoid('${t.id}')">إلغاء الحركة</button>` : ''}<span class="sp"></span><button class="btn s" onclick="closeM()">إغلاق</button></div>`);
  if (t.att) { const d = await idbGet('att', t.att); if (d && $('#attV')) $('#attV').innerHTML = `<img class="thumb" style="margin-top:10px" src="${d}">`; }
}
function txVoid(id) { if (!guard()) return; const t = byId('tx', id), r = prompt('سبب إلغاء ' + t.no + ':'); if (!r || !r.trim()) return; Object.assign(t, { status: 'void', voidReason: r.trim(), voidTs: Date.now() }); DB.log.push({ id: uid('L'), ts: Date.now(), act: 'إلغاء', txt: `إلغاء ${t.no} بمبلغ ${money(t.amount)} – ${r.trim()}` }); save(); closeM(); render(); toast('تم الإلغاء.'); }

/* ===== الشيكات ===== */
function chqRow(c) {
  const S = c.dir === 'in' ? CHQ_IN : CHQ_OUT, st = S[c.status] || ['', ''], dd = c.due ? dayDiff(c.due, TODAY()) : null, open = (c.dir === 'in' && ['hold', 'dep'].includes(c.status)) || (c.dir === 'out' && c.status === 'issued');
  return `<div class="tx" onclick="chqView('${c.id}')"><div class="ic ${c.dir === 'in' ? 'inc' : 'exp'}">${c.dir === 'in' ? '📥' : '📤'}</div><div class="bd"><b>${esc(c.party || '')} – شيك ${esc(c.cno || '')}</b><small>${esc(c.bank || '')} · استحقاق ${c.due || '—'}${open && dd != null ? (dd < 0 ? ` · <span class="badge r">متأخر ${-dd} يوم</span>` : dd <= 7 ? ` · <span class="badge y">${dd === 0 ? 'يستحق اليوم' : 'بعد ' + dd + (dd <= 2 ? ' يوم' : ' أيام')}</span>` : '') : ''} · <span class="badge ${st[1]}">${st[0]}</span></small></div><div class="am ${c.dir === 'in' ? 'inc' : 'exp'}">${money(c.amount)}</div></div>`;
}
function pChq() {
  const dir = ARG.dir || 'in', st = ARG.st == null ? 'open' : ARG.st;
  const L = DB.chq.filter(c => c.dir === dir && (st === '' || (st === 'open' ? (dir === 'in' ? ['hold', 'dep'].includes(c.status) : c.status === 'issued') : c.status === st))).sort((a, b) => (a.due || '').localeCompare(b.due || ''));
  const S = dir === 'in' ? CHQ_IN : CHQ_OUT;
  return `<div class="seg"><a class="${dir === 'in' ? 'on inc' : ''}" onclick="go('chq',{dir:'in'})">📥 شيكات واردة</a><a class="${dir === 'out' ? 'on exp' : ''}" onclick="go('chq',{dir:'out'})">📤 شيكات صادرة</a></div>
  <div class="chips" style="margin-bottom:10px"><a class="${st === 'open' ? 'on' : ''}" onclick="ARG.st='open';render()">${dir === 'in' ? 'لم تُحصَّل' : 'لم تُصرف'}</a>${Object.entries(S).map(([k, v]) => `<a class="${st === k ? 'on' : ''}" onclick="ARG.st='${k}';render()">${v[0]}</a>`).join('')}<a class="${st === '' ? 'on' : ''}" onclick="ARG.st='';render()">الكل</a></div>
  <div class="grid" style="margin-bottom:12px"><div class="kpi ${dir === 'in' ? 'g' : 'r'}"><small>الإجمالي (${L.length} شيك)</small><b>${money(sum(L))}</b></div></div>
  <div class="card">${RO() ? '' : `<div class="row" style="margin-bottom:6px"><button class="btn sm" onclick="go('chqNew',{dir:'${dir}'})">+ شيك ${dir === 'in' ? 'وارد' : 'صادر'}</button><span class="sp"></span><button class="btn s sm" onclick="chqExport()">⬇️ Excel</button></div>`}${L.map(chqRow).join('') || '<div class="muted">لا توجد شيكات.</div>'}</div>`;
}
function pChqNew() {
  if (RO()) return pHome(); const c = ARG.id ? byId('chq', ARG.id) : null, dir = c ? c.dir : ARG.dir || 'in';
  const cats = live('cats').filter(k => k.kind === (dir === 'in' ? 'inc' : 'exp')), banks = live('accounts').filter(a => a.kind !== 'box');
  return `<div class="card"><h2>${dir === 'in' ? '📥 شيك وارد (لك)' : '📤 شيك صادر (عليك)'}</h2><div class="frm">
  <div class="w"><label>المبلغ</label><input id="cA" class="amt" inputmode="decimal" value="${c ? c.amount : ''}"></div>
  <div><label>${dir === 'in' ? 'من (العميل / الجهة)' : 'إلى (المورد / المستفيد)'}</label><input id="cP" value="${esc(c ? c.party : '')}"></div>
  <div><label>رقم الشيك</label><input id="cN" inputmode="numeric" value="${esc(c ? c.cno : '')}"></div>
  <div><label>${dir === 'in' ? 'البنك المسحوب عليه' : 'من حسابك البنكي'}</label>${dir === 'in' ? `<input id="cB" value="${esc(c ? c.bank : '')}" placeholder="مثال: بنك مصر">` : `<select id="cAc">${opts(banks.map(a => [a.id, a.name]), c ? c.acct : '')}</select>`}</div>
  <div><label>تاريخ الاستحقاق</label><input id="cD" type="date" value="${c ? c.due : TODAY()}"></div>
  <div><label>${dir === 'in' ? 'تاريخ الاستلام' : 'تاريخ الإصدار'}</label><input id="cI" type="date" value="${c ? c.date : TODAY()}"></div>
  <div><label>البند</label><select id="cC">${opts(cats.map(k => [k.id, k.name]), c ? c.cat : dir === 'in' ? 'I02' : 'E50')}</select></div>
  <div class="w"><label>ملاحظات</label><input id="cNt" value="${esc(c ? c.note : '')}"></div></div>
  ${dir === 'out' && !banks.length ? '<div class="muted">أضف حسابًا بنكيًا أولًا من الشاشة الرئيسية.</div>' : ''}
  <div class="row" style="margin-top:14px"><button class="btn" style="flex:1;padding:14px" onclick="chqSave()">💾 حفظ الشيك</button><button class="btn s" onclick="go('chq',{dir:'${dir}'})">إلغاء</button></div></div>`;
}
function chqSave() {
  if (!guard()) return; const old = ARG.id ? byId('chq', ARG.id) : null, dir = old ? old.dir : ARG.dir || 'in';
  const amount = r2(numIn($('#cA').value)); if (!(amount > 0)) return toast('اكتب المبلغ.', 1); const party = $('#cP').value.trim(); if (!party) return toast('اكتب اسم الجهة.', 1); const due = $('#cD').value; if (!due) return toast('اختر تاريخ الاستحقاق.', 1);
  const c = Object.assign({}, old || { id: uid('Q'), dir, status: dir === 'in' ? 'hold' : 'issued', ts: Date.now(), hist: [] }, { amount, party, cno: $('#cN').value.trim(), due, date: $('#cI').value, cat: $('#cC').value, note: $('#cNt').value.trim() });
  if (dir === 'in') c.bank = $('#cB').value.trim(); else { c.acct = $('#cAc').value; if (!c.acct) return toast('اختر الحساب البنكي.', 1); }
  if (!old) { c.no = nextNo('chq' + dir, dir === 'in' ? 'شيك-و' : 'شيك-ص'); DB.chq.push(c); } else DB.chq[DB.chq.findIndex(x => x.id === old.id)] = c;
  save(); toast('تم حفظ الشيك.'); go('chq', { dir });
}
function chqView(id) {
  const c = byId('chq', id); if (!c) return; const S = c.dir === 'in' ? CHQ_IN : CHQ_OUT, row = (k, v) => v ? `<tr><td class="muted" style="width:36%">${k}</td><td>${v}</td></tr>` : '';
  const banks = live('accounts').filter(a => a.kind !== 'box'), acts = [];
  if (!RO()) {
    if (c.dir === 'in') { if (c.status === 'hold') acts.push(`<button class="btn s" onclick="chqAct('${id}','dep')">🏦 إيداع بالبنك للتحصيل</button>`, `<button class="btn s" onclick="chqAct('${id}','cash')">💵 صُرف نقدًا</button>`, `<button class="btn s" onclick="chqAct('${id}','endorsed')">↪️ تظهير لطرف آخر</button>`); if (c.status === 'dep') acts.push(`<button class="btn ok" onclick="chqAct('${id}','paid')">✔ تم التحصيل</button>`); if (['hold', 'dep'].includes(c.status)) acts.push(`<button class="btn bad" onclick="chqAct('${id}','bounced')">✖ مرتد</button>`); if (c.status === 'bounced') acts.push(`<button class="btn s" onclick="chqAct('${id}','hold')">↩️ إعادته للحافظة</button>`); }
    else { if (c.status === 'issued') acts.push(`<button class="btn ok" onclick="chqAct('${id}','paid')">✔ تم الصرف من البنك</button>`, `<button class="btn bad" onclick="chqAct('${id}','bounced')">✖ مرتد</button>`, `<button class="btn s" onclick="chqAct('${id}','cancelled')">إلغاء الشيك</button>`); if (c.status === 'bounced') acts.push(`<button class="btn s" onclick="chqAct('${id}','issued')">↩️ إعادة تقديمه</button>`); }
    if ((c.dir === 'in' && c.status === 'hold') || (c.dir === 'out' && c.status === 'issued')) acts.push(`<button class="btn s" onclick="go('chqNew',{id:'${id}'})">✏️ تعديل</button>`);
  }
  modal(`<div class="row"><h3 class="sp" style="margin:0">${c.dir === 'in' ? '📥 شيك وارد' : '📤 شيك صادر'} ${esc(c.no || '')}</h3><span class="badge ${S[c.status][1]}">${S[c.status][0]}</span></div><div style="font-size:26px;font-weight:700;text-align:center;margin:10px 0" class="am ${c.dir === 'in' ? 'inc' : 'exp'}" dir="ltr">${money(c.amount)} ${CUR}</div>
  <table class="t">${row(c.dir === 'in' ? 'من' : 'إلى', esc(c.party))}${row('رقم الشيك', esc(c.cno))}${row('البنك', esc(c.dir === 'in' ? c.bank : nameOf('accounts', c.acct)))}${row('الاستحقاق', c.due)}${row(c.dir === 'in' ? 'الاستلام' : 'الإصدار', c.date)}${row('البند', esc(nameOf('cats', c.cat)))}${row('أُودع في', c.depAcct ? esc(nameOf('accounts', c.depAcct)) : '')}${row('ظُهِّر إلى', esc(c.endorsedTo))}${row('ملاحظات', esc(c.note))}${row('سجل الحالة', (c.hist || []).map(h => `${dstr(h.ts)}: ${S[h.st] ? S[h.st][0] : h.st}`).join('<br>'))}</table>
  <div class="row" style="margin-top:12px;gap:6px">${acts.join('')}<span class="sp"></span><button class="btn s" onclick="closeM()">إغلاق</button></div>`);
}
function chqAct(id, act) {
  if (!guard()) return; const c = byId('chq', id), banks = live('accounts').filter(a => a.kind !== 'box');
  const ask = (title, accs, cb) => { modal(`<h3>${title}</h3><label>الحساب</label><select id="xA">${opts(accs.map(a => [a.id, a.name]), accs[0] && accs[0].id)}</select><label style="margin-top:8px">التاريخ</label><input id="xD" type="date" value="${TODAY()}"><div class="row" style="margin-top:12px"><button class="btn" onclick="(${cb})($('#xA').value,$('#xD').value)">تأكيد</button><button class="btn s" onclick="chqView('${id}')">رجوع</button></div>`); };
  const done = (st, extra) => { Object.assign(c, extra || {}, { status: st }); c.hist = (c.hist || []).concat([{ st, ts: Date.now() }]); save(); closeM(); render(); toast('حالة الشيك الآن: ' + (c.dir === 'in' ? CHQ_IN : CHQ_OUT)[st][0]); };
  const mkTx = (type, acct, date) => { const t = { id: uid('T'), type, amount: c.amount, acct, date, cat: c.cat, party: c.party, ref: 'شيك ' + (c.cno || ''), note: 'شيك ' + c.no, chq: c.id, status: 'ok', ts: Date.now(), no: nextNo(type, type === 'inc' ? 'إيراد' : 'صرف') }; DB.tx.push(t); return t.id; };
  window._chqCb = {};
  if (c.dir === 'in') {
    if (act === 'dep') { if (!banks.length) return toast('أضف حسابًا بنكيًا أولًا.', 1); window._chqCb.f = (a) => done('dep', { depAcct: a }); return ask('إيداع الشيك في البنك للتحصيل', banks, 'window._chqCb.f'); }
    if (act === 'paid') { window._chqCb.f = (a, d) => done('paid', { depAcct: a, tx: mkTx('inc', a, d) }); const L = c.depAcct ? [byId('accounts', c.depAcct)].concat(banks.filter(b => b.id !== c.depAcct)) : banks; return ask('تحصيل الشيك – يُضاف المبلغ إلى', L, 'window._chqCb.f'); }
    if (act === 'cash') { window._chqCb.f = (a, d) => done('paid', { tx: mkTx('inc', a, d) }); return ask('صرف الشيك نقدًا – يُضاف المبلغ إلى', live('accounts').filter(a => a.kind === 'box').concat(banks), 'window._chqCb.f'); }
    if (act === 'endorsed') { const p = prompt('اسم الطرف الذي ظُهِّر له الشيك:'); if (!p) return; return done('endorsed', { endorsedTo: p.trim() }); }
    if (act === 'bounced' || act === 'hold') return done(act);
  } else {
    if (act === 'paid') { window._chqCb.f = (a, d) => done('paid', { tx: mkTx('exp', a, d) }); return ask('صرف الشيك من البنك', [byId('accounts', c.acct)].filter(Boolean).concat(banks.filter(b => b.id !== c.acct)), 'window._chqCb.f'); }
    if (['bounced', 'cancelled', 'issued'].includes(act)) return done(act);
  }
}
function chqExport() { const dir = ARG.dir || 'in', S = dir === 'in' ? CHQ_IN : CHQ_OUT; xls('الشيكات ' + (dir === 'in' ? 'الواردة' : 'الصادرة'), ['الرقم', 'رقم الشيك', 'الجهة', 'البنك', 'تاريخ الاستلام/الإصدار', 'الاستحقاق', 'المبلغ', 'الحالة', 'البند', 'ملاحظات'], DB.chq.filter(c => c.dir === dir).map(c => [c.no, c.cno || '', c.party, dir === 'in' ? c.bank || '' : nameOf('accounts', c.acct), c.date || '', c.due || '', c.amount, S[c.status][0], nameOf('cats', c.cat), c.note || ''])); }

/* ===== الحركات ===== */
function txFilter(f) { return DB.tx.filter(t => (!f.from || t.date >= f.from) && (!f.to || t.date <= f.to) && (!f.type || t.type === f.type) && (!f.acct || t.acct === f.acct || t.to === f.acct) && (!f.cat || t.cat === f.cat) && (!f.q || [t.no, t.party, t.ref, t.note, nameOf('cats', t.cat), String(t.amount)].join(' ').includes(f.q))).sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0)); }
function pList() {
  const f = Object.assign({ from: monthStart(TODAY()), to: TODAY() }, ARG); ARG = f; const L = txFilter(f), P = L.filter(t => t.status !== 'void');
  return `<div class="card"><div class="frm"><div><label>من</label><input type="date" value="${f.from}" onchange="ARG.from=this.value;render()"></div><div><label>إلى</label><input type="date" value="${f.to}" onchange="ARG.to=this.value;render()"></div><div><label>النوع</label><select onchange="ARG.type=this.value;render()">${opts(Object.keys(TYPES).map(k => [k, TYPES[k][0]]), f.type, 'الكل')}</select></div><div><label>الحساب</label><select onchange="ARG.acct=this.value;render()">${opts(live('accounts').map(a => [a.id, a.name]), f.acct, 'الكل')}</select></div><div><label>البند</label><select onchange="ARG.cat=this.value;render()">${opts(live('cats').map(c => [c.id, c.name]), f.cat, 'الكل')}</select></div><div><label>بحث</label><input value="${esc(f.q || '')}" onchange="ARG.q=this.value.trim();render()"></div></div></div>
  <div class="grid" style="margin-bottom:12px"><div class="kpi g"><small>الإيرادات</small><b>${money(sum(P.filter(t => t.type === 'inc')))}</b></div><div class="kpi r"><small>المصروفات</small><b>${money(sum(P.filter(t => t.type === 'exp')))}</b></div><div class="kpi"><small>الصافي</small><b>${money(sum(P.filter(t => t.type === 'inc')) - sum(P.filter(t => t.type === 'exp')))}</b></div></div>
  <div class="card"><div class="row" style="margin-bottom:6px"><span class="sp"></span><button class="btn s sm" onclick="exportTx()">⬇️ Excel</button></div>${L.slice(0, 400).map(txRow).join('') || '<div class="muted">لا توجد حركات.</div>'}</div>`;
}
function exportTx() { xls('الحركات ' + ARG.from + ' إلى ' + ARG.to, ['الرقم', 'التاريخ', 'النوع', 'الحساب', 'إلى حساب', 'البند', 'المجموعة', 'الجهة', 'المستند', 'المبلغ', 'ملاحظات', 'الحالة'], txFilter(ARG).map(t => [t.no, t.date, TYPES[t.type][0], nameOf('accounts', t.acct), t.to ? nameOf('accounts', t.to) : '', nameOf('cats', t.cat), t.cat ? GRP[(byId('cats', t.cat) || {}).grp] || '' : '', t.party || '', t.ref || '', t.amount, t.note || '', t.status === 'void' ? 'ملغاة' : 'سارية'])); }

/* ===== كشف الحساب ===== */
function pAcct() {
  const a = byId('accounts', ARG.id); if (!a) return pHome(); const from = ARG.from || monthStart(TODAY()), to = ARG.to || TODAY(), open = balOf(a.id, addD(from, -1));
  const L = posted().filter(t => (t.acct === a.id || t.to === a.id) && t.date >= from && t.date <= to).sort((x, y) => x.date.localeCompare(y.date) || (x.ts || 0) - (y.ts || 0));
  let b = open; const rows = L.map(t => { const s = sign(t, a.id), v = amtFor(t, a.id); b = r2(b + s * v); return [t.date, t.no, t.type === 'trf' ? (t.acct === a.id ? 'تحويل إلى ' + nameOf('accounts', t.to) : 'تحويل من ' + nameOf('accounts', t.acct)) : nameOf('cats', t.cat), t.party || '', s > 0 ? v : 0, s < 0 ? v : 0, b, t.id]; });
  ARG.rows = rows; ARG.open = open; const ti = sum(rows, r => r[4]), tout = sum(rows, r => r[5]);
  const oc = a.kind !== 'box' ? chqOpenOut().filter(c => c.acct === a.id) : [];
  return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">📄 ${esc(a.name)}</h2>${RO() ? '' : `<button class="btn s sm" onclick="acEdit('${a.id}')">✏️</button>`}<button class="btn s sm" onclick="go('home')">رجوع</button></div>
  <div class="row" style="margin:10px 0"><input type="date" value="${from}" style="width:auto" onchange="ARG.from=this.value;render()"><input type="date" value="${to}" style="width:auto" onchange="ARG.to=this.value;render()"><span class="sp"></span><button class="btn s sm" onclick="xls('كشف حساب ${esc(a.name)}',['التاريخ','الرقم','البيان','الجهة','وارد','منصرف','الرصيد'],[['','','رصيد أول المدة','','','',ARG.open]].concat(ARG.rows.map(r=>r.slice(0,7))))">⬇️ Excel</button><button class="btn s sm" onclick="printDoc('كشف حساب: ${esc(a.name)}','<p>من ${from} إلى ${to}</p>'+acctTable())">🖨️ PDF</button></div>
  <div class="grid" style="margin-bottom:10px"><div class="kpi"><small>أول المدة</small><b>${money(open)}</b></div><div class="kpi g"><small>وارد</small><b>${money(ti)}</b></div><div class="kpi r"><small>منصرف</small><b>${money(tout)}</b></div><div class="kpi y"><small>آخر المدة</small><b>${money(b)}</b></div>${oc.length ? `<div class="kpi r"><small>شيكات صادرة لم تُصرف</small><b>${money(sum(oc))}</b></div><div class="kpi"><small>المتاح بعد الشيكات</small><b>${money(balOf(a.id) - sum(oc))}</b></div>` : ''}</div><div class="tw">${acctTable()}</div></div>`;
}
function acctTable() { const rows = ARG.rows, b = rows.length ? rows[rows.length - 1][6] : ARG.open; return `<table class="t"><tr><th>التاريخ</th><th>الرقم</th><th>البيان</th><th>الجهة</th><th class="n">وارد</th><th class="n">منصرف</th><th class="n">الرصيد</th></tr><tr class="grp"><td colspan="6">رصيد أول المدة</td><td class="n">${money(ARG.open)}</td></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td class="n">${r[4] ? money(r[4]) : ''}</td><td class="n">${r[5] ? money(r[5]) : ''}</td><td class="n">${money(r[6])}</td></tr>`).join('')}<tr class="tot"><td colspan="4">الإجمالي</td><td class="n">${money(sum(rows, r => r[4]))}</td><td class="n">${money(sum(rows, r => r[5]))}</td><td class="n">${money(b)}</td></tr></table>`; }

/* ===== التقارير ===== */
const REPS = [['bal', '💰 الأرصدة في تاريخ', 'كل الحسابات والشيكات المفتوحة'], ['cat', '📊 الإيرادات والمصروفات بالبند', 'إجمالي كل بند ومجموعته ونسبته'], ['month', '📆 مقارنة شهرية', 'كل بند شهرًا بشهر'], ['party', '👥 حسب الجهة', 'ما صُرف لكل جهة وما قُبض منها'], ['cf', '🌊 ملخص التدفقات النقدية', 'تشغيلية واستثمارية وتمويلية'], ['chq', '🧾 الشيكات حسب الاستحقاق', 'الشيكات المفتوحة الواردة والصادرة بالتواريخ'], ['log', '🕵️ سجل التعديلات والإلغاء', 'كل تعديل أو إلغاء ومتى']];
function pReports() { return `<div class="card rp"><h2>📊 التقارير</h2>${REPS.map(r => `<a onclick="go('rep',{r:'${r[0]}'})"><b>${r[1]}</b><small>${r[2]}</small></a>`).join('')}</div>`; }
let REP = null;
function pRep() {
  const f = Object.assign({ from: monthStart(TODAY()), to: TODAY() }, ARG); ARG = f; const R0 = REPS.find(r => r[0] === f.r); REP = buildRep(f);
  return `<div class="card"><div class="row"><h2 class="sp" style="margin:0">${R0[1]}</h2><button class="btn s sm" onclick="go('reports')">رجوع</button></div><div class="row" style="margin:10px 0">${['bal', 'chq', 'log'].includes(f.r) ? (f.r === 'bal' ? `<input type="date" value="${f.to}" style="width:auto" onchange="ARG.to=this.value;render()">` : '') : `<input type="date" value="${f.from}" style="width:auto" onchange="ARG.from=this.value;render()"><input type="date" value="${f.to}" style="width:auto" onchange="ARG.to=this.value;render()">`}<span class="sp"></span><button class="btn s sm" onclick="xls(REP.title,REP.head,REP.rows.map(r=>r.v||r))">⬇️ Excel</button><button class="btn s sm" onclick="printDoc(REP.title,'<p>'+REP.sub+'</p>'+repTable(REP))">🖨️ PDF</button></div><div class="tw">${repTable(REP)}</div></div>`;
}
function repTable(R) { return `<table class="t"><tr>${R.head.map((h, i) => `<th class="${R.num[i] ? 'n' : ''}">${esc(h)}</th>`).join('')}</tr>${R.rows.map(r => { const v = r.v || r; return `<tr class="${r.c || ''}">${v.map((x, i) => `<td class="${R.num[i] ? 'n' : ''}">${typeof x === 'number' ? money(x) : esc(x)}</td>`).join('')}</tr>`; }).join('') || `<tr><td colspan="${R.head.length}" class="muted">لا توجد بيانات.</td></tr>`}</table>`; }
function buildRep(f) {
  const P = posted().filter(t => t.date >= f.from && t.date <= f.to), R = { title: '', sub: `الفترة من ${f.from} إلى ${f.to}`, head: [], rows: [], num: [] };
  if (f.r === 'bal') {
    R.title = 'الأرصدة في ' + f.to; R.sub = 'في تاريخ ' + f.to; R.head = ['البيان', 'النوع', 'الرصيد']; R.num = [0, 0, 1]; let t = 0;
    live('accounts').forEach(a => { const b = balOf(a.id, f.to); t += b; R.rows.push([a.name, AK[a.kind], b]); }); R.rows.push({ c: 'grp', v: ['إجمالي النقدية والبنوك', '', r2(t)] });
    const ci = sum(DB.chq.filter(c => c.dir === 'in' && c.date <= f.to && ['hold', 'dep'].includes(c.status))), co = sum(DB.chq.filter(c => c.dir === 'out' && c.date <= f.to && c.status === 'issued'));
    R.rows.push(['شيكات واردة لم تُحصَّل', 'شيكات', ci], ['شيكات صادرة لم تُصرف', 'شيكات', -co]); R.rows.push({ c: 'tot', v: ['صافي المركز النقدي بعد الشيكات', '', r2(t + ci - co)] });
  } else if (f.r === 'cat') {
    R.title = 'الإيرادات والمصروفات بالبند'; R.head = ['المجموعة', 'البند', 'المبلغ', 'النسبة']; R.num = [0, 0, 1, 0];
    ['inc', 'exp'].forEach(k => { const L = P.filter(t => t.type === k), tot = sum(L); R.rows.push({ c: 'grp', v: [k === 'inc' ? 'الإيرادات والمقبوضات' : 'المصروفات والمدفوعات', '', tot, ''] }); const cats = live('cats').filter(c => c.kind === k);[...new Set(cats.map(c => c.grp))].forEach(g => cats.filter(c => c.grp === g).forEach(c => { const s = sum(L.filter(t => t.cat === c.id)); if (s) R.rows.push([GRP[g], c.name, s, tot ? (s / tot * 100).toFixed(1) + '%' : '']); })); });
    R.rows.push({ c: 'tot', v: ['صافي الفترة (الإيرادات − المصروفات)', '', r2(sum(P.filter(t => t.type === 'inc')) - sum(P.filter(t => t.type === 'exp'))), ''] });
  } else if (f.r === 'month') {
    const ms = []; for (let m = monthStart(f.from); m <= f.to; m = dstr(new Date(new Date(m + 'T00:00:00').setMonth(new Date(m + 'T00:00:00').getMonth() + 1)))) ms.push(m.slice(0, 7));
    R.title = 'مقارنة شهرية'; R.head = ['النوع', 'البند', ...ms, 'الإجمالي']; R.num = [0, 0, ...ms.map(() => 1), 1];
    ['inc', 'exp'].forEach(k => { const L = P.filter(t => t.type === k); live('cats').filter(c => c.kind === k).forEach(c => { const v = ms.map(m => sum(L.filter(t => t.cat === c.id && t.date.startsWith(m)))); const s = r2(v.reduce((a, x) => a + x, 0)); if (s) R.rows.push([k === 'inc' ? 'إيراد' : 'مصروف', c.name, ...v, s]); }); const tv = ms.map(m => sum(L.filter(t => t.date.startsWith(m)))); R.rows.push({ c: 'grp', v: ['إجمالي ' + (k === 'inc' ? 'الإيرادات' : 'المصروفات'), '', ...tv, r2(tv.reduce((a, x) => a + x, 0))] }); });
  } else if (f.r === 'party') {
    R.title = 'الحركة حسب الجهة'; R.head = ['الجهة', 'عدد', 'صُرف له', 'قُبض منه']; R.num = [0, 0, 1, 1]; const m = {};
    P.filter(t => t.type !== 'trf').forEach(t => { const k = t.party || '(بدون جهة)'; m[k] = m[k] || [k, 0, 0, 0]; m[k][1]++; m[k][t.type === 'exp' ? 2 : 3] += t.amount; }); R.rows = Object.values(m).sort((a, b) => (b[2] + b[3]) - (a[2] + a[3])).map(r => [r[0], String(r[1]), r2(r[2]), r2(r[3])]);
  } else if (f.r === 'cf') {
    R.title = 'ملخص التدفقات النقدية'; R.head = ['البيان', 'المبلغ']; R.num = [0, 1]; const accs = live('accounts');
    const open = sum(accs, a => balOf(a.id, addD(f.from, -1))), close = sum(accs, a => balOf(a.id, f.to)); const cs = {};
    P.filter(t => t.type !== 'trf').forEach(t => { const g = (byId('cats', t.cat) || {}).grp; let s = g === 'asset' ? 'inv' : g === 'equity' ? 'fin' : 'op'; if (['I11', 'E53'].includes(t.cat)) s = 'fin'; const k = s + '|' + t.cat; cs[k] = (cs[k] || 0) + (t.type === 'inc' ? t.amount : -t.amount); });
    const fee = -sum(P.filter(t => t.type === 'trf' && t.toAmount), t => t.amount - t.toAmount); R.rows.push({ c: 'grp', v: ['رصيد النقدية والبنوك أول المدة', open] }); let net = 0;
    [['op', 'أنشطة التشغيل'], ['inv', 'أنشطة الاستثمار'], ['fin', 'أنشطة التمويل']].forEach(([s, nm]) => { let st = 0; R.rows.push({ c: 'grp', v: ['التدفقات النقدية من ' + nm, ''] }); Object.keys(cs).filter(k => k.startsWith(s + '|')).forEach(k => { const v = r2(cs[k]); st += v; R.rows.push(['   ' + nameOf('cats', k.split('|')[1]), v]); }); if (s === 'op' && fee) { R.rows.push(['   عمولات التحويل', fee]); st += fee; } R.rows.push({ c: 'grp', v: ['صافي ' + nm, r2(st)] }); net += st; });
    R.rows.push({ c: 'grp', v: ['صافي التغير', r2(net)] }); R.rows.push({ c: 'tot', v: ['رصيد النقدية والبنوك آخر المدة', close] });
  } else if (f.r === 'chq') {
    R.title = 'الشيكات المفتوحة حسب الاستحقاق'; R.sub = 'حتى ' + TODAY(); R.head = ['الاستحقاق', 'النوع', 'الجهة', 'رقم الشيك', 'البنك', 'الحالة', 'وارد', 'صادر']; R.num = [0, 0, 0, 0, 0, 0, 1, 1];
    const L = chqOpenIn().concat(chqOpenOut()).sort((a, b) => (a.due || '').localeCompare(b.due || '')); L.forEach(c => R.rows.push([c.due || '', c.dir === 'in' ? 'وارد' : 'صادر', c.party, c.cno || '', c.dir === 'in' ? c.bank || '' : nameOf('accounts', c.acct), (c.dir === 'in' ? CHQ_IN : CHQ_OUT)[c.status][0], c.dir === 'in' ? c.amount : 0, c.dir === 'out' ? c.amount : 0]));
    R.rows.push({ c: 'tot', v: ['الإجمالي', '', '', '', '', '', sum(chqOpenIn()), sum(chqOpenOut())] });
  } else if (f.r === 'log') { R.title = 'سجل التعديلات والإلغاء'; R.head = ['الوقت', 'الإجراء', 'التفاصيل']; R.num = [0, 0, 0]; DB.log.slice().sort((a, b) => b.ts - a.ts).forEach(l => R.rows.push([new Date(l.ts).toLocaleString('ar-EG'), l.act, l.txt])); }
  return R;
}

/* ===== المزيد والإعدادات ===== */
function pMore() {
  const last = +localStorage.getItem(K.bk) || 0;
  return `<div class="card rp"><h2>⚙️ المزيد</h2><a onclick="go('reports')"><b>📊 التقارير</b><small>الأرصدة – البنود – الشهور – الجهات – التدفقات – الشيكات</small></a>
  <a onclick="backup()"><b>💾 نسخة احتياطية الآن</b><small>${last ? 'آخر نسخة: ' + new Date(last).toLocaleString('ar-EG') : 'لم تؤخذ نسخة بعد'} – أرسلها لنفسك على واتساب أو احفظها على Google Drive</small></a>
  <a onclick="$('#rf').click()"><b>📂 استرجاع نسخة احتياطية</b><small>لنقل البيانات لموبايل جديد أو استرجاعها</small></a><input id="rf" type="file" accept=".json,application/json" style="display:none" onchange="restore(this)">
  <a onclick="go('settings')"><b>🏷️ الحسابات والبنود والرقم السري</b><small>إضافة حساب بنكي أو بند، وتغيير الرقم السري</small></a>
  <a onclick="installHelp()"><b>📱 إضافة التطبيق للشاشة الرئيسية</b><small>ليفتح كأيقونة مثل أي تطبيق</small></a>
  ${TRIAL.active ? '' : `<a onclick="go('act')"><b>🔑 تفعيل النسخة الكاملة</b><small>${TRIAL.expired ? 'انتهت الفترة التجريبية' : 'متبقٍ ' + TRIAL.left + ' أيام'}</small></a>`}
  ${DB.pin ? `<a onclick="sessionStorage.removeItem('${K.un}');go('lock')"><b>🔒 قفل التطبيق الآن</b><small></small></a>` : ''}</div>`;
}
function installHelp() { modal(`<h3>📱 إضافة التطبيق للشاشة الرئيسية</h3><p><b>أندرويد (Chrome):</b> القائمة ⋮ ← «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».</p><p><b>آيفون (Safari):</b> زر المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية».</p><p class="muted">بعدها يفتح التطبيق من الأيقونة ويعمل بدون إنترنت. البيانات محفوظة على هذا الموبايل، فخذ نسخة احتياطية بانتظام.</p><div class="row"><span class="sp"></span><button class="btn s" onclick="closeM()">إغلاق</button></div>`); }
function pSettings() {
  return `<div class="card"><div class="row"><h3 class="sp" style="margin:0">الحسابات</h3>${RO() ? '' : '<button class="btn sm" onclick="acEdit()">+ حساب</button>'}</div>${DB.accounts.map(a => `<div class="acct" onclick="${RO() ? '' : `acEdit('${a.id}')`}"><div><b>${esc(a.name)}</b><br><small>${AK[a.kind]}${a.active === 0 ? ' – موقوف' : ''}</small></div><small>افتتاحي ${money(a.opening)}</small></div>`).join('')}</div>
  <div class="card"><div class="row"><h3 class="sp" style="margin:0">البنود</h3>${RO() ? '' : '<button class="btn sm" onclick="catEdit()">+ بند</button>'}</div>${['exp', 'inc'].map(k => `<h3 style="margin-top:10px">${k === 'exp' ? 'المصروفات' : 'الإيرادات'}</h3>${DB.cats.filter(c => c.kind === k).map(c => `<div class="acct" onclick="${RO() ? '' : `catEdit('${c.id}')`}"><b>${esc(c.name)}</b><small>${esc(GRP[c.grp])}${c.active === 0 ? ' – موقوف' : ''}</small></div>`).join('')}`).join('')}</div>
  <div class="card"><h3>الاسم والرقم السري</h3><div class="frm"><div><label>الاسم</label><input id="oN" value="${esc(DB.owner)}"></div><div><label>رقم سري جديد (اتركه فارغًا لإلغاء القفل)</label><input id="oP" class="pin" type="password" inputmode="numeric" maxlength="8"></div></div><div class="row" style="margin-top:10px"><button class="btn" onclick="ownSave()">حفظ</button></div></div>`;
}
function ownSave() { if (!guard()) return; const n = $('#oN').value.trim(), p = toEn($('#oP').value.trim()); if (!n) return toast('اكتب الاسم.', 1); if (p && !/^\d{4,8}$/.test(p)) return toast('الرقم السري من 4 إلى 8 أرقام.', 1); DB.owner = n; if (p) { const salt = Math.random().toString(36).slice(2, 10); DB.pin = { salt, h: sha256(salt + ':' + p) }; } else if (confirm('إلغاء الرقم السري لفتح التطبيق؟')) DB.pin = null; save(); toast('تم الحفظ.'); render(); }
function acEdit(id) { if (!guard()) return; const a = id ? byId('accounts', id) : { kind: 'bank', opening: 0 }; modal(`<h3>${id ? 'تعديل حساب' : 'حساب جديد'}</h3><div class="frm"><div><label>الاسم</label><input id="aN" value="${esc(a.name || '')}"></div><div><label>النوع</label><select id="aK">${opts(Object.entries(AK), a.kind)}</select></div><div><label>الرصيد الافتتاحي</label><input id="aO" inputmode="decimal" value="${a.opening || 0}"></div><div><label>رقم الحساب (اختياري)</label><input id="aNo" value="${esc(a.no || '')}"></div></div>${id ? `<label style="margin-top:8px"><input type="checkbox" id="aA" style="width:auto" ${a.active === 0 ? '' : 'checked'}> الحساب مستخدم</label>` : ''}<div class="row" style="margin-top:12px"><button class="btn" onclick="acSave('${id || ''}')">حفظ</button><button class="btn s" onclick="closeM()">إلغاء</button></div>`); }
function acSave(id) { const n = $('#aN').value.trim(); if (!n) return toast('اكتب الاسم.', 1); const old = byId('accounts', id); const d = Object.assign({}, old || { id: uid('AC'), openDate: TODAY() }, { name: n, kind: $('#aK').value, opening: r2(numIn($('#aO').value)), no: $('#aNo').value.trim(), active: id ? ($('#aA').checked ? 1 : 0) : 1 }); if (old) { if (old.opening !== d.opening) DB.log.push({ id: uid('L'), ts: Date.now(), act: 'تعديل رصيد افتتاحي', txt: `${n}: ${money(old.opening)} ← ${money(d.opening)}` }); DB.accounts[DB.accounts.findIndex(x => x.id === id)] = d; } else DB.accounts.push(d); save(); closeM(); render(); }
function catEdit(id) { if (!guard()) return; const c = id ? byId('cats', id) : { kind: 'exp', grp: 'admin' }; modal(`<h3>${id ? 'تعديل بند' : 'بند جديد'}</h3><div class="frm"><div><label>الاسم</label><input id="kN" value="${esc(c.name || '')}"></div><div><label>النوع</label><select id="kK">${opts([['exp', 'مصروف'], ['inc', 'إيراد']], c.kind)}</select></div><div class="w"><label>المجموعة المحاسبية</label><select id="kG">${opts(Object.entries(GRP), c.grp)}</select></div></div>${id ? `<label style="margin-top:8px"><input type="checkbox" id="kA" style="width:auto" ${c.active === 0 ? '' : 'checked'}> البند مستخدم</label>` : ''}<div class="row" style="margin-top:12px"><button class="btn" onclick="catSave('${id || ''}')">حفظ</button><button class="btn s" onclick="closeM()">إلغاء</button></div>`); }
function catSave(id) { const n = $('#kN').value.trim(); if (!n) return toast('اكتب الاسم.', 1); const d = Object.assign({}, byId('cats', id) || { id: uid('K') }, { name: n, kind: $('#kK').value, grp: $('#kG').value, active: id ? ($('#kA').checked ? 1 : 0) : 1 }); if (id) DB.cats[DB.cats.findIndex(x => x.id === id)] = d; else DB.cats.push(d); save(); closeM(); render(); }
function pAct() {
  const dv = devId(); return `<div class="card"><h2>🔑 تفعيل النسخة الكاملة</h2>${TRIAL.active ? '<p>✅ النسخة مفعّلة على هذا الموبايل.</p>' : `<p>أرسل «كود الجهاز» للمطوّر، وسيرسل لك كود التفعيل.</p><label>كود الجهاز</label><div style="direction:ltr;text-align:center;font-size:24px;font-weight:700;letter-spacing:3px;background:#eef3f5;border-radius:10px;padding:10px">${dv}</div>
  <div class="row" style="margin:10px 0"><a class="btn ok" style="flex:1;text-align:center;text-decoration:none" href="https://wa.me/2${DEV.wa}?text=${encodeURIComponent('طلب تفعيل DEEB CASH – كود الجهاز: ' + dv + ' – ' + DB.owner)}" target="_blank">إرسال الكود على واتساب</a></div>
  <label>كود التفعيل</label><input id="acC" dir="ltr" style="text-align:center;font-size:20px;letter-spacing:2px" maxlength="12"><div class="row" style="margin-top:10px"><button class="btn" style="flex:1" onclick="activate()">تفعيل</button></div>`}</div>`;
}
async function activate() { const c = toEn($('#acC').value).trim().toUpperCase().replace(/\s/g, ''); if (c !== actCode(devId())) return toast('كود التفعيل غير صحيح.', 1); localStorage.setItem(K.act, c); await idbPut('meta', 'act', c); await trialInit(); toast('تم التفعيل. شكرًا لثقتك.'); go('home'); }

/* ===== النسخ الاحتياطي ===== */
async function backup() {
  const att = await idbAll('att'); const data = JSON.stringify({ app: 'DEEB CASH P', ver: 1, at: Date.now(), dev: devId(), db: DB, att });
  const name = 'DEEB_CASH_' + (DB.owner || '').replace(/[^\w\u0600-\u06FF]+/g, '_') + '_' + TODAY() + '.json', file = new File([data], name, { type: 'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'نسخة احتياطية DEEB CASH' }); localStorage.setItem(K.bk, Date.now()); render(); return toast('تم تجهيز النسخة الاحتياطية.'); } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); localStorage.setItem(K.bk, Date.now()); render(); toast('تم تنزيل النسخة الاحتياطية في التنزيلات.');
}
function restore(inp) {
  const f = inp.files && inp.files[0]; if (!f) return; const r = new FileReader();
  r.onload = async () => { try { const o = JSON.parse(r.result); if (!o.db || !Array.isArray(o.db.tx)) throw 0; if (!confirm(`استرجاع نسخة ${new Date(o.at).toLocaleString('ar-EG')} (${o.db.tx.length} حركة و${(o.db.chq || []).length} شيك)؟ ستحل محل البيانات الحالية.`)) return; DB = o.db; for (const k of Object.keys(o.att || {})) await idbPut('att', k, o.att[k]); save(); toast('تم الاسترجاع.'); go(DB.owner ? 'home' : 'setup'); } catch (e) { toast('الملف ليس نسخة احتياطية صالحة.', 1); } };
  r.readAsText(f);
}

/* ===== الطباعة والتصدير ===== */
function printDoc(title, body) { const w = window.open('', '_blank'); if (!w) return toast('اسمح بفتح النوافذ للطباعة.', 1); w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{font-family:"Segoe UI",Tahoma,Arial;margin:14px;color:#1b2733}h1{font-size:17px;color:#0d3b4f}.hd{border-bottom:3px solid #c9a227;padding-bottom:6px;margin-bottom:8px}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#eef3f5}td,th{border:1px solid #d6e0e5;padding:4px 6px;text-align:right}.n{text-align:left;direction:ltr;white-space:nowrap}tr.tot td{font-weight:700;background:#f6f3ea}tr.grp td{font-weight:700;background:#f4f8f9}.dev{text-align:center;font-size:11px;color:#5f7380;margin-top:14px}a{color:#0d3b4f}@page{size:A4;margin:12mm}</style></head><body><div class="hd"><b>${esc(DB.owner)}</b> – <small>${new Date().toLocaleString('ar-EG')}</small></div><h1>${title}</h1>${body}${devBlock()}<script>setTimeout(function(){print()},400)<\/script></body></html>`); w.document.close(); }
function xls(title, head, rows) {
  const cell = v => typeof v === 'number' ? `<Cell ss:StyleID="n"><Data ss:Type="Number">${v}</Data></Cell>` : `<Cell><Data ss:Type="String">${esc(v)}</Data></Cell>`;
  const x = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#0D3B4F" ss:Pattern="Solid"/></Style><Style ss:ID="n"><NumberFormat ss:Format="#,##0.00"/></Style></Styles><Worksheet ss:Name="DEEB CASH" ss:RightToLeft="1"><Table><Row><Cell><Data ss:Type="String">${esc(DB.owner)} – ${esc(title)}</Data></Cell></Row><Row>${head.map(h => `<Cell ss:StyleID="h"><Data ss:Type="String">${esc(h)}</Data></Cell>`).join('')}</Row>${rows.map(r => `<Row>${r.map(cell).join('')}</Row>`).join('')}<Row></Row><Row><Cell><Data ss:Type="String">${esc(DEV.line)} – ${DEV.site} – ${DEV.mobile}</Data></Cell></Row></Table></Worksheet></Workbook>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + x], { type: 'application/vnd.ms-excel' })); a.download = title.replace(/[\\/:*?"<>|]/g, ' ') + '.xls'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
boot();
