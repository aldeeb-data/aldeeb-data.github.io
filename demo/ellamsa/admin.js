/* ELLAMSA ERP SYSTEM – لوحة الإدارة (مستحضرات التجميل: تصنيع – جملة – توزيع بالمناديب)
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
let USER = null, PAGE = 'dash', SIM = null, PSTATE = { br: '' }, FEED = [];
const ALL = 'gm manager accountant treasurer store supervisor';
const PAGES = [
  ['sep', 'التحليل والمتابعة'],
  ['dash', '📊', 'الداشبورد التحليلي', 'gm manager accountant supervisor'],
  ['shifts', '🧾', 'الورديات والدرج (مباشر)', 'gm manager accountant treasurer supervisor'],
  ['sales', '🛒', 'فواتير البيع والمرتجعات', 'gm manager accountant treasurer supervisor'],
  ['staff', '👨‍💼', 'أداء الكاشيرية', 'gm manager accountant supervisor'],
  ['sep', 'الجملة والتوزيع'],
  ['wholesale', '🚚', 'الجملة والمناديب (مباشر)', 'gm manager accountant supervisor'],
  ['returns', '↩️', 'مخزن المرتجعات', 'gm manager accountant store supervisor'],
  ['sep', 'الأصناف والأسعار'],
  ['items', '🧴', 'المنتجات والعبوات والأنواع', 'gm manager accountant store'],
  ['prices', '🏷️', 'الأسعار وشرائح الجملة', 'gm manager accountant'],
  ['promos', '🎁', 'العروض والكوبونات', 'gm manager supervisor'],
  ['sep', 'المخزون والمشتريات'],
  ['stock', '🏬', 'المخزون بالعبوة والنوع', 'gm manager accountant store'],
  ['transfers', '🔁', 'التحويلات بين المخازن', 'gm manager store'],
  ['counts', '📋', 'الجرد والهالك والتالف', 'gm manager accountant store'],
  ['purchases', '🚚', 'المشتريات والموردون', 'gm manager accountant store'],
  ['sep', 'العملاء والحسابات'],
  ['customers', '⭐', 'العملاء: الولاء والجملة والمديونيات', 'gm manager accountant supervisor'],
  ['treasury', '🏦', 'الخزائن والبنوك والمصروفات', 'gm manager accountant treasurer'],
  ['profits', '📈', 'الأرباح ومركز التقارير', 'gm manager accountant'],
  ['sep', 'النظام'],
  ['users', '🔐', 'المستخدمون والصلاحيات', 'gm'],
  ['packages', '💎', 'باقات النظام والأسعار', 'gm'],
  ['settings', '⚙️', 'الإعدادات', 'gm']];
const pageDef = p => PAGES.find(x => x[0] === p);
const can = p => USER && (pageDef(p) || [, , , ''])[3].split(' ').includes(USER.role);
const BRS = () => USER && USER.br ? [USER.br] : PSTATE.br ? [PSTATE.br] : DB.branches.map(b => b.id);
const inBr = br => BRS().includes(br);
const brLabel = () => USER && USER.br ? nameOf('branches', USER.br) : PSTATE.br ? nameOf('branches', PSTATE.br) : 'كل الفروع';
const BCOL = { B1: '#6d2a5a', B2: '#c9935a', BW: '#2a7fc1', B3: '#a23fb8' };

/* ===== مكونات الواجهة ===== */
const TB = {};
function dtable(id, title, cols, rows, o) {
  o = o || {}; TB[id] = { title: title + ' – ' + brLabel(), cols: cols.filter(c => c.k), rows, foot: o.foot };
  const lim = o.limit || 300; const shown = rows.slice(0, lim);
  const td = (c, r) => c.f ? c.f(r) : c.m ? money(r[c.k]) : c.n ? num(r[c.k]) : esc(r[c.k]);
  return `<div class="card"><div class="tbar"><b>${esc(title)}</b>${o.btns || ''}<input placeholder="بحث سريع..." oninput="filterT('${id}',this.value)"><button class="sec sm" onclick="xT('${id}')">⬇ إكسيل</button><button class="sec sm" onclick="pT('${id}')">🖨 PDF</button></div>
  <div class="tw" style="${o.h ? 'max-height:' + o.h : ''}"><table class="t" id="t_${id}"><thead><tr>${cols.map(c => `<th>${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${shown.map(r => `<tr>${cols.map(c => `<td>${td(c, r)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="muted" style="text-align:center;padding:16px">لا توجد بيانات</td></tr>`}</tbody>
  ${o.foot ? `<tfoot><tr>${cols.map(c => `<td>${o.foot[c.k] == null ? '' : c.m ? money(o.foot[c.k]) : esc(o.foot[c.k])}</td>`).join('')}</tr></tfoot>` : ''}</table></div>${rows.length > lim ? `<div class="muted">يتم عرض أول ${lim} سجل من ${num(rows.length)} – التصدير إلى إكسيل وPDF يشمل جميع السجلات.</div>` : ''}</div>`;
}
function filterT(id, q) { q = q.trim(); $$('#t_' + id + ' tbody tr').forEach(tr => tr.style.display = !q || tr.textContent.includes(q) ? '' : 'none'); }
function xT(id) { const t = TB[id]; exportXLS(t.title, t.cols, t.rows, t.foot); }
function pT(id) { const t = TB[id]; openPrint(t.title, tableHTML(t.cols, t.rows, t.foot)); }
function sumBy(rows, keys) { const f = {}; keys.forEach(k => f[k] = r2(rows.reduce((a, r) => a + (+r[k] || 0), 0))); return f; }
function modal(title, html, wide) { $('#mbox').className = 'box' + (wide ? ' wide' : ''); $('#mbox').innerHTML = `<h2><span>${esc(title)}</span><button class="sec sm" onclick="closeM()">✕</button></h2>${html}`; $('#modal').classList.add('show'); }
function closeM() { $('#modal').classList.remove('show'); $('#mbox').innerHTML = ''; }
const opts = (list, sel, blank) => (blank ? `<option value="">${blank}</option>` : '') + list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(l)}</option>`).join('');
const LS = (col, f) => DB[col].filter(f || (() => true)).map(d => [d.id, d.name]);
function formHTML(fields, d) {
  d = d || {};
  return `<div class="frm">${fields.map(f => { const v = d[f.k] != null ? d[f.k] : (f.def != null ? f.def : ''); const id = 'f_' + f.k;
    const inp = f.type === 'select' ? `<select id="${id}">${opts(typeof f.opts === 'function' ? f.opts() : f.opts, v, f.blank)}</select>` : f.type === 'textarea' ? `<textarea id="${id}" rows="2">${esc(v)}</textarea>` : `<input id="${id}" type="${f.type || 'text'}" value="${esc(v)}" ${f.type === 'number' ? 'step="any"' : ''}>`;
    return `<div style="${f.wide ? 'grid-column:1/-1' : ''}"><label>${esc(f.t)}${f.req ? ' *' : ''}</label>${inp}</div>`; }).join('')}</div>`;
}
const POSK = /^(amount|qty|price|val|cost)$/;
function readForm(fields) { const o = {}; for (const f of fields) { const el = $('#f_' + f.k); let v = el ? el.value : ''; if (typeof v === 'string') v = v.trim(); if (f.req && v === '') throw new Error('يرجى إدخال: ' + (f.t || f.k)); if (f.type === 'number') { v = v === '' ? 0 : +v; if (isNaN(v)) throw new Error('قيمة غير صحيحة في: ' + (f.t || f.k)); if (f.req && POSK.test(f.k) && !(v > 0)) throw new Error((f.t || f.k) + ' يجب أن يكون أكبر من صفر.'); } o[f.k] = v; } return o; }
function crudModal(col, title, fields, doc, after, pre) {
  window._crud = () => { try { const o = readForm(fields); if (pre) pre(o); const d = Object.assign({ id: uid(col.slice(0, 2).toUpperCase()) }, doc || {}, o); put(col, d); closeM(); toast('تم الحفظ بنجاح.'); after && after(d); } catch (e) { toast(e.message, 1); } };
  modal(title, formHTML(fields, doc) + `<div class="mbtns"><button class="ok" onclick="_crud()">حفظ</button><button class="sec" onclick="closeM()">إلغاء</button></div>`);
}
function bars(data, o) { o = o || {}; const mx = Math.max(1, ...data.map(d => d.v)); return `<div class="bars">${data.map(d => `<div class="row"><div class="lbl" title="${esc(d.l)}">${esc(d.l)}</div><div class="bar"><span style="width:${Math.max(1, 100 * d.v / mx)}%;${d.c ? 'background:' + d.c : ''}"></span></div><div class="v">${o.pct ? num(d.v) + '%' : o.raw ? num(d.v) : kfmt(d.v)}</div></div>`).join('') || '<div class="muted">لا توجد بيانات</div>'}</div>`; }
function lineChart(labels, series, h) {
  h = h || 220; const W = 720, H = h, pl = 56, pb = 26, pt = 10; const all = series.flatMap(s => s.v); const mx = Math.max(1, ...all) * 1.1;
  const x = i => pl + i * (W - pl - 10) / Math.max(1, labels.length - 1), y = v => pt + (H - pt - pb) * (1 - v / mx);
  let g = ''; for (let i = 0; i <= 4; i++) { const v = mx * i / 4; g += `<line x1="${pl}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#e2ecee"/><text x="${pl - 6}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="#789">${kfmt(v)}</text>`; }
  labels.forEach((l, i) => { if (labels.length < 17 || i % 2 === 0) g += `<text x="${x(i)}" y="${H - 8}" font-size="10" text-anchor="middle" fill="#789">${esc(l)}</text>`; });
  const paths = series.map(s => `<path d="M${s.v.map((v, i) => x(i) + ' ' + y(v)).join(' L')}" fill="none" stroke="${s.c}" stroke-width="${s.dash ? 1.6 : 2.4}" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>${s.area ? `<path d="M${x(0)} ${y(0)} L${s.v.map((v, i) => x(i) + ' ' + y(v)).join(' L')} L${x(s.v.length - 1)} ${y(0)}Z" fill="${s.c}" opacity=".10"/>` : ''}${s.dash ? '' : s.v.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2.5" fill="${s.c}"><title>${esc(s.n)} – ${esc(labels[i])}: ${money(v)}</title></circle>`).join('')}`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="direction:ltr">${g}${paths}</svg><div style="display:flex;gap:14px;font-size:12px;flex-wrap:wrap">${series.map(s => `<span><b style="color:${s.c}">${s.dash ? '┅' : '■'}</b> ${esc(s.n)}</span>`).join('')}</div>`;
}
function colChart(data, h) {
  h = h || 200; const W = 720, H = h, pb = 34, pt = 14; const mx = Math.max(1, ...data.map(d => d.v)) * 1.12; const bw = (W - 20) / data.length;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="direction:ltr">${data.map((d, i) => { const bh = (H - pb - pt) * d.v / mx; const xx = 10 + i * bw; return `<rect x="${xx + bw * .15}" y="${H - pb - bh}" width="${bw * .7}" height="${bh}" rx="4" fill="${d.c || '#6d2a5a'}"><title>${esc(d.l)}: ${money(d.v)}</title></rect><text x="${xx + bw / 2}" y="${H - pb - bh - 4}" font-size="10" text-anchor="middle" fill="#333">${kfmt(d.v)}</text><text x="${xx + bw / 2}" y="${H - 14}" font-size="10.5" text-anchor="middle" fill="#567">${esc(d.l)}</text>`; }).join('')}</svg>`;
}
function donut(parts, center) {
  parts = parts.filter(p => p.v > 0); const tot = parts.reduce((a, p) => a + p.v, 0) || 1; let a0 = -Math.PI / 2; const R = 70, r = 44, cx = 90, cy = 90;
  const seg = parts.map(p => { const a1 = a0 + 2 * Math.PI * p.v / tot; const lg = a1 - a0 > Math.PI ? 1 : 0; const P = (a, rr) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; const [x0, y0] = P(a0, R), [x1, y1] = P(a1 - 0.0001, R), [x2, y2] = P(a1 - 0.0001, r), [x3, y3] = P(a0, r); const d = `M${x0} ${y0} A${R} ${R} 0 ${lg} 1 ${x1} ${y1} L${x2} ${y2} A${r} ${r} 0 ${lg} 0 ${x3} ${y3}Z`; a0 = a1; return `<path d="${d}" fill="${p.c}"><title>${esc(p.l)}: ${money(p.v)}</title></path>`; }).join('');
  return `<div style="display:flex;align-items:center;gap:12px"><svg viewBox="0 0 180 180" width="130" style="flex-shrink:0">${seg}<text x="90" y="88" text-anchor="middle" font-size="13" font-weight="bold">${esc(center || '')}</text><text x="90" y="106" text-anchor="middle" font-size="10" fill="#789">${CUR}</text></svg><div style="font-size:12px;line-height:1.8;white-space:nowrap">${parts.map(p => `<div><b style="color:${p.c}">■</b> ${esc(p.l)}: <b>${kfmt(p.v)}</b> – ${Math.round(100 * p.v / tot)}%</div>`).join('')}</div></div>`;
}
const PAL = ['#6d2a5a', '#c9935a', '#2a7fc1', '#a23fb8', '#d64545', '#c9a227', '#16a3a3', '#7a5c3e', '#5e6ad2', '#8bc34a'];
const kpi = (t, v, sub, cls) => `<div class="kpi ${cls || ''}"><small>${esc(t)}</small><b>${v}</b><i>${sub || ''}</i></div>`;
const chg = (a, b) => { if (!b) return ''; const p = Math.round(100 * (a - b) / b); return `<span class="${p >= 0 ? 'up' : 'dn'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p)}%</span>`; };
const salesIn = (f) => DB.sales.filter(s => inBr(s.br) && (!f || f(s)));

/* ===== الدخول والتنقل ===== */
function renderLogin() {
  const order = ['gm', 'accountant', 'manager', 'treasurer', 'store', 'supervisor'];
  const list = DB.users.filter(u => u.role !== 'cashier' && u.role !== 'rep' && (!u.br || u.br === 'B1' || u.role === 'manager' || (u.br === 'BW' && u.role === 'supervisor'))).sort((a, b) => (a.br ? 1 : 0) - (b.br ? 1 : 0) || order.indexOf(a.role) - order.indexOf(b.role));
  $('#users').innerHTML = list.map(u => `<button onclick="login('${u.id}')"><b>${esc(u.name)}</b><small>${esc(u.title || ROLES[u.role])} – ${u.br ? esc(nameOf('branches', u.br)) : 'الإدارة العامة (كل الفروع)'}</small></button>`).join('');
}
function login(id) { DEEB.gate(id, () => login0(id)); }
function login0(id) {
  USER = byId('users', id); if (!USER) return; sessionStorage.setItem('lm_user', id);
  $('#login').hidden = true; $('#app').hidden = false;
  $('#whoami').textContent = USER.name + ' – ' + (USER.title || ROLES[USER.role]);
  const bs = $('#brSel'); if (USER.br) { bs.innerHTML = opts([[USER.br, nameOf('branches', USER.br)]]); bs.disabled = true; } else { bs.disabled = false; bs.innerHTML = opts([['', 'كل الفروع']].concat(DB.branches.map(b => [b.id, b.name])), PSTATE.br); }
  const first = PAGES.find(p => p[0] !== 'sep' && can(p[0]));
  go(can(PAGE) ? PAGE : first[0]);
}
function logout() { sessionStorage.removeItem('lm_user'); USER = null; $('#app').hidden = true; $('#login').hidden = false; }
function renderNav() {
  let html = '', pend = null;
  PAGES.forEach(p => { if (p[0] === 'sep') { pend = p[1]; return; } if (!can(p[0])) return; if (pend) { html += `<div class="sep">${esc(pend)}</div>`; pend = null; } html += `<a class="${PAGE === p[0] ? 'on' : ''}" onclick="go('${p[0]}')"><b>${p[1]}</b><span>${esc(p[2])}</span></a>`; });
  html += `<a onclick="window.open('pos.html','_blank')"><b>🖥️</b><span>فتح شاشة الكاشير</span></a><a onclick="window.open('rep.html','_blank')"><b>📱</b><span>فتح تطبيق المندوب</span></a>`;
  $('#nav').innerHTML = html;
}
function go(p) { if (!can(p)) return; PAGE = p; renderNav(); $('#page').scrollTop = 0; render(); }
let _rt = null, _rl = 0;
function render() {
  if (!USER) return; _rl = Date.now();
  const def = pageDef(PAGE); $('#ptitle').textContent = def[2];
  try { $('#page').innerHTML = (R[PAGE] || (() => ''))(); } catch (e) { console.error(e); $('#page').innerHTML = '<div class="card">حدث خطأ في عرض الصفحة: ' + esc(e.message) + '</div>'; }
  netPill();
}
function netPill() { const n = $('#net'); if (MODE === 'local') { n.className = 'pill loc'; n.textContent = 'وضع العرض المحلي'; } else if (ONLINE) { n.className = 'pill'; n.textContent = 'متصل بالسيرفر – مزامنة لحظية'; } else { n.className = 'pill off'; n.textContent = 'غير متصل – يعمل أوفلاين'; } }
const R = {};

/* ===== الداشبورد التحليلي ===== */
R.dash = () => {
  const td = TODAY(), yd = addD(td, -1), m0 = addD(td, -29);
  const today = salesIn(s => s.date === td), yest = salesIn(s => s.date === yd);
  const nowH = new Date().getHours(); const ydSame = yest.filter(s => new Date(s.ts).getHours() <= nowH);
  const T = totals(today), Y = totals(ydSame), M = totals(salesIn(s => s.date >= m0));
  const open = DB.shifts.filter(s => s.status === 'open' && inBr(s.br));
  const drawer = r2(open.reduce((a, s) => a + shiftSummary(s).expected, 0));
  
  // المبيعات بالساعة لكل فرع
  const hrs = []; for (let h = 8; h <= 23; h++) hrs.push(h);
  const ser = BRS().map(b => ({ n: nameOf('branches', b), c: BCOL[b], v: hrs.map(h => r2(today.filter(s => s.br === b && new Date(s.ts).getHours() === h).reduce((a, s) => a + (s.kind === 'R' ? -s.total : s.total), 0))) }));
  ser.push({ n: 'إجمالي أمس (نفس الساعة)', c: '#999', dash: 1, v: hrs.map(h => r2(yest.filter(s => new Date(s.ts).getHours() === h).reduce((a, s) => a + (s.kind === 'R' ? -s.total : s.total), 0) / (BRS().length > 1 ? BRS().length : 1))) });
  // مقارنة الفروع
  const brRows = DB.branches.filter(b => inBr(b.id)).map(b => { const t = totals(today.filter(s => s.br === b.id)); const m = totals(DB.sales.filter(s => s.br === b.id && s.date >= m0)); return { b, t, m, open: open.filter(s => s.br === b.id).length }; });
  // 30 يوم
  const days = []; for (let i = 29; i >= 0; i--) days.push(addD(td, -i));
  const byDay = {}; salesIn(s => s.date >= m0).forEach(s => byDay[s.date] = (byDay[s.date] || 0) + (s.kind === 'R' ? -s.total : s.total));
  const month = salesIn(s => s.date >= m0);
  const items = aggSales(month, (s, l) => l[0]); const depts = aggSales(month, (s, l) => (byId('items', l[0]) || {}).dept);
  const soldSet = new Set(items.filter(x => x.qty > 0).map(x => x.key));
  const stag = DB.items.filter(it => !soldSet.has(it.id) && BRS().some(b => branchStock(b, it.id) > 0));
  const slow = items.filter(x => x.qty > 0).sort((a, b) => a.sales - b.sales).slice(0, 6);
  const shortage = []; BRS().forEach(b => reorderList(b).forEach(r => shortage.push({ b, ...r })));
  const nearExp = []; const retQ = DB.branches.filter(b => inBr(b.id)).reduce((a, b) => a + DB.items.reduce((x, i) => x + Math.max(0, retStock(b.id, i.id)), 0), 0);
  const wsToday = today.filter(s => s.tier); const wsT = totals(wsToday); const rtT = totals(today.filter(s => !s.tier));
  const pays = {}; PAYK.forEach(k => pays[k] = 0); today.forEach(s => PAYK.forEach(k => pays[k] += (s.kind === 'R' ? -1 : 1) * (s.pays[k] || 0)));
  const cas = cashierStats(m0).slice(0, 8);
  return `<div class="tbar" style="margin-bottom:6px"><span class="muted">آخر تحديث ${new Date().toLocaleTimeString('ar-EG')} – ${dateAr(td)}</span><b></b>${window.DEEB_DEMO ? `<button class="${SIM ? 'bad' : 'acc'} sm" onclick="toggleSim();render()">${SIM ? '⏹ إيقاف المحاكاة اللحظية' : '▶ تشغيل المحاكاة اللحظية للكاشيرية'}</button>` : ''}<button class="sm sec" onclick="reportsCenter()">📚 مركز التقارير</button></div>
  <div class="kpis">
   ${kpi('صافي مبيعات اليوم', money(T.net), chg(T.net, Y.net) + ' مقارنة بنفس الوقت أمس', 'g')}
   ${kpi('عدد فواتير اليوم', num(T.n), chg(T.n, Y.n) + ' – مرتجعات ' + T.nR)}
   ${kpi('متوسط قيمة السلة', money(T.avg), 'أمس ' + money(Y.avg), 'o')}
   ${kpi('هامش الربح الإجمالي اليوم', T.margin + '%', 'ربح ' + money(T.profit), 'y')}
   ${kpi('ورديات مفتوحة الآن', open.length, 'نقدية متوقعة بالأدراج ' + money(drawer), 'b')}
   ${kpi('مبيعات آخر 30 يومًا', kfmt(M.net), num(M.n) + ' فاتورة – هامش ' + M.margin + '%', 'g')}
   ${kpi('مبيعات الجملة والمناديب اليوم', money(wsT.net), num(wsT.n) + ' فاتورة – القطاعي ' + money(rtT.net), 'o')}
   ${kpi('تنبيهات المخزون', shortage.length + ' نواقص', num(retQ) + ' عبوة بمخزن المرتجعات – ' + stag.length + ' صنف راكد', 'r')}</div>
  <div class="grid g32"><div class="card"><h3>📈 المبيعات اللحظية بالساعة لكل فرع – اليوم<span class="sp"></span><span class="muted">تحديث تلقائي</span></h3>${lineChart(hrs.map(h => h + ':00'), ser, 240)}</div>
   <div class="card"><h3>🟢 آخر الفواتير (لحظيًا)</h3><div class="feed" id="feed">${feedHTML()}</div></div></div>
  <div class="grid g2"><div class="card"><h3>🏪 مقارنة الفروع – اليوم</h3>${colChart(brRows.map(r => ({ l: r.b.name.replace('فرع ', ''), v: r.t.net, c: BCOL[r.b.id] })), 190)}
   <table class="t"><tr><th>الفرع</th><th>مبيعات اليوم</th><th>الفواتير</th><th>متوسط السلة</th><th>مبيعات 30 يومًا</th><th>الهامش</th><th>ورديات مفتوحة</th></tr>${brRows.map(r => `<tr><td><b style="color:${BCOL[r.b.id]}">■</b> ${esc(r.b.name)}</td><td><b>${money(r.t.net)}</b></td><td>${r.t.n}</td><td>${money(r.t.avg)}</td><td>${kfmt(r.m.net)}</td><td>${r.m.margin}%</td><td>${r.open}</td></tr>`).join('')}</table></div>
   <div class="card"><h3>📅 اتجاه المبيعات – آخر 30 يومًا</h3>${lineChart(days.map(d => d.slice(8) + '/' + d.slice(5, 7)), [{ n: 'صافي المبيعات اليومية', c: '#6d2a5a', area: 1, v: days.map(d => r2(byDay[d] || 0)) }], 230)}</div></div>
  <div class="grid g3"><div class="card"><h3>🏆 الأصناف الأعلى مبيعًا (30 يومًا)</h3>${bars(items.slice(0, 10).map(x => ({ l: nameOf('items', x.key), v: x.sales })))}</div>
   <div class="card"><h3>🧺 مبيعات الأقسام</h3>${donut(depts.map((d, i) => ({ l: nameOf('depts', d.key), v: d.sales, c: PAL[i % 10] })), kfmt(M.net))}</div>
   <div class="card"><h3>💳 طرق الدفع اليوم</h3>${donut(PAYK.map((k, i) => ({ l: PAYM[k], v: r2(pays[k]), c: PAL[i] })), kfmt(T.net))}<h3 style="margin-top:12px">📊 هامش الربح حسب القسم</h3>${bars(depts.map(d => ({ l: nameOf('depts', d.key), v: d.margin })).sort((a, b) => b.v - a.v), { pct: 1 })}</div></div>
  <div class="grid g3"><div class="card"><h3>⚠️ أصناف نقصت عن حد الطلب <span class="sp"></span><button class="sm" onclick="go('purchases');PSTATE.ptab='suggest';render()">اقتراح أوامر الشراء</button></h3><div class="tw" style="max-height:260px"><table class="t"><tr><th>الصنف</th><th>الفرع</th><th>الرصيد</th><th>حد الطلب</th></tr>${shortage.slice(0, 40).map(r => `<tr><td>${esc(r.it.name)}</td><td>${esc(nameOf('branches', r.b).replace('فرع ', ''))}</td><td><b class="dn">${qtyTxt(r.it, r.q)}</b></td><td>${num(r.it.min)}</td></tr>`).join('') || '<tr><td colspan=4 class="muted">لا توجد نواقص</td></tr>'}</table></div></div>
   <div class="card"><h3>🚚 المناديب اليوم<span class="sp"></span><button class="sm sec" onclick="go('wholesale')">التفاصيل والخريطة</button></h3>${repCards()}</div>
   <div class="card"><h3>🐢 الأصناف الراكدة وبطيئة الحركة</h3><table class="t"><tr><th>الصنف</th><th>الحالة</th><th>الرصيد بالفروع</th></tr>${stag.map(it => `<tr><td>${esc(it.name)}</td><td><span class="badge r">بدون مبيعات 30 يومًا</span></td><td>${qtyTxt(it, BRS().reduce((a, b) => a + branchStock(b, it.id), 0))}</td></tr>`).join('')}${slow.map(x => `<tr><td>${esc(nameOf('items', x.key))}</td><td><span class="badge y">بطيء – ${kfmt(x.sales)}</span></td><td>${qtyTxt(byId('items', x.key), BRS().reduce((a, b) => a + branchStock(b, x.key), 0))}</td></tr>`).join('')}</table></div></div>
  <div class="card"><h3>👨‍💼 أداء الكاشيرية – آخر 30 يومًا<span class="sp"></span><button class="sm sec" onclick="go('staff')">التفاصيل</button></h3><table class="t"><tr><th>الكاشير</th><th>الفرع</th><th>الورديات</th><th>الفواتير</th><th>المبيعات</th><th>متوسط السلة</th><th>المرتجعات</th><th>الإلغاءات</th><th>صافي العجز / الزيادة</th></tr>${cas.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.brn)}</td><td>${c.shifts}</td><td>${num(c.n)}</td><td>${money(c.sales)}</td><td>${money(c.avg)}</td><td>${c.nR} (${money(c.ret)})</td><td>${c.voids}</td><td class="${c.diff < 0 ? 'dn' : 'up'}"><b>${money(c.diff)}</b></td></tr>`).join('')}</table></div>`;
};
function feedHTML() {
  const list = salesIn().slice(-16).reverse();
  return list.map(s => `<div class="${FEED.includes(s.id) ? 'new' : ''}"><span>${s.kind === 'R' ? '↩️' : s.src === 'rep' ? '🚚' : s.tier ? '🏬' : '🧾'} <b>${esc(s.no)}</b> – ${esc(nameOf('branches', s.br).replace('فرع ', ''))}<br><small>${esc(nameOf('users', s.cashier))} – ${tm(s.ts)} – ${s.lines.length} صنف${s.cust ? (s.tier ? ' – 🏬 ' : ' – ⭐ ') + esc(nameOf('customers', s.cust)) : ''}</small></span><b class="${s.kind === 'R' ? 'dn' : ''}">${s.kind === 'R' ? '-' : ''}${money(s.total)}</b></div>`).join('');
}
function shortLoc(id) { const l = byId('locations', id); if (!l) return locName(id); return l.br ? (l.kind === 'shelf' ? 'صالة ' : l.kind === 'returns' ? 'مرتجعات ' : 'خلفي ') + nameOf('branches', l.br).replace('فرع ', '') : 'المستودع الرئيسي'; }
function expiryRows(days) {
  const out = []; const lim = addD(TODAY(), days);
  DB.locations.forEach(l => { if (l.br && !inBr(l.br)) return; if (USER && USER.br && !l.br) return; stockIdx().forEach((v, k) => { const [loc, item] = k.split('|'); if (loc !== l.id) return; v.batches.forEach(b => { if (b.qty > 0.0001 && b.exp <= lim) { const bt = byId('batches', b.batch) || {}; out.push({ it: byId('items', item), loc, locS: shortLoc(l.id), bno: bt.no || '-', qty: b.qty, exp: b.exp, days: dayDiff(b.exp, TODAY()) }); } }); }); });
  return out.sort((a, b) => a.exp < b.exp ? -1 : 1);
}
function cashierStats(from) {
  const m = {};
  DB.users.filter(u => u.role === 'cashier' && inBr(u.br)).forEach(u => m[u.id] = { id: u.id, name: u.name, brn: nameOf('branches', u.br).replace('فرع ', ''), n: 0, sales: 0, nR: 0, ret: 0, voids: 0, diff: 0, shifts: 0, disc: 0, items: 0 });
  DB.sales.forEach(s => { if (s.date < from) return; const o = m[s.cashier]; if (!o) return; if (s.kind === 'R') { o.nR++; o.ret += s.total; } else { o.n++; o.sales += s.total; o.items += s.lines.length; o.disc += s.ldisc + s.idisc; } });
  DB.shifts.forEach(s => { if (s.date < from) return; const o = m[s.cashier]; if (!o) return; o.shifts++; if (s.status === 'closed') o.diff += s.diff || 0; });
  DB.log.forEach(l => { if (l.kind === 'void' && m[l.user] && dstr(l.ts) >= from) m[l.user].voids++; });
  return Object.values(m).map(o => Object.assign(o, { sales: r2(o.sales), ret: r2(o.ret), diff: r2(o.diff), avg: o.n ? r2(o.sales / o.n) : 0, ipb: o.n ? r2(o.items / o.n) : 0, retPct: o.n ? r2(100 * o.nR / o.n) : 0 })).sort((a, b) => b.sales - a.sales);
}

/* ===== الورديات والدرج ===== */
R.shifts = () => {
  const open = DB.shifts.filter(s => s.status === 'open' && inBr(s.br));
  const pend = DB.shifts.filter(s => s.status === 'closed' && !s.handTo && inBr(s.br));
  const closed = DB.shifts.filter(s => s.status === 'closed' && inBr(s.br)).sort((a, b) => b.closeTs - a.closeTs);
  const reg = DB.registers.filter(r => inBr(r.br));
  return `<div class="kpis">${kpi('نقاط البيع', reg.length, 'في ' + BRS().length + ' فرع')}${kpi('ورديات مفتوحة', open.length, '', 'g')}${kpi('بانتظار تسليم النقدية', pend.length, '', 'o')}${kpi('صافي العجز (30 يومًا)', money(closed.filter(s => s.date >= addD(TODAY(), -29)).reduce((a, s) => a + Math.min(0, s.diff || 0), 0)), 'الزيادات ' + money(closed.filter(s => s.date >= addD(TODAY(), -29)).reduce((a, s) => a + Math.max(0, s.diff || 0), 0)), 'r')}</div>
  <div class="card" style="margin-bottom:12px"><h3>🖥️ حالة نقاط البيع الآن (تقرير X لحظي)</h3><div class="grid g4" style="margin:0">${reg.map(r => { const s = openShiftOf(r.id); if (!s) return `<div class="brc"><div class="hd"><b>${esc(r.name.split(' – ')[0])}</b><span class="badge">مغلقة</span></div><div class="muted">${esc(nameOf('branches', r.br))}</div></div>`; const sm = shiftSummary(s); return `<div class="brc"><div class="hd"><b>${esc(r.name.split(' – ')[0])} – ${esc(nameOf('branches', r.br).replace('فرع ', ''))}</b><span class="badge g">مفتوحة</span></div><div class="muted">${esc(nameOf('users', s.cashier))} – منذ ${tm(s.openTs)}</div><b class="v">${money(sm.net)}</b><div class="muted">${sm.n} فاتورة – متوسط ${money(sm.avg)}<br>نقدي ${money(sm.pays.cash)} – فيزا ${money(sm.pays.visa)} – محافظ ${money(sm.pays.insta + sm.pays.voda)}<br>المتوقع بالدرج: <b>${money(sm.expected)}</b></div><div style="margin-top:6px"><button class="sm sec" onclick="printShift(byId('shifts','${s.id}'),'X')">تقرير X</button></div></div>`; }).join('')}</div></div>
  ${pend.length ? dtable('pend', 'ورديات بانتظار استلام أمين الخزينة', [{ t: 'الوردية', k: 'no' }, { t: 'الفرع', k: 'brn' }, { t: 'الكاشير', k: 'cas' }, { t: 'المبلغ المستحق التسليم', k: 'amt', m: 1 }, { t: '', f: r => `<button class="sm ok" onclick="recvCash('${r.id}')">استلام النقدية</button>` }], pend.map(s => ({ id: s.id, no: s.no, brn: nameOf('branches', s.br), cas: nameOf('users', s.cashier), amt: r2(s.counted - s.opening) }))) : ''}
  ${dtable('closed', 'سجل الورديات المقفلة وجرد الأدراج', [{ t: 'الوردية', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'الفرع', k: 'brn' }, { t: 'نقطة البيع', k: 'reg' }, { t: 'الكاشير', k: 'cas' }, { t: 'الفتح', k: 'o' }, { t: 'الإقفال', k: 'c' }, { t: 'الافتتاحي', k: 'opening', m: 1 }, { t: 'المتوقع', k: 'expected', m: 1 }, { t: 'الفعلي', k: 'counted', m: 1 }, { t: 'العجز / الزيادة', k: 'diff', m: 1, f: r => `<b class="${r.diff < 0 ? 'dn' : r.diff > 0 ? 'up' : ''}">${money(r.diff)}</b>` }, { t: 'أمين الخزينة', k: 'tr' }, { t: '', f: r => `<button class="sm sec" onclick="printShift(byId('shifts','${r.id}'),'Z')">تقرير Z</button>` }], closed.map(s => ({ id: s.id, no: s.no, date: s.date, brn: nameOf('branches', s.br).replace('فرع ', ''), reg: nameOf('registers', s.reg).split(' – ')[0], cas: nameOf('users', s.cashier), o: tm(s.openTs), c: tm(s.closeTs), opening: s.opening, expected: s.expected, counted: s.counted, diff: s.diff, tr: s.handTo ? nameOf('users', s.handTo) : 'لم تُسلم' })), { limit: 150 })}`;
};
function recvCash(id) { try { const sh = byId('shifts', id); const tr = USER.role === 'treasurer' ? USER.id : DB.users.find(u => u.br === sh.br && u.role === 'treasurer').id; handOver(id, tr); toast('تم استلام النقدية وإضافتها لخزينة الفرع.'); render(); } catch (e) { toast(e.message, 1); } }

/* ===== فواتير البيع ===== */
R.sales = () => {
  const from = PSTATE.sf || addD(TODAY(), -2), to = PSTATE.st || TODAY(), k = PSTATE.sk || '';
  const src = PSTATE.ssrc || '';
  const list = salesIn(s => s.date >= from && s.date <= to && (!src || (src === 'retail' ? !s.tier : src === 'rep' ? s.src === 'rep' : s.tier && s.src !== 'rep')) && (!k || s.kind === k || (k === 'D' && (s.ldisc + s.idisc) > 0) || (k === 'C' && s.pays.credit))).sort((a, b) => b.ts - a.ts);
  const T = totals(list);
  const rows = list.map(s => ({ id: s.id, no: s.no, kind: s.kind === 'R' ? 'مرتجع' : 'بيع', dt: dtm(s.ts), br: nameOf('branches', s.br).replace('فرع ', ''), reg: nameOf('registers', s.reg).split(' – ')[0], cas: nameOf('users', s.cashier), cust: s.cust ? nameOf('customers', s.cust) + (s.tier ? ' (' + TIERS[s.tier] + ')' : '') : '-', n: s.lines.reduce((a, l) => a + l[1], 0), disc: r2(s.ldisc + s.idisc), total: s.kind === 'R' ? -s.total : s.total, pay: PAYK.filter(x => s.pays[x]).map(x => PAYM[x].split(' ')[0]).join(' + '), off: s.offline ? 'أوفلاين' : '' }));
  return `<div class="card" style="margin-bottom:12px"><div class="tbar"><span>من</span><input type="date" value="${from}" onchange="PSTATE.sf=this.value;render()" style="width:150px"><span>إلى</span><input type="date" value="${to}" onchange="PSTATE.st=this.value;render()" style="width:150px"><select onchange="PSTATE.ssrc=this.value;render()">${opts([['', 'كل القنوات'], ['retail', 'قطاعي (الفروع)'], ['ws', 'شباك الجملة'], ['rep', 'المناديب']], PSTATE.ssrc || '')}</select><select onchange="PSTATE.sk=this.value;render()">${opts([['', 'كل الحركات'], ['S', 'فواتير البيع'], ['R', 'المرتجعات'], ['D', 'فواتير بها خصم'], ['C', 'مبيعات آجلة']], k)}</select></div>
  <div class="kpis" style="margin:0">${kpi('صافي المبيعات', money(T.net), '', 'g')}${kpi('عدد الفواتير', num(T.n))}${kpi('المرتجعات', money(T.ret), T.nR + ' مرتجع', 'r')}${kpi('الخصومات', money(T.disc), '', 'o')}${kpi('متوسط السلة', money(T.avg), '', 'y')}</div></div>
  ${dtable('sales', 'فواتير البيع والمرتجعات من ' + from + ' إلى ' + to, [{ t: 'رقم الإيصال', k: 'no' }, { t: 'النوع', k: 'kind', f: r => `<span class="badge ${r.kind === 'مرتجع' ? 'r' : 'g'}">${r.kind}</span>` }, { t: 'التاريخ والوقت', k: 'dt' }, { t: 'الفرع', k: 'br' }, { t: 'نقطة البيع', k: 'reg' }, { t: 'الكاشير', k: 'cas' }, { t: 'العميل', k: 'cust' }, { t: 'العبوات', k: 'n' }, { t: 'الخصم', k: 'disc', m: 1 }, { t: 'الإجمالي', k: 'total', m: 1 }, { t: 'الدفع', k: 'pay' }, { t: '', f: r => `<button class="sm sec" onclick="saleView('${r.id}')">عرض</button> <button class="sm sec" onclick="printReceipt(byId('sales','${r.id}'))">🖨</button>` }], rows, { foot: Object.assign({ no: 'الإجمالي' }, sumBy(rows, ['disc', 'total'])) })}`;
};
function saleView(id) {
  const s = byId('sales', id);
  modal((s.kind === 'R' ? 'مرتجع ' : 'إيصال ') + s.no, `<div class="grid g2" style="margin:0"><div>${tableHTML([{ t: 'الصنف', k: 'n' }, { t: 'الكمية', k: 'q', n: 1 }, { t: 'السعر', k: 'p', m: 1 }, { t: 'الخصم', k: 'd', m: 1 }, { t: 'الصافي', k: 't', m: 1 }, { t: 'التكلفة', k: 'c', m: 1 }], s.lines.map(l => { const it = byId('items', l[0]); return { n: it.name, q: l[1], p: l[2], d: l[3], t: r2(l[1] * l[2] - l[3]), c: r2(it.cost * l[1]) }; }))}
  <p>طرق الدفع: ${PAYK.filter(k => s.pays[k]).map(k => PAYM[k] + ' ' + money(s.pays[k])).join(' – ')}</p>${s.approvedBy ? `<p>معتمد من: <b>${esc(nameOf('users', s.approvedBy))}</b> – ${esc(s.reason || '')}</p>` : ''}<p>ربح الفاتورة: <b>${money(s.total - saleCost(s))}</b></p></div><div style="border:1px solid #ddd;border-radius:10px;padding:8px;background:#fff">${receiptHTML(s).replace('<div class="rc">', '<div class="rc" style="font-size:11px">')}</div></div><style>.dl{border-top:1px dashed #000;margin:5px 0}.rr{display:flex;justify-content:space-between}.qr svg{width:110px;height:110px;margin:auto;display:block}</style>
  <div class="mbtns"><button onclick="printInvoice(byId('sales','${id}'))">${s.tier ? 'طباعة فاتورة الجملة A5' : 'طباعة الإيصال 80 مم'}</button>${s.tier ? `<button class="sec" onclick="printReceipt(byId('sales','${id}'))">إيصال 80 مم</button><a target="_blank" href="${waLink((byId('customers', s.cust) || {}).phone, waInvoiceText(s))}"><button class="sec">إرسال واتساب للعميل</button></a>` : ''}</div>`, true);
}

/* ===== أداء الكاشيرية ===== */
R.staff = () => {
  const from = addD(TODAY(), -(PSTATE.sd || 30) + 1); const rows = cashierStats(from);
  const today = cashierStats(TODAY());
  return `<div class="tabs">${[[1, 'اليوم'], [7, 'آخر 7 أيام'], [30, 'آخر 30 يومًا']].map(([v, l]) => `<button class="${(PSTATE.sd || 30) === v ? 'on' : ''}" onclick="PSTATE.sd=${v};render()">${l}</button>`).join('')}</div>
  <div class="grid g2"><div class="card"><h3>💰 المبيعات حسب الكاشير</h3>${bars(rows.slice(0, 14).map(r => ({ l: r.name + ' – ' + r.brn, v: r.sales })))}</div><div class="card"><h3>🧺 متوسط قيمة السلة</h3>${bars(rows.slice().sort((a, b) => b.avg - a.avg).slice(0, 14).map(r => ({ l: r.name, v: r.avg, c: '#c9935a' })))}</div></div>
  ${dtable('staff', 'تقرير أداء الكاشيرية', [{ t: 'الكاشير', k: 'name' }, { t: 'الفرع', k: 'brn' }, { t: 'الورديات', k: 'shifts', n: 1 }, { t: 'عدد الفواتير', k: 'n', n: 1 }, { t: 'المبيعات', k: 'sales', m: 1 }, { t: 'متوسط السلة', k: 'avg', m: 1 }, { t: 'أصناف/فاتورة', k: 'ipb', n: 1 }, { t: 'الخصومات', k: 'disc', m: 1 }, { t: 'المرتجعات', k: 'nR', n: 1 }, { t: 'نسبة المرتجع %', k: 'retPct', n: 1 }, { t: 'قيمة المرتجعات', k: 'ret', m: 1 }, { t: 'الإلغاءات', k: 'voids', n: 1 }, { t: 'صافي العجز/الزيادة', k: 'diff', m: 1, f: r => `<b class="${r.diff < 0 ? 'dn' : 'up'}">${money(r.diff)}</b>` }], rows.map(r => Object.assign({}, r, { disc: r2(r.disc) })), { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['shifts', 'n', 'sales', 'nR', 'ret', 'voids', 'diff'])) })}
  ${dtable('todaycas', 'أداء اليوم', [{ t: 'الكاشير', k: 'name' }, { t: 'الفرع', k: 'brn' }, { t: 'الفواتير', k: 'n', n: 1 }, { t: 'المبيعات', k: 'sales', m: 1 }, { t: 'متوسط السلة', k: 'avg', m: 1 }, { t: 'المرتجعات', k: 'nR', n: 1 }], today.filter(r => r.n))}`;
};

/* ===== الأصناف والباركود ===== */
R.items = () => {
  const d = PSTATE.idept || ''; const br = BRS(); const mv = PSTATE.iview || 'models';
  const tabs = `<div class="tabs"><button class="${!d ? 'on' : ''}" onclick="PSTATE.idept='';render()">كل الأقسام</button>${DB.depts.map(x => `<button class="${d === x.id ? 'on' : ''}" onclick="PSTATE.idept='${x.id}';render()">${esc(x.name)}</button>`).join('')}<span style="flex:1"></span><button class="${mv === 'models' ? 'on' : ''}" onclick="PSTATE.iview='models';render()">عرض المنتجات</button><button class="${mv === 'vars' ? 'on' : ''}" onclick="PSTATE.iview='vars';render()">عرض كل العبوات والأنواع</button></div>`;
  const btns = `<button class="sm" onclick="modelNew()" title="إضافة منتج جديد بكل عبواته وأنواعه دفعة واحدة، ولكل عبوة باركود تلقائي">+ منتج جديد</button><button class="sm sec" onclick="printLabels()" title="طباعة ملصقات الباركود للقطع">🏷️ ملصقات باركود</button>`;
  if (mv === 'models') {
    const rows = (DB.models || []).filter(m => !d || m.dept === d).map(m => { const its = modelItems(m.id); const q = its.reduce((a, i) => a + br.reduce((x, b) => x + branchStock(b, i.id), 0), 0); return { id: m.id, name: m.name, dept: nameOf('depts', m.dept), grp: m.grp, brand: m.brand, season: m.season, sizes: [...new Set(its.map(i => i.size))].join(' / '), colors: m.colors.join(' / '), n: its.length, cost: m.cost, price: m.price, sp: m.sp, tp: m.tp, wp: m.wp, margin: r2(100 * (m.price - m.cost) / m.price), stock: q }; });
    return tabs + dtable('models', 'المنتجات – كل منتج له عبوات وأنواع، ولكل عبوة باركود', [{ t: 'المنتج', k: 'id' }, { t: 'الاسم', k: 'name' }, { t: 'القسم', k: 'dept' }, { t: 'المجموعة', k: 'grp' }, { t: 'الماركة', k: 'brand' }, { t: 'الموسم', k: 'season' }, { t: 'العبوات', k: 'sizes' }, { t: 'الأنواع', k: 'colors' }, { t: 'عدد العبوات (SKU)', k: 'n', n: 1 }, { t: 'التكلفة', k: 'cost', m: 1 }, { t: 'سعر القطاعي', k: 'price', m: 1 }, { t: 'سعر المحلات', k: 'sp', m: 1 }, { t: 'سعر الصيدليات والسوبر ماركت', k: 'tp', m: 1 }, { t: 'سعر الموزعين', k: 'wp', m: 1 }, { t: 'هامش القطاعي %', k: 'margin', n: 1 }, { t: 'الرصيد', k: 'stock', n: 1 }, { t: '', f: r => `<button class="sm sec" onclick="modelMatrix('${r.id}')" title="رصيد كل عبوة ولون في كل مخزن">المصفوفة</button> <button class="sm sec" onclick="modelEdit('${r.id}')" title="تعديل الأسعار والبيانات لكل عبوات المنتج">تعديل</button>` }], rows, { btns });
  }
  const rows = DB.items.filter(i => !d || i.dept === d).map(i => ({ id: i.id, name: i.base || i.name, color: i.color || '-', size: i.size || '-', dept: nameOf('depts', i.dept), bc: (i.bc || []).join(' ، '), cost: i.cost, price: i.price, sp: i.sp, tp: i.tp, wp: i.wp, stock: r3(br.reduce((a, b) => a + branchStock(b, i.id), 0)), min: i.min, active: i.active ? 'نشط' : 'موقوف' }));
  return tabs + dtable('items', 'كل العبوات (العبوات والأنواع) والباركود', [{ t: 'الكود', k: 'id' }, { t: 'المنتج', k: 'name' }, { t: 'النوع', k: 'color' }, { t: 'العبوة', k: 'size' }, { t: 'القسم', k: 'dept' }, { t: 'الباركود', k: 'bc', f: r => `<span style="font-size:11px;direction:ltr;display:inline-block">${esc(r.bc)}</span>` }, { t: 'التكلفة', k: 'cost', m: 1 }, { t: 'القطاعي', k: 'price', m: 1 }, { t: 'المحلات', k: 'sp', m: 1 }, { t: 'الصيدليات', k: 'tp', m: 1 }, { t: 'الموزعين', k: 'wp', m: 1 }, { t: 'الرصيد', k: 'stock', n: 1 }, { t: 'حد الطلب', k: 'min', n: 1 }, { t: 'الحالة', k: 'active' }, { t: '', f: r => `<button class="sm sec" onclick="itemEdit('${r.id}')">تعديل</button>` }], rows, { btns });
};
function itemEdit(id) {
  const it = id ? byId('items', id) : null;
  const F = [{ k: 'base', t: 'اسم المنتج', req: 1, wide: 1 }, { k: 'color', t: 'النوع', req: 1 }, { k: 'size', t: 'العبوة', req: 1 }, { k: 'dept', t: 'القسم', type: 'select', opts: () => LS('depts') }, { k: 'grp', t: 'المجموعة' }, { k: 'brand', t: 'الماركة' }, { k: 'season', t: 'الموسم' }, { k: 'bcs', t: 'الباركودات (افصل بينها بفاصلة)', wide: 1 }, { k: 'cost', t: 'التكلفة', type: 'number', req: 1 }, { k: 'price', t: 'سعر القطاعي', type: 'number', req: 1 }, { k: 'sp', t: 'سعر محلات التجميل والعطارة', type: 'number', req: 1 }, { k: 'tp', t: 'سعر الصيدليات والسوبر ماركت', type: 'number', req: 1 }, { k: 'wp', t: 'سعر الموزعين', type: 'number', req: 1 }, { k: 'vat', t: 'الضريبة %', type: 'number' }, { k: 'min', t: 'حد الطلب', type: 'number' }, { k: 'max', t: 'الحد الأعلى', type: 'number' }, { k: 'active', t: 'الحالة', type: 'select', opts: [[1, 'نشط'], [0, 'موقوف']] }];
  if (!it) return toast('لإضافة عبوات جديدة استخدم «+ منتج جديد» أو تعديل المنتج.', 1);
  const doc = Object.assign({}, it, { bcs: (it.bc || []).join(',') });
  crudModal('items', 'تعديل عبوة: ' + it.name, F, doc, () => render(), o => {
    o.active = +o.active; o.vat = +o.vat; o.bc = String(o.bcs || '').split(/[,،\s]+/).filter(Boolean); delete o.bcs; o.name = o.base + ' – ' + o.color + ' – ' + o.size;
    if (!(o.wp <= o.tp && o.tp <= o.sp && o.sp <= o.price)) throw new Error('ترتيب الأسعار غير منطقي: الموزعين ≤ الصيدليات ≤ المحلات ≤ القطاعي.');
    o.bc.forEach(b => { const h = barcodeIdx().get(b); if (h && h.it.id !== doc.id) throw new Error('الباركود ' + b + ' مستخدم للعبوة: ' + h.it.name); });
  });
}
/* إضافة منتج جديد: يولد عبوة لكل (نوع × عبوة) بباركود تلقائي وأسعار القطاعي وشرائح الجملة */
function modelNew() {
  const id = 'M' + pad(100 + (DB.models || []).length + 1, 3);
  modal('منتج جديد – ' + id, formHTML([{ k: 'name', t: 'اسم المنتج', req: 1, wide: 1 }, { k: 'dept', t: 'القسم', type: 'select', opts: () => LS('depts') }, { k: 'grp', t: 'المجموعة' }, { k: 'brand', t: 'الماركة' }, { k: 'season', t: 'الموسم', def: 'دائم' }, { k: 'sizes', t: 'العبوات (افصل بفاصلة)', req: 1, def: 'S,M,L,XL' }, { k: 'colors', t: 'الأنواع (افصل بفاصلة)', req: 1, def: 'أسود,كحلي' }, { k: 'cost', t: 'التكلفة', type: 'number', req: 1 }, { k: 'price', t: 'سعر القطاعي', type: 'number', req: 1 }, { k: 'sp', t: 'سعر محلات التجميل والعطارة', type: 'number', req: 1 }, { k: 'tp', t: 'سعر الصيدليات والسوبر ماركت', type: 'number', req: 1 }, { k: 'wp', t: 'سعر الموزعين', type: 'number', req: 1 }, { k: 'sup', t: 'المورد (المصنع)', type: 'select', opts: () => LS('suppliers') }]) + `<div class="muted" style="margin-top:6px">سيتم إنشاء عبوة لكل نوع وعبوة، ولكل عبوة باركود EAN-13 مستقل جاهز لطباعة الملصقات.</div><div class="mbtns"><button class="ok" onclick="modelSave('${id}')">حفظ المنتج</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
}
function modelSave(id) {
  try {
    const o = readForm([{ k: 'name', req: 1, t: 'اسم المنتج' }, { k: 'dept' }, { k: 'grp' }, { k: 'brand' }, { k: 'season' }, { k: 'sizes', req: 1, t: 'العبوات' }, { k: 'colors', req: 1, t: 'الأنواع' }, { k: 'cost', type: 'number', req: 1, t: 'التكلفة' }, { k: 'price', type: 'number', req: 1, t: 'سعر القطاعي' }, { k: 'sp', type: 'number', req: 1, t: 'سعر المحلات' }, { k: 'tp', type: 'number', req: 1, t: 'سعر الصيدليات والسوبر ماركت' }, { k: 'wp', type: 'number', req: 1, t: 'سعر الموزعين' }, { k: 'sup' }]);
    if (!(o.wp <= o.tp && o.tp <= o.sp && o.sp <= o.price)) throw new Error('ترتيب الأسعار غير منطقي: الموزعين ≤ الصيدليات ≤ المحلات ≤ القطاعي.');
    const sizes = o.sizes.split(/[,،]+/).map(x => x.trim()).filter(Boolean), colors = o.colors.split(/[,،]+/).map(x => x.trim()).filter(Boolean);
    const m = { id, name: o.name, dept: o.dept, grp: o.grp, sizes: 'custom', colors, brand: o.brand, season: o.season, cost: o.cost, price: o.price, wp: o.wp, tp: o.tp, sp: o.sp, sup: o.sup };
    const ops = [['models', m]]; let k = 0; const used = barcodeIdx();
    colors.forEach((c, ci) => sizes.forEach(z => { let bc; do { const p = '622' + pad(5000 + (DB.models || []).length, 4) + pad(++k, 5); let s2 = 0; for (let i = 0; i < 12; i++) s2 += +p[i] * (i % 2 ? 3 : 1); bc = p + ((10 - s2 % 10) % 10); } while (used.get(bc));
      ops.push(['items', { id: id + '-C' + (ci + 1) + '-' + z.replace(/\s/g, ''), model: id, base: o.name, size: z, color: c, name: o.name + ' – ' + c + ' – ' + z, dept: o.dept, grp: o.grp, unit: 'عبوة', cpc: 12, cost: o.cost, price: o.price, wp: o.wp, tp: o.tp, sp: o.sp, pop: 3, shelf: 9999, vat: 14, w: 0, brand: o.brand, season: o.season, active: 1, bc: [bc], min: 3, max: 12, sup: o.sup }]); }));
    putMany(ops); closeM(); toast('تم إنشاء المنتج ' + id + ' بعدد ' + (ops.length - 1) + ' عبوة.'); render();
  } catch (e) { toast(e.message, 1); }
}
function modelEdit(mid) {
  const m = byId('models', mid);
  modal('تعديل المنتج ' + mid + ' – ' + m.name, formHTML([{ k: 'name', t: 'اسم المنتج', req: 1, wide: 1 }, { k: 'grp', t: 'المجموعة' }, { k: 'brand', t: 'الماركة' }, { k: 'season', t: 'الموسم' }, { k: 'cost', t: 'التكلفة', type: 'number', req: 1 }, { k: 'price', t: 'سعر القطاعي', type: 'number', req: 1 }, { k: 'sp', t: 'سعر محلات التجميل والعطارة', type: 'number', req: 1 }, { k: 'tp', t: 'سعر الصيدليات والسوبر ماركت', type: 'number', req: 1 }, { k: 'wp', t: 'سعر الموزعين', type: 'number', req: 1 }, { k: 'why', t: 'سبب تغيير الأسعار', wide: 1 }], m) + `<div class="muted">تُطبق الأسعار على كل عبوات وأنواع المنتج، ويُسجَّل التغيير في سجل الأسعار.</div><div class="mbtns"><button class="ok" onclick="modelEditSave('${mid}')">حفظ</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
}
function modelEditSave(mid) {
  try {
    const o = readForm([{ k: 'name', req: 1, t: 'اسم المنتج' }, { k: 'grp' }, { k: 'brand' }, { k: 'season' }, { k: 'cost', type: 'number', req: 1, t: 'التكلفة' }, { k: 'price', type: 'number', req: 1, t: 'سعر القطاعي' }, { k: 'sp', type: 'number', req: 1, t: 'سعر المحلات' }, { k: 'tp', type: 'number', req: 1, t: 'سعر الصيدليات والسوبر ماركت' }, { k: 'wp', type: 'number', req: 1, t: 'سعر الموزعين' }, { k: 'why' }]);
    if (!(o.wp <= o.tp && o.tp <= o.sp && o.sp <= o.price)) throw new Error('ترتيب الأسعار غير منطقي: الموزعين ≤ الصيدليات ≤ المحلات ≤ القطاعي.');
    const m = byId('models', mid); const ch = []; const ops = [['models', Object.assign({}, m, o)]];
    modelItems(mid).forEach(it => { if (it.price !== o.price) ch.push([it.id, it.price, o.price]); ops.push(['items', Object.assign({}, it, { base: o.name, name: o.name + ' – ' + it.color + ' – ' + it.size, grp: o.grp, brand: o.brand, season: o.season, cost: o.cost, price: o.price, sp: o.sp, tp: o.tp, wp: o.wp })]); });
    if (ch.length) { if (!o.why) throw new Error('يرجى كتابة سبب تغيير الأسعار.'); ops.push(['pricelog', { id: uid('PL'), ts: Date.now(), user: USER.id, reason: o.why, scope: 'المنتج ' + mid, changes: ch }]); }
    putMany(ops); closeM(); toast('تم تحديث المنتج وكل عبواته.'); render();
  } catch (e) { toast(e.message, 1); }
}
/* مصفوفة المنتج: رصيد كل نوع × عبوة في كل مخزن */
function modelMatrix(mid) {
  const m = byId('models', mid); const its = modelItems(mid); const sizes = [...new Set(its.map(i => i.size))], colors = [...new Set(its.map(i => i.color))];
  const locs = DB.locations.filter(l => !l.br || inBr(l.br));
  const tbl = loc => `<table class="t"><tr><th>النوع \\ العبوة</th>${sizes.map(z => `<th>${esc(z)}</th>`).join('')}<th>الإجمالي</th></tr>${colors.map(c => { let tt = 0; return `<tr><td><b>${esc(c)}</b></td>${sizes.map(z => { const it = its.find(i => i.color === c && i.size === z); const q = it ? stockAt(loc, it.id) : 0; tt += q; return `<td style="text-align:center;${q <= 0 ? 'color:#d64545;font-weight:bold' : ''}">${it ? num(q) : ''}</td>`; }).join('')}<td><b>${num(tt)}</b></td></tr>`; }).join('')}</table>`;
  modal('مصفوفة العبوات والأنواع – ' + m.name, locs.map(l => { const tq = its.reduce((a, i) => a + stockAt(l.id, i.id), 0); return tq ? `<h3 style="margin:10px 0 4px">${esc(l.name)} – ${num(tq)} عبوة</h3>${tbl(l.id)}` : ''; }).join('') + `<div class="mbtns"><button onclick="openPrint('مصفوفة ${esc(m.name)}',$('#mbox').innerHTML.replace(/<h2[\\s\\S]*?<\\/h2>/,''))">طباعة PDF</button></div>`, true);
}
function printLabels() {
  const list = DB.items.filter(i => i.active && (!PSTATE.idept || i.dept === PSTATE.idept)).slice(0, 120);
  openPrint('ملصقات باركود', `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${list.map(i => `<div style="border:1px dashed #999;padding:5px;text-align:center;font-size:10px"><b>${esc(S().company.name)}</b><div>${esc(i.base)}</div><div>${esc(i.color)} – عبوة <b>${esc(i.size)}</b></div><div style="font-family:monospace;font-size:13px;letter-spacing:2px;direction:ltr">${esc((i.bc || [''])[0])}</div><b style="font-size:13px">${money(i.price)} ${CUR}</b></div>`).join('')}</div><p class="muted">تطبع الملصقات على طابعة الباركود بالعبوة المناسب؛ أول 120 عبوة من القسم المحدد.</p>`);
}

/* ===== الأسعار ===== */
R.prices = () => {
  const logRows = DB.pricelog.slice().sort((a, b) => b.ts - a.ts).flatMap(l => l.changes.map(c => ({ dt: dtm(l.ts), user: nameOf('users', l.user), scope: l.scope, reason: l.reason, item: nameOf('items', c[0]), old: c[1], nw: c[2], pct: r2(100 * (c[2] - c[1]) / c[1]) })));
  const bp = DB.bprices.filter(p => inBr(p.br)).map(p => { const it = byId('items', p.item); return { id: p.id, br: nameOf('branches', p.br), item: it.name, base: it.price, price: p.price, diff: r2(p.price - it.price) }; });
  return `<div class="grid g2"><div class="card"><h3>🔁 تغيير أسعار جماعي</h3><div class="frm">
   <div><label>نطاق الأصناف</label><select id="bpScope">${opts([['all', 'كل الأصناف']].concat(DB.depts.map(d => ['d:' + d.id, 'قسم: ' + d.name]), DB.suppliers.map(s => ['s:' + s.id, 'مورد: ' + s.name]), (DB.models || []).map(m => ['m:' + m.id, 'منتج: ' + m.name])))}</select></div>
   <div><label>نوع التغيير</label><select id="bpKind"><option value="pct">نسبة %</option><option value="amt">مبلغ ثابت ${CUR}</option></select></div>
   <div><label>القيمة (سالب للتخفيض)</label><input id="bpVal" type="number" value="5"></div>
   <div><label>التقريب</label><select id="bpRound"><option value="5">لأقرب 5 جنيه</option><option value="10">لأقرب 10 جنيه</option><option value="1">لأقرب جنيه</option></select></div>
   <div><label>التطبيق على</label><select id="bpBr">${opts([['', 'سعر القطاعي (كل الفروع)'], ['T:sp', 'شريحة محلات التجميل والعطارة'], ['T:tp', 'شريحة الصيدليات والسوبر ماركت'], ['T:wp', 'شريحة الموزعين']].concat(DB.branches.filter(b => b.kind !== 'wholesale').map(b => [b.id, 'سعر خاص: ' + b.name])))}</select></div>
   <div><label>سبب التغيير</label><input id="bpWhy" placeholder="مثال: زيادة سعر المورد"></div></div>
   <div class="mbtns"><button class="sec" onclick="bulkPrice(0)">معاينة</button><button class="ok" onclick="bulkPrice(1)">تطبيق وتسجيل في السجل</button></div><div id="bpPrev"></div></div>
   <div class="card"><h3>🏪 أسعار خاصة بالفروع</h3><div class="muted" style="margin-bottom:6px">سعر القطاعي يمكن تخصيصه لفرع معين ويظهر تلقائيًا على شاشة كاشير الفرع. أما عملاء الجملة فيأخذون دائمًا سعر شريحتهم (الموزعين – الصيدليات – المحلات) من شاشة المنتجات.</div>
   <table class="t"><tr><th>الفرع</th><th>الصنف</th><th>السعر الأساسي</th><th>سعر الفرع</th><th>الفرق</th><th></th></tr>${bp.map(r => `<tr><td>${esc(r.br)}</td><td>${esc(r.item)}</td><td>${money(r.base)}</td><td><b>${money(r.price)}</b></td><td class="${r.diff < 0 ? 'dn' : 'up'}">${money(r.diff)}</td><td><button class="sm bad" onclick="del('bprices','${r.id}');render()">حذف</button></td></tr>`).join('')}</table>
   <div class="mbtns"><button class="sm" onclick="crudModal('bprices','سعر خاص لفرع',[{k:'br',t:'الفرع',type:'select',opts:()=>LS('branches')},{k:'item',t:'الصنف',type:'select',opts:()=>LS('items')},{k:'price',t:'السعر',type:'number',req:1}],null,()=>render())">+ سعر خاص</button></div></div></div>
  ${dtable('plog', 'سجل تغييرات الأسعار', [{ t: 'التاريخ', k: 'dt' }, { t: 'المستخدم', k: 'user' }, { t: 'النطاق', k: 'scope' }, { t: 'السبب', k: 'reason' }, { t: 'الصنف', k: 'item' }, { t: 'السعر السابق', k: 'old', m: 1 }, { t: 'السعر الجديد', k: 'nw', m: 1 }, { t: 'التغير %', k: 'pct', n: 1 }], logRows)}`;
};
function bulkPrice(apply) {
  const sc = $('#bpScope').value, k = $('#bpKind').value, v = +$('#bpVal').value, rd = +$('#bpRound').value, br = $('#bpBr').value, why = $('#bpWhy').value.trim();
  const list = DB.items.filter(i => sc === 'all' || (sc.startsWith('d:') && i.dept === sc.slice(2)) || (sc.startsWith('s:') && i.sup === sc.slice(2)) || (sc.startsWith('m:') && i.model === sc.slice(2)));
  const tf = br.startsWith('T:') ? br.slice(2) : null;
  const ch = list.map(i => { const old = tf ? i[tf] : priceOf(i, br); let n = k === 'pct' ? old * (1 + v / 100) : old + v; n = Math.max(0.25, Math.round(n / rd) * rd); return [i.id, old, r2(n)]; }).filter(c => c[1] !== c[2]);
  if (!apply) { $('#bpPrev').innerHTML = `<div class="tw" style="max-height:240px;margin-top:8px"><table class="t"><tr><th>الصنف</th><th>الحالي</th><th>الجديد</th></tr>${ch.map(c => `<tr><td>${esc(nameOf('items', c[0]))}</td><td>${money(c[1])}</td><td><b>${money(c[2])}</b></td></tr>`).join('')}</table></div><div class="muted">${ch.length} صنف سيتغير سعره.</div>`; return; }
  if (!why) return toast('يرجى كتابة سبب التغيير.', 1); if (!ch.length) return toast('لا توجد تغييرات.', 1);
  const ops = [];
  ch.forEach(c => { if (tf) { const it = byId('items', c[0]); ops.push(['items', Object.assign({}, it, { [tf]: c[2] })]); } else if (br) { const ex = DB.bprices.find(p => p.br === br && p.item === c[0]); ops.push(['bprices', Object.assign({}, ex || { id: uid('BP'), br, item: c[0] }, { price: c[2] })]); } else ops.push(['items', Object.assign({}, byId('items', c[0]), { price: c[2] })]); });
  ops.push(['pricelog', { id: uid('PL'), ts: Date.now(), user: USER.id, reason: why, scope: tf ? 'شريحة ' + { sp: 'المحلات', tp: 'الصيدليات', wp: 'الموزعين' }[tf] : br ? nameOf('branches', br) : 'كل الفروع', changes: ch }]);
  putMany(ops); toast('تم تحديث ' + ch.length + ' سعر وتسجيلها في السجل.'); render();
}

/* ===== العروض والكوبونات ===== */
const PK = { pct: 'خصم نسبة %', amt: 'خصم قيمة للعبوة', bxgy: 'اشتري X وخد Y', happy: 'الساعة السعيدة (وقت محدد)' };
R.promos = () => {
  const usage = {}; DB.sales.forEach(s => { if (s.coupon) usage[s.coupon] = (usage[s.coupon] || 0) + 1; });
  const promoDisc = {}; const m0 = addD(TODAY(), -29); DB.sales.forEach(s => { if (s.date >= m0 && s.kind === 'S') s.lines.forEach(l => { if (l[3]) { const it = byId('items', l[0]); const p = DB.promos.find(p => (p.target === 'item' && p.ref === it.id) || (p.target === 'model' && p.ref === it.model) || (p.target === 'dept' && p.ref === it.dept)); if (p) promoDisc[p.id] = (promoDisc[p.id] || 0) + l[3]; } }); });
  return dtable('promos', 'العروض الترويجية', [{ t: 'العرض', k: 'name' }, { t: 'النوع', k: 'kind' }, { t: 'على', k: 'tg' }, { t: 'القيمة', k: 'val' }, { t: 'الفرع', k: 'br' }, { t: 'من', k: 'from' }, { t: 'إلى', k: 'to' }, { t: 'الوقت', k: 'h' }, { t: 'خصومات ممنوحة (30 يومًا)', k: 'given', m: 1 }, { t: 'الحالة', k: 'st', f: r => `<span class="badge ${r.st === 'ساري الآن' ? 'g' : r.st === 'موقوف' ? 'r' : 'y'}">${r.st}</span>` }, { t: '', f: r => `<button class="sm sec" onclick="promoEdit('${r.id}')">تعديل</button> <button class="sm ${r.active ? 'bad' : 'ok'}" onclick="put('promos',Object.assign({},byId('promos','${r.id}'),{active:${r.active ? 0 : 1}}));render()">${r.active ? 'إيقاف' : 'تفعيل'}</button>` }],
    DB.promos.map(p => ({ id: p.id, name: p.name, kind: PK[p.kind], tg: p.target === 'item' ? nameOf('items', p.ref) : p.target === 'model' ? 'منتج ' + nameOf('models', p.ref) : 'قسم ' + nameOf('depts', p.ref), val: p.kind === 'bxgy' ? 'اشتري ' + p.buy + ' + ' + p.get + ' مجانًا' : p.kind === 'amt' ? money(p.val) + ' ' + CUR : p.val + '%', br: p.br ? nameOf('branches', p.br) : 'كل الفروع', from: p.from, to: p.to, h: p.kind === 'happy' ? p.h1 + ':00 – ' + p.h2 + ':00' : 'طوال اليوم', given: r2(promoDisc[p.id] || 0), active: p.active, st: !p.active ? 'موقوف' : p.to < TODAY() ? 'منتهي' : p.from > TODAY() ? 'لم يبدأ' : 'ساري الآن' })), { btns: '<button class="sm" onclick="promoEdit()">+ عرض جديد</button>' })
  + dtable('coupons', 'الكوبونات', [{ t: 'الرمز', k: 'code' }, { t: 'الوصف', k: 'name' }, { t: 'القيمة', k: 'val' }, { t: 'الحد الأدنى', k: 'min', m: 1 }, { t: 'ينتهي', k: 'to' }, { t: 'الاستخدام', k: 'uses' }, { t: 'الحالة', k: 'st' }, { t: '', f: r => `<button class="sm sec" onclick="couponEdit('${r.id}')">تعديل</button>` }], DB.coupons.map(c => ({ id: c.id, code: c.code, name: c.name, val: c.kind === 'pct' ? c.val + '% (حد أقصى ' + money(c.cap) + ')' : money(c.val) + ' ' + CUR, min: c.min, to: c.to, uses: c.uses + ' / ' + c.max, st: c.active && c.to >= TODAY() ? 'ساري' : 'منتهي' })), { btns: '<button class="sm" onclick="couponEdit()">+ كوبون جديد</button>' });
};
function promoEdit(id) {
  const p = id ? byId('promos', id) : { id: uid('PR'), kind: 'pct', target: 'dept', active: 1, from: TODAY(), to: addD(TODAY(), 14), val: 10, buy: 2, get: 1, h1: 21, h2: 23, br: '' };
  window._pt = p.target;
  crudModal('promos', id ? 'تعديل عرض' : 'عرض جديد', [{ k: 'name', t: 'اسم العرض (يظهر على الإيصال)', req: 1, wide: 1 }, { k: 'kind', t: 'نوع العرض', type: 'select', opts: Object.entries(PK) }, { k: 'target', t: 'يطبق على', type: 'select', opts: [['model', 'منتج (كل عبواته وأنواعه)'], ['dept', 'قسم'], ['item', 'عبوة محددة']] }, { k: 'ref', t: 'المنتج أو القسم أو العبوة', type: 'select', opts: () => DB.depts.map(d => [d.id, 'قسم: ' + d.name]).concat((DB.models || []).map(m => [m.id, 'منتج: ' + m.name]), DB.items.map(i => [i.id, i.name])) }, { k: 'val', t: 'القيمة (% أو جنيه)', type: 'number' }, { k: 'buy', t: 'اشتري (عدد)', type: 'number' }, { k: 'get', t: 'وخد مجانًا (عدد)', type: 'number' }, { k: 'h1', t: 'من الساعة (للساعة السعيدة)', type: 'number' }, { k: 'h2', t: 'إلى الساعة', type: 'number' }, { k: 'from', t: 'من تاريخ', type: 'date' }, { k: 'to', t: 'إلى تاريخ', type: 'date' }, { k: 'br', t: 'الفرع', type: 'select', opts: () => [['', 'كل الفروع']].concat(LS('branches')) }], p, () => render(), o => { o.target = o.ref[0] === 'D' ? 'dept' : 'item'; o.active = p.active; });
}
function couponEdit(id) {
  const c = id ? byId('coupons', id) : { id: uid('CP'), kind: 'amt', val: 25, min: 250, cap: 100, max: 200, uses: 0, active: 1, to: addD(TODAY(), 30) };
  crudModal('coupons', id ? 'تعديل كوبون' : 'كوبون جديد', [{ k: 'code', t: 'رمز الكوبون', req: 1 }, { k: 'name', t: 'الوصف', req: 1 }, { k: 'kind', t: 'النوع', type: 'select', opts: [['amt', 'مبلغ ثابت'], ['pct', 'نسبة %']] }, { k: 'val', t: 'القيمة', type: 'number', req: 1 }, { k: 'cap', t: 'أقصى خصم (للنسبة)', type: 'number' }, { k: 'min', t: 'الحد الأدنى للفاتورة', type: 'number' }, { k: 'max', t: 'أقصى عدد استخدام', type: 'number' }, { k: 'to', t: 'تاريخ الانتهاء', type: 'date' }], c, () => render(), o => { o.code = o.code.toUpperCase(); });
}

/* ===== المخزون ===== */
R.stock = () => {
  const tab = PSTATE.stab || 'bal';
  const tabs = `<div class="tabs">${[['bal', 'أرصدة المخازن بالعبوة'], ['batch', 'التشغيلات وتواريخ الصلاحية'], ['exp', '⚠️ قرب انتهاء الصلاحية'], ['matrix', 'مصفوفة العبوات والأنواع'], ['reorder', 'حدود الطلب والنواقص'], ['moves', 'حركة المخزون']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="PSTATE.stab='${k}';render()">${l}</button>`).join('')}</div>`;
  const locs = DB.locations.filter(l => USER.br ? l.br === USER.br : PSTATE.br ? (l.br === PSTATE.br) : true);
  if (tab === 'bal') {
    const d = PSTATE.sdept || '';
    const rows = DB.items.filter(i => !d || i.dept === d).map(i => { const r = { id: i.id, name: i.name, dept: nameOf('depts', i.dept), unit: i.unit }; let t = 0; locs.forEach(l => { const q = stockAt(l.id, i.id); r[l.id] = r3(q); t += q; }); r.total = r3(t); r.val = r2(t * i.cost); return r; });
    return tabs + `<div class="tbar"><select onchange="PSTATE.sdept=this.value;render()">${opts([['', 'كل الأقسام']].concat(LS('depts')), d)}</select><span class="muted">قيمة المخزون بالتكلفة: <b>${money(rows.reduce((a, r) => a + r.val, 0))}</b> ${CUR}</span></div>` + dtable('stk', 'أرصدة المخزون حسب المخزن', [{ t: 'الكود', k: 'id' }, { t: 'الصنف', k: 'name' }, { t: 'القسم', k: 'dept' }, { t: 'الوحدة', k: 'unit' }].concat(locs.map(l => ({ t: l.name.replace('صالة العرض', 'الصالة').replace('مخزن الجملة (البيع والتوزيع)', 'الجملة').replace('مخزن المرتجعات', 'المرتجعات').replace('المخزن الخلفي', 'الخلفي').replace(' – فرع ', ' – '), k: l.id, n: 1, f: r => `<span class="${r[l.id] < 0 ? 'dn' : ''}">${num(r[l.id])}</span>` })), [{ t: 'الإجمالي', k: 'total', n: 1 }, { t: 'القيمة بالتكلفة', k: 'val', m: 1 }]), rows, { foot: Object.assign({ id: 'الإجمالي' }, sumBy(rows, ['val'])) });
  }
  if (tab === 'matrix') {
    const d = PSTATE.sdept || ''; const lc = PSTATE.mloc || (locs.find(l => l.kind === 'shelf') || locs[0]).id;
    const ms = (DB.models || []).filter(m => !d || m.dept === d);
    return tabs + `<div class="tbar"><select onchange="PSTATE.sdept=this.value;render()">${opts([['', 'كل الأقسام']].concat(LS('depts')), d)}</select><select onchange="PSTATE.mloc=this.value;render()">${opts(locs.map(l => [l.id, l.name]), lc)}</select><span class="muted">الخانات الحمراء = عبوة/نوع نفد من هذا المخزن</span></div><div class="grid g2">${ms.map(m => { const its = modelItems(m.id); const sizes = [...new Set(its.map(i => i.size))], colors = [...new Set(its.map(i => i.color))]; let tot = 0; const body = colors.map(c => `<tr><td><b>${esc(c)}</b></td>${sizes.map(z => { const it = its.find(i => i.color === c && i.size === z); const q = it ? stockAt(lc, it.id) : 0; tot += q; return `<td style="text-align:center;${it && q <= 0 ? 'background:#fde8e8;color:#b02a2a;font-weight:bold' : ''}">${it ? num(q) : ''}</td>`; }).join('')}</tr>`).join(''); return `<div class="card"><h3>${esc(m.name)} <span class="sp"></span><span class="muted">${esc(m.id)} – ${num(tot)} عبوة</span></h3><table class="t"><tr><th>النوع \ العبوة</th>${sizes.map(z => `<th style="text-align:center">${esc(z)}</th>`).join('')}</tr>${body}</table></div>`; }).join('')}</div>`;
  }
  if (tab === 'batch') {
    const rows = []; locs.forEach(l => DB.items.forEach(i => batchesAt(l.id, i.id).forEach(b => { if (b.qty > 0.0001) { const bt = byId('batches', b.batch) || {}; rows.push({ loc: l.name, item: i.name, no: bt.no || '-', recv: bt.recv || '', exp: b.exp, days: dayDiff(b.exp, TODAY()), qty: r3(b.qty), val: r2(b.qty * i.cost) }); } })));
    rows.sort((a, b) => a.exp < b.exp ? -1 : 1);
    return tabs + `<div class="card muted" style="margin-bottom:10px">نظام FEFO (الأقرب انتهاءً يُصرف أولًا): البيع من الرفوف والتحويلات تخصم آليًا من التشغيلة الأقرب في تاريخ الصلاحية.</div>` + dtable('batches', 'التشغيلات وتواريخ الصلاحية', [{ t: 'المخزن', k: 'loc' }, { t: 'الصنف', k: 'item' }, { t: 'رقم التشغيلة', k: 'no' }, { t: 'تاريخ الاستلام', k: 'recv' }, { t: 'تاريخ الانتهاء', k: 'exp' }, { t: 'المتبقي (يوم)', k: 'days', f: r => `<span class="badge ${r.days <= 3 ? 'r' : r.days <= 14 ? 'y' : 'g'}">${r.days}</span>` }, { t: 'الكمية', k: 'qty', n: 1 }, { t: 'القيمة', k: 'val', m: 1 }], rows);
  }
  if (tab === 'exp') {
    const rows = expiryRows(PSTATE.edays || 14).map(r => ({ item: r.it.name, loc: r.locS, no: r.bno, exp: r.exp, days: r.days, qty: r3(r.qty), val: r2(r.qty * r.it.cost), act: r.days <= 0 ? 'سحب فوري وتسجيل هالك' : r.days <= 3 ? 'عرض تخفيض فوري' : 'وضع في الواجهة' }));
    return tabs + `<div class="tbar"><span>خلال</span><select onchange="PSTATE.edays=+this.value;render()">${opts([[3, '3 أيام'], [7, '7 أيام'], [14, '14 يومًا'], [30, '30 يومًا']], PSTATE.edays || 14)}</select></div>` + dtable('exp', 'الأصناف القريبة من انتهاء الصلاحية', [{ t: 'الصنف', k: 'item' }, { t: 'المكان', k: 'loc' }, { t: 'التشغيلة', k: 'no' }, { t: 'تاريخ الانتهاء', k: 'exp' }, { t: 'المتبقي', k: 'days', f: r => `<span class="badge ${r.days <= 3 ? 'r' : 'y'}">${r.days <= 0 ? 'منتهية' : r.days + ' يوم'}</span>` }, { t: 'الكمية', k: 'qty', n: 1 }, { t: 'القيمة بالتكلفة', k: 'val', m: 1 }, { t: 'الإجراء المقترح', k: 'act' }], rows, { foot: Object.assign({ item: 'الإجمالي' }, sumBy(rows, ['val'])) });
  }
  if (tab === 'reorder') {
    const rows = []; BRS().forEach(b => DB.items.forEach(i => { const q = branchStock(b, i.id); rows.push({ id: i.id, br: b, brn: nameOf('branches', b), item: i.name, shelf: r3(stockAt(b + 'S', i.id)), back: r3(stockAt(b + 'B', i.id)), ret: r3(stockAt(b + 'R', i.id)), q: r3(q), min: i.min, max: i.max, st: q <= 0 ? 'نفد' : q <= i.min ? 'تحت حد الطلب' : 'جيد', sug: q <= i.min ? r3(i.max - q) : 0 }); }));
    rows.sort((a, b) => (a.st === 'جيد') - (b.st === 'جيد') || a.q / a.min - b.q / b.min);
    return tabs + dtable('reord', 'حدود الطلب لكل صنف في كل فرع', [{ t: 'الفرع', k: 'brn' }, { t: 'الصنف', k: 'item' }, { t: 'الصالة / البيع', k: 'shelf', n: 1 }, { t: 'الخلفي', k: 'back', n: 1 }, { t: 'المرتجعات (غير متاح للبيع)', k: 'ret', n: 1 }, { t: 'الإجمالي', k: 'q', n: 1 }, { t: 'حد الطلب', k: 'min', f: r => `<input type="number" value="${r.min}" style="width:70px" onchange="put('items',Object.assign({},byId('items','${r.id}'),{min:+this.value}))">` }, { t: 'الحد الأعلى', k: 'max', n: 1 }, { t: 'الحالة', k: 'st', f: r => `<span class="badge ${r.st === 'جيد' ? 'g' : 'r'}">${r.st}</span>` }, { t: 'الكمية المقترحة', k: 'sug', n: 1 }], rows, { btns: `<button class="sm acc" onclick="PSTATE.ptab='suggest';go('purchases')">توليد أوامر شراء آليًا</button>` });
  }
  const mv = DB.moves.filter(m => locs.some(l => l.id === m.from || l.id === m.to)).slice().reverse();
  return tabs + dtable('moves', 'حركة المخزون (استلام – تحويل – جرد – هالك)', [{ t: 'التاريخ', k: 'date' }, { t: 'المستند', k: 'doc' }, { t: 'النوع', k: 'kind' }, { t: 'الصنف', k: 'item' }, { t: 'من', k: 'from' }, { t: 'إلى', k: 'to' }, { t: 'الكمية', k: 'qty', n: 1 }], mv.map(m => ({ date: m.date, doc: m.doc, kind: { open: 'رصيد افتتاحي', grn: 'استلام مشتريات', transfer: 'تحويل', count: 'تسوية جرد', waste: 'هالك/تالف', pret: 'مرتجع مشتريات', ret2shelf: 'إعادة مرتجع للبيع' }[m.kind] || m.kind, item: nameOf('items', m.item), from: m.from ? locName(m.from) : '-', to: m.to ? locName(m.to) : '-', qty: m.qty })));
};
function fefoAlloc(loc, item, qty) { const out = []; let rem = qty; for (const b of batchesAt(loc, item)) { if (rem <= 0) break; if (b.qty <= 0) continue; const t = Math.min(b.qty, rem); out.push([b.batch, r3(t)]); rem -= t; } if (rem > 1e-6) { const bt = DB.batches.filter(b => b.item === item).sort((a, b) => a.exp < b.exp ? 1 : -1)[0]; out.push([bt ? bt.id : '', r3(rem)]); } return out; }

/* ===== التحويلات ===== */
const TRST = { requested: 'طلب تحويل', issued: 'تم الصرف – بالطريق', received: 'تم الاستلام', cancelled: 'ملغى' };
R.transfers = () => {
  const mine = t => !USER.br && !PSTATE.br ? true : BRS().some(b => t.from.startsWith(b) || t.to.startsWith(b));
  const list = DB.transfers.filter(mine).slice().reverse();
  return `<div class="card muted" style="margin-bottom:10px">دورة التحويل: طلب من أمين مخزن الجهة المستلمة ← صرف من الجهة المحولة (تخرج البضاعة إلى «بضاعة بالطريق» بتشغيلاتها FEFO) ← استلام وتأكيد الكميات في الجهة المستلمة. يشمل التحويل من المستودع الرئيسي أو المستودع الفرعي إلى الفروع، وبين الفروع، ومن المخزن الخلفي إلى الرفوف.</div>`
  + dtable('trs', 'أذون التحويل بين المخازن والفروع', [{ t: 'رقم الإذن', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'من', k: 'from' }, { t: 'إلى', k: 'to' }, { t: 'الأصناف', k: 'n' }, { t: 'طالب التحويل', k: 'req' }, { t: 'الحالة', k: 'st', f: r => `<span class="badge ${r.status === 'received' ? 'g' : r.status === 'issued' ? 'y' : 'b'}">${r.st}</span>` }, { t: '', f: r => `<button class="sm sec" onclick="trView('${r.id}')">عرض</button>${r.status === 'requested' ? ` <button class="sm" onclick="trIssue('${r.id}')">صرف</button>` : ''}${r.status === 'issued' ? ` <button class="sm ok" onclick="trRecv('${r.id}')">استلام</button>` : ''}` }], list.map(t => ({ id: t.id, no: t.no, date: t.date, from: locName(t.from), to: locName(t.to), n: t.lines.length, req: nameOf('users', t.reqBy), status: t.status, st: TRST[t.status] })), { btns: '<button class="sm" onclick="trNew()">+ طلب تحويل</button>' });
};
function trLinesHTML() { return `<table class="t" id="trl"><tr><th>الصنف</th><th>الكمية</th><th></th></tr></table><button class="sm sec" onclick="trAddLine()">+ صنف</button>`; }
function trAddLine(item, q) { const tr = document.createElement('tr'); tr.innerHTML = `<td><select class="li">${opts(LS('items'), item)}</select></td><td><input class="lq" type="number" value="${q || 12}" style="width:100px"></td><td><button class="sm bad" onclick="this.closest('tr').remove()">✕</button></td>`; $('#trl').appendChild(tr); }
const readLines = () => $$('#trl tr').slice(1).map(tr => ({ item: $('.li', tr).value, qty: +$('.lq', tr).value })).filter(l => l.qty > 0);
function trNew() {
  const locs = DB.locations.map(l => [l.id, l.name]);
  modal('طلب تحويل جديد', `<div class="frm"><div><label>من</label><select id="tFrom">${opts(locs, 'MW')}</select></div><div><label>إلى</label><select id="tTo">${opts(locs, (USER.br || 'B1') + 'B')}</select></div><div style="grid-column:1/-1"><label>ملاحظات</label><input id="tNote"></div></div><div style="margin-top:10px">${trLinesHTML()}</div><div class="mbtns"><button class="ok" onclick="trSave()">حفظ الطلب</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
  trAddLine('I001', 20); trAddLine('I014', 24);
}
function trSave() { const from = $('#tFrom').value, to = $('#tTo').value; if (from === to) return toast('لا يمكن التحويل لنفس المخزن.', 1); const lines = readLines(); if (!lines.length) return toast('أضف صنفًا.', 1); put('transfers', { id: uid('TR'), no: nextNo('transfers', 'تح-', 5), date: TODAY(), from, to, lines, status: 'requested', reqBy: USER.id, note: $('#tNote').value }); closeM(); toast('تم تسجيل طلب التحويل.'); render(); }
function trIssue(id) {
  const t = byId('transfers', id); const ops = []; const lines = [];
  for (const l of t.lines) { const av = stockAt(t.from, l.item); if (av + 1e-6 < l.qty) return toast('الكمية غير متاحة: ' + nameOf('items', l.item) + ' – المتاح ' + num(av), 1); fefoAlloc(t.from, l.item, l.qty).forEach(([b, q]) => { lines.push({ item: l.item, qty: q, batch: b }); ops.push(['moves', { id: uid('M'), date: TODAY(), from: t.from, to: 'TRANSIT', item: l.item, batch: b, qty: q, doc: t.no, kind: 'transfer' }]); }); }
  ops.push(['transfers', Object.assign({}, t, { lines, status: 'issued', issuedBy: USER.id, issueTs: Date.now() })]); putMany(ops); toast('تم صرف التحويل، والبضاعة الآن «بالطريق».'); render();
}
function trRecv(id) { const t = byId('transfers', id); const ops = t.lines.map(l => ['moves', { id: uid('M'), date: TODAY(), from: 'TRANSIT', to: t.to, item: l.item, batch: l.batch, qty: l.qty, doc: t.no, kind: 'transfer' }]); ops.push(['transfers', Object.assign({}, t, { status: 'received', recvBy: USER.id, recvTs: Date.now() })]); putMany(ops); toast('تم استلام التحويل وإضافته للمخزن.'); render(); }
function trView(id) { const t = byId('transfers', id); const body = `<p>من: <b>${esc(locName(t.from))}</b> إلى: <b>${esc(locName(t.to))}</b> – الحالة: ${TRST[t.status]}</p>` + tableHTML([{ t: 'الصنف', k: 'n' }, { t: 'التشغيلة', k: 'b' }, { t: 'الكمية', k: 'q', n: 1 }], t.lines.map(l => ({ n: nameOf('items', l.item), b: l.batch ? (byId('batches', l.batch) || {}).no || '' : '-', q: l.qty }))) + `<p class="muted">الطالب: ${esc(nameOf('users', t.reqBy))}${t.issuedBy ? ' – الصرف: ' + esc(nameOf('users', t.issuedBy)) : ''}${t.recvBy ? ' – الاستلام: ' + esc(nameOf('users', t.recvBy)) : ''}</p>`; modal('إذن تحويل ' + t.no, body + `<div class="mbtns"><button onclick="openPrint('إذن تحويل ${t.no}',$('#mbox').innerHTML.split('<div class=&quot;mbtns')[0])">طباعة</button></div>`, true); }

/* ===== الجرد والهالك ===== */
R.counts = () => {
  const myLoc = l => !USER.br && !PSTATE.br ? true : BRS().some(b => l.startsWith(b));
  const cRows = DB.counts.filter(c => myLoc(c.loc)).slice().reverse().map(c => { const v = c.lines.reduce((a, l) => a + l[2] * (byId('items', l[0]) || {}).cost, 0); return { id: c.id, no: c.no, date: c.date, loc: locName(c.loc), kind: c.kind === 'spot' ? 'جرد مفاجئ' : 'جرد دوري', dept: nameOf('depts', c.dept), n: c.lines.length, val: r2(v), by: nameOf('users', c.by) }; });
  const w = DB.waste.filter(x => myLoc(x.loc)).slice().reverse();
  return `<div class="kpis">${kpi('قيمة الهالك والتالف (30 يومًا)', money(w.filter(x => x.date >= addD(TODAY(), -29)).reduce((a, x) => a + x.cost, 0)), w.length + ' مستند', 'r')}${kpi('فروقات الجرد (30 يومًا)', money(cRows.reduce((a, r) => a + r.val, 0)), cRows.length + ' جرد', 'o')}</div>`
  + dtable('counts', 'محاضر الجرد وفروقاته', [{ t: 'رقم المحضر', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'المخزن', k: 'loc' }, { t: 'النوع', k: 'kind' }, { t: 'القسم', k: 'dept' }, { t: 'الأصناف بفروق', k: 'n' }, { t: 'قيمة الفروق', k: 'val', m: 1 }, { t: 'القائم بالجرد', k: 'by' }, { t: '', f: r => `<button class="sm sec" onclick="countView('${r.id}')">عرض</button>` }], cRows, { btns: '<button class="sm" onclick="countNew()">+ جرد جديد</button>' })
  + dtable('waste', 'الهالك والتالف', [{ t: 'المستند', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'المكان', k: 'loc' }, { t: 'الصنف', k: 'item' }, { t: 'الكمية', k: 'qty', n: 1 }, { t: 'التكلفة', k: 'cost', m: 1 }, { t: 'السبب', k: 'reason' }, { t: 'بواسطة', k: 'by' }, { t: 'اعتماد', k: 'ap' }], w.map(x => ({ no: x.no, date: x.date, loc: locName(x.loc), item: nameOf('items', x.item), qty: x.qty, cost: x.cost, reason: x.reason, by: nameOf('users', x.by), ap: nameOf('users', x.approvedBy) })), { btns: '<button class="sm" onclick="wasteNew()">+ تسجيل هالك / تالف</button>' });
};
function countNew() {
  const locs = DB.locations.filter(l => !USER.br || l.br === USER.br).map(l => [l.id, l.name]);
  modal('جرد جديد', `<div class="frm"><div><label>المخزن</label><select id="cLoc">${opts(locs, (USER.br || 'B1') + 'S')}</select></div><div><label>القسم</label><select id="cDept">${opts(LS('depts'), 'D02')}</select></div><div><label>نوع الجرد</label><select id="cKind"><option value="periodic">جرد دوري</option><option value="spot">جرد مفاجئ</option></select></div><div style="align-self:end"><button onclick="countLoad()">تحميل الأصناف</button></div></div><div id="cBox" style="margin-top:10px"></div>`, true);
  countLoad();
}
function countLoad() {
  const loc = $('#cLoc').value, d = $('#cDept').value; const its = DB.items.filter(i => i.dept === d);
  $('#cBox').innerHTML = `<div class="muted">أدخل الكمية الفعلية بعد العد. الرصيد الدفتري يظهر للمراجعة (يمكن إخفاؤه للجرد الأعمى).</div><div class="tw" style="max-height:50vh"><table class="t"><tr><th>الصنف</th><th>الرصيد الدفتري</th><th>الفعلي</th></tr>${its.map(i => { const q = r3(stockAt(loc, i.id)); const sim = i.pop > 5 && Math.random() < 0.25 ? r3(q - (i.w ? 0.4 : 1)) : q; return `<tr><td>${esc(i.name)}</td><td>${num(q)}</td><td><input type="number" step="any" class="cq" data-i="${i.id}" data-q="${q}" value="${Math.max(0, sim)}" style="width:100px"></td></tr>`; }).join('')}</table></div><div class="mbtns"><button class="ok" onclick="countPost()">اعتماد الجرد وترحيل الفروق</button></div>`;
}
function countPost() {
  if ($$('.cq').some(e => e.value.trim() === '')) return toast('يرجى إدخال الكمية الفعلية لكل الأصناف قبل الاعتماد (اكتب 0 للصنف غير الموجود).', 1);
  const loc = $('#cLoc').value; const no = nextNo('counts', 'جرد-', 5); const lines = []; const ops = [];
  $$('.cq').forEach(e => { const d = r3(+e.value - +e.dataset.q); if (Math.abs(d) > 1e-6) { lines.push([e.dataset.i, +e.dataset.q, d]); const b = d < 0 ? fefoAlloc(loc, e.dataset.i, -d)[0][0] : (batchesAt(loc, e.dataset.i).slice(-1)[0] || {}).batch || ''; ops.push(['moves', { id: uid('M'), date: TODAY(), from: d < 0 ? loc : null, to: d > 0 ? loc : null, item: e.dataset.i, batch: b, qty: Math.abs(d), doc: no, kind: 'count' }]); } });
  ops.push(['counts', { id: uid('CN'), no, date: TODAY(), loc, kind: $('#cKind').value, dept: $('#cDept').value, status: 'posted', by: USER.id, lines }]);
  putMany(ops); closeM(); toast('تم اعتماد الجرد وترحيل ' + lines.length + ' فرق.'); render();
}
function countView(id) { const c = byId('counts', id); modal('محضر ' + c.no, tableHTML([{ t: 'الصنف', k: 'n' }, { t: 'الدفتري', k: 'b', n: 1 }, { t: 'الفرق', k: 'd', n: 1 }, { t: 'قيمة الفرق', k: 'v', m: 1 }], c.lines.map(l => ({ n: nameOf('items', l[0]), b: l[1], d: l[2], v: r2(l[2] * byId('items', l[0]).cost) }))) + `<div class="mbtns"><button onclick="openPrint('محضر جرد ${c.no} – ${esc(locName(c.loc))}',$('#mbox table').outerHTML)">طباعة</button></div>`); }
function wasteNew() {
  const locs = DB.locations.filter(l => !USER.br || l.br === USER.br).map(l => [l.id, l.name]);
  modal('تسجيل هالك / تالف', formHTML([{ k: 'loc', t: 'المكان', type: 'select', opts: locs }, { k: 'item', t: 'الصنف', type: 'select', opts: LS('items') }, { k: 'qty', t: 'الكمية', type: 'number', req: 1 }, { k: 'reason', t: 'السبب', type: 'select', opts: [['منتهي الصلاحية', 'منتهي الصلاحية'], ['تالف (كسر/تسريب)', 'تالف (كسر/تسريب)'], ['هالك تجهيز', 'هالك تجهيز (لحوم/خضار)'], ['تالف (خضار)', 'تالف (خضار وفاكهة)'], ['سرقة/فقد', 'سرقة أو فقد']] }, { k: 'approvedBy', t: 'المعتمد', type: 'select', opts: DB.users.filter(u => ['manager', 'gm'].includes(u.role)).map(u => [u.id, u.name]) }]) + `<div class="mbtns"><button class="ok" onclick="wasteSave()">حفظ وخصم من المخزون</button></div>`);
}
function wasteSave() { try { const o = readForm([{ k: 'loc' }, { k: 'item' }, { k: 'qty', type: 'number', req: 1, t: 'الكمية' }, { k: 'reason' }, { k: 'approvedBy' }]); const it = byId('items', o.item); const no = nextNo('waste', 'هلك-', 4); const ops = fefoAlloc(o.loc, o.item, o.qty).map(([b, q]) => ['moves', { id: uid('M'), date: TODAY(), from: o.loc, to: null, item: o.item, batch: b, qty: q, doc: no, kind: 'waste' }]); ops.push(['waste', Object.assign({ id: uid('WS'), no, date: TODAY(), cost: r2(o.qty * it.cost), by: USER.id }, o)]); putMany(ops); closeM(); toast('تم تسجيل الهالك.'); render(); } catch (e) { toast(e.message, 1); } }

/* ===== المشتريات والموردون ===== */
R.purchases = () => {
  const tab = PSTATE.ptab || 'po';
  const tabs = `<div class="tabs">${[['po', 'أوامر الشراء'], ['grn', 'استلام البضاعة والمطابقة'], ['suggest', 'اقتراح أوامر شراء آليًا'], ['ret', 'مرتجعات الشراء'], ['sup', 'حسابات الموردين وأعمار المستحقات']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="PSTATE.ptab='${k}';render()">${l}</button>`).join('')}</div>`;
  if (tab === 'po') return tabs + dtable('po', 'أوامر الشراء', [{ t: 'رقم الأمر', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'المورد', k: 'sup' }, { t: 'جهة الاستلام', k: 'to' }, { t: 'الأصناف', k: 'n' }, { t: 'القيمة', k: 'total', m: 1 }, { t: 'المصدر', k: 'src' }, { t: 'الحالة', k: 'st', f: r => `<span class="badge ${r.status === 'received' ? 'g' : 'y'}">${r.st}</span>` }, { t: '', f: r => `<button class="sm sec" onclick="poView('${r.id}')">عرض</button>${r.status === 'open' ? ` <button class="sm ok" onclick="grnNew('${r.id}')">استلام</button>` : ''}` }], DB.pos.slice().reverse().map(p => ({ id: p.id, no: p.no, date: p.date, sup: nameOf('suppliers', p.sup), to: locName(p.to), n: p.lines.length, total: p.total, src: p.auto ? 'اقتراح آلي' : 'يدوي', status: p.status, st: p.status === 'received' ? 'تم الاستلام' : 'مفتوح' })), { btns: '<button class="sm" onclick="poNew()">+ أمر شراء</button>' });
  if (tab === 'grn') return tabs + dtable('grn', 'أذون استلام البضاعة', [{ t: 'رقم الإذن', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'أمر الشراء', k: 'po' }, { t: 'المورد', k: 'sup' }, { t: 'فاتورة المورد', k: 'inv' }, { t: 'المخزن', k: 'to' }, { t: 'القيمة', k: 'total', m: 1 }, { t: 'المطابقة', k: 'match', f: r => `<span class="badge ${r.match === 'مطابق' ? 'g' : 'r'}">${r.match}</span>` }, { t: 'المستلم', k: 'by' }], DB.grns.slice().reverse().map(g => ({ no: g.no, date: g.date, po: (byId('pos', g.po) || {}).no, sup: nameOf('suppliers', g.sup), inv: g.supInv, to: locName(g.to), total: g.total, match: g.match, by: nameOf('users', g.user) })));
  if (tab === 'suggest') {
    const groups = {}; BRS().forEach(b => reorderList(b).forEach(r => { if (r.it.w) return; const k = r.it.sup; (groups[k] = groups[k] || []).push({ b, ...r }); }));
    return tabs + `<div class="card muted" style="margin-bottom:10px">يقترح النظام أوامر الشراء آليًا من الأصناف التي نقص رصيدها عن حد الطلب في كل فرع، مجمعة حسب المورد الرئيسي، بكميات تعيد الرصيد إلى الحد الأعلى مقربة لأقرب كرتونة.</div>` + (Object.keys(groups).map(sid => { const L = groups[sid]; const tot = L.reduce((a, r) => a + Math.ceil(r.need / (r.it.cpc || 1)) * (r.it.cpc || 1) * r.it.cost, 0); return `<div class="card" style="margin-bottom:10px"><h3>${esc(nameOf('suppliers', sid))}<span class="sp"></span><b>${money(tot)} ${CUR}</b><button class="sm ok" onclick="poFromSuggest('${sid}')">إنشاء أمر الشراء</button></h3><table class="t"><tr><th>الصنف</th><th>الفرع</th><th>الرصيد</th><th>حد الطلب</th><th>الكمية المقترحة (كراتين)</th></tr>${L.map(r => `<tr><td>${esc(r.it.name)}</td><td>${esc(nameOf('branches', r.b))}</td><td class="dn">${num(r.q)}</td><td>${r.it.min}</td><td>${Math.ceil(r.need / (r.it.cpc || 1))} كرتونة = ${Math.ceil(r.need / (r.it.cpc || 1)) * (r.it.cpc || 1)} ${esc(r.it.unit)}</td></tr>`).join('')}</table></div>`; }).join('') || '<div class="card">لا توجد نواقص حاليًا.</div>');
  }
  if (tab === 'ret') return tabs + dtable('pret', 'مرتجعات المشتريات', [{ t: 'الرقم', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'المورد', k: 'sup' }, { t: 'من مخزن', k: 'from' }, { t: 'الأصناف', k: 'items' }, { t: 'القيمة', k: 'total', m: 1 }, { t: 'السبب', k: 'reason' }], DB.preturns.slice().reverse().map(p => ({ no: p.no, date: p.date, sup: nameOf('suppliers', p.sup), from: locName(p.from), items: p.lines.map(l => nameOf('items', l.item) + ' × ' + l.qty).join('، '), total: p.total, reason: p.reason })), { btns: '<button class="sm" onclick="pretNew()">+ مرتجع شراء</button>' });
  const rows = DB.suppliers.map(s => { const a = supAging(s.id); return { id: s.id, name: s.name, phone: s.phone, terms: s.terms ? s.terms + ' يوم' : 'نقدي', bal: supBal(s.id), a0: r2(a.a0), a30: r2(a.a30), a60: r2(a.a60), a90: r2(a.a90), over: r2(a.overdue) }; });
  return tabs + dtable('sups', 'حسابات الموردين وأعمار المستحقات', [{ t: 'المورد', k: 'name' }, { t: 'الهاتف', k: 'phone' }, { t: 'شروط السداد', k: 'terms' }, { t: 'الرصيد المستحق', k: 'bal', m: 1 }, { t: 'حتى 30 يومًا', k: 'a0', m: 1 }, { t: '31–60', k: 'a30', m: 1 }, { t: '61–90', k: 'a60', m: 1 }, { t: 'أكثر من 90', k: 'a90', m: 1 }, { t: 'متأخر عن موعده', k: 'over', m: 1, f: r => `<b class="${r.over > 0 ? 'dn' : ''}">${money(r.over)}</b>` }, { t: '', f: r => `<button class="sm sec" onclick="supStmt('${r.id}')">كشف حساب</button> <button class="sm" onclick="supPay('${r.id}')">سداد</button>` }], rows, { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['bal', 'a0', 'a30', 'a60', 'a90', 'over'])) });
};
function poNew(sup, lines, to) {
  modal('أمر شراء جديد', `<div class="frm"><div><label>المورد</label><select id="pSup">${opts(LS('suppliers'), sup)}</select></div><div><label>جهة الاستلام</label><select id="pTo">${opts(DB.locations.filter(l => l.kind !== 'shelf').map(l => [l.id, l.name]), to || 'MW')}</select></div></div><div style="margin-top:10px">${trLinesHTML()}</div><div class="mbtns"><button class="ok" onclick="poSave()">حفظ أمر الشراء</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
  (lines || [{ item: 'I001', qty: 100 }]).forEach(l => trAddLine(l.item, l.qty));
  window._poAuto = !!lines;
}
function poSave() { const lines = readLines().map(l => ({ item: l.item, qty: l.qty, cost: byId('items', l.item).cost })); if (!lines.length) return toast('أضف صنفًا.', 1); put('pos', { id: uid('PO'), no: nextNo('pos', 'أش-', 5), date: TODAY(), sup: $('#pSup').value, to: $('#pTo').value, lines, total: r2(lines.reduce((a, l) => a + l.qty * l.cost, 0)), status: 'open', user: USER.id, auto: window._poAuto }); closeM(); PSTATE.ptab = 'po'; toast('تم حفظ أمر الشراء.'); render(); }
function poFromSuggest(sid) { const m = {}; BRS().forEach(b => reorderList(b).forEach(r => { if (r.it.sup !== sid || r.it.w) return; m[r.it.id] = (m[r.it.id] || 0) + Math.ceil(r.need / (r.it.cpc || 1)) * (r.it.cpc || 1); })); poNew(sid, Object.entries(m).map(([item, qty]) => ({ item, qty })), BRS().length === 1 ? BRS()[0] + 'B' : 'MW'); }
function poView(id) { const p = byId('pos', id); const body = `<p>المورد: <b>${esc(nameOf('suppliers', p.sup))}</b> – جهة الاستلام: ${esc(locName(p.to))} – التاريخ ${p.date}</p>` + tableHTML([{ t: 'الصنف', k: 'n' }, { t: 'الكمية', k: 'q', n: 1 }, { t: 'سعر الشراء', k: 'c', m: 1 }, { t: 'الإجمالي', k: 't', m: 1 }], p.lines.map(l => ({ n: nameOf('items', l.item), q: l.qty, c: l.cost, t: r2(l.qty * l.cost) })), { n: 'الإجمالي', t: p.total }); modal('أمر شراء ' + p.no, body + `<div class="mbtns"><button onclick="openPrint('أمر شراء ${p.no}',$('#mbox').innerHTML.split('<div class=&quot;mbtns')[0].replace(/<h2>.*?<\\/h2>/,''))">طباعة PDF</button></div>`, true); }
function grnNew(id) {
  const p = byId('pos', id);
  modal('استلام بضاعة – ' + p.no, `<div class="frm"><div><label>رقم فاتورة المورد</label><input id="gInv"></div><div><label>المخزن</label><input value="${esc(locName(p.to))}" disabled></div></div><table class="t" style="margin-top:10px"><tr><th>الصنف</th><th>المطلوب</th><th>المستلم فعليًا</th><th>رقم التشغيلة</th><th>تاريخ الانتهاء</th></tr>${p.lines.map((l, i) => { const it = byId('items', l.item); return `<tr><td>${esc(it.name)}</td><td>${l.qty}</td><td><input class="gq" data-i="${i}" type="number" value="${l.qty}" style="width:90px"></td><td><input class="gb" value="L${Math.floor(Math.random() * 900000 + 100000)}" style="width:110px"></td><td><input class="ge" type="date" value="${addD(TODAY(), Math.max(it.shelf, 20))}" style="width:150px"></td></tr>`; }).join('')}</table><div class="muted" style="margin-top:6px">المطابقة الثلاثية: أمر الشراء ↔ الكمية المستلمة ↔ فاتورة المورد. أي فرق يظهر في حالة الإذن.</div><div class="mbtns"><button class="ok" onclick="grnSave('${id}')">اعتماد الاستلام</button></div>`, true);
}
function grnSave(id) {
  const p = byId('pos', id); const inv = $('#gInv').value.trim(); if (!inv) return toast('يرجى إدخال رقم فاتورة المورد.', 1);
  const no = nextNo('grns', 'است-', 5); const ops = []; const gl = [];
  $$('.gq').forEach((e, k) => { const l = p.lines[+e.dataset.i]; const q = +e.value; if (!(q > 0)) return; const bt = { id: uid('BT'), item: l.item, no: $$('.gb')[k].value, exp: $$('.ge')[k].value, recv: TODAY() }; ops.push(['batches', bt]); ops.push(['moves', { id: uid('M'), date: TODAY(), from: null, to: p.to, item: l.item, batch: bt.id, qty: q, doc: no, kind: 'grn' }]); gl.push({ item: l.item, ordered: l.qty, qty: q, cost: l.cost, batch: bt.id }); });
  ops.push(['grns', { id: uid('GR'), no, po: p.id, date: TODAY(), sup: p.sup, to: p.to, lines: gl, total: r2(gl.reduce((a, l) => a + l.qty * l.cost, 0)), supInv: inv, user: USER.id, match: gl.every(l => l.qty === l.ordered) && gl.length === p.lines.length ? 'مطابق' : 'فرق في الكمية' }]);
  ops.push(['pos', Object.assign({}, p, { status: 'received' })]); putMany(ops); closeM(); PSTATE.ptab = 'grn'; toast('تم الاستلام وإضافة الكميات للمخزن وحساب المورد.'); DEEB.notify('📦 بضاعة واردة ' + no + '\nالمورد: ' + nameOf('suppliers', p.sup) + ' – فاتورة ' + inv + '\nجهة الاستلام: ' + locName(p.to) + '\nالقيمة: ' + money(r2(gl.reduce((a, l) => a + l.qty * l.cost, 0))) + ' ' + CUR + '\nالمستلم: ' + USER.name); render();
}
function pretNew() { modal('مرتجع مشتريات', formHTML([{ k: 'sup', t: 'المورد', type: 'select', opts: LS('suppliers') }, { k: 'from', t: 'من مخزن', type: 'select', opts: DB.locations.map(l => [l.id, l.name]) }, { k: 'item', t: 'الصنف', type: 'select', opts: LS('items') }, { k: 'qty', t: 'الكمية', type: 'number', req: 1 }, { k: 'reason', t: 'السبب', wide: 1 }]) + `<div class="mbtns"><button class="ok" onclick="pretSave()">حفظ</button></div>`); }
function pretSave() { try { const o = readForm([{ k: 'sup' }, { k: 'from' }, { k: 'item' }, { k: 'qty', type: 'number', req: 1, t: 'الكمية' }, { k: 'reason' }]); const it = byId('items', o.item); const no = nextNo('preturns', 'مرش-', 5); const ops = fefoAlloc(o.from, o.item, o.qty).map(([b, q]) => ['moves', { id: uid('M'), date: TODAY(), from: o.from, to: null, item: o.item, batch: b, qty: q, doc: no, kind: 'pret' }]); ops.push(['preturns', { id: uid('PRT'), no, date: TODAY(), sup: o.sup, from: o.from, lines: [{ item: o.item, qty: o.qty, cost: it.cost }], total: r2(o.qty * it.cost), reason: o.reason }]); putMany(ops); closeM(); toast('تم تسجيل مرتجع الشراء.'); render(); } catch (e) { toast(e.message, 1); } }
function supStmt(id) { const tx = supTx(id); const html = tableHTML([{ t: 'التاريخ', k: 'date' }, { t: 'البيان', k: 'desc' }, { t: 'مدين (سداد/مرتجع)', k: 'debit', m: 1 }, { t: 'دائن (مشتريات)', k: 'credit', m: 1 }, { t: 'الرصيد', k: 'bal', m: 1 }], tx); modal('كشف حساب المورد: ' + nameOf('suppliers', id), `<div class="tw">${html}</div><div class="mbtns"><button onclick="openPrint('كشف حساب المورد: ${esc(nameOf('suppliers', id))}',$('#mbox .tw').innerHTML)">طباعة PDF</button><button class="sec" onclick="exportXLS('كشف حساب ${esc(nameOf('suppliers', id))}',[{t:'التاريخ',k:'date'},{t:'البيان',k:'desc'},{t:'مدين',k:'debit',m:1},{t:'دائن',k:'credit',m:1},{t:'الرصيد',k:'bal',m:1}],supTx('${id}'))">إكسيل</button></div>`, true); }
function supPay(id) { modal('سداد للمورد: ' + nameOf('suppliers', id), `<p>الرصيد المستحق: <b>${money(supBal(id))}</b></p>` + formHTML([{ k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'acct', t: 'من حساب', type: 'select', opts: DB.accounts.map(a => [a.id, a.name]) }, { k: 'note', t: 'البيان', wide: 1 }]) + `<div class="mbtns"><button class="ok" onclick="supPaySave('${id}')">حفظ السداد</button></div>`); }
function supPaySave(id) { try { const o = readForm([{ k: 'amount', type: 'number', req: 1, t: 'المبلغ' }, { k: 'acct' }, { k: 'note' }]); const no = nextNo('supPays', 'سد-', 4); putMany([['supPays', { id: uid('SPY'), no, date: TODAY(), sup: id, amount: o.amount, acct: o.acct, note: o.note }], ['treasury', { id: uid('T'), date: TODAY(), ts: Date.now(), acct: o.acct, dir: -1, amount: o.amount, cat: 'سداد مورد', ref: id, note: nameOf('suppliers', id) }]]); closeM(); toast('تم تسجيل السداد.'); DEEB.notify('🏦 سداد مورد ' + no + '\nالمورد: ' + nameOf('suppliers', id) + '\nالمبلغ: ' + money(o.amount) + ' ' + CUR + '\nمن خزينة/حساب: ' + nameOf('accounts', o.acct) + '\nرصيد المورد بعد السداد: ' + money(supBal(id))); render(); } catch (e) { toast(e.message, 1); } }

/* ===== العملاء ===== */
R.customers = () => {
  const tab = PSTATE.ctab || 'credit'; const m0 = addD(TODAY(), -29);
  const tabs = `<div class="tabs"><button class="${tab === 'loyal' ? 'on' : ''}" onclick="PSTATE.ctab='loyal';render()">برنامج الولاء والنقاط</button><button class="${tab === 'credit' ? 'on' : ''}" onclick="PSTATE.ctab='credit';render()">عملاء الجملة والتوزيع (موزعون – صيدليات وسوبر ماركت – محلات)</button></div>`;
  const spend = {}; DB.sales.forEach(s => { if (s.cust && s.date >= m0 && inBr(s.br)) { const o = spend[s.cust] || (spend[s.cust] = { n: 0, v: 0, last: '' }); o.n += s.kind === 'S' ? 1 : 0; o.v += s.kind === 'S' ? s.total : -s.total; if (s.date > o.last) o.last = s.date; } });
  if (tab === 'loyal') {
    const list = DB.customers.filter(c => c.kind === 'loyal' && (!USER.br && !PSTATE.br || inBr(c.br) || spend[c.id]));
    const rows = list.map(c => ({ id: c.id, name: c.name, phone: c.phone, br: nameOf('branches', c.br), tier: c.tier, points: c.points, val: r2(c.points * S().loyalty.pointValue), n: (spend[c.id] || {}).n || 0, v: r2((spend[c.id] || {}).v || 0), last: (spend[c.id] || {}).last || '-', since: c.since })).sort((a, b) => b.v - a.v);
    const tiers = { 'ذهبي': 0, 'فضي': 0, 'برونزي': 0 }; list.forEach(c => tiers[c.tier] = (tiers[c.tier] || 0) + 1);
    return tabs + `<div class="kpis">${kpi('أعضاء برنامج الولاء', num(list.length), 'ذهبي ' + tiers['ذهبي'] + ' – فضي ' + tiers['فضي'] + ' – برونزي ' + tiers['برونزي'], 'o')}${kpi('إجمالي النقاط القائمة', num(list.reduce((a, c) => a + c.points, 0)), 'تعادل ' + money(list.reduce((a, c) => a + c.points, 0) * S().loyalty.pointValue) + ' ' + CUR + ' التزام', 'y')}${kpi('مشتريات الأعضاء (30 يومًا)', kfmt(rows.reduce((a, r) => a + r.v, 0)), '', 'g')}${kpi('قواعد البرنامج', '1 نقطة / ' + S().loyalty.earnPer + ' ' + CUR, 'النقطة = ' + S().loyalty.pointValue + ' ' + CUR + ' – الحد الأدنى للاستبدال ' + S().loyalty.minRedeem)}</div>`
      + dtable('loyal', 'عملاء برنامج الولاء', [{ t: 'العميل', k: 'name' }, { t: 'الموبايل', k: 'phone' }, { t: 'الفرع', k: 'br' }, { t: 'الفئة', k: 'tier', f: r => `<span class="badge ${r.tier === 'ذهبي' ? 'y' : r.tier === 'فضي' ? 'b' : ''}">${r.tier}</span>` }, { t: 'النقاط', k: 'points', n: 1 }, { t: 'قيمتها', k: 'val', m: 1 }, { t: 'زيارات 30 يومًا', k: 'n', n: 1 }, { t: 'مشتريات 30 يومًا', k: 'v', m: 1 }, { t: 'آخر زيارة', k: 'last' }, { t: 'عضو منذ', k: 'since' }], rows);
  }
  const cf = PSTATE.ccls || '';
  const rows = DB.customers.filter(c => c.kind === 'credit' && (!cf || c.cls === cf)).map(c => ({ id: c.id, name: c.name, phone: c.phone, cls: TIERS[c.cls] || '-', rep: c.rep ? nameOf('users', c.rep) : 'شباك الجملة', br: nameOf('branches', c.br), limit: c.limit, bal: custBal(c.id), avail: r2(c.limit - custBal(c.id)), terms: c.terms + ' يوم', v: r2((spend[c.id] || {}).v || 0) }));
  const kk = rows.reduce((a, r) => a + r.bal, 0);
  return tabs + `<div class="kpis">${kpi('عملاء الجملة', num(rows.length), Object.keys(TIERS).map(k => TIERS[k] + ' ' + DB.customers.filter(c => c.cls === k).length).join(' – '), 'b')}${kpi('إجمالي المديونيات', money(kk), 'من حدود ائتمان ' + kfmt(rows.reduce((a, r) => a + r.limit, 0)), 'r')}${kpi('مبيعات الجملة (30 يومًا)', kfmt(rows.reduce((a, r) => a + r.v, 0)), '', 'g')}${kpi('عملاء تجاوزوا 80% من الحد', num(rows.filter(r => r.bal > r.limit * 0.8).length), 'يتطلب البيع لهم موافقة المدير', 'o')}</div><div class="tabs">${[['', 'الكل']].concat(Object.entries(TIERS)).map(([k, l]) => `<button class="${cf === k ? 'on' : ''}" onclick="PSTATE.ccls='${k}';render()">${l}</button>`).join('')}</div>` + dtable('credit', 'عملاء الجملة – الشرائح وحدود الائتمان والأرصدة', [{ t: 'العميل', k: 'name' }, { t: 'الهاتف', k: 'phone' }, { t: 'الشريحة', k: 'cls' }, { t: 'المندوب', k: 'rep' }, { t: 'حد الائتمان', k: 'limit', m: 1 }, { t: 'الرصيد المستحق', k: 'bal', m: 1 }, { t: 'المتاح', k: 'avail', m: 1 }, { t: 'مدة السداد', k: 'terms' }, { t: 'مشتريات 30 يومًا', k: 'v', m: 1 }, { t: '', f: r => `<button class="sm sec" onclick="custStmt('${r.id}')">كشف حساب</button> <button class="sm" onclick="custPay('${r.id}')">تحصيل</button>` }], rows, { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['limit', 'bal', 'avail', 'v'])), btns: `<button class="sm" onclick="custNew()">+ عميل جملة جديد</button><button class="sm sec" style="display:none" onclick="crudModal('customers','عميل آجل جديد',[{k:'name',t:'الاسم',req:1},{k:'phone',t:'الهاتف'},{k:'limit',t:'حد الائتمان',type:'number',req:1},{k:'terms',t:'مدة السداد (يوم)',type:'number',def:30},{k:'br',t:'الفرع',type:'select',opts:()=>LS('branches')}],{id:uid('K'),kind:'credit',points:0,opening:0},()=>render())">+ عميل آجل</button>` });
};
function custNew() {
  crudModal('customers', 'عميل جملة جديد', [{ k: 'name', t: 'الاسم / اسم المحل', req: 1, wide: 1 }, { k: 'phone', t: 'الموبايل (واتساب)', req: 1 }, { k: 'cls', t: 'الشريحة', type: 'select', opts: Object.entries(TIERS) }, { k: 'rep', t: 'المندوب المسؤول', type: 'select', opts: () => [['', 'شباك الجملة (بدون مندوب)']].concat(DB.users.filter(u => u.role === 'rep').map(u => [u.id, u.name])) }, { k: 'limit', t: 'حد الائتمان', type: 'number', req: 1 }, { k: 'terms', t: 'مدة السداد (يوم)', type: 'number', def: 30 }, { k: 'addr', t: 'العنوان', wide: 1 }], { id: 'K' + pad(DB.customers.filter(c => c.kind === 'credit').length + 1, 3), kind: 'credit', br: 'BW', points: 0, opening: 0, openingDate: TODAY() }, () => render(), o => { if (!/^01\d{9}$/.test(o.phone)) throw new Error('رقم الموبايل يجب أن يكون 11 رقمًا ويبدأ بـ 01.'); if (DB.customers.some(c => c.phone === o.phone)) throw new Error('رقم الموبايل مسجل لعميل آخر.'); o.rep = o.rep || null; });
}
function custStmt(id) { const html = tableHTML([{ t: 'التاريخ', k: 'date' }, { t: 'البيان', k: 'desc' }, { t: 'مدين', k: 'debit', m: 1 }, { t: 'دائن', k: 'credit', m: 1 }, { t: 'الرصيد', k: 'bal', m: 1 }], custTx(id)); const c = byId('customers', id); modal('كشف حساب: ' + c.name, `<p>حد الائتمان ${money(c.limit)} – الرصيد ${money(custBal(id))}</p><div class="tw">${html}</div><div class="mbtns"><button onclick="openPrint('كشف حساب العميل: ${esc(c.name)}',$('#mbox .tw').innerHTML)">طباعة PDF</button><button class="sec" onclick="exportXLS('كشف حساب ${esc(c.name)}',[{t:'التاريخ',k:'date'},{t:'البيان',k:'desc'},{t:'مدين',k:'debit',m:1},{t:'دائن',k:'credit',m:1},{t:'الرصيد',k:'bal',m:1}],custTx('${id}'))">إكسيل</button></div>`, true); }
function custPay(id) { modal('تحصيل من: ' + nameOf('customers', id), `<p>الرصيد: <b>${money(custBal(id))}</b></p>` + formHTML([{ k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'acct', t: 'إلى حساب', type: 'select', opts: DB.accounts.map(a => [a.id, a.name]) }, { k: 'note', t: 'البيان (نقدي / شيك رقم ...)', wide: 1 }]) + `<div class="mbtns"><button class="ok" onclick="custPaySave('${id}')">حفظ</button></div>`); }
function custPaySave(id) { try { const o = readForm([{ k: 'amount', type: 'number', req: 1, t: 'المبلغ' }, { k: 'acct' }, { k: 'note' }]); const no = nextNo('custPays', 'تحص-', 4); putMany([['custPays', { id: uid('CPY'), no, date: TODAY(), cust: id, amount: o.amount, acct: o.acct, note: o.note }], ['treasury', { id: uid('T'), date: TODAY(), ts: Date.now(), acct: o.acct, dir: 1, amount: o.amount, cat: 'تحصيل عميل جملة', ref: id, note: nameOf('customers', id) }]]); closeM(); toast('تم التحصيل.'); DEEB.notify('💵 تحصيل من عميل ' + no + '\n' + nameOf('customers', id) + '\nالمبلغ: ' + money(o.amount) + ' ' + CUR + ' – إلى: ' + nameOf('accounts', o.acct)); render(); } catch (e) { toast(e.message, 1); } }

/* ===== الخزائن والبنوك والمصروفات ===== */
R.treasury = () => {
  const tab = PSTATE.ttab || 'acc';
  const accs = DB.accounts.filter(a => USER.br ? a.br === USER.br : PSTATE.br ? a.br === PSTATE.br : true);
  const tabs = `<div class="tabs">${[['acc', 'الأرصدة والحركات'], ['exp', 'مصروفات الفروع'], ['gl', 'الحسابات العامة (ميزان مراجعة مختصر)']].filter(t => t[0] !== 'gl' || !USER.br).map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="PSTATE.ttab='${k}';render()">${l}</button>`).join('')}</div>`;
  if (tab === 'acc') {
    const sel = PSTATE.acct || (accs[0] || {}).id;
    const mv = DB.treasury.filter(t => t.acct === sel).sort((a, b) => a.ts - b.ts); let bal = 0; const rows = mv.map(t => { bal = r2(bal + t.dir * t.amount); return { date: t.date, cat: t.cat, note: t.note || '', inn: t.dir > 0 ? t.amount : 0, out: t.dir < 0 ? t.amount : 0, bal }; }).reverse();
    return tabs + `<div class="kpis">${accs.map(a => `<div class="kpi ${a.kind === 'bank' ? 'b' : a.kind === 'wallet' ? 'o' : 'g'}" style="cursor:pointer;${a.id === sel ? 'outline:2px solid var(--acc)' : ''}" onclick="PSTATE.acct='${a.id}';render()"><small>${esc(a.name)}</small><b>${money(acctBal(a.id))}</b><i>${a.kind === 'bank' ? 'حساب بنكي' : a.kind === 'wallet' ? 'محفظة إلكترونية' : 'خزينة نقدية'}</i></div>`).join('')}</div>`
      + dtable('trx', 'حركة: ' + nameOf('accounts', sel), [{ t: 'التاريخ', k: 'date' }, { t: 'البند', k: 'cat' }, { t: 'البيان', k: 'note' }, { t: 'وارد', k: 'inn', m: 1 }, { t: 'منصرف', k: 'out', m: 1 }, { t: 'الرصيد', k: 'bal', m: 1 }], rows, { btns: `<button class="sm" onclick="xferNew()">تحويل / إيداع بين الحسابات</button>` });
  }
  if (tab === 'exp') {
    const list = DB.expenses.filter(e => inBr(e.br)).slice().reverse(); const byCat = {}; list.forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + e.amount);
    return tabs + `<div class="grid g23"><div class="card"><h3>المصروفات حسب البند</h3>${bars(Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v })))}</div>` + dtable('exps', 'مصروفات الفروع', [{ t: 'الرقم', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'الفرع', k: 'br' }, { t: 'البند', k: 'cat' }, { t: 'المبلغ', k: 'amount', m: 1 }, { t: 'من حساب', k: 'acct' }, { t: 'البيان', k: 'note' }, { t: 'بواسطة', k: 'user' }], list.map(e => ({ no: e.no, date: e.date, br: nameOf('branches', e.br), cat: e.cat, amount: e.amount, acct: nameOf('accounts', e.acct), note: e.note, user: nameOf('users', e.user) })), { foot: { no: 'الإجمالي', amount: r2(list.reduce((a, e) => a + e.amount, 0)) }, btns: '<button class="sm" onclick="expNew()">+ مصروف</button>' }) + '</div>';
  }
  const m0 = addD(TODAY(), -29); const T = totals(DB.sales.filter(s => s.date >= m0)); const ex = DB.expenses.filter(e => e.date >= m0).reduce((a, e) => a + e.amount, 0); const ws = DB.waste.filter(w => w.date >= m0).reduce((a, w) => a + w.cost, 0);
  const visaFee = r2(DB.sales.filter(s => s.date >= m0).reduce((a, s) => a + (s.kind === 'R' ? -1 : 1) * (s.pays.visa || 0), 0) * 0.015);
  const cash = DB.accounts.reduce((a, x) => a + acctBal(x.id), 0); const ar = DB.customers.filter(c => c.kind === 'credit').reduce((a, c) => a + custBal(c.id), 0); const ap = DB.suppliers.reduce((a, s) => a + supBal(s.id), 0);
  const inv = DB.locations.reduce((a, l) => a + DB.items.reduce((b, i) => b + Math.max(0, stockAt(l.id, i.id)) * i.cost, 0), 0) + DB.items.reduce((b, i) => b + Math.max(0, stockAt('TRANSIT', i.id)) * i.cost, 0);
  const pts = DB.customers.reduce((a, c) => a + (c.points || 0), 0) * S().loyalty.pointValue;
  const rows = [['إيرادات المبيعات (30 يومًا)', '', T.net], ['تكلفة المبيعات', T.cost, ''], ['مجمل الربح', '', T.profit], ['المصروفات التشغيلية', ex, ''], ['عمولات البطاقات البنكية (تقديري 1.5%)', visaFee, ''], ['الهالك والتالف', ws, ''], ['صافي ربح الفترة (تقديري)', '', r2(T.profit - ex - visaFee - ws)], ['—', '', ''], ['النقدية بالخزائن والبنوك والمحافظ', cash, ''], ['المخزون بالتكلفة (كل المخازن)', r2(inv), ''], ['ذمم العملاء الآجل', ar, ''], ['أرصدة الموردين المستحقة', '', ap], ['التزام نقاط الولاء القائمة', '', r2(pts)]].map(r => ({ a: r[0], d: r[1] === '' ? '' : r2(r[1]), c: r[2] === '' ? '' : r2(r[2]) }));
  return tabs + dtable('gl', 'ملخص الحسابات العامة للسلسلة', [{ t: 'البند', k: 'a', f: r => r.a === '—' ? '<hr>' : `<b>${esc(r.a)}</b>` }, { t: 'مدين', k: 'd', f: r => r.d === '' ? '' : money(r.d) }, { t: 'دائن', k: 'c', f: r => r.c === '' ? '' : money(r.c) }], rows);
};
function expNew() { const accs = DB.accounts.filter(a => !USER.br || a.br === USER.br).map(a => [a.id, a.name]); modal('مصروف جديد', formHTML([{ k: 'br', t: 'الفرع', type: 'select', opts: DB.branches.filter(b => !USER.br || b.id === USER.br).map(b => [b.id, b.name]) }, { k: 'cat', t: 'البند', type: 'select', opts: ['إيجار', 'كهرباء', 'مياه', 'رواتب', 'صيانة', 'أكياس وتغليف', 'نثريات', 'نقل', 'دعاية وإعلان', 'ورق إيصالات حرارية'].map(x => [x, x]) }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'acct', t: 'من حساب', type: 'select', opts: accs }, { k: 'note', t: 'البيان', wide: 1 }]) + `<div class="mbtns"><button class="ok" onclick="expSave()">حفظ</button></div>`); }
function expSave() { try { const o = readForm([{ k: 'br' }, { k: 'cat' }, { k: 'amount', type: 'number', req: 1, t: 'المبلغ' }, { k: 'acct' }, { k: 'note' }]); const e = Object.assign({ id: uid('E'), no: nextNo('expenses', 'مص-', 4), date: TODAY(), user: USER.id }, o); putMany([['expenses', e], ['treasury', { id: uid('T'), date: e.date, ts: Date.now(), acct: e.acct, dir: -1, amount: e.amount, cat: 'مصروف: ' + e.cat, ref: e.id, note: e.note }]]); closeM(); toast('تم تسجيل المصروف.'); DEEB.notify('💸 مصروف ' + e.no + '\n' + nameOf('branches', e.br) + '\nالبند: ' + e.cat + '\nالمبلغ: ' + money(e.amount) + ' ' + CUR + '\nمن حساب: ' + nameOf('accounts', e.acct) + (e.note ? '\nالبيان: ' + e.note : '')); render(); } catch (e) { toast(e.message, 1); } }
function xferNew() { modal('تحويل بين الحسابات', formHTML([{ k: 'from', t: 'من', type: 'select', opts: DB.accounts.map(a => [a.id, a.name]) }, { k: 'to', t: 'إلى', type: 'select', opts: DB.accounts.map(a => [a.id, a.name]), def: 'BNK1' }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'note', t: 'البيان', wide: 1 }]) + `<div class="mbtns"><button class="ok" onclick="xferSave()">حفظ</button></div>`); }
function xferSave() { try { const o = readForm([{ k: 'from' }, { k: 'to' }, { k: 'amount', type: 'number', req: 1, t: 'المبلغ' }, { k: 'note' }]); if (o.from === o.to) throw new Error('اختر حسابين مختلفين.'); if (acctBal(o.from) < o.amount) throw new Error('الرصيد غير كافٍ.'); const ts = Date.now(); putMany([['treasury', { id: uid('T'), date: TODAY(), ts, acct: o.from, dir: -1, amount: o.amount, cat: 'تحويل إلى ' + nameOf('accounts', o.to), ref: o.to, note: o.note }], ['treasury', { id: uid('T'), date: TODAY(), ts: ts + 1, acct: o.to, dir: 1, amount: o.amount, cat: 'تحويل من ' + nameOf('accounts', o.from), ref: o.from, note: o.note }]]); closeM(); toast('تم التحويل.'); render(); } catch (e) { toast(e.message, 1); } }

/* ===== الأرباح ومركز التقارير ===== */
R.profits = () => {
  const from = PSTATE.pf || addD(TODAY(), -29), to = PSTATE.pt || TODAY(); const by = PSTATE.pby || 'br';
  const list = salesIn(s => s.date >= from && s.date <= to);
  const keyF = { br: s => s.br, dept: (s, l) => (byId('items', l[0]) || {}).dept, item: (s, l) => l[0], day: s => s.date, cas: s => s.cashier, hour: s => new Date(s.ts).getHours() }[by];
  const nm = { br: k => nameOf('branches', k), dept: k => nameOf('depts', k), item: k => nameOf('items', k), day: k => k, cas: k => nameOf('users', k), hour: k => k + ':00' }[by];
  const rows = aggSales(list, by === 'dept' || by === 'item' ? keyF : (s, l) => keyF(s)).map(r => ({ name: nm(r.key), qty: r3(r.qty), sales: r.sales, cost: r.cost, profit: r.profit, margin: r.margin }));
  if (by === 'day' || by === 'hour') rows.sort((a, b) => a.name < b.name ? -1 : 1);
  const expB = {}; DB.expenses.filter(e => e.date >= from && e.date <= to && inBr(e.br)).forEach(e => expB[e.br] = (expB[e.br] || 0) + e.amount);
  list.forEach(s => { if (s.feeBiz) expB[s.br] = (expB[s.br] || 0) + s.feeBiz; });
  return `<div class="card" style="margin-bottom:12px"><div class="tbar"><span>من</span><input type="date" value="${from}" onchange="PSTATE.pf=this.value;render()" style="width:150px"><span>إلى</span><input type="date" value="${to}" onchange="PSTATE.pt=this.value;render()" style="width:150px"><span>تحليل حسب</span><select onchange="PSTATE.pby=this.value;render()">${opts([['br', 'الفرع'], ['dept', 'القسم'], ['item', 'الصنف'], ['day', 'اليوم'], ['hour', 'الساعة'], ['cas', 'الكاشير']], by)}</select><button class="acc" onclick="reportsCenter()">📚 مركز التقارير</button></div></div>
  <div class="grid g2"><div class="card"><h3>الربح حسب ${esc({ br: 'الفرع', dept: 'القسم', item: 'الصنف (أعلى 15)', day: 'اليوم', hour: 'الساعة', cas: 'الكاشير' }[by])}</h3>${by === 'day' || by === 'hour' ? lineChart(rows.map(r => by === 'day' ? r.name.slice(5) : r.name), [{ n: 'المبيعات', c: '#6d2a5a', v: rows.map(r => r.sales), area: 1 }, { n: 'الربح', c: '#c9935a', v: rows.map(r => r.profit) }]) : bars(rows.slice(0, 15).map(r => ({ l: r.name, v: r.profit })))}</div>
  <div class="card"><h3>صافي ربح الفروع بعد المصروفات</h3><table class="t"><tr><th>الفرع</th><th>المبيعات</th><th>مجمل الربح</th><th>المصروفات</th><th>صافي الربح</th><th>هامش صافي</th></tr>${aggSales(list, s => s.br).map(r => { const e = expB[r.key] || 0; const n = r2(r.profit - e); return `<tr><td>${esc(nameOf('branches', r.key))}</td><td>${money(r.sales)}</td><td>${money(r.profit)}</td><td>${money(e)}</td><td><b class="${n < 0 ? 'dn' : 'up'}">${money(n)}</b></td><td>${r.sales ? r2(100 * n / r.sales) : 0}%</td></tr>`; }).join('')}</table></div></div>
  ${dtable('prof', 'تحليل الأرباح', [{ t: 'البند', k: 'name' }, { t: 'الكمية', k: 'qty', n: 1 }, { t: 'صافي المبيعات', k: 'sales', m: 1 }, { t: 'التكلفة', k: 'cost', m: 1 }, { t: 'مجمل الربح', k: 'profit', m: 1 }, { t: 'الهامش %', k: 'margin', n: 1 }], rows, { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['sales', 'cost', 'profit'])) })}`;
};
const REPORTS = [
  ['ملخص المبيعات اليومي لكل فرع', () => { const m0 = addD(TODAY(), -29); const m = {}; salesIn(s => s.date >= m0).forEach(s => { const k = s.date + '|' + s.br; const o = m[k] || (m[k] = { date: s.date, br: nameOf('branches', s.br), n: 0, net: 0, ret: 0 }); if (s.kind === 'R') { o.ret += s.total; o.net -= s.total; } else { o.n++; o.net += s.total; } }); const rows = Object.values(m).sort((a, b) => a.date < b.date ? 1 : -1).map(r => Object.assign(r, { net: r2(r.net), ret: r2(r.ret), avg: r.n ? r2((r.net + r.ret) / r.n) : 0 })); return [[{ t: 'التاريخ', k: 'date' }, { t: 'الفرع', k: 'br' }, { t: 'الفواتير', k: 'n', n: 1 }, { t: 'صافي المبيعات', k: 'net', m: 1 }, { t: 'المرتجعات', k: 'ret', m: 1 }, { t: 'متوسط السلة', k: 'avg', m: 1 }], rows]; }],
  ['المبيعات حسب طريقة الدفع', () => { const m = {}; salesIn(s => s.date >= addD(TODAY(), -29)).forEach(s => { const o = m[s.date] || (m[s.date] = { date: s.date }); PAYK.forEach(k => o[k] = r2((o[k] || 0) + (s.kind === 'R' ? -1 : 1) * (s.pays[k] || 0))); }); return [[{ t: 'التاريخ', k: 'date' }].concat(PAYK.map(k => ({ t: PAYM[k], k, m: 1 }))), Object.values(m).sort((a, b) => a.date < b.date ? 1 : -1)]; }],
  ['أكثر الأصناف مبيعًا', () => [[{ t: 'الصنف', k: 'n' }, { t: 'الكمية', k: 'qty', n: 1 }, { t: 'المبيعات', k: 'sales', m: 1 }, { t: 'الربح', k: 'profit', m: 1 }, { t: 'الهامش %', k: 'margin', n: 1 }], aggSales(salesIn(s => s.date >= addD(TODAY(), -29)), (s, l) => l[0]).map(r => Object.assign({ n: nameOf('items', r.key) }, r, { qty: r3(r.qty) }))]],
  ['الأصناف الراكدة', () => { const sold = new Set(); salesIn(s => s.date >= addD(TODAY(), -29)).forEach(s => s.lines.forEach(l => sold.add(l[0]))); return [[{ t: 'الصنف', k: 'n' }, { t: 'الرصيد', k: 'q', n: 1 }, { t: 'القيمة', k: 'v', m: 1 }], DB.items.filter(i => !sold.has(i.id)).map(i => { const q = BRS().reduce((a, b) => a + branchStock(b, i.id), 0); return { n: i.name, q: r3(q), v: r2(q * i.cost) }; })]; }],
  ['النواقص وحدود الطلب', () => [[{ t: 'الفرع', k: 'b' }, { t: 'الصنف', k: 'n' }, { t: 'الرصيد', k: 'q', n: 1 }, { t: 'حد الطلب', k: 'min', n: 1 }, { t: 'المقترح', k: 'need', n: 1 }], BRS().flatMap(b => reorderList(b).map(r => ({ b: nameOf('branches', b), n: r.it.name, q: r3(r.q), min: r.it.min, need: r.need })))]],
  ['رصيد مخزن المرتجعات', () => [[{ t: 'المخزن', k: 'l' }, { t: 'العبوة', k: 'n' }, { t: 'الكمية', k: 'q', n: 1 }, { t: 'القيمة بالتكلفة', k: 'v', m: 1 }], DB.branches.filter(b => inBr(b.id)).flatMap(b => DB.items.map(i => ({ l: nameOf('locations', b.id + 'R'), n: i.name, q: retStock(b.id, i.id), v: r2(retStock(b.id, i.id) * i.cost) })).filter(r => r.q > 0))]],
  ['مبيعات المناديب وتحصيلهم', () => [[{ t: 'المندوب', k: 'n' }, { t: 'الفواتير', k: 'c', n: 1 }, { t: 'المبيعات', k: 's', m: 1 }, { t: 'المرتجعات', k: 'r', m: 1 }, { t: 'التحصيل', k: 'p', m: 1 }, { t: 'زيارات بدون بيع', k: 'z', n: 1 }], repStats(addD(TODAY(), -29)).map(o => ({ n: o.name, c: o.n, s: o.sales, r: o.ret, p: o.coll, z: o.noSale }))]],
  ['أرصدة عملاء الجملة حسب الشريحة', () => [[{ t: 'العميل', k: 'n' }, { t: 'الشريحة', k: 't' }, { t: 'المندوب', k: 'r' }, { t: 'الحد', k: 'l', m: 1 }, { t: 'الرصيد', k: 'b', m: 1 }], DB.customers.filter(c => c.kind === 'credit').map(c => ({ n: c.name, t: TIERS[c.cls] || '', r: c.rep ? nameOf('users', c.rep) : 'شباك الجملة', l: c.limit, b: custBal(c.id) }))]],
  ['أداء الكاشيرية والعجز', () => [[{ t: 'الكاشير', k: 'name' }, { t: 'الفرع', k: 'brn' }, { t: 'الفواتير', k: 'n', n: 1 }, { t: 'المبيعات', k: 'sales', m: 1 }, { t: 'متوسط السلة', k: 'avg', m: 1 }, { t: 'المرتجعات', k: 'nR', n: 1 }, { t: 'العجز/الزيادة', k: 'diff', m: 1 }], cashierStats(addD(TODAY(), -29))]],
  ['أعمار مستحقات الموردين', () => [[{ t: 'المورد', k: 'n' }, { t: 'الرصيد', k: 'b', m: 1 }, { t: 'حتى 30', k: 'a0', m: 1 }, { t: '31–60', k: 'a30', m: 1 }, { t: '61–90', k: 'a60', m: 1 }, { t: '+90', k: 'a90', m: 1 }], DB.suppliers.map(s => { const a = supAging(s.id); return { n: s.name, b: supBal(s.id), a0: r2(a.a0), a30: r2(a.a30), a60: r2(a.a60), a90: r2(a.a90) }; })]],
  ['أرصدة عملاء الجملة (مختصر)', () => [[{ t: 'العميل', k: 'n' }, { t: 'الحد', k: 'l', m: 1 }, { t: 'الرصيد', k: 'b', m: 1 }], DB.customers.filter(c => c.kind === 'credit').map(c => ({ n: c.name, l: c.limit, b: custBal(c.id) }))]],
  ['تقييم المخزون بالتكلفة', () => [[{ t: 'الصنف', k: 'n' }, { t: 'الكمية', k: 'q', n: 1 }, { t: 'التكلفة', k: 'c', m: 1 }, { t: 'القيمة', k: 'v', m: 1 }], DB.items.map(i => { const q = DB.locations.filter(l => !l.br || inBr(l.br)).reduce((a, l) => a + stockAt(l.id, i.id), 0); return { n: i.name, q: r3(q), c: i.cost, v: r2(q * i.cost) }; })]],
  ['سجل الموافقات (خصومات – مرتجعات – إلغاءات)', () => [[{ t: 'الوقت', k: 't' }, { t: 'النوع', k: 'k' }, { t: 'الفرع', k: 'b' }, { t: 'الكاشير', k: 'u' }, { t: 'المعتمد', k: 'by' }, { t: 'القيمة', k: 'a', m: 1 }, { t: 'البيان', k: 'n' }], DB.log.filter(l => inBr(l.br)).slice().reverse().map(l => ({ t: dtm(l.ts), k: { void: 'إلغاء', discount: 'خصم يدوي', return: 'مرتجع' }[l.kind], b: nameOf('branches', l.br), u: nameOf('users', l.user), by: nameOf('users', l.by), a: l.amount, n: l.note })).concat(DB.sales.filter(s => s.kind === 'R' && s.approvedBy && inBr(s.br) && !DB.log.find(l => l.ref === s.id)).slice(-200).reverse().map(s => ({ t: dtm(s.ts), k: 'مرتجع', b: nameOf('branches', s.br), u: nameOf('users', s.cashier), by: nameOf('users', s.approvedBy), a: s.total, n: s.reason })))]]];
function reportsCenter() { modal('مركز التقارير – ' + brLabel(), `<div class="grid g3" style="margin:0">${REPORTS.map((r, i) => `<div class="card" style="border:1px solid #e1ebe4"><b>${esc(r[0])}</b><div class="mbtns"><button class="sm" onclick="runRep(${i},'p')">🖨 PDF</button><button class="sm sec" onclick="runRep(${i},'x')">⬇ إكسيل</button><button class="sm sec" onclick="runRep(${i},'v')">عرض</button></div></div>`).join('')}</div>`, true); }
function runRep(i, m) { const [cols, rows] = REPORTS[i][1](); const t = REPORTS[i][0] + ' – ' + brLabel(); if (m === 'p') openPrint(t, tableHTML(cols, rows)); else if (m === 'x') exportXLS(t, cols, rows); else modal(t, `<div class="tw">${tableHTML(cols, rows.slice(0, 400))}</div><div class="mbtns"><button class="sec" onclick="reportsCenter()">رجوع</button></div>`, true); }

/* ===== المستخدمون والصلاحيات ===== */
R.users = () => {
  const rows = DB.users.map(u => ({ id: u.id, name: u.name, role: u.title || ROLES[u.role], br: u.br ? nameOf('branches', u.br) : 'كل الفروع', scope: u.br ? 'فرعه فقط' : 'كل الفروع' }));
  const mat = Object.keys(ROLES).map(r => ({ r: ROLES[r], ...Object.fromEntries(PAGES.filter(p => p[0] !== 'sep').map(p => [p[0], p[3].split(' ').includes(r) ? '✔' : ''])) }));
  mat.find(m => m.r === 'كاشير').pos = '✔';
  return dtable('users', 'المستخدمون', [{ t: 'الكود', k: 'id' }, { t: 'الاسم', k: 'name' }, { t: 'الدور', k: 'role' }, { t: 'الفرع', k: 'br' }, { t: 'نطاق البيانات', k: 'scope' }], rows, { btns: `<button class="sm" onclick="crudModal('users','مستخدم جديد',[{k:'name',t:'الاسم',req:1},{k:'role',t:'الدور',type:'select',opts:Object.entries(ROLES)},{k:'br',t:'الفرع',type:'select',opts:()=>[['','كل الفروع (إدارة عامة)']].concat(LS('branches'))}],null,()=>render(),o=>{if(!o.br)o.br=null})">+ مستخدم</button>` })
    + dtable('perm', 'مصفوفة الصلاحيات حسب الدور', [{ t: 'الدور', k: 'r' }].concat(PAGES.filter(p => p[0] !== 'sep').map(p => ({ t: p[2], k: p[0] }))).concat([{ t: 'شاشة الكاشير', k: 'pos' }]), mat)
    + `<div class="card muted">كل دور يرى بيانات فرعه فقط، ما عدا المدير العام ورئيس الحسابات بالإدارة العامة. الموافقات الحساسة في الكاشير (الخصم اليدوي – المرتجع – الإلغاء) تتطلب مشرف الصالة أو مدير الفرع وتُسجل في سجل المراجعة.</div>`;
};

/* ===== الباقات ===== */
R.packages = () => {
  const P = S().packages;
  const basic = ['حتى ' + P.basic.branches + ' فرع و' + P.basic.pos + ' نقاط بيع (كاشير)', 'شاشة كاشير بالمنتج والعبوة والنوع، ولكل عبوة باركود', 'الورديات والدرج وتقارير X وZ وجرد الدرج', 'الدفع النقدي والفيزا وإنستاباي وفودافون كاش والدفع المختلط وشاشة دفع تبدأ بصفر', 'المرتجع الجزئي المرتبط بالفاتورة الأصلية إلى مخزن المرتجعات', 'إيصال حراري 80 مم وفاتورة جملة A5', 'شرائح أسعار الجملة: الموزعين – الصيدليات – المحلات', 'عملاء الجملة بحدود ائتمان وكشوف حساب وتحصيل', 'مصفوفة المخزون بالعبوة والنوع والتحويلات والجرد', 'المشتريات من المصانع والموردين', 'اختصارات F2–F10 ظاهرة على الشاشة'];
  const pro = ['حتى ' + P.pro.branches + ' فروع ونقاط بيع غير محدودة', 'كل مزايا باقة Basic', 'تطبيق المندوب على الموبايل: فواتير ومرتجعات وتحصيل وزيارات مع الموقع على الخريطة', 'متابعة المناديب لحظيًا ومستهدفاتهم وأداء خطوط السير', 'الداشبورد التحليلي الاحترافي للقطاعي والجملة', 'العروض والكوبونات وبرنامج الولاء لعملاء القطاعي', 'سيرفر لحظي بين كل الأجهزة مع العمل أوفلاين', 'إشعارات تيليجرام للمالك والمديرين', 'النسخ الاحتياطي اليومي التلقائي', 'الأرباح ومركز التقارير PDF وإكسيل', 'الصلاحيات: كل دور يرى فرعه فقط والأرباح للمالك والمديرين'];
  const card = (k, list, cls) => { const p = P[k]; return `<div class="pkg ${cls}"><h2>باقة ${p.name}</h2><div class="old">${money(p.list)} ${CUR}</div><div class="price">${num(p.launch)} <small style="font-size:15px">${CUR}</small></div><div class="muted">سعر تنفيذ مرة واحدة – النظام ملك العميل</div><ul>${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="muted">عقد الصيانة والدعم الفني السنوي: <b>${P.maintFirst10}%</b> من قيمة الباقة لأول 10 عملاء (${money(p.launch * P.maintFirst10 / 100)} ${CUR} سنويًا) بدلًا من ${P.maintNormal}%</div></div>`; };
  return `<div class="card" style="margin-bottom:12px;background:linear-gradient(90deg,#41163a,#6d2a5a);color:#fff"><h2 style="margin:0">ELLAMSA ERP SYSTEM – عرض الإطلاق</h2><div>ساري حتى ${P.offerEnd.split('-').reverse().join('/')} – ابدأ 2027 بنظام جديد لمصنعك وتجارتك. سعر تنفيذ مرة واحدة + عقد صيانة ودعم فني سنوي (ليس اشتراكًا).</div></div>
  <div class="grid g2">${card('basic', basic, '')}${card('pro', pro, 'pro')}</div>
  <div class="card"><b>إضافات اختيارية:</b> فرع إضافي فوق حد الباقة ${money(P.extraBranch)} ${CUR} – الربط الفعلي بمنظومة الإيصال الإلكتروني (حسب متطلبات مصلحة الضرائب) – تطبيق موبايل للعملاء والطلبات – توريد الأجهزة (كاشير، طابعات حرارية وA5، قارئات وطابعات باركود، تابلت وطابعة محمولة للمندوب) بفواتير معتمدة.<br><span class="muted">${DEV.line} – ALDEEB Data Analysis – موبايل ${DEV.mobile} – واتساب فقط ${DEV.whatsapp}</span></div>`;
};

/* ===== الإعدادات ===== */
R.settings = () => {
  const c = S().company;
  return `<div class="card" style="margin-bottom:12px"><h3>🛡️ المعيار الموحد: القفل والأرقام السرية وتيليجرام والنسخ الاحتياطي</h3>${DEEB.panelHTML()}</div><div class="grid g2"><div class="card"><h3>بيانات الشركة</h3>${formHTML([{ k: 'name', t: 'الاسم' }, { k: 'en', t: 'الاسم بالإنجليزية' }, { k: 'slogan', t: 'الشعار', wide: 1 }, { k: 'address', t: 'العنوان', wide: 1 }, { k: 'hotline', t: 'الخط الساخن' }, { k: 'taxNo', t: 'رقم التسجيل الضريبي' }], c)}<div class="mbtns"><button onclick="saveCo()">حفظ</button></div></div>
  <div class="card"><h3>برنامج الولاء ومدة الاسترجاع</h3><div class="frm"><div><label>نقطة لكل (جنيه)</label><input id="l1" type="number" value="${S().loyalty.earnPer}"></div><div><label>قيمة النقطة (جنيه)</label><input id="l2" type="number" step="0.01" value="${S().loyalty.pointValue}"></div><div><label>الحد الأدنى للاستبدال (نقطة)</label><input id="l3" type="number" value="${S().loyalty.minRedeem}"></div><div><label>مدة الاسترجاع للقطاعي (يوم)</label><input id="l4" type="number" value="${(S().returns || {}).days || 14}"></div><div><label>مدة الاسترجاع للجملة (يوم)</label><input id="l5" type="number" value="${(S().returns || {}).wholesaleDays || 30}"></div></div><div class="mbtns"><button onclick="saveLoy()">حفظ</button></div></div></div>
  <div class="grid g2"><div class="card"><h3>التشغيل والسيرفر</h3><p>وضع التشغيل الحالي: <b>${MODE === 'server' ? 'سيرفر – مزامنة لحظية بين كل الأجهزة' : 'وضع العرض المحلي (بدون سيرفر)'}</b></p><div id="srvInfo" class="muted"></div><p class="muted">لتشغيل أكثر من كاشير على أجهزة مختلفة: شغّل START_SERVER.bat على جهاز الإدارة، وافتح من أي جهاز على نفس الشبكة الرابط الظاهر في نافذة السيرفر: admin.html للإدارة، pos.html للكاشير، rep.html لموبايل المندوب.</p></div>
  <div class="card"><h3>بيانات العرض</h3><p>إعادة تهيئة البيانات التجريبية (فرعا قطاعي + قسم الجملة والتوزيع بثلاثة مناديب + مستودع رئيسي + حركة بيع 30 يومًا).</p><button class="bad" onclick="if(confirm('سيتم حذف كل الحركات التي أُضيفت وإعادة بيانات العرض. متابعة؟'))resetDemo().then(()=>{toast('تمت إعادة التهيئة.');render()})">إعادة تهيئة بيانات العرض</button></div></div>`;
};
function saveCo() { const o = readForm([{ k: 'name' }, { k: 'en' }, { k: 'slogan' }, { k: 'address' }, { k: 'hotline' }, { k: 'taxNo' }]); put('settings', Object.assign({}, S(), { company: Object.assign({}, S().company, o) })); toast('تم الحفظ.'); }
function saveLoy() { put('settings', Object.assign({}, S(), { loyalty: { earnPer: +$('#l1').value, pointValue: +$('#l2').value, minRedeem: +$('#l3').value }, returns: Object.assign({}, S().returns, { days: +$('#l4').value || 14, wholesaleDays: +$('#l5').value || 30 }) })); toast('تم الحفظ.'); }


/* ===== الجملة والمناديب ===== */
function repStats(from, to) {
  to = to || TODAY(); const m = {};
  DB.users.filter(u => u.role === 'rep').forEach(u => m[u.id] = { id: u.id, name: u.name, area: u.area || '', n: 0, sales: 0, ret: 0, coll: 0, cashSales: 0, visits: 0, noSale: 0, pcs: 0, custs: new Set() });
  DB.sales.forEach(s => { if (s.src !== 'rep' || s.date < from || s.date > to) return; const o = m[s.cashier]; if (!o) return; if (s.kind === 'R') o.ret += s.total; else { o.n++; o.sales += s.total; o.cashSales += s.pays.cash || 0; o.pcs += s.lines.reduce((a, l) => a + l[1], 0); o.custs.add(s.cust); } });
  (DB.custPays || []).forEach(p => { if (p.date < from || p.date > to) return; const o = m[p.user]; if (o) o.coll += p.amount; });
  (DB.visits || []).forEach(v => { if (v.date < from || v.date > to) return; const o = m[v.rep]; if (!o) return; o.visits++; if (v.result === 'no') o.noSale++; });
  return Object.values(m).map(o => Object.assign(o, { sales: r2(o.sales), ret: r2(o.ret), coll: r2(o.coll), custs: o.custs.size, avg: o.n ? r2(o.sales / o.n) : 0, conv: o.visits ? Math.round(100 * (o.visits - o.noSale) / o.visits) : 0 }));
}
const repLast = id => (DB.track || []).filter(t => t.rep === id).sort((a, b) => b.ts - a.ts)[0];
function repCards() {
  const st = repStats(TODAY());
  return st.length ? `<table class="t"><tr><th>المندوب</th><th>الحالة</th><th>فواتير</th><th>المبيعات</th><th>التحصيل</th><th>آخر موقع</th></tr>${st.map(o => { const sh = DB.shifts.find(s => s.cashier === o.id && s.status === 'open'); const l = repLast(o.id); return `<tr><td><b>${esc(o.name)}</b><br><small class="muted">${esc(o.area)}</small></td><td><span class="badge ${sh ? 'g' : ''}">${sh ? 'في خط السير' : 'لم يبدأ / أقفل'}</span></td><td>${o.n}</td><td><b>${money(o.sales)}</b></td><td>${money(o.coll)}</td><td>${l && l.date === TODAY() ? tm(l.ts) : '-'}</td></tr>`; }).join('')}</table>` : '<div class="muted">لا يوجد مناديب مسجلون.</div>';
}
let _wmap = null;
R.wholesale = () => {
  const tab = PSTATE.wtab || 'live'; const td = TODAY(); const m0 = addD(td, -29);
  const tabs = `<div class="tabs">${[['live', 'المناديب الآن والخريطة'], ['inv', 'فواتير الجملة والمناديب'], ['perf', 'أداء المناديب (30 يومًا)'], ['visits', 'الزيارات وأسباب عدم البيع']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="PSTATE.wtab='${k}';render()">${l}</button>`).join('')}<span style="flex:1"></span><button class="sm acc" onclick="window.open('pos.html?br=BW','_blank')" title="فتح شاشة شباك الجملة لإصدار فاتورة جملة">🏬 فاتورة جملة (الشباك)</button><button class="sm" onclick="window.open('rep.html','_blank')" title="تطبيق المندوب على الموبايل">📱 تطبيق المندوب</button></div>`;
  const ws = DB.sales.filter(s => s.tier);
  if (tab === 'live') {
    const T = totals(ws.filter(s => s.date === td)); const M = totals(ws.filter(s => s.date >= m0));
    const debt = DB.customers.filter(c => c.kind === 'credit').reduce((a, c) => a + custBal(c.id), 0);
    setTimeout(drawRepMap, 50);
    return tabs + `<div class="kpis">${kpi('مبيعات الجملة اليوم', money(T.net), num(T.n) + ' فاتورة', 'g')}${kpi('مبيعات الجملة 30 يومًا', kfmt(M.net), 'هامش ' + M.margin + '%', 'b')}${kpi('تحصيل اليوم', money((DB.custPays || []).filter(p => p.date === td).reduce((a, p) => a + p.amount, 0)), '', 'o')}${kpi('إجمالي مديونيات الجملة', money(debt), '', 'r')}</div>
    <div class="card" style="margin-bottom:12px"><h3>🚚 المناديب اليوم</h3>${repCards()}</div><div class="grid" style="grid-template-columns:1fr"><div class="card"><h3>🗺️ مواقع المناديب وعملاء الجملة <span class="sp"></span><span class="muted">🟢 مندوب – 🔵 عميل اشترى اليوم – ⚪ باقي العملاء</span></h3><div id="wmap" style="height:440px;border-radius:10px"></div></div></div>`;
  }
  if (tab === 'inv') {
    const from = PSTATE.wf || addD(td, -6); const list = ws.filter(s => s.date >= from).sort((a, b) => b.ts - a.ts);
    return tabs + `<div class="tbar"><span>من</span><input type="date" value="${from}" onchange="PSTATE.wf=this.value;render()" style="width:150px"></div>` + dtable('wsinv', 'فواتير الجملة والمناديب', [{ t: 'الرقم', k: 'no' }, { t: 'النوع', k: 'k', f: r => `<span class="badge ${r.k === 'مرتجع' ? 'r' : 'g'}">${r.k}</span>` }, { t: 'التاريخ', k: 'dt' }, { t: 'القناة', k: 'src' }, { t: 'المحرر / المندوب', k: 'by' }, { t: 'العميل', k: 'cust' }, { t: 'الشريحة', k: 'tier' }, { t: 'العبوات', k: 'pcs', n: 1 }, { t: 'الإجمالي', k: 'total', m: 1 }, { t: 'نقدي', k: 'cash', m: 1 }, { t: 'آجل', k: 'credit', m: 1 }, { t: '', f: r => `<button class="sm sec" onclick="saleView('${r.id}')">عرض</button> <button class="sm sec" onclick="printInvoice(byId('sales','${r.id}'))">A5</button>` }], list.map(s => ({ id: s.id, no: s.no, k: s.kind === 'R' ? 'مرتجع' : 'بيع', dt: dtm(s.ts), src: s.src === 'rep' ? 'مندوب' : 'شباك الجملة', by: nameOf('users', s.cashier), cust: nameOf('customers', s.cust), tier: TIERS[s.tier] || '', pcs: s.lines.reduce((a, l) => a + l[1], 0), total: s.kind === 'R' ? -s.total : s.total, cash: s.pays.cash || 0, credit: s.pays.credit || 0 })));
  }
  if (tab === 'perf') {
    const st = repStats(m0);
    return tabs + `<div class="grid g2"><div class="card"><h3>💰 مبيعات المناديب (30 يومًا)</h3>${bars(st.map(o => ({ l: o.name, v: o.sales })))}</div><div class="card"><h3>💵 التحصيل (30 يومًا)</h3>${bars(st.map(o => ({ l: o.name, v: o.coll, c: '#c9935a' })))}</div></div>` + dtable('repperf', 'أداء المناديب – آخر 30 يومًا', [{ t: 'المندوب', k: 'name' }, { t: 'خط السير', k: 'area' }, { t: 'الفواتير', k: 'n', n: 1 }, { t: 'العبوات', k: 'pcs', n: 1 }, { t: 'المبيعات', k: 'sales', m: 1 }, { t: 'متوسط الفاتورة', k: 'avg', m: 1 }, { t: 'المرتجعات', k: 'ret', m: 1 }, { t: 'التحصيل', k: 'coll', m: 1 }, { t: 'عملاء اشتروا', k: 'custs', n: 1 }, { t: 'الزيارات', k: 'visits', n: 1 }, { t: 'نسبة البيع من الزيارات %', k: 'conv', n: 1 }], st);
  }
  const vs = (DB.visits || []).filter(v => v.date >= addD(td, -6)).sort((a, b) => b.ts - a.ts);
  return tabs + dtable('visits', 'زيارات المناديب – آخر 7 أيام', [{ t: 'الوقت', k: 't' }, { t: 'المندوب', k: 'rep' }, { t: 'العميل', k: 'cust' }, { t: 'النتيجة', k: 'res', f: r => `<span class="badge ${r.res === 'بيع' ? 'g' : 'y'}">${r.res}</span>` }, { t: 'السبب / الفاتورة', k: 'why' }], vs.map(v => ({ t: dtm(v.ts), rep: nameOf('users', v.rep), cust: nameOf('customers', v.cust), res: v.result === 'sale' ? 'بيع' : 'بدون بيع', why: v.result === 'sale' ? ((byId('sales', v.ref) || {}).no || '') : v.reason })));
};
function drawRepMap() {
  const el = $('#wmap'); if (!el || typeof L === 'undefined') { if (el) el.innerHTML = '<div class="muted" style="padding:20px">الخريطة تحتاج اتصالًا بالإنترنت لتحميل الخرائط.</div>'; return; }
  try { if (_wmap) { _wmap.remove(); _wmap = null; } } catch (e) { }
  _wmap = L.map(el).setView([31.2, 29.93], 12); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(_wmap);
  const td = TODAY(); const bought = new Set(DB.sales.filter(s => s.date === td && s.tier).map(s => s.cust));
  DB.customers.filter(c => c.kind === 'credit' && c.lat).forEach(c => L.circleMarker([c.lat, c.lng], { radius: 6, color: bought.has(c.id) ? '#2a7fc1' : '#999', fillOpacity: .8 }).addTo(_wmap).bindPopup(`<b>${esc(c.name)}</b><br>${esc(TIERS[c.cls] || '')} – الرصيد ${money(custBal(c.id))}`));
  DB.users.filter(u => u.role === 'rep').forEach(u => { const pts = (DB.track || []).filter(t => t.rep === u.id && t.date === td).sort((a, b) => a.ts - b.ts); if (!pts.length) return; L.polyline(pts.map(p => [p.lat, p.lng]), { color: '#1e9e5a', weight: 3, opacity: .6 }).addTo(_wmap); const l = pts[pts.length - 1]; L.circleMarker([l.lat, l.lng], { radius: 11, color: '#fff', weight: 3, fillColor: '#1e9e5a', fillOpacity: 1 }).addTo(_wmap).bindTooltip('🚚 ' + u.name.split(' ')[0], { permanent: true, direction: 'top' }).bindPopup(`<b>🚚 ${esc(u.name)}</b><br>${esc(u.area || '')}<br>آخر تحديث ${tm(l.ts)}`); });
}

/* ===== مخزن المرتجعات (طريقة الباهي): المرتجع لا يعود للبيع إلا بعد الفحص ===== */
R.returns = () => {
  const brs = DB.branches.filter(b => inBr(b.id)); const m0 = addD(TODAY(), -29);
  const rows = []; brs.forEach(b => DB.items.forEach(i => { const q = retStock(b.id, i.id); if (q > 0) rows.push({ br: b.id, brn: b.name, id: i.id, name: i.name, q, v: r2(q * i.cost) }); }));
  const rets = DB.sales.filter(s => s.kind === 'R' && inBr(s.br) && s.date >= m0).sort((a, b) => b.ts - a.ts);
  const can2 = ['gm', 'manager', 'store'].includes(USER.role);
  return `<div class="card muted" style="margin-bottom:10px">طريقة الارتجاع المعتمدة (مثل نظام الباهي): المرتجع جزئي أو كلي ومربوط بالفاتورة الأصلية، ويدخل «مخزن المرتجعات» بالفرع ولا يظهر متاحًا للبيع. بعد فحص العبوة يختار أمين المخزن أو المدير: إعادتها للبيع، أو تسجيلها هالكًا، أو ردها للمصنع.</div>
  <div class="kpis">${kpi('عبوات بمخزن المرتجعات', num(rows.reduce((a, r) => a + r.q, 0)), money(rows.reduce((a, r) => a + r.v, 0)) + ' بالتكلفة', 'r')}${kpi('فواتير مرتجع (30 يومًا)', num(rets.length), money(rets.reduce((a, s) => a + s.total, 0)), 'o')}${kpi('نسبة المرتجع من المبيعات', (() => { const T = totals(DB.sales.filter(s => inBr(s.br) && s.date >= m0)); return T.n ? r2(100 * T.nR / T.n) + '%' : '0%'; })(), 'آخر 30 يومًا', 'y')}</div>
  ${dtable('retstk', 'رصيد مخزن المرتجعات – بانتظار الفحص', [{ t: 'الفرع', k: 'brn' }, { t: 'العبوة', k: 'name' }, { t: 'الكمية', k: 'q', n: 1 }, { t: 'القيمة بالتكلفة', k: 'v', m: 1 }, { t: '', f: r => can2 ? `<button class="sm ok" onclick="retAct('${r.br}','${r.id}','shelf')" title="العبوة سليمة: تعود لصالة البيع">إعادة للبيع</button> <button class="sm bad" onclick="retAct('${r.br}','${r.id}','waste')" title="تالفة: تُسجل هالكًا">هالك</button> <button class="sm sec" onclick="retAct('${r.br}','${r.id}','sup')" title="عيب صناعة: مرتجع للمصنع">رد للمصنع</button>` : '' }], rows)}
  ${dtable('retinv', 'فواتير المرتجع – آخر 30 يومًا', [{ t: 'رقم المرتجع', k: 'no' }, { t: 'التاريخ', k: 'dt' }, { t: 'الفرع', k: 'br' }, { t: 'عن الفاتورة', k: 'ref' }, { t: 'العميل', k: 'cust' }, { t: 'العبوات', k: 'pcs', n: 1 }, { t: 'القيمة', k: 'total', m: 1 }, { t: 'رد المبلغ', k: 'pay' }, { t: 'السبب', k: 'why' }, { t: 'المعتمد', k: 'by' }], rets.map(s => ({ no: s.no, dt: dtm(s.ts), br: nameOf('branches', s.br), ref: (byId('sales', s.ref) || {}).no || '-', cust: s.cust ? nameOf('customers', s.cust) : '-', pcs: s.lines.reduce((a, l) => a + l[1], 0), total: s.total, pay: PAYK.filter(k => s.pays[k]).map(k => PAYM[k]).join(' + '), why: s.reason || '', by: s.approvedBy ? nameOf('users', s.approvedBy) : '-' })))}`;
};
function retAct(br, item, act) {
  const it = byId('items', item); const q0 = retStock(br, item); const ttl = { shelf: 'إعادة للبيع', waste: 'تسجيل هالك', sup: 'رد للمصنع' }[act];
  modal(ttl + ': ' + it.name, formHTML([{ k: 'qty', t: 'الكمية (المتاح ' + num(q0) + ')', type: 'number', def: q0, req: 1 }, { k: 'note', t: 'ملاحظة الفحص', wide: 1 }]) + `<div class="mbtns"><button class="ok" id="raOk">تأكيد</button><button class="sec" onclick="closeM()">إلغاء</button></div>`);
  $('#raOk').onclick = () => {
    try {
      const o = readForm([{ k: 'qty', type: 'number', req: 1, t: 'الكمية' }, { k: 'note' }]); if (o.qty > q0 + 1e-6) throw new Error('الكمية أكبر من رصيد مخزن المرتجعات.');
      const doc = { shelf: 'إعادة مرتجع للبيع', waste: 'هالك من المرتجعات', sup: 'مرتجع للمصنع' }[act] + ' – ' + (o.note || ''); const ops = [];
      if (act === 'shelf') ops.push(['moves', { id: uid('M'), date: TODAY(), from: br + 'R', to: br + 'S', item, batch: 'BT-' + item, qty: o.qty, doc, kind: 'ret2shelf' }]);
      if (act === 'waste') { const no = nextNo('waste', 'هلك-', 4); ops.push(['waste', { id: uid('WS'), no, date: TODAY(), loc: br + 'R', item, qty: o.qty, cost: r2(o.qty * it.cost), reason: o.note || 'تالف من المرتجعات', by: USER.id, approvedBy: USER.id }], ['moves', { id: uid('M'), date: TODAY(), from: br + 'R', to: null, item, batch: 'BT-' + item, qty: o.qty, doc: no, kind: 'waste' }]); }
      if (act === 'sup') { const no = nextNo('preturns', 'مرش-', 5); ops.push(['preturns', { id: uid('PRT'), no, date: TODAY(), sup: it.sup, from: br + 'R', lines: [{ item, qty: o.qty, cost: it.cost, batch: null }], total: r2(o.qty * it.cost), reason: o.note || 'عيب صناعة' }], ['moves', { id: uid('M'), date: TODAY(), from: br + 'R', to: null, item, batch: 'BT-' + item, qty: o.qty, doc: no, kind: 'pret' }]); }
      putMany(ops); closeM(); toast('تم: ' + ttl); DEEB.notify('↩️ ' + ttl + ' – ' + it.name + ' × ' + o.qty + ' – ' + nameOf('branches', br)); render();
    } catch (e) { toast(e.message, 1); }
  };
}

/* ===== المحاكاة اللحظية ===== */
function toggleSim() {
  if (!window.DEEB_DEMO) return toast('المحاكاة اللحظية متاحة في النسخة التجريبية فقط، حتى لا تُضاف فواتير وهمية للبيانات الحقيقية.', 1);
  if (SIM) { clearInterval(SIM); SIM = null; $('#simPill').hidden = true; toast('تم إيقاف المحاكاة.'); return; }
  ensureShifts(); SIM = setInterval(simTick, 2200); $('#simPill').hidden = false; toast('بدأت المحاكاة اللحظية: كاشيرية الفروع يصدرون فواتير الآن.');
}
function ensureShifts() {
  DB.registers.filter(r => r.kind !== 'rep').forEach((r, k) => { if (openShiftOf(r.id)) return; const cs = DB.users.filter(u => u.br === r.br && u.role === 'cashier' && !DB.shifts.find(s => s.cashier === u.id && s.status === 'open')); if (cs.length) try { openShift({ br: r.br, reg: r.id, cashier: cs[0].id, opening: 500 }); } catch (e) { } });
}
function simTick() {
  const shs = DB.shifts.filter(s => s.status === 'open' && !s.rep && (byId('registers', s.reg) || {}).kind !== 'rep' && s.br !== 'BW'); if (!shs.length) return ensureShifts();
  const w = shs.map(s => byId('branches', s.br).w); let x = Math.random() * w.reduce((a, b) => a + b, 0); let sh = shs[0]; for (let i = 0; i < shs.length; i++) { x -= w[i]; if (x <= 0) { sh = shs[i]; break; } }
  const its = DB.items.filter(i => i.active && i.pop > 0.5); const n = 1 + Math.floor(Math.random() * 3); const lines = []; const seen = {};
  for (let k = 0; k < n; k++) { let t = Math.random() * its.reduce((a, i) => a + i.pop, 0); let it = its[0]; for (const i of its) { t -= i.pop; if (t <= 0) { it = i; break; } } if (seen[it.id]) continue; seen[it.id] = 1; lines.push({ item: it.id, qty: Math.random() < 0.8 ? 1 : 2, price: priceOf(it, sh.br) }); }
  const pc = priceCart(lines, sh.br); const r = Math.random(); const tot = r2(pc.net); const pays = r < 0.6 ? { cash: Math.ceil(tot / 5) * 5 } : r < 0.8 ? { visa: tot } : r < 0.9 ? { insta: tot } : r < 0.96 ? { voda: tot } : { cash: r2(Math.round(tot / 2)), visa: r2(tot - Math.round(tot / 2)) };
  const ly = DB.customers.filter(c => c.kind === 'loyal'); const cust = Math.random() < 0.3 && ly.length ? ly[Math.floor(Math.random() * ly.length)].id : null;
  try { const s = saveSale({ shift: sh.id, lines: pc.lines.map(l => ({ item: l.item, qty: l.qty, price: l.price, disc: l.disc })), pays, cust, src: 'sim' }); FEED.push(s.id); if (FEED.length > 30) FEED.shift(); } catch (e) { console.warn(e.message); }
}

/* ===== العرض التلقائي (Demo Tour) ===== */
function tourMsg(t) { const b = $('#tourBar'); b.hidden = !t; b.innerHTML = t ? '▶ ' + t + ' <button class="sm sec" style="margin-right:10px" onclick="location.hash=\'\';location.reload()">إيقاف العرض</button>' : ''; }
function runTour() {
  login('U01'); if (!SIM) toggleSim();
  const steps = [
    ['الداشبورد التحليلي: مبيعات لحظية لكل فرع ولكل ساعة، ومتوسط السلة والهامش', () => { closeM(); PSTATE.br = ''; $('#brSel').value = ''; go('dash'); }],
    ['مقارنة الفروع واتجاه المبيعات لآخر 30 يومًا', () => { $('#page').scrollTop = 560; }],
    ['الأصناف الأعلى مبيعًا والأقسام وطرق الدفع والهامش', () => { $('#page').scrollTop = 1000; }],
    ['تنبيهات النواقص والمناديب اليوم والأصناف الراكدة وأداء الكاشيرية', () => { $('#page').scrollTop = 99999; }],
    ['الورديات والأدراج مباشرة: تقرير X لحظي لكل نقطة بيع', () => go('shifts')],
    ['فواتير البيع والمرتجعات بكل الفروع', () => { PSTATE.sk = ''; go('sales'); }],
    ['إيصال حراري 80 مم بلوجو الشركة وQR منظومة الإيصال الإلكتروني', () => { const s = DB.sales.filter(x => x.kind === 'S' && !x.tier).slice(-1)[0]; saleView(s.id); }],
    ['فاتورة الجملة A5: المنتجات بالأنواع وتوزيع العبوات ورصيد حساب العميل', () => { const s = DB.sales.filter(x => x.kind === 'S' && x.tier).slice(-1)[0]; saleView(s.id); }],
    ['الجملة والمناديب لحظيًا: الفواتير والتحصيل والزيارات ومكان كل مندوب على الخريطة', () => { closeM(); PSTATE.wtab = 'live'; go('wholesale'); }],
    ['عملاء الجملة: شرائح الأسعار وحدود الائتمان والمديونيات', () => { PSTATE.ctab = 'credit'; go('customers'); }],
    ['مخزن المرتجعات: المرتجع لا يعود للبيع إلا بعد الفحص', () => go('returns')],
    ['أداء الكاشيرية: الفواتير ومتوسط السلة والمرتجعات والعجز', () => { closeM(); go('staff'); }],
    ['المنتجات: كل منتج بعبواته وأنواعه وأسعار القطاعي وشرائح الجملة', () => { PSTATE.iview = 'models'; go('items'); }],
    ['العروض: خصم نسبة وقيمة واشتري X وخد Y والكوبونات (للقطاعي فقط)', () => go('promos')],
    ['مصفوفة المخزون: رصيد كل عبوة ونوع في كل مخزن', () => { PSTATE.stab = 'matrix'; go('stock'); }],
    ['التحويلات بين المخازن والفروع بإذن واستلام', () => go('transfers')],
    ['اقتراح أوامر الشراء آليًا من حدود الطلب', () => { PSTATE.ptab = 'suggest'; go('purchases'); }],
    ['حسابات الموردين وأعمار المستحقات', () => { PSTATE.ptab = 'sup'; render(); }],
    ['برنامج الولاء والنقاط لعملاء القطاعي', () => { PSTATE.ctab = 'loyal'; go('customers'); }],
    ['الخزائن والبنوك والمحافظ', () => { PSTATE.ttab = 'acc'; go('treasury'); }],
    ['أرباح كل فرع بعد المصروفات', () => { PSTATE.pby = 'dept'; go('profits'); }],
    ['مركز التقارير: PDF وإكسيل لكل تقرير', () => reportsCenter()],
    ['الصلاحيات: كل دور يرى فرعه فقط', () => { closeM(); go('users'); }],
    ['باقات النظام وعرض الإطلاق', () => go('packages')]];
  let i = 0;
  const nx = () => { const s = steps[i % steps.length]; try { s[1](); tourMsg(s[0]); } catch (e) { console.error(e); } i++; setTimeout(nx, 8000); };
  nx();
}

/* ===== التشغيل ===== */
setInterval(() => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleString('ar-EG', { weekday: 'long', hour: '2-digit', minute: '2-digit' }); }, 1000);
initStore().then(() => {
  renderLogin(); netPill();
  onData((cols) => {
    if (!USER) return; if (cols.includes('_net')) return netPill();
    if (cols.includes('*')) { const u = byId('users', USER.id); if (!u) return logout(); USER = u; return render(); }
    if ($('#modal').classList.contains('show')) return;
    const live = (PAGE === 'dash' || PAGE === 'shifts' || PAGE === 'sales' || PAGE === 'staff' || PAGE === 'wholesale');
    if (!live && cols.every(c => c === 'sales' || c === 'customers' || c === 'log')) return;
    clearTimeout(_rt); const st = $('#page').scrollTop; const wait = Math.max(0, 2500 - (Date.now() - _rl));
    _rt = setTimeout(() => { render(); $('#page').scrollTop = st; }, wait);
  });
  if (location.hash === '#tour') return runTour();
  const u = sessionStorage.getItem('lm_user'); if (u && byId('users', u)) { login0(u); const h = location.hash.slice(1); if (h && h !== 'tour') setTimeout(() => { try { go(h); } catch (e) { } }, 400); }
}).catch(e => { document.body.innerHTML = '<h2 style="padding:30px">تعذر تشغيل النظام: ' + esc(e.message) + '</h2>'; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });


/* ===== المعيار الموحد: الاختصارات والقفل والإشعارات والنسخ الاحتياطي ===== */
function admModalShifts(kind) {
  const open = DB.shifts.filter(x => x.status === 'open' && inBr(x.br));
  if (kind === 'cash') return modal('رصيد الأدراج الآن (F3) – ' + brLabel(), open.length ? tableHTML([{ t: 'الفرع', k: 'b' }, { t: 'نقطة البيع', k: 'r' }, { t: 'الكاشير', k: 'c' }, { t: 'النقدية المتوقعة', k: 'e', m: 1 }], open.map(x => ({ b: nameOf('branches', x.br), r: nameOf('registers', x.reg).split(' – ')[0], c: nameOf('users', x.cashier), e: shiftSummary(x).expected })), { b: 'الإجمالي', e: r2(open.reduce((a, x) => a + shiftSummary(x).expected, 0)) }) : '<div class="muted">لا توجد ورديات مفتوحة.</div>', true);
  const rows = open.map(x => { const sm = shiftSummary(x); const o = { b: nameOf('branches', x.br), r: nameOf('registers', x.reg).split(' – ')[0], n: sm.n }; PAYK.forEach(k => o[k] = sm.pays[k]); o.net = sm.net; return o; });
  modal('مبيعات الورديات المفتوحة حسب طريقة الدفع (F5)', rows.length ? tableHTML([{ t: 'الفرع', k: 'b' }, { t: 'نقطة البيع', k: 'r' }, { t: 'الفواتير', k: 'n', n: 1 }].concat(PAYK.map(k => ({ t: PAYM[k], k, m: 1 }))).concat([{ t: 'الصافي', k: 'net', m: 1 }]), rows) : '<div class="muted">لا توجد ورديات مفتوحة.</div>', true);
}
function admToday() {
  const d = TODAY(); const list = DB.sales.filter(s => s.date === d && inBr(s.br)); const pays = {}; PAYK.forEach(k => pays[k] = 0); let n = 0, net = 0;
  list.forEach(s => { const g = s.kind === 'R' ? -1 : 1; if (s.kind === 'S') n++; net += g * s.total; PAYK.forEach(k => pays[k] += g * (s.pays[k] || 0)); });
  modal('مبيعات اليوم كله – ' + brLabel() + ' (F6)', `<div class="kpis">${'<div class="kpi"><small>عدد الفواتير</small><b>' + n + '</b></div><div class="kpi"><small>صافي المبيعات</small><b>' + money(net) + '</b></div>'}</div>` + tableHTML([{ t: 'طريقة الدفع', k: 'k' }, { t: 'القيمة', k: 'v', m: 1 }], PAYK.map(k => ({ k: PAYM[k], v: r2(pays[k]) }))), true);
}
function admTop() {
  const d = TODAY(); const m = {}; DB.sales.filter(s => s.date === d && inBr(s.br)).forEach(s => { const g = s.kind === 'R' ? -1 : 1; s.lines.forEach(l => { const o = m[l[0]] || (m[l[0]] = { q: 0, v: 0 }); o.q += g * l[1]; o.v += g * (l[1] * l[2] - l[3]); }); });
  modal('الأصناف الأكثر مبيعًا اليوم – ' + brLabel() + ' (F8)', tableHTML([{ t: 'الصنف', k: 'n' }, { t: 'الكمية', k: 'q', n: 1 }, { t: 'القيمة', k: 'v', m: 1 }], Object.entries(m).sort((a, b) => b[1].v - a[1].v).slice(0, 20).map(([id, o]) => ({ n: nameOf('items', id), q: r3(o.q), v: r2(o.v) }))), true);
}
function admHeld() { const l = DB.held.filter(h => inBr(h.br)).sort((a, b) => b.ts - a.ts); modal('الفواتير المعلّقة على الكاشير (Alt+4)', l.length ? tableHTML([{ t: 'الوقت', k: 't' }, { t: 'الفرع', k: 'b' }, { t: 'الكاشير', k: 'c' }, { t: 'الأصناف', k: 'n', n: 1 }, { t: 'الإجمالي', k: 'v', m: 1 }], l.map(h => ({ t: dtm(h.ts), b: nameOf('branches', h.br), c: nameOf('users', h.cashier), n: h.n, v: h.total }))) : '<div class="muted">لا توجد فواتير معلّقة.</div>', true); }
function admSearch() { if (!can('items')) return toast('لا تملك صلاحية شاشة الأصناف.', 1); go('items'); setTimeout(() => { const i = $('#page .tbar input'); if (i) i.focus(); }, 80); }
/* الماسح في لوحة الإدارة: مسح أي عبوة يفتح مصفوفة رصيدها بالعبوات والأنواع في كل المخازن، ومسح فاتورة يفتحها */
DEEB_SCAN.init({
  accept: el => el && (el.id === 'f_bcs' || (el.dataset && el.dataset.scan === 'raw')),
  onScan: (code, cands, raw) => {
    if (!USER) return false;
    const s = cands.map(c => DB.sales.find(x => x.no === c.toUpperCase())).find(Boolean); if (s && can('sales')) { saleView(s.id); return true; }
    let r = null; for (const c of cands) { r = parseCode(c); if (r) break; }
    if (!r) { toast('الكود غير معرّف في الأصناف: ' + raw, 1); return false; }
    if (r.it.model && byId('models', r.it.model)) modelMatrix(r.it.model); toast(r.it.name + ' – القطاعي ' + money(r.it.price) + ' – المحلات ' + money(r.it.sp) + ' – الصيدليات ' + money(r.it.tp) + ' – الجملة ' + money(r.it.wp)); return true;
  }
});
DEEB.init({
  app: 'ELLAMSA', title: 'ELLAMSA ERP – لوحة الإدارة',
  company: () => S().company.name + ' – لوحة الإدارة',
  users: () => DB.users.map(u => ({ id: u.id, name: u.name, role: u.role, roleName: u.title || ROLES[u.role] })),
  isManager: u => ['gm', 'manager'].includes(u.role),
  getUserPin: id => (byId('users', id) || {}).pin || null,
  setUserPin: (id, rec) => { const d = Object.assign({}, byId('users', id)); if (rec) d.pin = rec; else delete d.pin; put('users', d); },
  currentUserId: () => USER ? USER.id : null, logout,
  cfgGet: () => (DB.settings && DB.settings[0] && S().deeb) || {}, cfgSet: o => put('settings', Object.assign({}, S(), { deeb: o })),
  drawerRows: () => (DB.log || []).filter(l => l.kind === 'drawer' && (!USER || inBr(l.br))).sort((a, b) => b.ts - a.ts),
  snapshot: () => DB, backupNote: 'ونسخة يومية على جهاز السيرفر في المجلد data\\backups عند التشغيل بالسيرفر، وملف يُنزَّل مع قفل كل وردية',
  rerender: () => render(), toast, modalOpen: () => $('#modal').classList.contains('show'),
  barVisible: () => !!USER,
  onKey: (c, e) => { if (c === 'Esc' && $('#modal').classList.contains('show')) { closeM(); return true; } if (c === 'Enter' && $('#modal').classList.contains('show') && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON' && !e.target.onkeydown) { const b = $('#mbox .mbtns button.ok') || $('#mbox .mbtns button'); if (b) { b.click(); return true; } } return false; },
  refocus: () => { const i = $('#page .tbar input'); if (i && !$('#modal').classList.contains('show')) { } },
  keys: () => !USER ? [] : [
    { k: 'F2', t: 'بحث عن صنف', short: 'بحث', fn: admSearch, off: !can('items') },
    { k: 'F3', t: 'رصيد الأدراج الآن', short: 'رصيد الأدراج', fn: () => admModalShifts('cash'), off: !can('shifts') },
    { k: 'F4', t: 'فواتير البيع والمرتجعات', short: 'الفواتير', fn: () => go('sales'), off: !can('sales') },
    { k: 'F5', t: 'مبيعات الورديات حسب طريقة الدفع', short: 'مبيعات الورديات', fn: () => admModalShifts('pay'), off: !can('shifts') },
    { k: 'F6', t: 'مبيعات اليوم كله (جميع الورديات)', short: 'مبيعات اليوم', fn: admToday, off: !can('sales') },
    { k: 'F7', t: 'تسجيل مصروف', short: 'مصروف', fn: () => expNew(), off: !can('treasury') },
    { k: 'F8', t: 'الأصناف الأكثر مبيعًا اليوم', short: 'الأكثر مبيعًا', fn: admTop, off: !can('sales') },
    { k: 'F9', t: 'الدفع والطباعة (من شاشة الكاشير)', off: true, bar: false },
    { k: 'F10', t: 'فتح الوردية وقفلها (من شاشة الكاشير)', off: true, bar: false },
    { k: 'Alt+1', t: 'تحصيل من عميل آجل', short: 'تحصيل', fn: () => { PSTATE.ctab = 'credit'; go('customers'); }, off: !can('customers') },
    { k: 'Alt+2', t: 'سداد مورد', short: 'سداد مورد', fn: () => { PSTATE.ptab = 'sup'; go('purchases'); }, off: !can('purchases') },
    { k: 'Alt+3', t: 'بضاعة واردة (استلام أوامر الشراء)', short: 'بضاعة واردة', fn: () => { PSTATE.ptab = 'grn'; go('purchases'); }, off: !can('purchases') },
    { k: 'Alt+4', t: 'الفواتير المعلّقة', short: 'المعلّقة', fn: admHeld, off: !can('sales') },
    { k: 'Alt+5', t: 'مرتجع (من شاشة الكاشير)', off: true, bar: false }]
});
