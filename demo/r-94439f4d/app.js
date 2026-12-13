/* DEEB TAX SYSTEM – واجهة البرنامج
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis – aldeebdata.com */
'use strict';
const E = window.TaxEngine;
const DEV = { name: 'Mohammad Aldeeb', brand: 'ALDEEB Data Analysis', mobile: '01066660553', whatsapp: '01508666176', email: 'info@aldeebdata.com', site: 'aldeebdata.com' };
const CID = 'c' + Math.random().toString(36).slice(2, 9);
let DB = {}; let CUR = localStorage.getItem('deebtax_co') || ''; let R = null; let PAGE = 'dash'; let STATE = {};
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = x => (x === '' || x == null) ? '' : (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = x => Math.round(+x || 0).toLocaleString('en-US');
const pct = x => x === '' || x == null ? '' : ((+x || 0) * 100).toFixed(2) + '%';
const dt = s => s === '' || s == null ? '' : E.toISO(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.style.background = bad ? '#c0392b' : '#1e9e5a'; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 3200); }

/* ===================== البيانات والسيرفر ===================== */
let STATIC = false;
const ED = window.DEEB_EDITION || {}; const LOCAL = !!ED.local;
const IDB = {
  db() { return new Promise((ok, no) => { const q = indexedDB.open('deebtax_local', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
  async get(k) { const d = await this.db(); return new Promise((ok, no) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
  async set(k, v) { const d = await this.db(); return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); }
};
const EMPTY_DB = () => ({ companies: [], docs: [], receipts: [], decl: [], suppliers: [], projects: [], payments: [], imports: [], settings: {} });
async function saveLocal() { if (!LOCAL) return; try { await IDB.set('state', DB); } catch (e) { toast('تعذر الحفظ على هذا الجهاز: ' + e.message, 1); } }
function localBackup() { const b = new Blob([JSON.stringify(DB)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'DEEB_TAX_backup_' + E.toISO(E.todaySerial()) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function localRestore(inp) { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = async () => { try { const d = JSON.parse(r.result); if (!Array.isArray(d.companies)) throw new Error('الملف ليس نسخة احتياطية صحيحة'); DB = Object.assign(EMPTY_DB(), d); await saveLocal(); CUR = (DB.companies[0] || {}).id || null; buildNav(); recalc(); render(); toast('تمت استعادة النسخة الاحتياطية.'); } catch (e) { toast('تعذرت الاستعادة: ' + e.message, 1); } }; r.readAsText(f); }
async function localWipe() { if (!confirmText('سيتم حذف جميع الشركات والمستندات المحفوظة على هذا الجهاز نهائيًا. هل تريد المتابعة؟')) return; DB = EMPTY_DB(); await saveLocal(); CUR = null; buildNav(); recalc(); render(); toast('تم حذف جميع البيانات من هذا الجهاز.'); }
function confirmText(m) { return window.confirm(m); }
async function loadState() { if (LOCAL) { STATIC = true; let d = null; try { d = await IDB.get('state'); } catch (e) { d = null; } DB = Object.assign(EMPTY_DB(), d || {}); return; } let r = null; if (!STATIC) { try { r = await fetch('/api/state', { cache: 'no-store' }); } catch (e) { r = null; } } if (!r || !r.ok) { if (STATIC) return; STATIC = true; r = await fetch('demo_db.json', { cache: 'no-store' }); } DB = await r.json(); ['companies', 'docs', 'receipts', 'decl', 'suppliers', 'projects', 'payments', 'imports'].forEach(c => { if (!DB[c]) DB[c] = []; }); }
async function send(ops) {
  if (!ops.length) return;
  if (STATIC) { ops.forEach(o => { const arr = DB[o.col] || (DB[o.col] = []); if (o.op === 'put') { const i = arr.findIndex(d => d.id === o.doc.id); if (i >= 0) arr[i] = o.doc; else arr.push(o.doc); } else { const i = arr.findIndex(d => d.id === o.id); if (i >= 0) arr.splice(i, 1); } }); if (LOCAL) await saveLocal(); recalc(); return; }
  ops.forEach(o => { const arr = DB[o.col] || (DB[o.col] = []); if (o.op === 'put') { const i = arr.findIndex(d => d.id === o.doc.id); if (i >= 0) arr[i] = o.doc; else arr.push(o.doc); } else { const i = arr.findIndex(d => d.id === o.id); if (i >= 0) arr.splice(i, 1); } });
  for (let i = 0; i < ops.length; i += 3000) {
    const r = await fetch('/api/ops', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cid: CID, ops: ops.slice(i, i + 3000) }) });
    if (!r.ok) { toast('تعذر الحفظ على السيرفر. تأكد من تشغيل نافذة السيرفر.', 1); throw new Error('save'); }
  }
  recalc();
}
const put = (col, doc) => send([{ op: 'put', col, doc }]);
const del = (col, id) => send([{ op: 'del', col, id }]);
function startStream() {
  if (STATIC) return;
  try { const es = new EventSource('/api/stream'); es.onmessage = async ev => { const m = JSON.parse(ev.data); if (m.type === 'ops' && m.cid !== CID) { await loadState(); recalc(); if (PAGE !== 'eta') render(); if (m.cid !== 'server') toast('تم تحديث البيانات من جهاز آخر.'); } }; } catch (e) { }
}
const co = () => DB.companies.find(c => c.id === CUR);
const ofCo = col => (DB[col] || []).filter(x => x.co === CUR);
function recalc() { const c = co(); R = c ? E.compute(c, { docs: ofCo('docs'), receipts: ofCo('receipts'), decl: ofCo('decl'), suppliers: ofCo('suppliers'), projects: ofCo('projects'), payments: ofCo('payments') }) : null; }

/* ===================== التنقل ===================== */
const PAGES = [
  { sec: 'المتابعة' },
  { id: 'dash', ic: '📊', t: 'لوحة التحكم', k: 'F3' },
  { id: 'eta', ic: '🔗', t: 'الربط المباشر بالمنظومة' },
  { id: 'import', ic: '📥', t: 'استيراد ملفات البوابة', k: 'F4' },
  { id: 'vat', ic: '🧾', t: 'إقرار القيمة المضافة', k: 'F6' },
  { id: 'wht', ic: '✂️', t: 'الخصم والإضافة', when: c => c.hasWHT },
  { id: 'ty', ic: '📈', t: 'الضريبة النسبية (المبسط)', when: c => c.regime === 'simplified' },
  { sec: 'المستندات' },
  { id: 'purch', ic: '🛒', t: 'المشتريات والإدراج', k: 'F7' },
  { id: 'sales', ic: '💼', t: 'المبيعات' },
  { id: 'recs', ic: '🧾', t: 'الإيصالات الإلكترونية', when: c => c.hasReceipts },
  { sec: 'البيانات الأساسية' },
  { id: 'sup', ic: '🏭', t: 'تصنيف الموردين', when: c => c.hasWHT },
  { id: 'prj', ic: '🏗️', t: 'المشروعات والتوجيه', when: c => c.hasProjects },
  { id: 'pay', ic: '💳', t: 'المدفوعات والتسويات' },
  { id: 'cos', ic: '⚙️', t: 'الشركات والإعدادات' },
  { id: 'help', ic: '📘', t: 'دليل الاستخدام' }
];
function buildNav() {
  const c = co() || {};
  const cur = PAGES.find(p => p.id === PAGE) || PAGES[1];
  $('#nav').classList.toggle('open', !!window.NAVOPEN);
  $('#nav').innerHTML = `<button class="navtog" onclick="NAVOPEN=!NAVOPEN;$('#nav').classList.toggle('open',NAVOPEN)" title="عرض كل شاشات البرنامج"><span>☰ كل الشاشات</span><b>${cur.ic} ${esc(cur.t)}</b><i class="car">▾</i></button><div class="navlist">` + PAGES.filter(p => !p.when || (co() && p.when(c))).map(p => p.sec ? `<div class="sec">${p.sec}</div>` : `<a href="#${p.id}" class="${PAGE === p.id ? 'on' : ''}" title="${esc(p.t)}"><i>${p.ic}</i>${esc(p.t)}${p.k ? `<kbd>${p.k}</kbd>` : ''}</a>`).join('') + `</div>`;
  $('#coSel').innerHTML = DB.companies.length ? DB.companies.map(x => `<option value="${esc(x.id)}" ${x.id === CUR ? 'selected' : ''}>${esc(x.name)}</option>`).join('') : '<option>لا توجد شركات بعد</option>';
}
function go(p) { location.hash = p; }
window.NAVOPEN = false;
window.addEventListener('hashchange', () => { PAGE = location.hash.slice(1) || 'dash'; NAVOPEN = false; render(); window.scrollTo(0, 0); });

/* ===================== أدوات العرض ===================== */
function head(title, sub) { const c = co(); return `<div class="print-head"><img src="aldeeb.jpg"><div><b>${esc(c ? c.name : '')}</b><div class="muted">${esc(title)} — ${esc(c && c.nameEn || '')} ${c && c.rin ? '— ب.ض: ' + esc(c.rin) : ''} — تاريخ التقرير: ${E.toISO(E.todaySerial())}</div></div></div><h1 class="pg">${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}`; }
function devBlock() { return `<div class="devblock"><img src="aldeeb.jpg" alt="ALDEEB"><div><b>Developed and provided by : Mohammad Aldeeb</b> — ALDEEB Data Analysis<br><a href="https://${DEV.site}" target="_blank">${DEV.site}</a> — <a href="mailto:${DEV.email}">${DEV.email}</a> — واتساب <a href="https://wa.me/2${DEV.whatsapp}" target="_blank">${DEV.whatsapp}</a> — موبايل <a href="tel:${DEV.mobile}">${DEV.mobile}</a></div></div>`; }
function stPill(s) { s = String(s || ''); const cls = /متأخر|خطر|تجاوز|⛔/.test(s) ? 'p-r' : /مطلوب|تحت الحد|قريب|⚠|انتهت/.test(s) ? 'p-a' : /جاري|الجاري|متاح/.test(s) ? 'p-b' : /لصالح|تم السداد|داخل|✓|مُدرج/.test(s) ? 'p-g' : 'p-m'; return s ? `<span class="pill ${cls}">${esc(s)}</span>` : ''; }
/* جدول عام مع إجماليات وتصدير */
function table(id, cols, rows, opt) {
  opt = opt || {};
  const th = cols.map(c => `<th class="${c.n ? 'n' : ''}" title="${esc(c.tip || c.t)}">${esc(c.t)}</th>`).join('');
  const body = rows.map(r => `<tr class="${opt.rowCls ? opt.rowCls(r) : ''}">${cols.map(c => { const v = c.f(r); return `<td class="${c.n ? 'n' : ''} ${c.cls ? c.cls(r) : ''}">${c.html ? v : esc(v)}</td>`; }).join('')}</tr>`).join('');
  const foot = opt.total ? `<tfoot><tr>${cols.map((c, i) => `<td class="${c.n ? 'n' : ''}">${i === 0 ? 'الإجمالي' : (c.sum ? (c.int ? int : money)(rows.reduce((a, r) => a + (+c.sum(r) || 0), 0)) : '')}</td>`).join('')}</tr></tfoot>` : '';
  STATE['tbl_' + id] = { cols, rows, title: opt.title || id };
  return `<div class="tw"><table class="t" id="${id}"><thead><tr>${th}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length}" class="muted" style="text-align:center;padding:24px">لا توجد بيانات</td></tr>`}</tbody>${foot}</table></div>`;
}
function exportXlsx(id, name) {
  const t = STATE['tbl_' + id]; if (!t) return;
  const c = co();
  const aoa = [[c ? c.name : ''], [name || t.title], ['تاريخ التقرير: ' + E.toISO(E.todaySerial())], [], t.cols.map(x => x.t)];
  t.rows.forEach(r => aoa.push(t.cols.map(x => { const v = x.x ? x.x(r) : x.f(r); return typeof v === 'string' ? v.replace(/<[^>]+>/g, '') : v; })));
  aoa.push([]); aoa.push(['Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis – aldeebdata.com – واتساب 01508666176']);
  const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!views'] = [{ RTL: true }]; ws['!cols'] = t.cols.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, ws, 'تقرير');
  XLSX.writeFile(wb, (c ? c.name : 'DEEB TAX') + ' - ' + (name || t.title) + ' - ' + E.toISO(E.todaySerial()) + '.xlsx');
}
const tools = (id, name) => `<button class="btn sm" onclick="window.print()" title="طباعة هذه الشاشة أو حفظها PDF (F9)">🖨 PDF</button><button class="btn sm" onclick="exportXlsx('${id}','${esc(name)}')" title="تصدير الجدول إلى ملف Excel">⬇ Excel</button>`;
function modal(title, html, buttons) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal"><div class="mh"><span>${esc(title)}</span><button class="btn sm" data-x title="إغلاق (Esc)">✕</button></div><div class="mb">${html}</div><div class="mf">${(buttons || []).map((b, i) => `<button class="btn ${b.cls || ''}" data-b="${i}" title="${esc(b.tip || b.t)}">${esc(b.t)}</button>`).join('')}<button class="btn" data-x title="إلغاء">إلغاء</button></div></div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-x]')) close(); const b = e.target.closest('[data-b]'); if (b) { const r = buttons[+b.dataset.b].fn(bg); if (r !== false) close(); } });
  return bg;
}
function confirmBox(text, fn) { modal('تأكيد', `<p style="font-size:15px">${esc(text)}</p>`, [{ t: 'تأكيد', cls: 'red', fn }]); }

/* ===================== لوحة التحكم ===================== */
function gaugeSVG(c, bal) {
  const max = +c.gaugeMax || 500000, W = 300, H = 170, cx = 150, cy = 150, r = 120;
  const ang = v => Math.PI * (1 - Math.max(0, Math.min(1, v / max)));
  const pt = (a, rr) => [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
  const arc = (v1, v2, col) => { const a1 = ang(v1), a2 = ang(v2); const [x1, y1] = pt(a1, r), [x2, y2] = pt(a2, r); return `<path d="M${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2}" stroke="${col}" stroke-width="26" fill="none"/>`; };
  const a = ang(bal < 0 ? 0 : bal); const [nx, ny] = pt(a, r - 18);
  const col = bal < 0 ? '#8e1f15' : bal < c.critBal ? '#c0392b' : bal < c.minBal ? '#e08a1e' : '#1e9e5a';
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:340px">${arc(0, c.critBal, '#c0392b')}${arc(c.critBal, c.minBal, '#e08a1e')}${arc(c.minBal, max, '#2bb673')}
  <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="#14161c" stroke-width="5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="9" fill="#14161c"/>
  <text x="${cx}" y="${cy - 40}" text-anchor="middle" style="font:800 22px CairoL,Tahoma;fill:${col}">${money(bal)}</text>
  <text x="28" y="${cy + 16}" text-anchor="middle" style="font:11px CairoL;fill:#888">0</text><text x="272" y="${cy + 16}" text-anchor="middle" style="font:11px CairoL;fill:#888">${int(max)}</text></svg>`;
}
function chartSVG(periods) {
  const P = periods.slice(-12); if (!P.length) return '<div class="muted">لا توجد فترات بعد</div>';
  const W = 760, H = 250, L = 60, Rr = 60, T = 18, B = 40, iw = W - L - Rr, ih = H - T - B;
  const mx = Math.max(1, ...P.map(p => Math.max(p.out, p.inp))); const bmx = Math.max(1, ...P.map(p => Math.abs(p.bal)));
  const bw = iw / P.length; let s = '';
  for (let i = 0; i <= 4; i++) { const y = T + ih * i / 4; s += `<line x1="${L}" x2="${W - Rr}" y1="${y}" y2="${y}" stroke="#eee"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${int(mx * (1 - i / 4))}</text><text x="${W - Rr + 6}" y="${y + 4}">${int(bmx * (1 - i / 4))}</text>`; }
  let line = '';
  P.forEach((p, i) => {
    const x = L + i * bw; const h1 = ih * p.out / mx, h2 = ih * p.inp / mx;
    s += `<rect x="${x + bw * 0.14}" y="${T + ih - h1}" width="${bw * 0.34}" height="${h1}" fill="#c0392b" rx="3"><title>ضريبة المخرجات ${money(p.out)}</title></rect><rect x="${x + bw * 0.52}" y="${T + ih - h2}" width="${bw * 0.34}" height="${h2}" fill="#1e9e5a" rx="3"><title>ضريبة المدخلات ${money(p.inp)}</title></rect>`;
    s += `<text x="${x + bw / 2}" y="${H - 18}" text-anchor="middle">${(p.label.indexOf('الربع') === 0 ? 'الربع ' + Math.ceil(E.parts(p.p).m / 3) : p.label.replace(/ \d{4}$/, ''))}</text><text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle">${E.parts(p.p).y}</text>`;
    const yb = T + ih - ih * Math.max(0, p.bal) / bmx; line += (i ? 'L' : 'M') + (x + bw / 2) + ',' + yb;
  });
  s += `<path d="${line}" stroke="#1d2a44" stroke-width="3" fill="none"/>` + P.map((p, i) => `<circle cx="${L + i * bw + bw / 2}" cy="${T + ih - ih * Math.max(0, p.bal) / bmx}" r="4" fill="#c9a24e"><title>الرصيد ${money(p.bal)}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg><div class="legend"><span><i style="background:#c0392b"></i>ضريبة المخرجات</span><span><i style="background:#1e9e5a"></i>ضريبة المدخلات</span><span><i style="background:#1d2a44"></i>الرصيد التراكمي (المحور الأيمن)</span></div>`;
}
function pgDash() {
  const c = co(); if (!c) return pgEmpty();
  const b = R.curBal; const lvl = R.alertLvl;
  const bannerTxt = lvl === 'due' ? `مطلوب سداد: ${money(-b)} ج لمصلحة الضرائب` : lvl === 'crit' ? `الرصيد الدائن ${money(b)} ج — تحت حد الخطر ${int(c.critBal)}` : lvl === 'low' ? `الرصيد الدائن ${money(b)} ج — تحت حد الأمان ${int(c.minBal)}` : `الرصيد آمن: ${money(b)} ج لصالح الشركة — أعلى من حد الأمان ${int(c.minBal)}`;
  const last = R.periods.slice().reverse().find(p => p.out || p.inp || p.salesCount || p.recCount) || R.last; const per = c.vatPeriod === 'quarterly' ? 'الربع' : 'الشهر';
  const dl = R.deadlines.map(d => `<tr><td class="dlb">${esc(d.label)}</td><td class="n">${dt(d.date)}</td><td class="n">${money(d.amount)}</td><td>${d.days < 0 ? `<span class="pill p-r">متأخر ${-d.days} يومًا</span>` : d.days <= 15 ? `<span class="pill p-a">متبقٍ ${d.days} يومًا</span>` : `<span class="pill p-g">متبقٍ ${d.days} يومًا</span>`}</td></tr>`).join('');
  const T = R.totals; const cy = R.ty.find(t => t.y === E.parts(R.today).y);
  const k = (cls, l, v, s) => `<div class="kpi tilt ${cls}"><div class="l">${l}</div><div class="v num">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  return `<div class="d3">` + head('لوحة التحكم', '') +
    `<div class="brand3d tilt"><img src="aldeeb.jpg" alt="ALDEEB Data Analysis"><div class="bt"><b>DEEB TAX</b><span>لوحة المتابعة الضريبية — ${esc(c.name)}</span><small>${esc(c.regime === 'simplified' ? 'نظام المشروعات الصغيرة (المبسط) — إقرار ربع سنوي' : 'النظام العادي — إقرار شهري')}${c.hasWHT ? ' — خصم وإضافة ربع سنوي' : ''} — ب.ض <span class="num">${esc(c.rin)}</span></small></div>
      <div class="bdev"><div>Developed and provided by : <b>Mohammad Aldeeb</b> — ALDEEB Data Analysis</div><div class="chips3"><a href="https://${DEV.site}" target="_blank" title="الموقع">🌐 ${DEV.site}</a><a href="https://wa.me/2${DEV.whatsapp}" target="_blank" title="واتساب">💬 ${DEV.whatsapp}</a><a href="tel:${DEV.mobile}" title="اتصال">📞 ${DEV.mobile}</a><a href="mailto:${DEV.email}" title="البريد الإلكتروني">✉️ ${DEV.email}</a></div></div></div>` +
    `<div class="bar noprint" style="margin-top:12px"><span class="grow"></span><button class="btn pri" onclick="go('import')" title="استيراد ملف جديد من بوابة الفاتورة الإلكترونية (F4)">📥 استيراد ملف البوابة</button><button class="btn sm" onclick="window.print()" title="طباعة لوحة التحكم أو حفظها PDF (F9)">🖨 PDF</button></div>` +
    `<div class="banner ${lvl}">${lvl === 'ok' ? '🟢' : lvl === 'low' ? '🟠' : '🔴'} ${bannerTxt}<small>${last ? 'آخر فترة: ' + esc(last.label) : ''}</small></div>` +
    `<div class="grid dgTop">
      <div class="card glass gwrap"><h3>عداد رصيد القيمة المضافة</h3><div id="g3d" class="stage3d" style="height:260px">${gaugeSVG(c, b)}</div>
        <div class="gval ${b >= c.minBal ? 'ok' : b >= 0 ? 'low' : 'due'}"><span class="num">${money(b)}</span><small>${b >= 0 ? 'ج لصالح الشركة' : 'ج مستحق لمصلحة الضرائب'}</small></div>
        <div class="glegend"><span><i style="background:#c0392b"></i>خطر &lt; ${int(c.critBal)}</span><span><i style="background:#e08a1e"></i>تحت الحد &lt; ${int(c.minBal)}</span><span><i style="background:#1e9e5a"></i>آمن</span></div>
        ${R.coverNeeded > 0 ? `<div class="al amber" style="margin-top:8px">لتغطية العجز: مشتريات بقيمة ${money(R.coverNeeded)} ج تقريبًا</div>` : ''}</div>
      <div class="grid">
        <div class="grid g2" style="height:100%">
          ${k(b >= c.minBal ? 'g' : b >= 0 ? 'a' : 'r', 'الرصيد الحالي ' + (b >= 0 ? '(لصالح الشركة)' : '(مستحق)'), money(b), 'الرصيد الافتتاحي ' + money(c.openBal))}
          ${k('r', 'ضريبة المخرجات — آخر ' + per + ' به حركة', money(last ? last.out : 0), last ? esc(last.label) : '')}
          ${k('g', 'ضريبة المدخلات — آخر ' + per + ' به حركة', money(last ? last.inp : 0), last ? last.pCount + ' فاتورة' : '')}
          ${k('b', 'ض.ق.م متاحة للإدراج', money(R.availVat), 'انتهت مدتها: ' + money(R.expiredVat))}
        </div>
      </div>
    </div>` +
    `        <div class="grid dgRow">
          <div class="card glass"><h3>⏰ المواعيد والمستحقات</h3><div class="hscroll"><table class="t"><thead><tr><th>البند</th><th class="n">آخر موعد</th><th class="n">المبلغ</th><th>الموقف</th></tr></thead><tbody>${dl || '<tr><td colspan="4" class="muted">لا توجد مواعيد قادمة</td></tr>'}</tbody></table></div></div>
          <div class="card glass"><h3>🔔 التنبيهات</h3><div class="alerts">${R.alerts.length ? R.alerts.map(a => `<div class="al ${a.lvl}">${a.lvl === 'red' ? '⛔' : a.lvl === 'amber' ? '⚠️' : 'ℹ️'} ${esc(a.text)}</div>`).join('') : '<div class="al ok">✓ لا توجد تنبيهات — الموقف الضريبي سليم</div>'}</div></div>
        </div>
` +
    `<div class="card glass" style="margin-top:14px"><h3>📊 حركة ضريبة القيمة المضافة — آخر 12 ${c.vatPeriod === 'quarterly' ? 'ربعًا' : 'شهرًا'} <small class="muted noprint" style="font-weight:600">(اسحب بالماوس لتدوير المجسم، ومرّر على أي عمود لعرض قيمته)</small></h3><div id="c3d" class="stage3d" style="height:400px"><div class="chart">${chartSVG(R.periods)}</div></div><div class="legend"><span><i style="background:#d2483a"></i>ضريبة المخرجات</span><span><i style="background:#23b26a"></i>ضريبة المدخلات</span><span><i style="background:#e9c977"></i>الرصيد التراكمي</span></div></div>` +
    `<div class="grid g6" style="margin-top:14px">
      ${k('', 'صافي المبيعات (من بداية الحساب)', money(T.salesNet))}${k('', 'صافي المشتريات', money(T.purchNet))}
      ${c.hasReceipts ? k('', 'صافي الإيصالات', money(T.recNet)) : k('', 'إجمالي المدفوعات والتسويات', money(T.pay))}
      ${k('', 'فواتير المبيعات / المشتريات', int(T.salesCount) + ' / ' + int(T.purchCount))}${k('', 'العملاء / الموردون', int(T.customers) + ' / ' + int(T.suppliers))}
      ${c.hasWHT ? k('a', 'الخصم والإضافة المتبقي', money(T.whtRem)) : (cy ? k('a', 'رقم الأعمال ' + cy.y, money(cy.base), esc(cy.status) + ' — ' + pct(cy.pct) + ' من الحد') : '<div></div>')}
    </div>` + devBlock() + `</div>`;
}
function mount3D() {
  if (!window.Dash3D) return; const c = co(); if (!c || !R) return;
  Dash3D.tilt($('#main'));
  if (!Dash3D.ok()) return;
  const g = $('#g3d'), ch = $('#c3d');
  try { if (g) { g.innerHTML = ''; Dash3D.gauge(g, c, R.curBal); } } catch (e) { console.error(e); if (g) g.innerHTML = gaugeSVG(c, R.curBal); }
  try { if (ch) { ch.innerHTML = ''; if (!Dash3D.bars(ch, R.periods, { short: p => p.label.indexOf('الربع') === 0 ? 'ر' + Math.ceil(E.parts(p.p).m / 3) + '-' + E.parts(p.p).y : p.label.replace(/ (\d{4})$/, ' $1').split(' ')[0] })) ch.innerHTML = '<div class="muted">لا توجد فترات بعد</div>'; } } catch (e) { console.error(e); if (ch) ch.innerHTML = '<div class="chart">' + chartSVG(R.periods) + '</div>'; }
}
function pgEmpty() {
  if (ED.office) return head('مرحبًا بك في DEEB TAX — نسخة مكاتب المحاسبة', 'تتيح هذه النسخة متابعة الموقف الضريبي لعدد غير محدود من شركات العملاء، لكل شركة نظامها الضريبي ورقم تسجيلها وحدودها ومواعيدها المستقلة.') +
    `<div class="grid g3" style="margin:14px 0"><div class="card"><h3>١. إضافة شركات العملاء</h3><div class="muted">من «الشركات والإعدادات» ← «+ شركة جديدة»: الاسم، ورقم التسجيل الضريبي، والنظام الضريبي، والرصيد الافتتاحي، وتاريخ بداية الحساب.</div></div><div class="card"><h3>٢. استيراد ملفات البوابة</h3><div class="muted">يُنزَّل كشف المستندات من بوابة الفاتورة الإلكترونية لكل شركة، ويُستورد كما هو؛ ويرفض النظام أي ملف لا يخص الشركة المختارة.</div></div><div class="card"><h3>٣. المراجعة والمطابقة</h3><div class="muted">تُراجع لوحة التحكم والإقرار والخصم والإضافة لكل شركة، ويُنتقل بين الشركات من القائمة أعلى الشاشة.</div></div></div>` +
    `<button class="btn pri" onclick="go('cos')" title="إضافة شركة عميل">🏢 إضافة شركة عميل</button>` + devBlock();
  return head('مرحبًا بك في DEEB TAX', 'ابدأ بإضافة شركتك من شاشة «الشركات والإعدادات»، ثم استورد ملف البوابة.') + `<button class="btn pri" onclick="go('cos')" title="إضافة شركة">⚙️ إضافة شركة</button>` + devBlock(); }

/* ===================== الاستيراد ===================== */
function pgImport() {
  const c = co(); if (!c) return pgEmpty();
  const hist = (DB.imports || []).filter(x => x.co === CUR).sort((a, b) => b.at - a.at).slice(0, 15);
  return head('استيراد ملفات البوابة', 'نزّل ملف الفواتير أو الإيصالات من بوابة الفاتورة الإلكترونية واسحبه هنا كما هو، دون أي تعديل. يتعرف البرنامج على الأعمدة تلقائيًا حتى لو تغيّر ترتيبها، ولا يكرر أي مستند سبق استيراده.') +
    `<div class="drop" id="drop"><b>📥 اسحب ملف (أو ملفات) Excel من البوابة هنا</b>أو <button class="btn pri" onclick="$('#fileIn').click()" title="اختيار ملف أو أكثر من جهازك">اختر الملفات</button><input type="file" id="fileIn" accept=".xlsx,.xls,.csv" multiple hidden><div class="muted" style="margin-top:8px">يُقبل: ملف الفواتير والإشعارات (مبيعات ومشتريات)${c.hasReceipts ? '، وملف الإيصالات الإلكترونية' : ''} — الشركة الحالية: <b>${esc(c.name)}</b></div></div>
    <div id="impRes" style="margin-top:14px"></div>
    <div class="card" style="margin-top:14px"><h3>🕘 سجل الاستيراد</h3>${hist.length ? `<table class="t"><thead><tr><th>التاريخ</th><th>الملف</th><th>النوع</th><th class="n">جديد</th><th class="n">محدَّث</th><th class="n">بدون تغيير</th></tr></thead><tbody>${hist.map(h => `<tr><td class="n">${new Date(h.at).toLocaleString('en-GB')}</td><td>${esc(h.file)}</td><td>${h.kind === 'receipts' ? 'إيصالات' : 'فواتير'}</td><td class="n">${h.added}</td><td class="n">${h.updated}</td><td class="n">${h.same}</td></tr>`).join('')}</tbody></table>` : '<div class="muted">لم يتم أي استيراد بعد.</div>'}</div>` + devBlock();
}
function bindImport() {
  const d = $('#drop'); if (!d) return;
  ['dragenter', 'dragover'].forEach(e => d.addEventListener(e, ev => { ev.preventDefault(); d.classList.add('on'); }));
  ['dragleave', 'drop'].forEach(e => d.addEventListener(e, ev => { ev.preventDefault(); d.classList.remove('on'); }));
  d.addEventListener('drop', ev => handleFiles(ev.dataTransfer.files));
  $('#fileIn').addEventListener('change', ev => handleFiles(ev.target.files));
}
async function handleFiles(files) {
  const c = co(); const out = [];
  for (const f of Array.from(files)) {
    try {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: false });
      let best = null, tpl = false;
      wb.SheetNames.forEach(sn => {
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' });
        const p = E.parsePortalRows(rows); if (p.kind === 'template') { tpl = true; return; }
        if (!p.kind || !p.records.length || p.missing.length) return;
        const score = (p.uniq ? 1000 : 0) + p.present.length * 10 + (/الإجمالية|اجمالي|جميع|summary/i.test(sn) ? 5 : 0);
        if (!best || score > best.score) best = Object.assign(p, { score, sheet: sn });
      });
      if (!best) { out.push({ file: f.name, err: tpl ? 'هذا قالب رفع إيصالات على البوابة، وليس ملف تصدير منها. نزّل ملف الإيصالات من البوابة (تصدير) ثم استورده.' : 'لم يتم التعرف على الملف كملف فواتير أو إيصالات مصدَّر من البوابة، أو تنقصه أعمدة أساسية (الرقم الإلكتروني، التاريخ، القيمة، الحالة).' }); continue; }
      if (!best.uniq) { out.push({ file: f.name, err: 'الملف يحتوي على تفاصيل الأصناف فقط (الرقم الإلكتروني مكرر). استخدم ملف «البيانات الإجمالية».' }); continue; }
      if (best.kind === 'receipts' && !c.hasReceipts) { out.push({ file: f.name, err: 'هذا ملف إيصالات، وإعدادات الشركة الحالية لا تتضمن الإيصالات. فعّلها من «الشركات والإعدادات» أولًا.' }); continue; }
      /* التأكد من أن الملف يخص الشركة الحالية */
      const rin = E.keyRin(c.rin);
      if (best.kind === 'invoices' && rin) { const mine = best.records.filter(r => E.keyRin(r.srin) === rin || E.keyRin(r.rrin) === rin).length; if (mine === 0) { out.push({ file: f.name, err: 'لا يحتوي الملف على رقم التسجيل الضريبي للشركة الحالية (' + c.rin + '). تأكد من اختيار الشركة الصحيحة.' }); continue; } }
      const col = best.kind === 'receipts' ? 'receipts' : 'docs';
      const exist = {}; DB[col].forEach(x => { if (x.co === CUR) exist[x.uuid] = x; });
      const ops = []; let added = 0, updated = 0, same = 0; const now = Date.now();
      const seen = new Set();
      best.records.forEach(r => {
        if (seen.has(r.uuid)) return; seen.add(r.uuid);
        const old = exist[r.uuid];
        if (!old) { added++; ops.push({ op: 'put', col, doc: Object.assign({ id: CUR + ':' + r.uuid, co: CUR, src: f.name, at: now }, r) }); return; }
        /* لا تُحدَّث إلا الأعمدة الموجودة في الملف، ولا يُستبدل رقم بقيمة فارغة */
        const changed = best.present.filter(k => !E.sameVal(k, old[k], r[k]) && !(String(r[k]).trim() === '' && String(old[k] == null ? '' : old[k]).trim() !== ''));
        if (changed.length) { updated++; const doc = Object.assign({}, old); changed.forEach(k => doc[k] = r[k]); doc.src = f.name; doc.upd = now; doc.updFields = changed; ops.push({ op: 'put', col, doc }); } else same++;
      });
      ops.push({ op: 'put', col: 'imports', doc: { id: uid(), co: CUR, at: now, file: f.name, kind: best.kind, sheet: best.sheet, rows: best.records.length, added, updated, same } });
      await send(ops);
      out.push({ file: f.name, kind: best.kind, sheet: best.sheet, rows: best.records.length, added, updated, same });
    } catch (e) { console.error(e); out.push({ file: f.name, err: 'تعذرت قراءة الملف: ' + e.message }); }
  }
  render();
  const res = $('#impRes'); if (res) res.innerHTML = out.map(o => o.err ? `<div class="al red">⛔ ${esc(o.file)}: ${esc(o.err)}</div>` : `<div class="al ok">✓ ${esc(o.file)} — ${o.kind === 'receipts' ? 'إيصالات' : 'فواتير وإشعارات'} (${o.rows} سطر): جديد ${o.added} — محدَّث ${o.updated} — بدون تغيير ${o.same}</div>`).join('') + (R.newSup.length && co().hasWHT ? `<div class="al amber" style="margin-top:6px">⚠️ يوجد ${R.newSup.length} مورد جديد غير مصنف — <a href="#sup">صنّفهم الآن</a></div>` : '') + `<div class="bar" style="margin-top:8px"><button class="btn pri" onclick="go('dash')" title="عرض لوحة التحكم بعد التحديث">📊 عرض لوحة التحكم</button></div>`;
  if (out.some(o => !o.err)) toast('تم الاستيراد وتحديث كل التقارير.');
}

/* ===================== الإقرار ===================== */
function pgVat() {
  const c = co(); if (!c) return pgEmpty(); const q = c.vatPeriod === 'quarterly';
  const cols = [
    { t: q ? 'الربع' : 'الشهر', f: r => r.label },
    { t: 'عدد فواتير المبيعات', n: 1, f: r => r.salesCount, sum: r => r.salesCount, int: 1 },
    { t: 'صافي المبيعات', n: 1, f: r => money(r.salesNet), x: r => r.salesNet, sum: r => r.salesNet }];
  if (q || c.hasReceipts) cols.push({ t: 'عدد الإيصالات', n: 1, f: r => r.recCount, sum: r => r.recCount, int: 1 }, { t: 'صافي الإيصالات', n: 1, f: r => money(r.recNet), x: r => r.recNet, sum: r => r.recNet });
  cols.push(
    { t: 'ضريبة المخرجات', tip: 'ق.م + ضريبة الجدول' + (q ? ' + ضريبة الإيصالات' : ''), n: 1, f: r => money(r.out), x: r => r.out, sum: r => r.out },
    { t: 'فواتير مشتريات مدرجة', n: 1, f: r => r.pCount, sum: r => r.pCount, int: 1 },
    { t: 'صافي المشتريات المدرجة', n: 1, f: r => money(r.pNet), x: r => r.pNet, sum: r => r.pNet },
    { t: 'ضريبة المدخلات', n: 1, f: r => money(r.inp), x: r => r.inp, sum: r => r.inp },
    { t: 'صافي الفترة', n: 1, f: r => money(r.net), x: r => r.net, sum: r => r.net },
    { t: 'مدفوعات وتسويات', n: 1, f: r => money(r.pay), x: r => r.pay, sum: r => r.pay },
    { t: 'الرصيد التراكمي (+ لصالح الشركة)', n: 1, f: r => money(r.bal), x: r => r.bal, cls: r => r.bal < 0 ? 'neg' : '' },
    { t: 'المستحق للسداد', n: 1, f: r => money(r.dueAmt), x: r => r.dueAmt },
    { t: 'آخر موعد', n: 1, f: r => dt(r.due) },
    { t: 'الموقف', html: 1, f: r => stPill(r.status), x: r => r.status },
    { t: 'أيام متبقية', n: 1, f: r => r.daysLeft });
  return head(q ? 'الإقرار ربع السنوي لضريبة القيمة المضافة' : 'الإقرار الشهري لضريبة القيمة المضافة', q ? 'يُسدَّد إقرار كل ربع قبل آخر يوم من الشهر التالي لنهاية الربع.' : 'يُسدَّد إقرار كل شهر قبل آخر يوم من الشهر التالي له.') +
    `<div class="grid g4" style="margin-bottom:12px"><div class="kpi"><div class="l">الرصيد الافتتاحي</div><div class="v num">${money(c.openBal)}</div><div class="s">بداية الحساب ${esc(c.startDate || '—')}</div></div><div class="kpi r"><div class="l">إجمالي ضريبة المخرجات</div><div class="v num">${money(R.totals.out)}</div></div><div class="kpi g"><div class="l">إجمالي ضريبة المدخلات</div><div class="v num">${money(R.totals.inp)}</div></div><div class="kpi ${R.curBal >= 0 ? 'g' : 'r'}"><div class="l">الرصيد الحالي</div><div class="v num">${money(R.curBal)}</div></div></div>` +
    `<div class="bar noprint"><span class="grow"></span>${tools('tVat', 'الإقرار')}</div>` + table('tVat', cols, R.periods, { total: 1, title: 'الإقرار' }) + devBlock();
}

/* ===================== الخصم والإضافة ===================== */
function pgWht() {
  const c = co(); if (!c) return pgEmpty();
  const cols = [
    { t: 'الربع', f: r => r.label }, { t: 'إلى', n: 1, f: r => dt(r.end) },
    { t: 'فواتير الموردين الخاضعين', n: 1, f: r => r.subjCount, sum: r => r.subjCount, int: 1 },
    { t: 'مشتريات خاضعة (صافي)', n: 1, f: r => money(r.subjNet), x: r => r.subjNet, sum: r => r.subjNet },
    { t: 'الخصم المستحق على الشركة', n: 1, f: r => money(r.due), x: r => r.due, sum: r => r.due },
    { t: 'المدرج بفواتير الموردين', n: 1, f: r => money(r.onInv), x: r => r.onInv, sum: r => r.onInv },
    { t: 'مشتريات دفعات مقدمة', n: 1, f: r => money(r.advNet), x: r => r.advNet, sum: r => r.advNet },
    { t: 'مشتريات غير خاضعة', n: 1, f: r => money(r.exNet), x: r => r.exNet, sum: r => r.exNet },
    { t: 'المسدد', n: 1, f: r => money(r.paid), x: r => r.paid, sum: r => r.paid },
    { t: 'المتبقي', n: 1, f: r => money(r.rem), x: r => r.rem, sum: r => r.rem },
    { t: 'آخر موعد سداد', n: 1, f: r => dt(r.deadline) },
    { t: 'أيام متبقية', n: 1, f: r => r.daysLeft },
    { t: 'الموقف', html: 1, f: r => stPill(r.status), x: r => r.status },
    { t: 'خصم العملاء من الشركة', n: 1, f: r => money(r.custWht), x: r => r.custWht, sum: r => r.custWht }];
  const qs = R.wht.map(w => w.q); const sel = STATE.whtQ && qs.includes(STATE.whtQ) ? STATE.whtQ : (qs.length > 1 ? qs[qs.length - 2] : qs[0]);
  const docs = R.docs.filter(d => d.dir === 'مشتريات' && d.qtr === sel && d.valid);
  const by = {}; docs.forEach(d => { const k = d.rin; const o = by[k] || (by[k] = { rin: k, name: d.party, st: d.supSt, rate: d.whtRate, n: 0, net: 0, due: 0, onInv: 0, vat: 0 }); o.n++; o.net += d.snet; o.due += d.whtDue; o.onInv += d.swht; o.vat += d.svat; if (d.supSt === 'خاضع للخصم') { o.st = d.supSt; o.rate = d.whtRate; } });
  const rows = Object.values(by).sort((a, b) => b.due - a.due);
  const cols2 = [{ t: 'المورد', f: r => r.name }, { t: 'رقم التسجيل', n: 1, f: r => r.rin }, { t: 'التصنيف', html: 1, f: r => stPill(r.st === 'خاضع للخصم' ? r.st : r.st), x: r => r.st }, { t: 'النسبة', n: 1, f: r => pct(r.rate) }, { t: 'عدد الفواتير', n: 1, f: r => r.n, sum: r => r.n, int: 1 }, { t: 'صافي المشتريات', n: 1, f: r => money(r.net), x: r => r.net, sum: r => r.net }, { t: 'الخصم المستحق', n: 1, f: r => money(r.due), x: r => r.due, sum: r => r.due }, { t: 'المدرج بالفاتورة', n: 1, f: r => money(r.onInv), x: r => r.onInv, sum: r => r.onInv }, { t: 'ض.ق.م', n: 1, f: r => money(r.vat), x: r => r.vat, sum: r => r.vat }];
  const w = R.wht.find(x => x.q === sel);
  return head('ضريبة الخصم والإضافة — الموقف ربع السنوي', 'يُحتسب الخصم على المشتريات الصحيحة من الموردين المصنفين «خاضع للخصم» بنسبة كل مورد، ويُسدَّد قبل آخر يوم من الشهر التالي لنهاية الربع.') +
    `<div class="grid g4" style="margin-bottom:12px"><div class="kpi"><div class="l">إجمالي الخصم المستحق</div><div class="v num">${money(R.totals.whtDue)}</div></div><div class="kpi g"><div class="l">إجمالي المسدد</div><div class="v num">${money(R.totals.whtPaid)}</div></div><div class="kpi a"><div class="l">إجمالي المتبقي</div><div class="v num">${money(R.totals.whtRem)}</div></div><div class="kpi b"><div class="l">موردون غير مصنفين</div><div class="v num">${R.newSup.length}</div></div></div>` +
    `<div class="bar noprint"><span class="grow"></span>${tools('tWht', 'الخصم والإضافة')}</div>` + table('tWht', cols, R.wht, { total: 1 }) +
    `<h3 style="margin:18px 0 8px">📄 بيان الخصم ربع السنوي (نموذج 41) — حسب المورد</h3><div class="bar noprint"><label>اختر الربع: <select onchange="STATE.whtQ=+this.value;render()" title="اختر الربع لعرض بيان الموردين">${R.wht.map(x => `<option value="${x.q}" ${x.q === sel ? 'selected' : ''}>${x.label}</option>`).join('')}</select></label>${w ? `<span class="muted">من ${dt(w.q)} إلى ${dt(w.end)} — آخر موعد سداد ${dt(w.deadline)}</span>` : ''}<span class="grow"></span>${tools('tF41', 'بيان الخصم ربع السنوي')}</div>` + table('tF41', cols2, rows, { total: 1 }) + devBlock();
}

/* ===================== الضريبة النسبية ===================== */
function pgTy() {
  const c = co(); if (!c) return pgEmpty();
  const cy = R.ty.find(t => t.y === E.parts(R.today).y) || {};
  const cols = [{ t: 'السنة', n: 1, f: r => r.y }, { t: 'صافي الفواتير', n: 1, f: r => money(r.invNet), x: r => r.invNet }, { t: 'صافي الإيصالات', n: 1, f: r => money(r.recNet), x: r => r.recNet }, { t: 'رقم الأعمال المحسوب', n: 1, f: r => money(r.total), x: r => r.total },
    { t: 'رقم الأعمال المُقَر به', tip: 'اكتب حجم الأعمال المُقَر به في الإقرار السنوي إن اختلف', html: 1, f: r => `<input class="ed num" style="width:120px" value="${r.override != null ? r.override : ''}" onchange="setTyOv(${r.y},this.value)" title="رقم الأعمال المُقَر به في الإقرار السنوي (اتركه فارغًا لاستخدام المحسوب)">`, x: r => r.override },
    { t: 'الوعاء', n: 1, f: r => money(r.base), x: r => r.base }, { t: 'نسبة من حد ' + int(c.turnLimit), n: 1, f: r => pct(r.pct) }, { t: 'الموقف', html: 1, f: r => stPill(r.status), x: r => r.status },
    { t: 'سعر الشريحة', n: 1, f: r => r.rate === '' ? '' : pct(r.rate) }, { t: 'الضريبة', n: 1, f: r => money(r.tax), x: r => r.tax }, { t: 'خصم العملاء تحت حساب الضريبة', n: 1, f: r => money(r.custWht), x: r => r.custWht }, { t: 'المسدد', n: 1, f: r => money(r.paid), x: r => r.paid },
    { t: 'المتبقي من الضريبة', n: 1, f: r => money(r.rem), x: r => r.rem }, { t: 'المساهمة التكافلية', n: 1, f: r => money(r.contrib), x: r => r.contrib }, { t: 'مسدد التكافلية', n: 1, f: r => money(r.contribPaid), x: r => r.contribPaid }, { t: 'آخر موعد', n: 1, f: r => dt(r.due) }, { t: 'موقف السداد', html: 1, f: r => stPill(r.payStatus), x: r => r.payStatus }];
  return head('الضريبة النسبية على رقم الأعمال — نظام المشروعات الصغيرة', 'رقم الأعمال = صافي فواتير المبيعات الصحيحة + صافي الإيصالات، دون ضريبة القيمة المضافة. الضريبة = الوعاء × سعر الشريحة، ويُخصم منها ما خصمه العملاء. المساهمة التكافلية ' + (c.contribRate * 1000) + ' في الألف من رقم الأعمال.') +
    `<div class="grid g4" style="margin-bottom:12px"><div class="kpi"><div class="l">رقم الأعمال ${cy.y || ''} حتى تاريخه</div><div class="v num">${money(cy.base)}</div><div class="s">${pct(cy.pct)} من الحد</div></div><div class="kpi b"><div class="l">المتوقع حتى نهاية السنة</div><div class="v num">${money(cy.proj)}</div></div><div class="kpi a"><div class="l">الضريبة المتوقعة لآخر السنة</div><div class="v num">${money(cy.projTax)}</div></div><div class="kpi ${c.certExp && E.fromISO(c.certExp) - R.today < 30 ? 'r' : 'g'}"><div class="l">شهادة التيسيرات تنتهي في</div><div class="v num">${esc(c.certExp || '—')}</div></div></div>` +
    `<div class="bar noprint"><span class="grow"></span>${tools('tTy', 'الضريبة النسبية')}</div>` + table('tTy', cols, R.ty) +
    `<div class="card" style="margin-top:12px"><h3>شرائح الضريبة (القانون 6 لسنة 2025)</h3><table class="t" style="max-width:520px"><thead><tr><th class="n">رقم الأعمال حتى</th><th class="n">السعر على إجمالي رقم الأعمال</th></tr></thead><tbody>${(c.brackets || E.DEF.brackets).map(b => `<tr><td class="n">${int(b[0])}</td><td class="n">${pct(b[1])}</td></tr>`).join('')}</tbody></table><p class="muted" style="font-size:12px">تُراجع الشرائح على آخر تعليمات المصلحة، وتُعدَّل من «الشركات والإعدادات».</p></div>` + devBlock();
}
async function setTyOv(y, v) { const c = Object.assign({}, co()); c.tyOverride = Object.assign({}, c.tyOverride || {}); const n = E.VAL(v); if (n == null) delete c.tyOverride[y]; else c.tyOverride[y] = n; await put('companies', c); render(); toast('تم الحفظ.'); }

/* ===================== المشتريات والإدراج ===================== */
function periodOptions(q, cur) {
  const c = co(); const ps = R.periods.map(p => p.p);
  const extra = []; for (let i = 1; i <= 2; i++) extra.push(E.EDATE(ps[ps.length - 1] || R.today, (q ? 3 : 1) * i));
  const all = ps.concat(extra);
  const lab = p => q ? (E.parts(p).y + '-ر' + Math.ceil(E.parts(p).m / 3)) : E.monthLabel(p);
  const val = p => q ? (E.parts(p).y + '-ر' + Math.ceil(E.parts(p).m / 3)) : E.toISO(p);
  return `<option value="" ${cur === '' ? 'selected' : ''}>تلقائي (فترة الفاتورة)</option><option value="لم يُدرج" ${/لم/.test(cur) ? 'selected' : ''}>لم يُدرج (محجوزة)</option>` + all.map(p => `<option value="${val(p)}" ${String(cur) === val(p) ? 'selected' : ''}>${lab(p)}</option>`).join('');
}
function pgPurch() {
  const c = co(); if (!c) return pgEmpty(); const q = c.vatPeriod === 'quarterly';
  const F = STATE.pf || (STATE.pf = { from: '', to: '', party: '', st: '', prj: '', q: '' });
  let rows = R.docs.filter(d => d.dir === 'مشتريات' && d.show);
  if (F.from) rows = rows.filter(d => d.date !== '' && d.date >= E.fromISO(F.from)); if (F.to) rows = rows.filter(d => d.date !== '' && d.date <= E.fromISO(F.to));
  if (F.party) rows = rows.filter(d => d.party === F.party); if (F.st) rows = rows.filter(d => (d.declSt || '').indexOf(F.st) === 0 || (F.st === 'غير موجّه' && d.project === 'غير موجّه'));
  if (F.prj) rows = rows.filter(d => d.project === F.prj);
  if (F.q) { const s = F.q.toLowerCase(); rows = rows.filter(d => (d.party + ' ' + d.docno + ' ' + d.uuid + ' ' + d.rin).toLowerCase().includes(s)); }
  rows.sort((a, b) => (b.date || 0) - (a.date || 0));
  const parties = [...new Set(R.docs.filter(d => d.dir === 'مشتريات').map(d => d.party))].sort();
  const prjs = ofCo('projects').map(p => p.name);
  const cols = [
    { t: 'التاريخ', n: 1, f: r => dt(r.date) }, { t: 'النوع', f: r => r.type }, { t: 'الحالة', f: r => r.status, cls: r => r.valid ? '' : 'inv' }, { t: 'رقم المستند', n: 1, f: r => r.docno }, { t: 'المورد', f: r => r.party }, { t: 'رقم التسجيل', n: 1, f: r => r.rin },
    { t: 'صافي القيمة', n: 1, f: r => money(r.sign * r.net), x: r => r.snet, sum: r => r.snet }, { t: 'ض.ق.م', n: 1, f: r => money(r.sign * r.vat), x: r => r.svat, sum: r => r.svat }, { t: 'ضريبة الجدول', n: 1, f: r => money(r.tab), x: r => r.stab, sum: r => r.stab },
    { t: 'الخصم بالفاتورة', n: 1, f: r => money(r.wht), x: r => r.swht, sum: r => r.swht }, { t: 'الإجمالي', n: 1, f: r => money(r.sign * r.total), x: r => r.stot, sum: r => r.stot }];
  if (c.hasWHT) cols.push({ t: 'تصنيف المورد', f: r => r.supSt }, { t: 'الخصم المستحق', n: 1, f: r => money(r.whtDue), x: r => r.whtDue, sum: r => r.whtDue });
  cols.push({ t: q ? 'ربع الإقرار' : 'شهر الإقرار', tip: 'حدد فترة إدراج الفاتورة في الإقرار', html: 1, f: r => r.valid ? `<select class="ed" onchange="setDecl('${esc(r.uuid)}','period',this.value)" title="فترة إدراج الفاتورة في الإقرار">${periodOptions(q, r.declRec)}</select>` : '', x: r => r.declRec });
  cols.push({ t: 'حالة الإدراج', html: 1, f: r => stPill(r.declSt), x: r => r.declSt }, { t: 'آخر موعد للإدراج', n: 1, f: r => dt(r.declExp) });
  if (c.hasProjects) cols.push({ t: 'المشروع', html: 1, f: r => `<select class="ed" onchange="setDecl('${esc(r.uuid)}','project',this.value)" title="توجيه الفاتورة إلى مشروع"><option value="">${r.project === 'غير موجّه' ? '— غير موجّه —' : esc(r.project) + ' (من البوابة)'}</option>${prjs.map(p => `<option ${r.inDeclTable && ofCo('decl').find(x => x.uuid === r.uuid && x.project === p) ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>`, x: r => r.project });
  cols.push({ t: 'ملاحظات', html: 1, f: r => `<input class="ed" value="${esc(r.note || '')}" onchange="setDecl('${esc(r.uuid)}','note',this.value)" title="ملاحظة على الفاتورة">`, x: r => r.note });
  return head('المشتريات — الإدراج في الإقرار والتوجيه على المشروعات', 'اختر فترة إدراج كل فاتورة في الإقرار (أو اتركها تلقائيًا على فترة الفاتورة)، ووجّهها إلى مشروعها. أي تعديل يُحدِّث الإقرار ولوحة التحكم فورًا.') +
    `<div class="grid g4" style="margin-bottom:12px"><div class="kpi g"><div class="l">ض.ق.م مدرجة في الإقرارات</div><div class="v num">${money(R.docs.filter(d => d.inIn).reduce((a, d) => a + d.svat, 0))}</div></div><div class="kpi b"><div class="l">ض.ق.م متاحة للإدراج</div><div class="v num">${money(R.availVat)}</div></div><div class="kpi a"><div class="l">ض.ق.م انتهت مدة إدراجها</div><div class="v num">${money(R.expiredVat)}</div></div><div class="kpi"><div class="l">${c.hasProjects ? 'فواتير غير موجّهة' : 'فواتير المشتريات'}</div><div class="v num">${c.hasProjects ? R.unrouted.length : R.totals.purchCount}</div></div></div>` +
    `<div class="bar noprint"><input type="date" value="${F.from}" onchange="STATE.pf.from=this.value;render()" title="من تاريخ"><input type="date" value="${F.to}" onchange="STATE.pf.to=this.value;render()" title="إلى تاريخ">
     <select onchange="STATE.pf.party=this.value;render()" title="المورد"><option value="">كل الموردين</option>${parties.map(p => `<option ${p === F.party ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
     <select onchange="STATE.pf.st=this.value;render()" title="حالة الإدراج"><option value="">كل الحالات</option>${['مُدرج', 'متاح للإدراج', 'انتهت مدة الإدراج'].concat(c.hasProjects ? ['غير موجّه'] : []).map(s => `<option ${s === F.st ? 'selected' : ''}>${s}</option>`).join('')}</select>
     ${c.hasProjects ? `<select onchange="STATE.pf.prj=this.value;render()" title="المشروع"><option value="">كل المشروعات</option>${['غير موجّه'].concat(prjs).map(p => `<option ${p === F.prj ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>` : ''}
     <input placeholder="بحث: مورد، رقم مستند، رقم إلكتروني" value="${esc(F.q)}" onchange="STATE.pf.q=this.value;render()" title="بحث سريع" style="min-width:220px"><button class="btn sm" onclick="STATE.pf=null;render()" title="مسح عوامل التصفية">مسح</button><span class="grow"></span><span class="muted">${rows.length} مستند</span>${tools('tPur', 'تقرير المشتريات')}</div>` +
    table('tPur', cols, rows.slice(0, 1500), { total: 1, rowCls: r => r.valid ? '' : 'inv' }) + (rows.length > 1500 ? `<div class="muted">يُعرض أول 1500 مستند — استخدم التصفية أو صدّر Excel.</div>` : '') + devBlock();
}
async function setDecl(u, field, v) {
  const id = CUR + ':' + u; const old = ofCo('decl').find(x => x.uuid === u) || { id, co: CUR, uuid: u, period: '', project: '', note: '' };
  const d = Object.assign({}, old); d[field] = v; d.at = Date.now();
  if (!d.period && !d.project && !d.note) await del('decl', id); else await put('decl', d);
  render(); toast('تم الحفظ وتحديث الإقرار.');
}

/* ===================== المبيعات والإيصالات ===================== */
function pgSales() {
  const c = co(); if (!c) return pgEmpty();
  const F = STATE.sf || (STATE.sf = { from: '', to: '', party: '', q: '' });
  let rows = R.docs.filter(d => d.dir === 'مبيعات' && d.show);
  if (F.from) rows = rows.filter(d => d.date >= E.fromISO(F.from)); if (F.to) rows = rows.filter(d => d.date <= E.fromISO(F.to)); if (F.party) rows = rows.filter(d => d.party === F.party);
  if (F.q) { const s = F.q.toLowerCase(); rows = rows.filter(d => (d.party + ' ' + d.docno + ' ' + d.uuid).toLowerCase().includes(s)); }
  rows.sort((a, b) => (b.date || 0) - (a.date || 0));
  const parties = [...new Set(R.docs.filter(d => d.dir === 'مبيعات').map(d => d.party))].sort();
  const cols = [{ t: 'التاريخ', n: 1, f: r => dt(r.date) }, { t: 'النوع', f: r => r.type }, { t: 'الحالة', f: r => r.status, cls: r => r.valid ? '' : 'inv' }, { t: 'رقم المستند', n: 1, f: r => r.docno }, { t: 'العميل', f: r => r.party }, { t: 'رقم التسجيل', n: 1, f: r => r.rin }, { t: 'نوع العميل', f: r => r.rtype },
    { t: 'صافي القيمة', n: 1, f: r => money(r.sign * r.net), x: r => r.snet, sum: r => r.snet }, { t: 'ض.ق.م', n: 1, f: r => money(r.sign * r.vat), x: r => r.svat, sum: r => r.svat }, { t: 'ضريبة الجدول', n: 1, f: r => money(r.tab), x: r => r.stab, sum: r => r.stab }, { t: 'خصم العميل تحت حساب الضريبة', n: 1, f: r => money(r.wht), x: r => r.swht, sum: r => r.swht }, { t: 'الإجمالي', n: 1, f: r => money(r.sign * r.total), x: r => r.stot, sum: r => r.stot }, { t: 'داخل فترة الرصيد', f: r => r.inPer ? '✓' : '' }];
  return head('تقرير المبيعات', 'كل فواتير وإشعارات المبيعات المستوردة من البوابة.') +
    `<div class="bar noprint"><input type="date" value="${F.from}" onchange="STATE.sf.from=this.value;render()" title="من تاريخ"><input type="date" value="${F.to}" onchange="STATE.sf.to=this.value;render()" title="إلى تاريخ"><select onchange="STATE.sf.party=this.value;render()" title="العميل"><option value="">كل العملاء</option>${parties.map(p => `<option ${p === F.party ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select><input placeholder="بحث" value="${esc(F.q)}" onchange="STATE.sf.q=this.value;render()" title="بحث سريع"><button class="btn sm" onclick="STATE.sf=null;render()" title="مسح عوامل التصفية">مسح</button><span class="grow"></span><span class="muted">${rows.length} مستند</span>${tools('tSal', 'تقرير المبيعات')}</div>` +
    table('tSal', cols, rows.slice(0, 2000), { total: 1, rowCls: r => r.valid ? '' : 'inv' }) + devBlock();
}
function pgRecs() {
  const c = co(); if (!c) return pgEmpty();
  const F = STATE.rf || (STATE.rf = { from: '', to: '', q: '' });
  let rows = R.recs.filter(r => r.show);
  if (F.from) rows = rows.filter(d => d.date >= E.fromISO(F.from)); if (F.to) rows = rows.filter(d => d.date <= E.fromISO(F.to));
  if (F.q) { const s = F.q.toLowerCase(); rows = rows.filter(d => (d.buyer + ' ' + d.docno + ' ' + d.uuid + ' ' + d.pay).toLowerCase().includes(s)); }
  rows.sort((a, b) => b.date - a.date);
  const cols = [{ t: 'التاريخ', n: 1, f: r => dt(r.date) }, { t: 'النوع', f: r => r.type }, { t: 'الحالة', f: r => r.status, cls: r => r.valid ? '' : 'inv' }, { t: 'الرقم الداخلي', n: 1, f: r => r.docno }, { t: 'المشتري', f: r => r.buyer }, { t: 'طريقة الدفع', f: r => r.pay },
    { t: 'الصافي', n: 1, f: r => money(r.sign * r.net), x: r => r.snet, sum: r => r.snet }, { t: 'ض.ق.م', n: 1, f: r => money(r.sign * r.vat), x: r => r.svat, sum: r => r.svat }, { t: 'الإجمالي', n: 1, f: r => money(r.sign * r.total), x: r => r.stot, sum: r => r.stot }, { t: 'صدر دون ق.م', f: r => r.noVat ? 'نعم (تُحتسب 14%)' : '' }];
  return head('تقرير الإيصالات الإلكترونية', 'الإيصالات المستوردة من البوابة. الإيصال الصادر دون ضريبة تُحتسب ضريبته 14% من الصافي إذا كان الإعداد مفعّلًا.') +
    `<div class="bar noprint"><input type="date" value="${F.from}" onchange="STATE.rf.from=this.value;render()" title="من تاريخ"><input type="date" value="${F.to}" onchange="STATE.rf.to=this.value;render()" title="إلى تاريخ"><input placeholder="بحث" value="${esc(F.q)}" onchange="STATE.rf.q=this.value;render()" title="بحث سريع"><button class="btn sm" onclick="STATE.rf=null;render()" title="مسح عوامل التصفية">مسح</button><span class="grow"></span><span class="muted">${rows.length} إيصال</span>${tools('tRec', 'تقرير الإيصالات')}</div>` +
    table('tRec', cols, rows.slice(0, 2000), { total: 1, rowCls: r => r.valid ? '' : 'inv' }) + devBlock();
}

/* ===================== الموردون ===================== */
function pgSup() {
  const c = co(); if (!c) return pgEmpty();
  const sups = {}; R.docs.filter(d => d.dir === 'مشتريات').forEach(d => { const s = sups[d.rin] || (sups[d.rin] = { rin: d.rin, name: d.party, n: 0, net: 0, due: 0, last: '', yrs: new Set() }); if (d.valid) { s.n++; s.net += d.snet; s.due += d.whtDue; } if (d.date > (s.last || 0)) s.last = d.date; if (d.yr) s.yrs.add(d.yr); });
  const saved = {}; ofCo('suppliers').forEach(s => saved[s.rin] = s);
  const ys = R.docs.map(d => d.yr).filter(Boolean); const y0 = Math.max(2021, Math.min(...ys, E.parts(R.today).y)), y1 = E.parts(R.today).y;
  const years = []; for (let y = y0; y <= y1; y++) years.push(y);
  const rows = Object.values(sups).sort((a, b) => (saved[a.rin] ? 1 : 0) - (saved[b.rin] ? 1 : 0) || b.net - a.net);
  const opts = v => ['', 'خاضع للخصم', 'دفعات مقدمة', 'غير خاضع'].map(o => `<option value="${o}" ${o === (v || '') ? 'selected' : ''}>${o || '—'}</option>`).join('');
  const cols = [{ t: 'المورد', f: r => r.name + (saved[r.rin] ? '' : ' 🆕') }, { t: 'رقم التسجيل', n: 1, f: r => r.rin }]
    .concat(years.map(y => ({ t: String(y), html: 1, f: r => `<select class="ed" style="min-width:110px" onchange="setSup('${esc(r.rin)}',${y},this.value)" title="تصنيف المورد في سنة ${y}">${opts(saved[r.rin] && saved[r.rin].years && saved[r.rin].years[y])}</select>`, x: r => saved[r.rin] && saved[r.rin].years ? (saved[r.rin].years[y] || '') : '' })))
    .concat([{ t: 'نسبة خاصة', html: 1, f: r => `<input class="ed num" style="width:70px;min-width:70px" value="${saved[r.rin] && saved[r.rin].rate !== '' && saved[r.rin].rate != null ? saved[r.rin].rate * 100 : ''}" placeholder="${c.whtRate * 100}%" onchange="setSupRate('${esc(r.rin)}',this.value)" title="نسبة خاصة لهذا المورد بالمائة (مثلًا 3 للمقاولات، 5 للمهن الحرة). اتركها فارغة للنسبة الافتراضية">`, x: r => saved[r.rin] ? saved[r.rin].rate : '' },
      { t: 'عدد الفواتير', n: 1, f: r => r.n, sum: r => r.n, int: 1 }, { t: 'صافي المشتريات', n: 1, f: r => money(r.net), x: r => r.net, sum: r => r.net }, { t: 'الخصم المستحق', n: 1, f: r => money(r.due), x: r => r.due, sum: r => r.due }, { t: 'آخر فاتورة', n: 1, f: r => dt(r.last) }]);
  return head('تصنيف الموردين سنويًا — الخصم والإضافة', 'اختر نظام كل مورد في كل سنة. إذا تُركت السنة فارغة يُطبَّق آخر اختيار في السنوات السابقة، وإذا لم يوجد أي اختيار يُطبَّق «الموقف الضريبي» من البوابة أو «خاضع للخصم». الموردون الجدد معلَّمون بـ 🆕 ويظهرون أولًا.') +
    `<div class="bar noprint"><span class="pill p-a">موردون غير مصنفين: ${R.newSup.length}</span><span class="grow"></span>${tools('tSup', 'تصنيف الموردين')}</div>` + table('tSup', cols, rows, { total: 1, rowCls: r => saved[r.rin] ? '' : 'new' }) + devBlock();
}
async function setSup(rin, y, v) { const id = CUR + ':' + rin; const old = ofCo('suppliers').find(s => s.rin === rin) || { id, co: CUR, rin, years: {}, rate: '', note: '' }; const s = JSON.parse(JSON.stringify(old)); s.years = s.years || {}; if (v) s.years[y] = v; else delete s.years[y]; await put('suppliers', s); render(); toast('تم حفظ التصنيف.'); }
async function setSupRate(rin, v) { const id = CUR + ':' + rin; const old = ofCo('suppliers').find(s => s.rin === rin) || { id, co: CUR, rin, years: {}, rate: '', note: '' }; const s = Object.assign({}, old); const n = E.VAL(v); s.rate = n == null ? '' : n / 100; await put('suppliers', s); render(); toast('تم حفظ النسبة.'); }

/* ===================== المشروعات ===================== */
function pgPrj() {
  const c = co(); if (!c) return pgEmpty();
  const P = ofCo('projects');
  const st = {}; R.docs.filter(d => d.dir === 'مشتريات' && d.inPer).forEach(d => { const o = st[d.project] || (st[d.project] = { n: 0, net: 0, vat: 0, inIn: 0, avail: 0, tab: 0, tot: 0 }); o.n++; o.net += d.snet; o.vat += d.svat; if (d.inIn) o.inIn += d.svat; if (d.declSt === 'متاح للإدراج') o.avail += d.svat; o.tab += d.stab; o.tot += d.stot; });
  const rows = P.map(p => Object.assign({ p }, st[p.name] || { n: 0, net: 0, vat: 0, inIn: 0, avail: 0, tab: 0, tot: 0 })).concat([Object.assign({ p: { name: 'غير موجّه', treat: '' } }, st['غير موجّه'] || { n: 0, net: 0, vat: 0, inIn: 0, avail: 0, tab: 0, tot: 0 })]);
  const taxable = rows.filter(r => r.p.treat === 'خاضع' || r.p.treat === 'مختلط').reduce((a, r) => a + r.vat, 0), exempt = rows.filter(r => r.p.treat === 'معفى').reduce((a, r) => a + r.vat, 0);
  const cols = [{ t: 'اسم المشروع / الموقع', f: r => r.p.name }, { t: 'معاملة القيمة المضافة', html: 1, f: r => r.p.id ? `<select class="ed" onchange="setPrj('${r.p.id}','treat',this.value)" title="معاملة المشروع في القيمة المضافة">${['خاضع', 'معفى', 'مختلط'].map(o => `<option ${o === r.p.treat ? 'selected' : ''}>${o}</option>`).join('')}</select>` : '', x: r => r.p.treat },
    { t: 'عدد الفواتير', n: 1, f: r => r.n, sum: r => r.n, int: 1 }, { t: 'صافي المشتريات', n: 1, f: r => money(r.net), x: r => r.net, sum: r => r.net }, { t: 'ض.ق.م المشتريات', n: 1, f: r => money(r.vat), x: r => r.vat, sum: r => r.vat }, { t: 'منها مدرجة بالإقرارات', n: 1, f: r => money(r.inIn), x: r => r.inIn, sum: r => r.inIn }, { t: 'منها متاحة للإدراج', n: 1, f: r => money(r.avail), x: r => r.avail, sum: r => r.avail }, { t: 'إجمالي الفواتير', n: 1, f: r => money(r.tot), x: r => r.tot, sum: r => r.tot },
    { t: '', html: 1, f: r => r.p.id ? `<button class="btn sm red" onclick="delPrj('${r.p.id}')" title="حذف المشروع (الفواتير الموجّهة إليه تصبح غير موجّهة)">حذف</button>` : '' }];
  return head('توجيه فواتير المشتريات على المشروعات', 'اكتب أسماء المشروعات ومعاملتها في القيمة المضافة، ثم وجِّه كل فاتورة إلى مشروعها من شاشة «المشتريات والإدراج». الفاتورة غير الموجّهة تأخذ «التوجيه» من ملف البوابة إذا طابق اسم مشروع.') +
    `<div class="grid g3" style="margin-bottom:12px"><div class="kpi g"><div class="l">ض.ق.م مشتريات مشروعات خاضعة</div><div class="v num">${money(taxable)}</div></div><div class="kpi b"><div class="l">ض.ق.م مشتريات مشروعات معفاة</div><div class="v num">${money(exempt)}</div></div><div class="kpi a"><div class="l">فواتير غير موجّهة</div><div class="v num">${R.unrouted.length}</div></div></div>` +
    `<div class="bar noprint"><input id="newPrj" placeholder="اسم مشروع جديد" title="اسم المشروع أو الموقع" style="min-width:260px"><button class="btn pri" onclick="addPrj()" title="إضافة المشروع">+ إضافة مشروع</button><span class="grow"></span>${tools('tPrj', 'المشروعات')}</div>` + table('tPrj', cols, rows, { total: 1 }) + devBlock();
}
async function addPrj() { const n = $('#newPrj').value.trim(); if (!n) return toast('اكتب اسم المشروع.', 1); if (ofCo('projects').some(p => p.name === n)) return toast('المشروع موجود بالفعل.', 1); await put('projects', { id: CUR + ':p' + uid(), co: CUR, name: n, treat: 'خاضع', note: '' }); render(); toast('تمت إضافة المشروع.'); }
async function setPrj(id, f, v) { const p = Object.assign({}, DB.projects.find(x => x.id === id)); p[f] = v; await put('projects', p); render(); }
function delPrj(id) { const p = DB.projects.find(x => x.id === id); confirmBox('حذف المشروع «' + p.name + '»؟ الفواتير الموجّهة إليه تصبح غير موجّهة.', async () => { await del('projects', id); render(); }); }

/* ===================== المدفوعات ===================== */
function payTypes(c) {
  const t = ['سداد ضريبة القيمة المضافة', 'تسوية رصيد القيمة المضافة', 'سداد ق.م بالزيادة (لا يؤثر على الرصيد)'];
  if (c.hasWHT) t.push('سداد ضريبة الخصم والإضافة');
  if (c.regime === 'simplified') t.push('سداد الضريبة النسبية (رقم الأعمال)', 'سداد المساهمة التكافلية');
  t.push('أخرى (لا تؤثر على الرصيد)'); return t;
}
function pgPay() {
  const c = co(); if (!c) return pgEmpty();
  const rows = ofCo('payments').slice().sort((a, b) => String(b.date || b.period).localeCompare(String(a.date || a.period)));
  const sumT = t => rows.filter(r => r.type === t).reduce((a, r) => a + (+r.amt || 0), 0);
  const cols = [{ t: 'تاريخ السداد', n: 1, f: r => r.date }, { t: 'النوع', f: r => r.type }, { t: 'الفترة', f: r => { const p = E.fromISO(r.period); return p === '' ? r.period : (r.type.indexOf('الخصم') >= 0 ? E.qLabel(E.QSTART(p)) : /النسبية|التكافلية/.test(r.type) ? 'سنة ' + E.parts(p).y : (c.vatPeriod === 'quarterly' ? E.qLabel(E.QSTART(p)) : E.monthLabel(E.MSTART(p)))); } },
    { t: 'مبلغ الضريبة', n: 1, f: r => money(r.amt), x: r => +r.amt, sum: r => r.type === 'تسوية رصيد القيمة المضافة' ? 0 : +r.amt }, { t: 'عمولة / مقابل الخدمة', n: 1, f: r => money(r.fee), x: r => +r.fee, sum: r => +r.fee || 0 }, { t: 'إجمالي المدفوع', n: 1, f: r => r.type === 'تسوية رصيد القيمة المضافة' ? '—' : money((+r.amt || 0) + (+r.fee || 0)), x: r => r.type === 'تسوية رصيد القيمة المضافة' ? 0 : (+r.amt || 0) + (+r.fee || 0) }, { t: 'ملاحظات / رقم الإيصال', f: r => r.note },
    { t: '', html: 1, f: r => `<button class="btn sm" onclick="payForm('${r.id}')" title="تعديل">تعديل</button> <button class="btn sm red" onclick="delPay('${r.id}')" title="حذف السطر">حذف</button>` }];
  return head('المدفوعات والتسويات الضريبية', 'سجِّل هنا أي سداد لمصلحة الضرائب. «الفترة» = أي تاريخ داخل الشهر أو الربع أو السنة التي يخصها السداد. مبلغ الضريبة وحده هو ما يؤثر على الرصيد، والتسوية بالسالب تخفض الرصيد.') +
    `<div class="grid g4" style="margin-bottom:12px"><div class="kpi"><div class="l">ضريبة قيمة مضافة مسددة</div><div class="v num">${money(sumT('سداد ضريبة القيمة المضافة') + sumT('سداد ق.م بالزيادة (لا يؤثر على الرصيد)'))}</div></div>${c.hasWHT ? `<div class="kpi"><div class="l">خصم وإضافة مسدد</div><div class="v num">${money(sumT('سداد ضريبة الخصم والإضافة'))}</div></div>` : `<div class="kpi"><div class="l">ضريبة نسبية + تكافلية مسددة</div><div class="v num">${money(sumT('سداد الضريبة النسبية (رقم الأعمال)') + sumT('سداد المساهمة التكافلية'))}</div></div>`}<div class="kpi"><div class="l">إجمالي العمولات</div><div class="v num">${money(rows.reduce((a, r) => a + (+r.fee || 0), 0))}</div></div><div class="kpi"><div class="l">تسويات الرصيد</div><div class="v num">${money(sumT('تسوية رصيد القيمة المضافة'))}</div></div></div>` +
    `<div class="bar noprint"><button class="btn pri" onclick="payForm()" title="تسجيل سداد أو تسوية جديدة">+ تسجيل سداد</button><span class="grow"></span>${tools('tPay', 'المدفوعات والتسويات')}</div>` + table('tPay', cols, rows, { total: 1 }) + devBlock();
}
function payForm(id) {
  const c = co(); const p = id ? DB.payments.find(x => x.id === id) : { date: E.toISO(R.today), type: payTypes(c)[0], period: R.deadlines[0] && R.deadlines[0].period ? E.toISO(R.deadlines[0].period) : '', amt: '', fee: '', note: '' };
  modal(id ? 'تعديل سداد' : 'تسجيل سداد جديد', `<div class="form">
    <label>تاريخ السداد<input type="date" id="pDate" value="${esc(p.date)}"></label>
    <label>النوع<select id="pType">${payTypes(c).map(t => `<option ${t === p.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>الفترة (أي تاريخ داخلها)<input type="date" id="pPer" value="${esc(p.period)}"><small>للقيمة المضافة: أي يوم في الشهر/الربع. للخصم: أي يوم في الربع. للنسبية: أي يوم في السنة.</small></label>
    <label>مبلغ الضريبة<input id="pAmt" class="num" value="${esc(p.amt)}" placeholder="0.00"><small>التسوية بالسالب تخفض الرصيد</small></label>
    <label>عمولة / مقابل أداء الخدمة<input id="pFee" class="num" value="${esc(p.fee)}" placeholder="0.00"></label>
    <label>ملاحظات / رقم الإيصال<input id="pNote" value="${esc(p.note)}"></label></div>`,
    [{ t: 'حفظ', cls: 'pri', fn: () => { const a = E.VAL($('#pAmt').value); if (a == null) { toast('اكتب مبلغ الضريبة.', 1); return false; } if (!$('#pPer').value) { toast('حدد الفترة.', 1); return false; } const d = { id: id || CUR + ':pay' + uid(), co: CUR, date: $('#pDate').value, type: $('#pType').value, period: $('#pPer').value, amt: a, fee: E.VAL($('#pFee').value) == null ? '' : E.VAL($('#pFee').value), note: $('#pNote').value.trim() }; put('payments', d).then(() => { render(); toast('تم الحفظ وتحديث الرصيد.'); }); } }]);
}
function delPay(id) { confirmBox('حذف هذا السطر من المدفوعات؟', async () => { await del('payments', id); render(); }); }

/* ===================== الشركات والإعدادات ===================== */
function pgCos() {
  const rows = DB.companies;
  return head('الشركات والإعدادات', 'يمكن متابعة أكثر من شركة من نفس البرنامج (مناسب لمكاتب المحاسبة). لكل شركة نظامها الضريبي وحدودها ومواعيدها.') +
    `<div class="bar noprint"><button class="btn pri" onclick="coForm()" title="إضافة شركة جديدة">+ شركة جديدة</button><span class="grow"></span>${LOCAL ? '<button class="btn sm" onclick="localBackup()" title="تنزيل نسخة احتياطية كاملة من البيانات المحفوظة على هذا الجهاز">💾 نسخة احتياطية</button><label class="btn sm" title="استعادة البيانات من نسخة احتياطية سابقة">📂 استعادة نسخة<input type="file" accept=".json" hidden onchange="localRestore(this)"></label><button class="btn sm red" onclick="localWipe()" title="حذف جميع البيانات من هذا الجهاز">🗑 حذف كل البيانات</button>' : STATIC ? '' : '<a class="btn sm" href="/api/backup" title="تنزيل نسخة احتياطية كاملة من البيانات">💾 نسخة احتياطية</a>'}</div>` +
    `<div class="grid g2">${rows.map(c => `<div class="card"><h3>${c.id === CUR ? '✅' : '🏢'} ${esc(c.name)}</h3><div class="muted">${esc(c.nameEn || '')} — ب.ض: <span class="num">${esc(c.rin)}</span>${c.cr ? ' — س.ت: ' + esc(c.cr) : ''}</div>
      <div style="margin:8px 0;display:flex;flex-wrap:wrap;gap:6px"><span class="pill p-b">${c.regime === 'simplified' ? 'النظام المبسط' : 'النظام العادي'}</span><span class="pill p-m">إقرار ${c.vatPeriod === 'quarterly' ? 'ربع سنوي' : 'شهري'}</span>${c.hasWHT ? '<span class="pill p-m">خصم وإضافة</span>' : ''}${c.hasReceipts ? '<span class="pill p-m">إيصالات</span>' : ''}${c.hasProjects ? '<span class="pill p-m">مشروعات</span>' : ''}</div>
      <div class="muted" style="font-size:12px">بداية الحساب ${esc(c.startDate || '—')} — الرصيد الافتتاحي <span class="num">${money(c.openBal)}</span> — حد الأمان <span class="num">${int(c.minBal)}</span> — حد الخطر <span class="num">${int(c.critBal)}</span></div>
      <div class="muted" style="font-size:12px">المستندات: ${DB.docs.filter(d => d.co === c.id).length} فاتورة/إشعار${c.hasReceipts ? ' — ' + DB.receipts.filter(d => d.co === c.id).length + ' إيصال' : ''}</div>
      <div class="bar" style="margin-top:10px"><button class="btn sm pri" onclick="selCo('${c.id}')" title="العمل على هذه الشركة">فتح</button><button class="btn sm" onclick="coForm('${c.id}')" title="تعديل إعدادات الشركة">⚙ الإعدادات</button><button class="btn sm red" onclick="delCo('${c.id}')" title="حذف الشركة وكل بياناتها">حذف</button></div></div>`).join('')}</div>` + devBlock();
}
function coForm(id) {
  const c = id ? DB.companies.find(x => x.id === id) : Object.assign({}, E.DEF, { name: '', nameEn: '', rin: '', cr: '', startDate: E.toISO(E.DATE(E.parts(R ? R.today : E.todaySerial()).y, 1, 1)), tzMode: 'egypt' });
  const yn = v => ['نعم', 'لا'].map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('');
  const m = modal(id ? 'إعدادات الشركة' : 'شركة جديدة', `<div class="form">
    <label class="full">النظام الضريبي<select id="fRegime" onchange="coTpl(this.value)"><option value="standard" ${c.regime !== 'simplified' ? 'selected' : ''}>النظام العادي — إقرار شهري (شركات ومقاولات)</option><option value="simplified" ${c.regime === 'simplified' ? 'selected' : ''}>نظام المشروعات الصغيرة (المبسط) — إقرار ربع سنوي + ضريبة نسبية</option></select></label>
    <label>اسم الشركة بالعربية<input id="fName" value="${esc(c.name)}"></label><label>الاسم بالإنجليزية<input id="fNameEn" value="${esc(c.nameEn || '')}"></label>
    <label>رقم التسجيل الضريبي<input id="fRin" class="num" value="${esc(c.rin)}"><small>بدون شَرطات</small></label><label>السجل التجاري<input id="fCr" value="${esc(c.cr || '')}"></label>
    <label>دورية الإقرار<select id="fPer"><option value="monthly" ${c.vatPeriod !== 'quarterly' ? 'selected' : ''}>شهري</option><option value="quarterly" ${c.vatPeriod === 'quarterly' ? 'selected' : ''}>ربع سنوي</option></select></label>
    <label>بداية حساب الرصيد<input type="date" id="fStart" value="${esc(c.startDate || '')}"><small>المستندات السابقة تظهر في التقارير فقط</small></label>
    <label>الرصيد الافتتاحي للقيمة المضافة<input id="fOpen" class="num" value="${esc(c.openBal)}"><small>موجب = لصالح الشركة، سالب = مستحق</small></label>
    <label>نسبة القيمة المضافة<input id="fVat" class="num" value="${esc(c.vatRate)}"></label>
    <label>حد الأمان للرصيد الدائن<input id="fMin" class="num" value="${esc(c.minBal)}"></label><label>حد الخطر<input id="fCrit" class="num" value="${esc(c.critBal)}"></label>
    <label>أقصى قيمة على العداد<input id="fGauge" class="num" value="${esc(c.gaugeMax)}"></label><label>مدة صلاحية إدراج فاتورة المشتريات (شهور)<input id="fLife" class="num" value="${esc(c.declLife)}"></label>
    <label>تُحتسب فاتورة المشتريات في فترتها تلقائيًا؟<select id="fDef">${yn(c.defaultDecl)}</select></label><label>إظهار الملغاة والمرفوضة<select id="fShow">${yn(c.showInvalid)}</select></label>
    <label>تصحيح توقيت تواريخ البوابة<select id="fTz"><option value="egypt" ${c.tzMode === 'egypt' ? 'selected' : ''}>تحويل من جرينتش إلى توقيت مصر (موصى به)</option><option value="21h" ${c.tzMode === '21h' ? 'selected' : ''}>تصحيح الساعة 21:00 فقط</option><option value="none" ${c.tzMode === 'none' ? 'selected' : ''}>بدون تصحيح</option></select></label>
    <label>خصم وإضافة<select id="fWht"><option value="1" ${c.hasWHT ? 'selected' : ''}>نعم — الشركة تخصم من الموردين</option><option value="0" ${!c.hasWHT ? 'selected' : ''}>لا</option></select></label>
    <label>النسبة الافتراضية للخصم<input id="fWhtR" class="num" value="${esc(c.whtRate)}"><small>1% توريدات — 3% مقاولات وخدمات — 5% مهن حرة</small></label>
    <label>توجيه المشتريات على مشروعات<select id="fPrj"><option value="1" ${c.hasProjects ? 'selected' : ''}>نعم</option><option value="0" ${!c.hasProjects ? 'selected' : ''}>لا</option></select></label>
    <label>الإيصالات الإلكترونية<select id="fRec"><option value="1" ${c.hasReceipts ? 'selected' : ''}>نعم</option><option value="0" ${!c.hasReceipts ? 'selected' : ''}>لا</option></select></label>
    <label>موعد سداد الإقرار ربع السنوي (أشهر بعد نهاية الربع)<input id="fQd" class="num" value="${esc(c.qDueM)}"></label>
    <label>إيصالات بدون ق.م تُحتسب 14%؟<select id="fRv">${yn(c.rvatFix)}</select></label>
    <label>تاريخ انتهاء شهادة التيسيرات<input type="date" id="fCert" value="${esc(c.certExp || '')}"></label>
    <label>الحد الأقصى لرقم الأعمال (المبسط)<input id="fLim" class="num" value="${esc(c.turnLimit)}"></label><label>نسبة الإنذار من الحد<input id="fWarn" class="num" value="${esc(c.turnWarn)}"></label>
    <label>أول سنة وفق النظام المبسط<input id="fSy" class="num" value="${esc(c.simpYear)}"></label><label>نسبة المساهمة التكافلية<input id="fCon" class="num" value="${esc(c.contribRate)}"></label>
    <label>آخر موعد الإقرار السنوي (رقم الشهر)<input id="fAnn" class="num" value="${esc(c.annDueM)}"></label>
    <label class="full">شرائح الضريبة النسبية (حد،سعر في كل سطر)<textarea id="fBr" rows="5" class="num">${(c.brackets || E.DEF.brackets).map(b => b[0] + ',' + b[1]).join('\n')}</textarea></label></div>`,
    [{ t: 'حفظ', cls: 'pri', fn: () => {
      const v = s => $(s).value.trim(), n = s => E.VAL($(s).value);
      if (!v('#fName') || !v('#fRin')) { toast('اكتب اسم الشركة ورقم التسجيل الضريبي.', 1); return false; }
      const d = Object.assign({}, c, { id: id || 'co' + uid(), name: v('#fName'), nameEn: v('#fNameEn'), rin: v('#fRin').replace(/\D/g, ''), cr: v('#fCr'), regime: v('#fRegime'), vatPeriod: v('#fPer'), startDate: v('#fStart'), openBal: n('#fOpen') || 0, vatRate: n('#fVat') || 0.14, minBal: n('#fMin') || 0, critBal: n('#fCrit') || 0, gaugeMax: n('#fGauge') || 500000, declLife: n('#fLife') || 6, defaultDecl: v('#fDef'), showInvalid: v('#fShow'), tzMode: v('#fTz'), hasWHT: v('#fWht') === '1', whtRate: n('#fWhtR') || 0.01, hasProjects: v('#fPrj') === '1', hasReceipts: v('#fRec') === '1', qDueM: n('#fQd') || 1, rvatFix: v('#fRv'), certExp: v('#fCert'), turnLimit: n('#fLim') || 20000000, turnWarn: n('#fWarn') || 0.85, simpYear: n('#fSy') || 2025, contribRate: n('#fCon') || 0.0025, annDueM: n('#fAnn') || 3, brackets: v('#fBr').split(/\n+/).map(l => l.split(',').map(Number)).filter(b => b.length === 2 && b.every(x => !isNaN(x))) });
      put('companies', d).then(() => { if (!id) selCo(d.id); else render(); toast('تم حفظ إعدادات الشركة.'); });
    } }]);
}
function coTpl(v) { if (v === 'simplified') { $('#fPer').value = 'quarterly'; $('#fWht').value = '0'; $('#fRec').value = '1'; $('#fPrj').value = '0'; $('#fMin').value = 150000; $('#fCrit').value = 75000; $('#fGauge').value = 1000000; } else { $('#fPer').value = 'monthly'; $('#fWht').value = '1'; $('#fRec').value = '0'; $('#fMin').value = 100000; $('#fCrit').value = 50000; $('#fGauge').value = 500000; } }
function selCo(id) { CUR = id; localStorage.setItem('deebtax_co', id); STATE = {}; recalc(); go('dash'); render(); }
function delCo(id) { const c = DB.companies.find(x => x.id === id); confirmBox('حذف الشركة «' + c.name + '» وكل مستنداتها ومدفوعاتها نهائيًا؟ يُفضَّل أخذ نسخة احتياطية أولًا.', async () => { const ops = [{ op: 'del', col: 'companies', id }]; ['docs', 'receipts', 'decl', 'suppliers', 'projects', 'payments', 'imports'].forEach(col => DB[col].filter(x => x.co === id).forEach(x => ops.push({ op: 'del', col, id: x.id }))); await send(ops); if (CUR === id) CUR = (DB.companies[0] || {}).id || ''; localStorage.setItem('deebtax_co', CUR); recalc(); render(); }); }

/* ===================== الدليل ===================== */
function pgHelp() {
  const s = [
    ['أولًا: التشغيل الدوري', [
      'تنزيل كشف المستندات الإلكترونية (الفواتير والإشعارات الدائنة والمدينة) بصيغة Excel من بوابة منظومة الفاتورة الإلكترونية، عن الفترة المطلوبة أو منذ بدء التسجيل في المنظومة.',
      'فتح شاشة «استيراد ملفات البوابة» وإدراج الملف كما ورد من البوابة دون أي تعديل؛ إذ يتعرّف النظام على الأعمدة آليًا ولو اختلف ترتيبها، ويستبعد المستندات المكررة، ويحدّث حالة المستند عند تغيّرها (كالإلغاء أو الرفض).',
      'مراجعة «لوحة التحكم» للوقوف على رصيد ضريبة القيمة المضافة، ومواعيد تقديم الإقرارات والسداد، والتنبيهات القائمة.',
      'تصنيف الموردين الجدد من شاشة «تصنيف الموردين» متى ظهر تنبيه «موردون جدد غير مصنفين».',
      'توجيه فواتير المشتريات غير الموجّهة إلى المشروعات (مراكز التكلفة) من شاشة «المشتريات والإدراج».']],
    ['ثانيًا: البحث والتصفية', [
      'تتيح شاشات «المشتريات والإدراج» و«المبيعات» و«الإيصالات الإلكترونية» تصفية المستندات بالفترة (من تاريخ — إلى تاريخ)، وبالمورد أو العميل، وبحالة المستند، وبالمشروع.',
      'تقبل خانة البحث اسم المورد أو العميل، أو الرقم الداخلي للمستند، أو الرقم الإلكتروني (UUID)، أو رقم التسجيل الضريبي.',
      'يُلغى أثر التصفية بزر «مسح»، ويُصدَّر الناتج المصفّى بزر «Excel» أو يُطبع بزر «PDF».',
      'يُختار المكلَّف (الشركة) محل العمل من القائمة المنسدلة أعلى الشاشة، وتُعرض جميع البيانات والأرصدة الخاصة به وحده.']],
    ['ثالثًا: ضريبة القيمة المضافة', [
      'الرصيد الضريبي = الرصيد الافتتاحي + ضريبة المدخلات المدرجة − ضريبة المخرجات (ضريبة القيمة المضافة + ضريبة الجدول + ضريبة الإيصالات الإلكترونية) + المبالغ المسددة والتسويات.',
      'الرصيد الموجب رصيد دائن يُرحَّل إلى الفترة التالية لصالح المكلَّف، والرصيد السالب ضريبة مستحقة واجبة السداد لمصلحة الضرائب.',
      'إذا انخفض الرصيد الدائن عن حد الأمان ظهر تنبيه برتقالي، وإذا انخفض عن حد الخطر ظهر تنبيه أحمر مقرونًا بقيمة المشتريات اللازمة لتغطية العجز.',
      'تُقيَّد كل عملية سداد أو تسوية في شاشة «المدفوعات والتسويات» محددًا نوعها وفترتها ومبلغها.']],
    ['رابعًا: إدراج فواتير المشتريات', [
      'الأصل أن تُدرج ضريبة المدخلات في إقرار الفترة التي صدرت فيها الفاتورة.',
      'لتأجيل الإدراج يُختار «لم يُدرج (محجوزة)»، ثم تُحدَّد عند الإدراج الفعلي فترة الإقرار التي أُدرجت فيها.',
      'تسقط أحقية خصم ضريبة المدخلات غير المدرجة بانقضاء المدة المحددة في الإعدادات، وتظهر الفاتورة عندئذ بحالة «انتهت مدة الإدراج».']],
    ['خامسًا: الخصم والإضافة', [
      'يُحتسب الخصم تحت حساب الضريبة على صافي المشتريات الصحيحة من الموردين المصنفين «خاضع للخصم»، بالنسبة الافتراضية أو بالنسبة الخاصة بالمورد.',
      'لا يُخصم من الموردين الخاضعين لنظام الدفعات المقدمة، ويُصنَّف المورد عن كل سنة على حدة لاحتمال تغيّر موقفه.',
      'يعرض «بيان الخصم ربع السنوي» تفصيل المبالغ المخصومة لكل مورد في الربع المختار تمهيدًا لإعداد النموذج 41.']],
    ['سادسًا: نظام المشروعات الصغيرة (المبسط)', [
      'رقم الأعمال = صافي فواتير المبيعات + صافي الإيصالات الإلكترونية، دون الضريبة.',
      'تُحتسب الضريبة النسبية بسعر الشريحة على إجمالي رقم الأعمال، ويُستنزل منها ما خصمه العملاء تحت حساب الضريبة، وتُضاف إليها المساهمة التكافلية.',
      'ينبّه النظام عند اقتراب رقم الأعمال من الحد الأقصى للنظام، وقبل انتهاء سريان شهادة التيسيرات.']],
    ['سابعًا: الاستخدام على الهاتف المحمول', [
      'يُعرض زر «☰ كل الشاشات» أعلى الصفحة، وبالضغط عليه تظهر جميع شاشات النظام، وتُغلق القائمة تلقائيًا بعد اختيار الشاشة.',
      'خانة «المساعد الذكي» أسفل اسم الشركة، ويُكتب فيها الاستفسار، مثل: ما الرصيد الحالي؟ أو: كيف أسجّل سدادًا؟',
      'تُسحب الجداول العريضة أفقيًا داخل إطارها لعرض باقي الأعمدة.']],
    LOCAL ? ['ثامنًا: حفظ البيانات في هذه النسخة', [
      'تعمل هذه النسخة من المتصفح دون تثبيت، وتُحفظ بياناتها على هذا الجهاز وفي هذا المتصفح فقط، ولا تُرسل إلى أي خادم.',
      'يُستحسن تنزيل «نسخة احتياطية» من شاشة «الشركات والإعدادات» بعد كل استيراد، إذ تُفقد البيانات عند مسح بيانات المتصفح.',
      'تُستعاد البيانات على الجهاز نفسه أو على جهاز آخر بزر «استعادة نسخة».',
      'اختصارات لوحة المفاتيح: F1 دليل الاستخدام، F2 المساعد الذكي، F3 لوحة التحكم، F4 الاستيراد، F6 الإقرار، F7 المشتريات، F9 الطباعة، Esc الإغلاق.']] :
    ['ثامنًا: التشغيل وحفظ البيانات', [
      'يعمل النظام على جهاز المكتب بتشغيل الملف START_SERVER.bat، ويمكن فتحه من أي جهاز متصل بالشبكة الداخلية نفسها.',
      'تُحفظ البيانات في المجلد data، مع نسخة احتياطية يومية تلقائية في المجلد data\\backups.',
      'يُنزِّل زر «نسخة احتياطية» في شاشة «الشركات والإعدادات» ملفًا كاملًا بجميع البيانات.',
      'اختصارات لوحة المفاتيح: F1 دليل الاستخدام، F2 المساعد الذكي، F3 لوحة التحكم، F4 الاستيراد، F6 الإقرار، F7 المشتريات، F9 الطباعة، Esc الإغلاق.']]];
  return head('دليل الاستخدام', '') + s.map(x => `<div class="card" style="margin-bottom:12px"><h3>${x[0]}</h3><ol>${x[1].map(l => `<li style="margin:4px 0">${esc(l)}</li>`).join('')}</ol></div>`).join('') + devBlock();
}

/* ===================== المساعد الذكي ===================== */
const KB = [
  { title: 'استيراد ملف البوابة', q: ['استيراد', 'ارفع ملف', 'ملف البوابه', 'تنزيل الفواتير', 'ادخل الفواتير', 'سحب الفواتير', 'اكسيل البوابه'], steps: ['نزّل ملف الفواتير من بوابة الفاتورة الإلكترونية.', 'افتح «استيراد ملفات البوابة» (F4) واسحب الملف كما هو.', 'راجع الملخص: جديد، محدَّث، بدون تغيير.'], screen: 'page:import' },
  { title: 'تسجيل سداد ضريبة', q: ['سداد', 'دفعت', 'سجل سداد', 'مدفوعات', 'ايصال سداد', 'دفع الضريبه'], steps: ['افتح «المدفوعات والتسويات».', 'اضغط «+ تسجيل سداد» واختر النوع والفترة والمبلغ والعمولة.', 'احفظ؛ يتحدث الرصيد فورًا.'], screen: 'page:pay' },
  { title: 'إدراج فاتورة مشتريات في إقرار شهر معين', q: ['ادراج', 'تأجيل فاتوره', 'محجوزه', 'شهر الاقرار', 'ربع الاقرار', 'فاتوره متأخره'], steps: ['افتح «المشتريات والإدراج» (F7).', 'ابحث عن الفاتورة واختر فترة الإقرار من عمود «شهر الإقرار» أو «لم يُدرج».'], screen: 'page:purch' },
  { title: 'توجيه فاتورة على مشروع', q: ['توجيه', 'مشروع', 'موقع', 'غير موجه'], steps: ['افتح «المشتريات والإدراج» وصفِّ «غير موجّه».', 'اختر المشروع من عمود «المشروع».', 'لإضافة مشروع جديد افتح «المشروعات والتوجيه».'], screen: 'page:purch' },
  { title: 'تصنيف مورد (خاضع / دفعات مقدمة)', q: ['تصنيف مورد', 'دفعات مقدمه', 'خاضع للخصم', 'مورد جديد', 'نسبه الخصم'], steps: ['افتح «تصنيف الموردين».', 'اختر نظام المورد في عمود السنة، واكتب نسبة خاصة إن وُجدت.'], screen: 'page:sup' },
  { title: 'بيان الخصم ربع السنوي (نموذج 41)', q: ['نموذج 41', 'بيان الخصم', 'خصم واضافه', 'خصم وتحصيل'], steps: ['افتح «الخصم والإضافة».', 'اختر الربع في «بيان الخصم ربع السنوي»، ثم صدّره Excel أو PDF.'], screen: 'page:wht' },
  { title: 'الإقرار الشهري / ربع السنوي', q: ['الاقرار', 'اقرار القيمه المضافه', 'المخرجات', 'المدخلات'], steps: ['افتح «إقرار القيمة المضافة» (F6) لعرض كل فترة ورصيدها وموعدها.'], screen: 'page:vat' },
  { title: 'إضافة شركة جديدة أو عميل لمكتب المحاسبة', q: ['شركه جديده', 'عميل جديد', 'اضافه شركه', 'مكتب محاسبه'], steps: ['افتح «الشركات والإعدادات».', 'اضغط «+ شركة جديدة» واختر النظام الضريبي واكتب البيانات.'], screen: 'page:cos' },
  { title: 'طباعة أو تصدير تقرير', q: ['طباعه', 'pdf', 'تصدير', 'اكسيل', 'excel'], steps: ['افتح التقرير المطلوب.', 'اضغط «🖨 PDF» للطباعة أو «⬇ Excel» للتصدير.'], screen: '' },
  { title: 'الضريبة النسبية ورقم الأعمال', q: ['ضريبه نسبيه', 'رقم الاعمال', 'المبسط', 'التكافليه', 'حجم الاعمال'], steps: ['افتح «الضريبة النسبية (المبسط)».'], screen: 'page:ty' },
  { title: 'النسخة الاحتياطية', q: ['نسخه احتياطيه', 'باك اب', 'backup'], steps: ['افتح «الشركات والإعدادات» واضغط «💾 نسخة احتياطية»؛ وتُحفظ نسخة يومية تلقائيًا.'], screen: 'page:cos' }
];
function aiResolvers() {
  return [function (q, norm) {
    const n = norm(q); if (!R) return null; const c = co();
    if (/رصيد|موقف|الوضع/.test(n)) return { title: 'الرصيد الحالي — ' + c.name, html: `<b class="num">${money(R.curBal)}</b> ج ${R.curBal >= 0 ? 'لصالح الشركة' : 'مستحق لمصلحة الضرائب'}${R.coverNeeded ? '<br>مطلوب مشتريات بقيمة ' + money(R.coverNeeded) + ' لتغطية العجز' : ''}`, screen: 'page:dash' };
    if (/مستحق|ميعاد|موعد|امتي|اخر يوم/.test(n)) return { title: 'المواعيد القادمة', html: R.deadlines.map(d => esc(d.label) + ': ' + dt(d.date) + ' — ' + money(d.amount)).join('<br>') || 'لا توجد مواعيد', screen: 'page:dash' };
    if (/خصم/.test(n) && c.hasWHT) return { title: 'الخصم والإضافة', html: 'المتبقي: <b class="num">' + money(R.totals.whtRem) + '</b>', screen: 'page:wht' };
    return null;
  }];
}
function mountAI() { if (!window.DeebAI) return; window.DeebAI.mount({ input: $('#aiQ'), panel: $('#ai-panel'), kb: KB, resolvers: aiResolvers(), edition: 'DEEB TAX', navigate: tok => { const p = String(tok).split(':'); if (p[0] === 'page') go(p[1]); } }); }


/* ===================== الربط المباشر بالمنظومة ===================== */
let ETAI = null, ETAPOLL = null;
async function etaCall(act, body) {
  const r = await fetch('/api/eta/' + act + (body ? '' : '?co=' + encodeURIComponent(CUR)), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ co: CUR }, body)) } : {});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ('خطأ ' + r.status)); return j;
}
function pgEta() {
  const c = co(); if (!c) return pgEmpty();
  if (LOCAL) return head('الربط المباشر مع منظومة الفاتورة والإيصال الإلكتروني', '') + '<div class="al info">ℹ️ هذه النسخة تعمل من المتصفح، وتُحفظ بياناتها على هذا الجهاز فقط ولا تُرسل إلى أي خادم. ويتطلب الربط المباشر مع المنظومة النسخة المثبتة على جهاز المكتب، لأن بيانات الربط (Client ID / Client Secret) يجب أن تُحفظ محليًا على الجهاز ولا تمر عبر المتصفح. تُطلب النسخة المثبتة من المطوّر، والربط اختياري؛ ويعمل البرنامج كاملًا باستيراد ملفات البوابة.</div>' + devBlock();
  if (STATIC) return head('الربط المباشر مع منظومة الفاتورة والإيصال الإلكتروني', '') + '<div class="al info">ℹ️ هذه نسخة عرض ببيانات توضيحية. يتاح الربط المباشر في النسخة المثبتة لدى الشركة فقط، وهو اختياري؛ ويعمل البرنامج كاملًا باستيراد ملفات البوابة.</div>' + devBlock();
  return head('الربط المباشر مع منظومة الفاتورة والإيصال الإلكتروني', 'يسحب البرنامج الفواتير والإشعارات (الصادرة والواردة) والإيصالات مباشرةً من المنظومة عبر واجهات الربط الرسمية لمصلحة الضرائب، دون تنزيل ملفات ودون أي إضافة للمتصفح.') +
  `<div class="grid g2">
    <div class="card"><h3>🔐 بيانات الربط — ${esc(c.name)}</h3><div id="etaBox" class="muted">جارٍ التحميل…</div></div>
    <div class="card"><h3>📘 طريقة الحصول على بيانات الربط من البوابة</h3><ol style="line-height:1.9;margin:0;padding-right:20px">
      <li>ادخل بوابة الفاتورة الإلكترونية بحساب <b>مدير النظام</b> لدى الشركة.</li>
      <li>افتح <b>ملف الممول (Taxpayer Profile)</b>، ثم قسم <b>الممثلين / المفوضين (Representatives)</b>.</li>
      <li>اضغط <b>تسجيل نظام ERP (Register ERP)</b> واكتب اسم النظام: <b>DEEB TAX</b>، واترك باقي الحقول فارغة.</li>
      <li>تظهر بيانات الربط: <b>Client ID</b> و<b>Client Secret 1</b> و<b>Client Secret 2</b>. انسخ Client ID وأحد المفتاحين السريين فورًا، لأنهما لا يظهران مرة أخرى.</li>
      <li>اكتبهما هنا في خانة «بيانات الربط» واضغط «حفظ»، ثم «اختبار الاتصال».</li></ol>
      <div class="al info" style="margin-top:10px">🔒 تُحفظ بيانات الربط على هذا الجهاز فقط داخل مجلد البيانات، ولا تظهر مرة أخرى في الشاشة، ولا تُرسل لأي جهة غير منظومة مصلحة الضرائب.</div>
      <div class="al amber" style="margin-top:6px">⚠️ إذا كانت الشركة قد سجّلت نظامًا آخر من قبل، فالأفضل تسجيل DEEB TAX كنظام مستقل. وإذا ضاع المفتاح السري يُعاد توليده من «إعادة توليد المفاتيح (Regenerate Secrets)».</div></div>
  </div>
  <div class="card" style="margin-top:14px"><h3>🔄 المزامنة</h3>
    <div class="bar"><label>من تاريخ <input type="date" id="etaFrom" value="${E.toISO(E.todaySerial() - 45)}" title="بداية فترة السحب (تاريخ إصدار المستند)"></label><label>إلى تاريخ <input type="date" id="etaTo" value="${E.toISO(E.todaySerial())}" title="نهاية فترة السحب"></label>${c.hasReceipts ? '<label><input type="checkbox" id="etaRec" checked> الإيصالات الإلكترونية</label>' : ''}<label title="لاختبار المطابقة: يقرأ تفاصيل كل مستند في الفترة ويقارنها بالموجود في البرنامج"><input type="checkbox" id="etaFull"> قراءة كاملة للمطابقة</label><button class="btn pri" onclick="etaSync()" title="سحب المستندات من المنظومة الآن">🔄 مزامنة الآن</button><span class="muted">تُقرأ تفاصيل المستندات الجديدة أو التي تغيرت حالتها فقط، والباقي يُتجاهل.</span></div>
    <div id="etaProg"></div></div>` + devBlock();
}
async function etaLoad() {
  try { ETAI = await etaCall('info'); } catch (e) { $('#etaBox').innerHTML = `<div class="al red">${esc(e.message)}</div>`; return; }
  const i = ETAI;
  $('#etaBox').innerHTML = (i.configured ? `<div class="al ok">✓ بيانات الربط محفوظة — Client ID ينتهي بـ <b class="num">${esc(i.clientIdTail)}</b> — البيئة: ${i.env === 'preprod' ? 'التجريبية' : i.env === 'mock' ? 'محاكاة' : 'الإنتاج'}${i.lastSync ? ' — آخر مزامنة: ' + new Date(i.lastSync).toLocaleString('en-GB') : ''}</div>` +
    (i.lastResult ? `<div class="muted" style="margin:6px 0">آخر نتيجة (${esc(i.lastResult.from)} → ${esc(i.lastResult.to)}): فواتير جديدة ${i.lastResult.added} — محدَّثة ${i.lastResult.updated} — إيصالات جديدة ${i.lastResult.recAdded}${i.lastResult.errors ? ' — أخطاء ' + i.lastResult.errors : ''}</div>` : '') : '<div class="al amber">لم تُضبط بيانات الربط لهذه الشركة بعد.</div>') +
    `<div class="form" style="margin-top:10px">
      <label>البيئة<select id="etaEnv"><option value="prod" ${i.env !== 'preprod' ? 'selected' : ''}>الإنتاج (المنظومة الفعلية)</option><option value="preprod" ${i.env === 'preprod' ? 'selected' : ''}>التجريبية (Pre-production)</option></select></label>
      <label>مزامنة تلقائية كل 6 ساعات<select id="etaAuto"><option value="0" ${!i.auto ? 'selected' : ''}>لا</option><option value="1" ${i.auto ? 'selected' : ''}>نعم (آخر 35 يومًا)</option></select></label>
      <label>Client ID<input id="etaId" class="num" autocomplete="off" placeholder="${i.configured ? 'محفوظ — اتركه فارغًا للإبقاء عليه' : 'انسخه من البوابة'}"></label>
      <label>Client Secret<input id="etaSec" class="num" type="password" autocomplete="new-password" placeholder="${i.configured ? 'محفوظ — اتركه فارغًا للإبقاء عليه' : 'المفتاح السري 1 أو 2'}"></label></div>
    <div class="bar" style="margin-top:10px"><button class="btn pri" onclick="etaSave()" title="حفظ بيانات الربط على هذا الجهاز">💾 حفظ</button>${i.configured ? `<button class="btn" onclick="etaTest()" title="التأكد من قبول المنظومة لبيانات الربط">🔌 اختبار الاتصال</button><button class="btn red" onclick="etaDel()" title="حذف بيانات الربط من هذا الجهاز">حذف بيانات الربط</button>` : ''}</div>`;
  etaPoll(true);
}
async function etaSave() {
  const b = { env: $('#etaEnv').value, auto: $('#etaAuto').value === '1', clientId: $('#etaId').value.trim(), clientSecret: $('#etaSec').value.trim() };
  if (!ETAI.configured && (!b.clientId || !b.clientSecret)) return toast('اكتب Client ID وClient Secret.', 1);
  try { await etaCall('creds', b); toast('تم حفظ بيانات الربط.'); etaLoad(); } catch (e) { toast(e.message, 1); }
}
async function etaTest() { toast('جارٍ الاتصال بالمنظومة…'); try { await etaCall('test', {}); toast('✓ تم الاتصال بالمنظومة بنجاح.'); } catch (e) { toast(e.message, 1); } }
function etaDel() { confirmBox('حذف بيانات الربط لهذه الشركة من هذا الجهاز؟ لن تتأثر المستندات المسحوبة.', async () => { await etaCall('delete', {}); etaLoad(); }); }
async function etaSync() {
  if (!ETAI || !ETAI.configured) return toast('احفظ بيانات الربط أولًا.', 1);
  const r = $('#etaRec');
  try { await etaCall('sync', { from: $('#etaFrom').value, to: $('#etaTo').value, receipts: r ? r.checked : false, full: $('#etaFull').checked }); toast('بدأت المزامنة.'); etaPoll(); } catch (e) { toast(e.message, 1); }
}
async function etaPoll(once) {
  clearTimeout(ETAPOLL); const box = $('#etaProg'); if (!box || PAGE !== 'eta') return;
  let j; try { j = await etaCall('status'); } catch (e) { return; }
  if (!j) { box.innerHTML = ''; return; }
  const pctv = j.total ? Math.round(j.done / j.total * 100) : (j.running ? 5 : 100);
  box.innerHTML = `<div style="margin:8px 0;font-weight:700">${esc(j.phase)} ${j.total ? '(' + j.done + ' / ' + j.total + ')' : ''}</div><div style="height:12px;background:#eee;border-radius:8px;overflow:hidden"><div style="height:100%;width:${pctv}%;background:linear-gradient(90deg,#c9a24e,#1e9e5a)"></div></div>
    <div class="grid g3" style="margin-top:10px"><div class="kpi g"><div class="l">فواتير جديدة / محدَّثة / بدون تغيير</div><div class="v num">${j.added} / ${j.updated} / ${j.same}</div></div><div class="kpi b"><div class="l">إيصالات جديدة / محدَّثة / بدون تغيير</div><div class="v num">${j.recAdded} / ${j.recUpdated} / ${j.recSame}</div></div><div class="kpi ${j.errors.length ? 'r' : ''}"><div class="l">أخطاء</div><div class="v num">${j.errors.length}</div></div></div>
    ${j.errors.length ? `<div class="al red" style="margin-top:8px;display:block;white-space:pre-wrap;font-size:12px">${j.errors.map(esc).join('\n')}</div>` : ''}
    <details style="margin-top:8px"><summary class="muted">سجل المزامنة</summary><pre style="font-size:12px;direction:rtl;white-space:pre-wrap">${j.log.map(esc).join('\n')}</pre></details>`;
  if (j.running) ETAPOLL = setTimeout(() => etaPoll(), 1500);
  else if (!once) { await loadState(); recalc(); toast('اكتملت المزامنة وتحدّثت كل التقارير.'); etaLoad(); }
}

/* ===================== الرسم والاختصارات ===================== */
const RENDER = { eta: pgEta, dash: pgDash, import: pgImport, vat: pgVat, wht: pgWht, ty: pgTy, purch: pgPurch, sales: pgSales, recs: pgRecs, sup: pgSup, prj: pgPrj, pay: pgPay, cos: pgCos, help: pgHelp };
function render() {
  buildNav();
  if (window.Dash3D) Dash3D.disposeAll();
  const fn = RENDER[PAGE] || pgDash;
  try { $('#main').innerHTML = (!co() && !['cos', 'help'].includes(PAGE)) ? pgEmpty() : fn(); } catch (e) { console.error(e); $('#main').innerHTML = `<div class="al red">حدث خطأ أثناء عرض الشاشة: ${esc(e.message)}</div>`; }
  if (PAGE === 'import') bindImport();
  if (PAGE === 'dash' && co()) { if (document.fonts && document.fonts.ready) document.fonts.ready.then(mount3D); else mount3D(); }
  if (PAGE === 'eta' && !STATIC) etaLoad();
  if (STATIC && !$('#demoBar')) { const b = document.createElement('div'); b.id = 'demoBar'; b.style.cssText = 'position:fixed;top:66px;left:50%;transform:translateX(-50%);background:#fff4d6;color:#7a5410;border:1px solid #e3c47a;border-radius:20px;padding:4px 16px;font-weight:700;font-size:12px;z-index:60'; b.textContent = LOCAL ? ('نسخة اختبار خاصة' + (ED.owner ? ' — ' + ED.owner : '') + ' — البيانات محفوظة على هذا الجهاز فقط') : 'نسخة عرض ببيانات توضيحية — التعديلات لا تُحفظ'; const g = document.querySelector('header .grow'); if (g && innerWidth > 900) { b.style.cssText = 'background:#fff4d6;color:#7a5410;border:1px solid #e3c47a;border-radius:14px;padding:3px 12px;font-weight:700;font-size:12px;text-align:center;line-height:1.5;margin:0 10px;max-width:100%'; g.style.cssText = 'flex:1;display:flex;justify-content:center;min-width:0'; g.appendChild(b); } else document.body.prepend(b); }
  document.title = 'DEEB TAX – ' + ((PAGES.find(p => p.id === PAGE) || {}).t || '') + (co() ? ' – ' + co().name : '');
}
document.addEventListener('keydown', e => {
  const map = { F3: 'dash', F4: 'import', F6: 'vat', F7: 'purch' };
  if (map[e.key]) { e.preventDefault(); go(map[e.key]); }
  else if (e.key === 'F2') { e.preventDefault(); $('#aiQ').focus(); }
  else if (e.key === 'F9') { e.preventDefault(); window.print(); }
  else if (e.key === 'F1') { e.preventDefault(); go('help'); }
  else if (e.key === 'Escape') { const m = $$('.modal-bg').pop(); if (m) m.remove(); $('#ai-panel').hidden = true; }
});
$('#coSel').addEventListener('change', e => selCo(e.target.value));
(async function init() {
  try { await loadState(); } catch (e) { $('#main').innerHTML = '<div class="al red">تعذر الاتصال بالسيرفر. شغّل الملف START_SERVER.bat ثم أعد تحميل الصفحة.</div>'; return; }
  if (!DB.companies.find(c => c.id === CUR)) CUR = (DB.companies[0] || {}).id || '';
  PAGE = location.hash.slice(1) || 'dash';
  recalc(); render(); mountAI(); startStream();
})();
