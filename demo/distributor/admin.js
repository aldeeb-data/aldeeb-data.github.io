/* DISTRIBUTOR ERP SYSTEM – لوحة الإدارة
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
let USER = null, PAGE = 'dash', MAPS = {}, SIM = null, PSTATE = {};
const ROLES = { admin: 'مدير النظام', hr: 'موارد بشرية', accountant: 'محاسب', store: 'أمين مخزن', supervisor: 'مشرف مبيعات', rep: 'مندوب مبيعات' };
const PAGES = [
  ['dash', '📊', 'لوحة التحكم', 'admin accountant store supervisor'],
  ['live', '🗺️', 'التتبع المباشر للمندوبين', 'admin supervisor'],
  ['sales', '🧾', 'المبيعات والمرتجعات', 'admin accountant supervisor'],
  ['customers', '👥', 'العملاء والمديونيات', 'admin accountant supervisor'],
  ['items', '📦', 'الأصناف وقوائم الأسعار', 'admin store accountant'],
  ['promos', '🎁', 'العروض والخصومات', 'admin supervisor'],
  ['stock', '🏬', 'المخازن والتشغيلات', 'admin store'],
  ['vans', '🚚', 'السيارات والتسوية اليومية', 'admin store supervisor accountant'],
  ['purchases', '🛒', 'المشتريات والموردون', 'admin accountant store'],
  ['repack', '🏭', 'التصنيع وإعادة التعبئة', 'admin store accountant'],
  ['chains', '🏢', 'قطاع السلاسل', 'admin accountant supervisor'],
  ['hr', '👥', 'الموارد البشرية والمرتبات', 'admin accountant hr'],
  ['orders', '📝', 'أوامر البيع والتسليم', 'admin supervisor store accountant'],
  ['routes', '🧭', 'خطوط السير والزيارات', 'admin supervisor'],
  ['plan', '🗂️', 'تخطيط خطوط السير', 'admin supervisor'],
  ['collect', '💵', 'التحصيل والشيكات', 'admin accountant supervisor'],
  ['targets', '🎯', 'المستهدفات والعمولات', 'admin supervisor accountant'],
  ['expenses', '⛽', 'المصروفات', 'admin accountant'],
  ['treasury', '🏦', 'الخزينة والبنوك', 'admin accountant'],
  ['profits', '📈', 'الأرباح ومركز التقارير', 'admin accountant'],
  ['users', '🔐', 'المستخدمون والصلاحيات', 'admin'],
  ['packages', '💎', 'باقات النظام', 'admin'],
  ['settings', '⚙️', 'الإعدادات', 'admin']];
const can = p => USER && (PAGES.find(x => x[0] === p) || [, , , ''])[3].split(' ').includes(USER.role);

/* ===== مكونات الواجهة ===== */
const TB = {};
function dtable(id, title, cols, rows, o) {
  o = o || {}; TB[id] = { title, cols: cols.filter(c => c.k), rows, foot: o.foot };
  const lim = o.limit || 400; const shown = rows.slice(0, lim);
  const td = (c, r) => c.f ? c.f(r) : c.m ? money(r[c.k]) : c.n ? num(r[c.k]) : esc(r[c.k]);
  return `<div class="card"><div class="tbar"><b>${esc(title)}</b>${o.btns || ''}<input placeholder="بحث سريع..." oninput="filterT('${id}',this.value)"><button class="sec sm" onclick="xT('${id}')">⬇ إكسيل</button><button class="sec sm" onclick="pT('${id}')">🖨 PDF</button></div>
  <div class="tw" style="${o.h ? 'max-height:' + o.h : ''}"><table class="t" id="t_${id}"><thead><tr>${cols.map(c => `<th>${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${shown.map(r => `<tr>${cols.map(c => `<td>${td(c, r)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="muted" style="text-align:center;padding:16px">لا توجد بيانات</td></tr>`}</tbody>
  ${o.foot ? `<tfoot><tr>${cols.map(c => `<td>${o.foot[c.k] == null ? '' : c.m ? money(o.foot[c.k]) : esc(o.foot[c.k])}</td>`).join('')}</tr></tfoot>` : ''}</table></div>${rows.length > lim ? `<div class="muted">يتم عرض أول ${lim} سجل من ${rows.length} – التصدير يشمل جميع السجلات.</div>` : ''}</div>`;
}
function filterT(id, q) { q = q.trim(); $$('#t_' + id + ' tbody tr').forEach(tr => tr.style.display = !q || tr.textContent.includes(q) ? '' : 'none'); }
function xT(id) { const t = TB[id]; exportXLS(t.title, t.cols, t.rows, t.foot); }
function pT(id) { const t = TB[id]; openPrint(t.title, tableHTML(t.cols, t.rows, t.foot)); }
function sumBy(rows, keys) { const f = {}; keys.forEach(k => f[k] = r2(rows.reduce((a, r) => a + (+r[k] || 0), 0))); return f; }
function modal(title, html, wide) { $('#mbox').className = 'box' + (wide ? ' wide' : ''); $('#mbox').innerHTML = `<h2><span>${esc(title)}</span><button class="sec sm" onclick="closeM()">✕</button></h2>${html}`; $('#modal').classList.add('show'); }
function closeM() { $('#modal').classList.remove('show'); $('#mbox').innerHTML = ''; }
const opts = (list, sel, blank) => (blank ? `<option value="">${blank}</option>` : '') + list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(l)}</option>`).join('');
const LS = col => DB[col].map(d => [d.id, d.name]);
function formHTML(fields, d) {
  d = d || {};
  return `<div class="frm">${fields.map(f => { const v = d[f.k] != null ? d[f.k] : (f.def != null ? f.def : ''); const id = 'f_' + f.k;
    let inp = f.type === 'select' ? `<select id="${id}">${opts(typeof f.opts === 'function' ? f.opts() : f.opts, v, f.blank)}</select>` : f.type === 'textarea' ? `<textarea id="${id}" rows="2">${esc(v)}</textarea>` : `<input id="${id}" type="${f.type || 'text'}" value="${esc(v)}" ${f.type === 'number' ? 'step="any"' : ''}>`;
    return `<div style="${f.wide ? 'grid-column:1/-1' : ''}"><label>${esc(f.t)}${f.req ? ' *' : ''}</label>${inp}</div>`; }).join('')}</div>`;
}
const POSK = /^(amount|qty|price|cost)$/;
function readForm(fields) { const o = {}; for (const f of fields) { const el = $('#f_' + f.k); let v = el ? el.value : ''; if (typeof v === 'string') v = v.trim(); if (f.req && v === '') throw new Error('يرجى إدخال: ' + (f.t || f.k)); if (f.type === 'number') { v = v === '' ? 0 : +v; if (isNaN(v)) throw new Error('قيمة غير صحيحة في: ' + (f.t || f.k)); if (f.req && POSK.test(f.k) && !(v > 0)) throw new Error((f.t || f.k) + ' يجب أن يكون أكبر من صفر.'); } o[f.k] = v; } return o; }
function crudModal(col, title, fields, doc, after) {
  window._crud = () => { try { const o = readForm(fields); const d = Object.assign({ id: uid(col.slice(0, 2)) }, doc || {}, o); put(col, d); closeM(); toast('تم الحفظ بنجاح.'); after && after(d); } catch (e) { toast(e.message, 1); } };
  modal(title, formHTML(fields, doc) + `<div class="mbtns"><button class="ok" onclick="_crud()">حفظ</button><button class="sec" onclick="closeM()">إلغاء</button></div>`);
}
function bars(data, o) { o = o || {}; const mx = Math.max(1, ...data.map(d => d.v)); return `<div class="bars">${data.map(d => `<div class="row"><div class="lbl" title="${esc(d.l)}">${esc(d.l)}</div><div class="bar"><span style="width:${Math.max(1, 100 * d.v / mx)}%;${d.c ? 'background:' + d.c : ''}"></span></div><div class="v">${o.pct ? num(d.v) + '%' : kfmt(d.v)}</div></div>`).join('') || '<div class="muted">لا توجد بيانات</div>'}</div>`; }
function lineChart(labels, series, h) {
  h = h || 220; const W = 700, H = h, pl = 54, pb = 26, pt = 10; const all = series.flatMap(s => s.v); const mx = Math.max(1, ...all) * 1.1;
  const x = i => pl + i * (W - pl - 10) / Math.max(1, labels.length - 1), y = v => pt + (H - pt - pb) * (1 - v / mx);
  let g = ''; for (let i = 0; i <= 4; i++) { const v = mx * i / 4; g += `<line x1="${pl}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#e5ebef"/><text x="${pl - 6}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="#789">${kfmt(v)}</text>`; }
  labels.forEach((l, i) => { if (labels.length < 16 || i % 2 === 0) g += `<text x="${x(i)}" y="${H - 8}" font-size="10" text-anchor="middle" fill="#789">${esc(l)}</text>`; });
  const paths = series.map(s => `<path d="M${s.v.map((v, i) => x(i) + ' ' + y(v)).join(' L')}" fill="none" stroke="${s.c}" stroke-width="2.5"/>${s.area ? `<path d="M${x(0)} ${y(0)} L${s.v.map((v, i) => x(i) + ' ' + y(v)).join(' L')} L${x(s.v.length - 1)} ${y(0)}Z" fill="${s.c}" opacity=".12"/>` : ''}${s.v.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="${s.c}"><title>${esc(labels[i])}: ${money(v)}</title></circle>`).join('')}`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="direction:ltr">${g}${paths}</svg><div style="display:flex;gap:14px;font-size:12px">${series.map(s => `<span><b style="color:${s.c}">■</b> ${esc(s.n)}</span>`).join('')}</div>`;
}
function donut(parts, center) {
  const tot = parts.reduce((a, p) => a + p.v, 0) || 1; let a0 = -Math.PI / 2; const R = 70, r = 44, cx = 90, cy = 90;
  const seg = parts.map(p => { const a1 = a0 + 2 * Math.PI * p.v / tot; const lg = a1 - a0 > Math.PI ? 1 : 0; const P = (a, rr) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; const [x0, y0] = P(a0, R), [x1, y1] = P(a1 - 0.0001, R), [x2, y2] = P(a1 - 0.0001, r), [x3, y3] = P(a0, r); const d = `M${x0} ${y0} A${R} ${R} 0 ${lg} 1 ${x1} ${y1} L${x2} ${y2} A${r} ${r} 0 ${lg} 0 ${x3} ${y3}Z`; a0 = a1; return `<path d="${d}" fill="${p.c}"><title>${esc(p.l)}: ${money(p.v)}</title></path>`; }).join('');
  return `<div style="display:flex;align-items:center;gap:12px"><svg viewBox="0 0 180 180" width="160">${seg}<text x="90" y="88" text-anchor="middle" font-size="13" font-weight="bold">${esc(center || '')}</text><text x="90" y="106" text-anchor="middle" font-size="10" fill="#789">${CUR}</text></svg><div style="font-size:12.5px;line-height:1.9">${parts.map(p => `<div><b style="color:${p.c}">■</b> ${esc(p.l)}: <b>${kfmt(p.v)}</b> (${Math.round(100 * p.v / tot)}%)</div>`).join('')}</div></div>`;
}
const kpi = (t, v, sub, cls) => `<div class="kpi ${cls || ''}"><small>${esc(t)}</small><b>${v}</b><i>${sub || ''}</i></div>`;

/* ===== الدخول والتنقل ===== */
function renderLogin() {
  $('#users').innerHTML = DB.users.filter(u => u.role !== 'rep').map(u => `<button onclick="login('${u.id}')"><span>${esc(u.name)}</span><span class="badge">${ROLES[u.role]}</span></button>`).join('');
}
function login(id) { DEEB.gate(id, () => login0(id)); }
function login0(id) { USER = byId('users', id); sessionStorage.setItem('madar_user', id); $('#login').hidden = true; $('#login').style.display = 'none'; $('#app').hidden = false; $('#whoami').textContent = USER.name + ' – ' + ROLES[USER.role]; renderNav(); go(PAGES.find(p => can(p[0]))[0]); }
function logout() { sessionStorage.removeItem('madar_user'); location.reload(); }
function renderNav() { $('#nav').innerHTML = PAGES.filter(p => can(p[0])).map(p => `<a data-p="${p[0]}" onclick="go('${p[0]}')">${p[1]} <span>${p[2]}</span></a>`).join(''); }
function go(p) { if (!can(p)) return toast('لا تملك صلاحية الدخول إلى هذه الشاشة.', 1); PAGE = p; $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.p === p)); $('#ptitle').textContent = PAGES.find(x => x[0] === p)[2]; render(); }
function render() {
  Object.values(MAPS).forEach(m => { try { m.remove(); } catch (e) { } }); MAPS = {};
  const el = $('#page'); const st = el.scrollTop;
  try { el.innerHTML = (VIEWS[PAGE] || (() => 'قيد الإعداد'))(); } catch (e) { console.error(e); el.innerHTML = `<div class="card">حدث خطأ أثناء عرض الشاشة: ${esc(e.message)}</div>`; }
  (AFTER[PAGE] || (() => { }))(); el.scrollTop = st;
}
let rT = null;
onData((cols, remote) => {
  netPill();
  if (!USER || cols[0] === '_net') return;
  if (PAGE === 'dash' || PAGE === 'live') { clearTimeout(rT); rT = setTimeout(() => liveRefresh(cols), 400); return; }
  if (!remote) return;
  if ($('#modal').classList.contains('show') || (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName))) return;
  if (cols.every(c => c === 'track')) return;
  clearTimeout(rT); rT = setTimeout(render, 900);
});
function netPill() { const n = $('#net'); if (MODE === 'local') { n.textContent = 'وضع العرض المحلي'; n.className = 'pill loc'; } else { n.textContent = ONLINE ? 'متصل بالسيرفر لحظيًا' : 'غير متصل – يتم الحفظ للمزامنة' + (QUEUE.length ? ' (' + QUEUE.length + ')' : ''); n.className = 'pill' + (ONLINE ? '' : ' off'); } }

/* ===== الخرائط ===== */
function mkMap(id, center, zoom) {
  const m = L_.map(id, { zoomControl: true, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView(center || [31.215, 29.955], zoom || 12);
  addTiles(m);
  MAPS[id] = m; m._lay = L_.layerGroup().addTo(m); return m;
}
const L_ = window.L;
function addTiles(m) {
  const SRC = [['https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', 'Tiles © Esri'], ['https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', 'Tiles © Esri'], ['https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', '© OpenStreetMap © CARTO']];
  let i = 0, errs = 0, lay;
  const use = () => { if (lay) m.removeLayer(lay); errs = 0; lay = L_.tileLayer(SRC[i][0], { maxZoom: 19, subdomains: 'abcd', attribution: SRC[i][1] }).on('tileerror', () => { if (++errs > 4 && i < SRC.length - 1) { i++; use(); } }).addTo(m); };
  use();
}
function repIcon(rep, on) { const r = byId('routes', rep.route) || { color: { delivery: '#b9770e', collector: '#566573' }[repKind(rep)] || '#0e4d64' }; const ini = rep.name.split(' ').map(w => w[0]).join(''); return L_.divIcon({ className: '', html: `<div class="repdot" style="background:${on ? (r.color || '#0e4d64') : '#8a99a6'}">${ini}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }); }
function drawReps(m, focusRep) {
  m._lay.clearLayers(); const T = TODAY();
  if (PSTATE.showCust !== false) DB.customers.forEach(c => { const r = byId('routes', c.route) || {}; const v = DB.visits.find(x => x.customer === c.id && x.date === T); L_.circleMarker([c.lat, c.lng], { radius: 4.5, color: v ? (v.result === 'nosale' ? '#d64545' : '#1e9e5a') : r.color, weight: 2, fillOpacity: v ? .9 : .25 }).bindTooltip(`${c.name}<br>${c.type} – رصيد ${money(custBal(c.id))}${v ? '<br>' + (v.result === 'nosale' ? 'لم يشترِ: ' + v.reason : 'تمت الزيارة ' + tm(v.ts)) : ''}`).addTo(m._lay); });
  DB.warehouses.filter(w => w.kind === 'WH').forEach(w => L_.marker([w.lat, w.lng], { icon: L_.divIcon({ className: '', html: '<div style="font-size:24px">🏬</div>', iconSize: [26, 26], iconAnchor: [13, 13] }) }).bindTooltip(w.name).addTo(m._lay));
  DB.reps.forEach(rep => {
    const p = repPos(rep.id); if (!p) return; const on = Date.now() - p.ts < 15 * 60e3;
    if (!focusRep || focusRep === rep.id) { const t = DB.track.find(x => x.id === rep.id + '_' + T); if (t && t.pts.length > 1) L_.polyline(t.pts.map(x => [x[0], x[1]]), { color: (byId('routes', rep.route) || {}).color || '#333', weight: focusRep ? 4 : 2.5, opacity: focusRep ? .9 : .55, dashArray: focusRep ? null : '6 6' }).addTo(m._lay); }
    const st = repDay(rep.id);
    L_.marker([p.lat, p.lng], { icon: repIcon(rep, on), zIndexOffset: 1000 }).bindTooltip(`<b>${esc(rep.name)}</b><br>${esc(nameOf('routes', rep.route))}<br>آخر ظهور: ${tm(p.ts)}<br>زيارات اليوم: ${st.visits} – فواتير: ${st.inv}<br>مبيعات اليوم: ${money(st.sales)}`, { direction: 'top' }).on('click', () => { if (PAGE === 'live') { PSTATE.rep = rep.id; render(); } }).addTo(m._lay);
  });
}
function repDay(repId, d) {
  d = d || TODAY(); const inv = DB.invoices.filter(i => i.rep === repId && i.date === d);
  const vs = DB.visits.filter(v => v.rep === repId && v.date === d);
  const rep = byId('reps', repId); const k = repKind(rep);
  const planned = k === 'delivery' ? DB.orders.filter(o => o.deliveryRep === repId && (o.deliverDate === d || (o.status === 'delivered' && dstr(o.deliveredAt) === d))).map(o => byId('customers', o.customer)).filter(Boolean)
    : k === 'collector' ? DB.visits.filter(v => v.rep === repId && v.date === d).map(v => byId('customers', v.customer))
    : DB.customers.filter(c => c.route === rep.route && visitDue(c, d));
  const t = DB.track.find(x => x.id === repId + '_' + d);
  return { inv: inv.filter(i => i.kind === 'S').length, sales: r2(inv.filter(i => i.kind === 'S').reduce((a, i) => a + i.total, 0)), ret: r2(inv.filter(i => i.kind === 'R').reduce((a, i) => a + i.total, 0)), coll: r2(DB.payments.filter(p => p.rep === repId && p.date === d).reduce((a, p) => a + p.amount, 0)), visits: new Set(vs.map(v => v.customer)).size, nosale: vs.filter(v => v.result === 'nosale').length, planned: planned.length, plannedList: planned, km: t ? trackKm(t.pts) : 0 };
}

/* ===== لوحة التحكم ===== */
const VIEWS = Object.assign({}, XV), AFTER = {};
function dashKPIs() {
  const T = TODAY(), M = T.slice(0, 7);
  const ti = DB.invoices.filter(i => i.date === T); const sales = ti.filter(i => i.kind === 'S').reduce((a, i) => a + i.total, 0), ret = ti.filter(i => i.kind === 'R').reduce((a, i) => a + i.total, 0);
  const coll = DB.payments.filter(p => p.date === T).reduce((a, p) => a + p.amount, 0);
  const vs = DB.visits.filter(v => v.date === T); const prod = vs.filter(v => v.result === 'sale').length;
  const mi = DB.invoices.filter(i => i.date.startsWith(M)); const mNet = mi.reduce((a, i) => a + (i.kind === 'S' ? i.total : -i.total), 0);
  const tgt = DB.targets.filter(t => t.month === M && t.kind === 'rep').reduce((a, t) => a + t.amount, 0);
  const debt = DB.customers.reduce((a, c) => a + Math.max(0, custBal(c.id)), 0);
  const custody = DB.reps.reduce((a, r) => a + repCustody(r.id), 0);
  const near = nearExpiry().length;
  const online = DB.reps.filter(r => { const p = repPos(r.id); return p && Date.now() - p.ts < 15 * 60e3; }).length;
  return kpi('مبيعات اليوم', money(sales), ti.filter(i => i.kind === 'S').length + ' فاتورة', 'g') + kpi('مرتجعات اليوم', money(ret), ti.filter(i => i.kind === 'R').length + ' مرتجع', 'r') + kpi('تحصيلات اليوم', money(coll), 'نقدي وشيكات وتحويلات', 'o') + kpi('زيارات اليوم', vs.length, 'منتجة: ' + prod + ' (' + (vs.length ? Math.round(100 * prod / vs.length) : 0) + '%)') + kpi('صافي مبيعات الشهر', kfmt(mNet), 'تحقيق المستهدف: ' + (tgt ? Math.round(100 * mNet / tgt) : 0) + '%', 'y') + kpi('إجمالي مديونيات العملاء', kfmt(debt), DB.customers.filter(c => custBal(c.id) > c.limit).length + ' عميل تجاوز الحد', 'r') + kpi('نقدية لدى المندوبين', money(custody), 'عهدة لم تُورد بعد', 'o') + kpi('رصيد الخزينة / البنك', kfmt(acctBal('MAIN')) + ' / ' + kfmt(acctBal('BANK')), '', 'g') + kpi('أصناف قريبة الانتهاء', near, 'خلال ' + S().nearExpiryDays + ' يومًا', near ? 'r' : '') + kpi('المندوبون المتصلون', online + ' / ' + DB.reps.length, 'آخر 15 دقيقة');
}
function feedHTML() {
  const T = TODAY(); const ev = [];
  DB.invoices.filter(i => i.date === T).forEach(i => ev.push({ ts: i.ts, h: `${i.kind === 'S' ? '🧾' : '↩️'} <b>${esc(nameOf('reps', i.rep) || 'الإدارة')}</b> ${i.kind === 'S' ? 'فاتورة بيع' : 'مرتجع'} ${money(i.total)} – ${esc(nameOf('customers', i.customer))}` }));
  DB.visits.filter(v => v.date === T && v.result === 'nosale').forEach(v => ev.push({ ts: v.ts, h: `🚫 <b>${esc(nameOf('reps', v.rep))}</b> لم يشترِ: ${esc(nameOf('customers', v.customer))} – ${esc(v.reason)}` }));
  DB.payments.filter(p => p.date === T).forEach(p => ev.push({ ts: p.ts, h: `💵 <b>${esc(nameOf('reps', p.rep) || 'الإدارة')}</b> ${p.inv ? 'سداد فاتورة' : 'تحصيل من المديونية'} ${PAYM[p.method]} ${money(p.amount)} – ${esc(nameOf('customers', p.customer))}` }));
  return ev.sort((a, b) => b.ts - a.ts).slice(0, 40).map(e => `<div>${e.h}<br><small>${tm(e.ts)}</small></div>`).join('') || '<div class="muted">لا يوجد نشاط اليوم بعد.</div>';
}
function nearExpiry(days) {
  days = days == null ? S().nearExpiryDays : days; const lim = addD(TODAY(), days); const out = [];
  stockIdx().forEach((q, k) => { if (q <= 0) return; const [loc, it, b] = k.split('|'); if (['SUP', 'CUST', 'DMG', 'PROD'].includes(loc) || !byId('warehouses', loc)) return; const bt = byId('batches', b); if (bt && bt.exp <= lim) out.push({ loc: nameOf('warehouses', loc), item: nameOf('items', it), batch: bt.no, exp: bt.exp, days: dayDiff(bt.exp, TODAY()), qty: pcsTxt(byId('items', it), q), value: r2(q * byId('items', it).cost) }); });
  return out.sort((a, b) => a.exp < b.exp ? -1 : 1);
}
VIEWS.dash = () => {
  const T = TODAY(), M = T.slice(0, 7);
  const days = Array.from({ length: 14 }, (_, i) => addD(T, i - 13));
  const sd = days.map(d => r2(DB.invoices.filter(i => i.date === d && i.kind === 'S').reduce((a, i) => a + i.total, 0)));
  const cd = days.map(d => r2(DB.payments.filter(p => p.date === d).reduce((a, p) => a + p.amount, 0)));
  const mi = DB.invoices.filter(i => i.date.startsWith(M));
  const tgt = DB.reps.filter(r => ['van', 'presell'].includes(repKind(r))).map(r => { const t = DB.targets.find(x => x.month === M && x.kind === 'rep' && x.rep === r.id); const a = mi.filter(i => creditRep(i) === r.id).reduce((s, i) => s + (i.kind === 'S' ? i.total : -i.total), 0); return { l: r.name, v: t ? Math.round(100 * a / t.amount) : 0, c: (byId('routes', r.route) || {}).color }; });
  const topI = agg(mi, (i, l) => l.item).slice(0, 8).map(o => ({ l: nameOf('items', o.key), v: o.net }));
  const topC = agg(mi, i => i.customer).slice(0, 8).map(o => ({ l: nameOf('customers', o.key), v: o.net }));
  const topR = agg(mi, i => (byId('customers', i.customer) || {}).route).map(o => ({ l: nameOf('routes', o.key), v: o.net, c: (byId('routes', o.key) || {}).color }));
  const ag = { a0: 0, a30: 0, a60: 0, a90: 0 }; DB.customers.forEach(c => { const a = aging(c.id); ['a0', 'a30', 'a60', 'a90'].forEach(k => ag[k] += a[k]); });
  const ne = nearExpiry().slice(0, 8);
  return `<div class="kpis" id="dk">${dashKPIs()}</div>
  <div class="grid g32"><div class="card"><h3>🗺️ خريطة المندوبين والعملاء لحظيًا <span class="muted" style="margin-right:auto">أخضر: تمت الزيارة – أحمر: لم يشترِ – شفاف: لم يُزر بعد</span>${simBtn()}</h3><div id="dmap" class="map"></div></div>
  <div class="card"><h3>⚡ النشاط اللحظي</h3><div class="feed" id="feed">${feedHTML()}</div></div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h3>📈 المبيعات والتحصيل – آخر 14 يومًا</h3>${lineChart(days.map(d => d.slice(8) + '/' + d.slice(5, 7)), [{ n: 'المبيعات', v: sd, c: '#0e4d64', area: 1 }, { n: 'التحصيل', v: cd, c: '#f5a623' }])}</div>
  <div class="card"><h3>🎯 نسبة تحقيق المستهدف الشهري لكل مندوب</h3>${bars(tgt, { pct: 1 })}</div></div>
  <div class="grid g3" style="margin-top:12px"><div class="card"><h3>📦 أكثر الأصناف مبيعًا (الشهر)</h3>${bars(topI)}</div><div class="card"><h3>👥 أكبر العملاء (الشهر)</h3>${bars(topC)}</div><div class="card"><h3>🧭 المبيعات حسب خط السير</h3>${bars(topR)}</div></div>
  <div class="grid g2" style="margin-top:12px"><div class="card"><h3>⏳ أعمار المديونيات</h3>${donut([{ l: 'حتى 30 يومًا', v: ag.a0, c: '#1e9e5a' }, { l: '31–60 يومًا', v: ag.a30, c: '#f5a623' }, { l: '61–90 يومًا', v: ag.a60, c: '#e67e22' }, { l: 'أكثر من 90 يومًا', v: ag.a90, c: '#d64545' }], kfmt(ag.a0 + ag.a30 + ag.a60 + ag.a90))}</div>
  <div class="card"><h3>⚠️ أصناف قريبة من انتهاء الصلاحية</h3><table class="t"><thead><tr><th>الصنف</th><th>المكان</th><th>التشغيلة</th><th>الانتهاء</th><th>متبقٍ</th><th>الكمية</th></tr></thead><tbody>${ne.map(r => `<tr><td>${esc(r.item)}</td><td>${esc(r.loc)}</td><td>${r.batch}</td><td>${r.exp}</td><td><span class="badge ${r.days < 0 ? 'r' : r.days <= 10 ? 'r' : 'y'}">${r.days < 0 ? 'منتهي' : r.days + ' يوم'}</span></td><td>${r.qty}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">لا توجد أصناف قريبة الانتهاء</td></tr>'}</tbody></table></div></div>`;
};
AFTER.dash = () => { const m = mkMap('dmap'); drawReps(m); m.fitBounds(DB.customers.map(c => [c.lat, c.lng]), { padding: [12, 12] }); };
function liveRefresh() {
  if (PAGE === 'dash') { const k = $('#dk'); if (k) k.innerHTML = dashKPIs(); const f = $('#feed'); if (f) f.innerHTML = feedHTML(); if (MAPS.dmap) drawReps(MAPS.dmap); }
  if (PAGE === 'live') { if (MAPS.lmap) drawReps(MAPS.lmap, PSTATE.rep); const l = $('#replist'); if (l) l.innerHTML = repListHTML(); }
}
const simBtn = () => `<button class="${SIM ? 'bad' : 'acc'} sm" onclick="toggleSim()">${SIM ? '⏹ إيقاف المحاكاة' : '▶ محاكاة حركة المندوبين'}</button>`;

/* ===== التتبع المباشر ===== */
function repListHTML() {
  return DB.reps.map(r => { const p = repPos(r.id); const on = p && Date.now() - p.ts < 15 * 60e3; const s = repDay(r.id); const rt = byId('routes', r.route) || { name: REPK[repKind(r)], color: '#8a6d1f' };
    return `<div class="vcard" style="margin-bottom:8px;cursor:pointer;${PSTATE.rep === r.id ? 'outline:2px solid var(--acc)' : ''}" onclick="PSTATE.rep=PSTATE.rep==='${r.id}'?null:'${r.id}';render()"><div class="hd"><b><span style="color:${rt.color}">●</span> ${esc(r.name)}</b><span class="badge ${on ? 'g' : ''}">${on ? 'متصل' : 'غير متصل'}</span></div>
    <div class="muted">${esc(REPK[repKind(r)])} – ${esc(rt.name)} ${r.van ? '– ' + esc((byId('vans', r.van) || {}).plate || '') : ''} ${p ? '– آخر ظهور ' + tm(p.ts) : ''}</div>
    <div style="font-size:12.5px;margin-top:4px">${repKind(r) === 'presell' ? 'أوامر بيع ' + DB.orders.filter(o => o.rep === r.id && o.date === TODAY()).length : repKind(r) === 'delivery' ? 'تسليمات ' + s.inv : repKind(r) === 'collector' ? 'زيارات تحصيل ' + s.visits : 'فواتير ' + s.inv} – الزيارات ${s.visits}/${s.planned} – لم يشترِ ${s.nosale} – مسافة ${s.km.toFixed(1)} كم</div>
    <div class="prog" style="margin:5px 0"><span style="width:${s.planned ? Math.min(100, 100 * s.visits / s.planned) : 0}%"></span></div><div style="font-size:12.5px">${repKind(r) === 'presell' ? 'قيمة الأوامر: <b>' + money(DB.orders.filter(o => o.rep === r.id && o.date === TODAY()).reduce((a, o) => a + o.total, 0)) + '</b>' : 'مبيعات اليوم: <b>' + money(s.sales) + '</b>'} – تحصيل: <b>${money(s.coll)}</b></div></div>`; }).join('');
}
VIEWS.live = () => {
  let side = '';
  if (PSTATE.rep) {
    const r = byId('reps', PSTATE.rep); const vs = DB.visits.filter(v => v.rep === r.id && v.date === TODAY()).sort((a, b) => a.ts - b.ts);
    side = `<div class="card" style="margin-top:12px"><h3>زيارات ${esc(r.name)} اليوم بالترتيب</h3>${dtable('lv', 'زيارات المندوب ' + r.name + ' – ' + TODAY(), [{ t: 'الوقت', k: 'time' }, { t: 'العميل', k: 'cust' }, { t: 'النتيجة', k: 'res' }, { t: 'القيمة', k: 'val', m: 1 }], vs.map(v => { const i = v.inv && byId('invoices', v.inv); return { time: tm(v.ts), cust: nameOf('customers', v.customer), res: v.result === 'sale' ? 'بيع' : v.result === 'return' ? 'مرتجع' : v.result === 'collect' ? 'تحصيل' : 'لم يشترِ: ' + v.reason, val: i ? i.total : 0 }; }), { h: '300px' })}</div>`;
  }
  return `<div class="grid g32"><div class="card"><h3>🗺️ الموقع اللحظي ومسار اليوم ${PSTATE.rep ? '– ' + esc(nameOf('reps', PSTATE.rep)) + ' <button class="sec sm" onclick="PSTATE.rep=null;render()">عرض الجميع</button>' : ''}<span style="margin-right:auto"></span>${simBtn()}</h3><div id="lmap" class="map" style="height:600px"></div></div>
  <div><div class="card"><h3>🚚 المندوبون (اضغط لعرض المسار)</h3><div id="replist" style="max-height:560px;overflow:auto">${repListHTML()}</div></div></div></div>${side}`;
};
AFTER.live = () => { const m = mkMap('lmap'); drawReps(m, PSTATE.rep); if (PSTATE.rep) { const p = repPos(PSTATE.rep); if (p) m.setView([p.lat, p.lng], 14); } else m.fitBounds(DB.customers.map(c => [c.lat, c.lng]), { padding: [12, 12] }); };

/* ===== محاكاة حركة المندوبين ===== */
function toggleSim() { if (SIM) { clearInterval(SIM); SIM = null; } else { SIM = setInterval(simTick, 2500); simTick(); toast('بدأت محاكاة حركة المندوبين والمبيعات لحظيًا.'); } $('#simPill').hidden = !SIM; if (PAGE === 'dash' || PAGE === 'live') render(); }
const simTarget = {};
function simTick() {
  const T = TODAY(); const dow = new Date().getDay(); const ops = [];
  DB.reps.forEach((rep, ix) => {
    const K = repKind(rep);
    let p = repPos(rep.id); if (!p || p.date !== T) { const w = byId('warehouses', rep.wh); p = { lat: w.lat, lng: w.lng }; if (K !== 'van' && rep.route) { const c0 = DB.customers.find(c => c.route === rep.route); if (c0) p = { lat: c0.lat + 0.01, lng: c0.lng }; } }
    const visited = new Set(DB.visits.filter(v => v.rep === rep.id && v.date === T).map(v => v.customer));
    let tg = simTarget[rep.id] && byId('customers', simTarget[rep.id]);
    if (!tg || visited.has(tg.id)) {
      let cand;
      if (K === 'delivery') cand = DB.orders.filter(o => o.deliveryRep === rep.id && o.status === 'assigned' && o.deliverDate <= T).map(o => byId('customers', o.customer)).filter(c => c && !visited.has(c.id));
      else if (K === 'collector') cand = DB.customers.filter(c => (byId('routes', c.route) || {}).collector === rep.id && custBal(c.id) > 1000 && !visited.has(c.id));
      else { cand = DB.customers.filter(c => c.route === rep.route && visitDue(c, T) && !visited.has(c.id)); if (!cand.length) cand = DB.customers.filter(c => c.route === rep.route && !visited.has(c.id)); }
      if (!cand.length) return;
      cand.sort((a, b) => haversine([p.lat, p.lng], [a.lat, a.lng]) - haversine([p.lat, p.lng], [b.lat, b.lng]));
      tg = cand[0]; simTarget[rep.id] = tg.id;
    }
    const dLa = tg.lat - p.lat, dLo = tg.lng - p.lng, dist = Math.hypot(dLa, dLo), step = 0.0022 + Math.random() * 0.001;
    if (dist > step) { const f = step / dist; addTrackPt(rep.id, p.lat + dLa * f + (Math.random() - .5) * 0.0004, p.lng + dLo * f + (Math.random() - .5) * 0.0004); return; }
    addTrackPt(rep.id, tg.lat, tg.lng);
    if (K === 'delivery') { const o = DB.orders.find(x => x.deliveryRep === rep.id && x.status === 'assigned' && x.customer === tg.id); if (o) { try { deliverOrder(o.id, { pay: Math.random() < 0.45 ? 'cash' : 'credit', lat: tg.lat, lng: tg.lng }); } catch (e) { put('visits', { id: uid('v'), date: T, ts: Date.now(), rep: rep.id, customer: tg.id, result: 'nosale', reason: 'تعذر التسليم: ' + e.message, lat: tg.lat, lng: tg.lng }); } } return; }
    if (K === 'collector') { const b = custBal(tg.id); savePayment({ customer: tg.id, rep: rep.id, amount: Math.round(b * (0.3 + Math.random() * 0.4) / 50) * 50 || 50, method: 'cash', lat: tg.lat, lng: tg.lng }); return; }
    if (Math.random() < 0.22) { put('visits', { id: uid('v'), date: T, ts: Date.now(), rep: rep.id, customer: tg.id, result: 'nosale', reason: ['المحل مغلق', 'لديه مخزون كافٍ', 'السعر مرتفع مقارنة بالمنافس', 'صاحب المحل غير موجود'][Math.floor(Math.random() * 4)], lat: tg.lat, lng: tg.lng }); return; }
    if (K === 'presell') { const n = 2 + Math.floor(Math.random() * 4); const its = DB.items.filter(i => !+i.raw).sort(() => Math.random() - .5).slice(0, n); const lines = its.map(it => calcLine(it, tg, Math.random() < .6 ? 'carton' : 'piece', 1 + Math.floor(Math.random() * 4))); try { saveOrder({ rep: rep.id, customer: tg.id, lines, lat: tg.lat, lng: tg.lng, force: true }); } catch (e) { } return; }
    const sm = stockMap(rep.van); const avail = DB.items.filter(i => (sm[i.id] || 0) >= i.cpc);
    if (!avail.length) return;
    const n = 2 + Math.floor(Math.random() * 4); const lines = [];
    for (let k = 0; k < n && avail.length; k++) { const it = avail.splice(Math.floor(Math.random() * avail.length), 1)[0]; const unit = Math.random() < .5 ? 'carton' : (it.dz ? 'dozen' : 'piece'); const q = unit === 'carton' ? 1 + Math.floor(Math.random() * Math.min(3, Math.floor(sm[it.id] / it.cpc) - 0.01)) : unit === 'dozen' ? 1 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 6); const l = calcLine(it, tg, unit, Math.max(1, q)); if (l.pcs + l.bonus <= sm[it.id]) lines.push(l); }
    if (!lines.length) return;
    const r = Math.random(); const pay = r < .6 ? 'cash' : r < .85 ? 'credit' : 'partial';
    try { const sub = lines.reduce((a, l) => a + l.total, 0); saveInvoice({ rep: rep.id, customer: tg.id, lines, pay, paid: Math.round(sub * .5), src: 'rep', lat: tg.lat, lng: tg.lng, force: true }); } catch (e) { console.warn(e.message); }
  });
}

/* ===== المبيعات والمرتجعات ===== */
let INV = null;
function invModal(kind, preset) {
  INV = Object.assign({ kind: kind || 'S', customer: '', loc: 'W1', rep: '', seller: '', lines: [], pay: '', paid: 0, collect: 0, ref: null }, preset || {}); if (preset && preset.rep) INV.seller = preset.rep;
  drawInvModal();
}
function drawInvModal() {
  const c = byId('customers', INV.customer); const R = INV.kind === 'R';
  const locs = DB.warehouses.map(w => [w.id, w.name + (w.kind === 'VAN' ? ' – ' + nameOf('reps', (DB.reps.find(r => r.van === w.id) || {}).id) : '')]);
  const sub = r2(INV.lines.reduce((a, l) => a + l.total, 0)); const idp = R ? 0 : invDiscPct(sub); const tot = r2(sub * (1 - idp / 100));
  modal(R ? 'مرتجع مبيعات جديد' : 'فاتورة بيع جديدة', `<div class="frm">
   <div><label>العميل *</label><select id="iv_c" onchange="INV.customer=this.value;INV.collect=0;INV.lines=INV.lines.map(l=>calcLine(byId('items',l.item),byId('customers',INV.customer),l.unit,l.q));drawInvModal()">${opts(DB.customers.map(x => [x.id, x.code + ' – ' + x.name]), INV.customer, '— اختر العميل —')}</select></div>
   <div><label>${R ? 'مكان الاستلام' : 'مكان الصرف'}</label><select id="iv_l" onchange="INV.loc=this.value">${opts(locs, INV.loc)}</select></div>
   <div><label>البائع *</label><select id="iv_s" onchange="INV.seller=this.value">${opts([['AD', 'مبيعات الإدارة المباشرة']].concat(DB.reps.map(r => [r.id, r.name + ' – ' + REPK[repKind(r)]])), INV.seller, '— اختر البائع —')}</select></div>
   ${c ? `<div><label>بيانات العميل</label><div class="muted">${c.type} – قائمة ${LISTS[c.list]} – الرصيد ${money(custBal(c.id))} / الحد ${money(c.limit)}</div></div>` : ''}</div>
   <div class="card" style="background:#f7f9fb;margin-top:10px"><div class="frm" style="grid-template-columns:3fr 1.2fr 1fr auto"><div><label>الصنف (أو امسح الباركود)</label><input id="iv_i" list="iv_il" placeholder="اكتب اسم الصنف أو الكود أو الباركود"><datalist id="iv_il">${DB.items.map(i => `<option value="${esc(i.code + ' | ' + i.name)}">${i.barcode}</option>`).join('')}</datalist></div>
   <div><label>الوحدة</label><select id="iv_u"><option value="carton">كرتونة</option><option value="dozen">دستة</option><option value="piece">قطعة / كيلو</option></select></div><div><label>الكمية</label><input id="iv_q" type="number" value="1" min="1"></div><div style="align-self:end"><button class="acc" onclick="invAdd()">➕ إضافة</button></div></div></div>
   <table class="t" style="margin-top:8px"><thead><tr><th>الصنف</th><th>الوحدة</th><th>الكمية</th><th>بونص</th><th>السعر</th><th>خصم</th><th>الإجمالي</th><th></th></tr></thead><tbody>${INV.lines.map((l, i) => `<tr><td>${esc(nameOf('items', l.item))}${l.notes && l.notes.length ? `<div class="muted">🎁 ${esc(l.notes.join('، '))}</div>` : ''}</td><td>${uName(l.item, l.unit)}</td><td>${num(l.q)}</td><td>${l.bonus ? num(l.bonus) + ' قطعة' : '-'}</td><td>${money(l.price)}</td><td>${l.disc ? l.disc + '%' : '-'}</td><td>${money(l.total)}</td><td><button class="bad sm" onclick="INV.lines.splice(${i},1);drawInvModal()">✕</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted" style="text-align:center">لم تتم إضافة أصناف</td></tr>'}</tbody></table>
   <div class="frm" style="margin-top:10px">${R ? '' : `<div><label>طريقة السداد</label><select id="iv_p" onchange="INV.pay=this.value;drawInvModal()">${opts([['cash', 'نقدي (خالص الثمن)'], ['credit', 'آجل'], ['partial', 'سداد جزئي']], INV.pay, '— اختر طريقة السداد —')}</select></div>${INV.pay === 'partial' ? `<div><label>المبلغ المدفوع (الزيادة عن الفاتورة تنزل من المديونية)</label><input id="iv_pd" type="number" min="0" value="${INV.paid || ''}" oninput="INV.paid=+this.value;ppUp(${tot})"></div>` : INV.pay ? `<div><label>محصّل من مديونية العميل مع الفاتورة (اختياري)</label><input id="iv_col" type="number" min="0" value="${INV.collect || ''}" placeholder="0" oninput="INV.collect=+this.value;ppUp(${tot})"></div>` : ''}`}
   <div><label>الإجمالي</label><b>${money(sub)}</b>${idp ? ` – خصم فاتورة ${idp}%` : ''}</div><div><label>الصافي</label><b style="font-size:18px;color:var(--pri)">${money(tot)} ${CUR}</b></div></div>
   <div id="ppb">${!R && c && INV.lines.length ? payPlanHTML(c.id, tot, INV.pay, INV.paid, INV.pay === 'partial' ? 0 : INV.collect) : ''}</div>
   <div class="mbtns"><button class="ok" onclick="invSave()">💾 حفظ ${R ? 'المرتجع' : 'الفاتورة'} (Enter)</button><button class="sec" onclick="closeM()">إلغاء (Esc)</button></div>`, true);
  const ii = $('#iv_i'); ii && ii.addEventListener('keydown', e => { if (e.key === 'Enter') invAdd(); });
}
function ppUp(tot) { $('#ppb').innerHTML = INV.lines.length ? payPlanHTML(INV.customer, tot, INV.pay, INV.paid, INV.pay === 'partial' ? 0 : INV.collect) : ''; }
function findItem(q) { q = String(q || '').trim(); if (!q) return null; const code = q.split('|')[0].trim(); return DB.items.find(i => i.code === code || i.barcode === q || i.name === q) || DB.items.find(i => i.name.includes(q)); }
function invAdd() {
  const c = byId('customers', INV.customer); if (!c) return toast('اختر العميل أولًا.', 1);
  const it = findItem($('#iv_i').value); if (!it) return toast('الصنف غير موجود.', 1);
  let u = $('#iv_u').value; if (u === 'dozen' && !it.dz) u = 'piece'; const q = +$('#iv_q').value; if (!(q > 0)) return toast('أدخل كمية صحيحة.', 1);
  const l = calcLine(it, c, u, q); if (INV.kind === 'R') { l.bonus = 0; l.disc = 0; l.total = r2(l.price * q); }
  INV.lines.push(l); drawInvModal(); setTimeout(() => $('#iv_i') && $('#iv_i').focus(), 50);
}
function invSave() {
  try { if (INV.pay === 'partial' && $('#iv_pd')) INV.paid = +$('#iv_pd').value; if (!INV.seller) throw new Error('يرجى اختيار البائع.'); const vanRep = DB.reps.find(r => r.van === INV.loc); const inv = saveInvoice({ kind: INV.kind, customer: INV.customer, rep: INV.seller === 'AD' ? null : INV.seller, loc: INV.loc, lines: INV.lines, pay: INV.pay, paid: INV.paid, collect: INV.pay === 'partial' ? 0 : INV.collect, ref: INV.ref, src: 'admin', visit: false }); notifyInv(inv); invActions(inv.id, true); if (PAGE === 'sales') render(); }
  catch (e) { toast(e.message, 1); }
}
function invActions(id, fresh) {
  const inv = byId('invoices', id); const c = byId('customers', inv.customer); const rem = r2(inv.total - inv.paid);
  modal((inv.kind === 'S' ? 'فاتورة ' : 'مرتجع ') + inv.no + (fresh ? ' – تم الحفظ ✅' : ''), `<div class="muted">العميل: <b>${esc(c.name)}</b> – الصافي <b>${money(inv.total)}</b> – المدفوع ${money(inv.paid)} – المتبقي ${money(rem)}${inv.collect ? ` – <b style="color:var(--ok)">تحصيل من المديونية ${money(inv.collect)}</b>` : ''} – رصيد العميل ${inv.balBefore != null ? money(inv.balBefore) + ' ← ' : ''}<b>${money(custBal(c.id))}</b></div>
  <div class="mbtns" style="justify-content:center"><button onclick="printInvoice(byId('invoices','${id}'),'A5')">🖨 حفظ وطباعة A5</button><button onclick="printInvoice(byId('invoices','${id}'),'80')">🧾 إيصال 80 مم</button><button onclick="printInvoice(byId('invoices','${id}'),'58')">🧾 إيصال 58 مم</button>
  ${inv.kind === 'S' && rem > 0 ? `<button class="ok" onclick="markPaid('${id}')">✅ خالص الثمن</button>` : ''}<button class="acc" onclick="payModal('${c.id}','${inv.rep || ''}')">💵 تحصيل</button><button style="background:#25d366" onclick="waInvoice(byId('invoices','${id}'))">واتساب</button>
  ${inv.kind === 'S' ? `<button class="bad" onclick="retFrom('${id}')">↩ مرتجع</button>` : ''}<button class="sec" onclick="stmtModal('${c.id}')">📄 كشف حساب</button></div>
  <div style="max-height:50vh;overflow:auto;border:1px solid #eee;border-radius:8px;padding:8px">${invoiceHTML(inv, 'A5')}</div>`, true);
}
function markPaid(id) { const inv = byId('invoices', id); const rem = r2(inv.total - inv.paid); if (rem <= 0) return; savePayment({ customer: inv.customer, rep: inv.rep, amount: rem, inv: id, note: 'خالص الثمن فاتورة ' + inv.no, visit: false }); put('invoices', Object.assign({}, inv, { paid: inv.total, pay: inv.pay === 'credit' || inv.pay === 'partial' ? inv.pay : 'cash' })); toast('تم تسجيل الفاتورة خالصة الثمن.'); invActions(id); }
function retFrom(id) { const inv = byId('invoices', id); const rep = byId('reps', inv.rep); invModal('R', { customer: inv.customer, loc: rep ? rep.van : (inv.loc || 'W1'), rep: inv.rep || '', ref: id, lines: inv.lines.map(l => Object.assign({}, l, { bonus: 0, disc: 0, total: r2(l.price * l.q), notes: [] })) }); }
VIEWS.sales = () => {
  const P = PSTATE.sales || (PSTATE.sales = { from: addD(TODAY(), -6), to: TODAY(), rep: '', kind: '' });
  const rows = DB.invoices.filter(i => i.date >= P.from && i.date <= P.to && (!P.rep || i.rep === P.rep) && (!P.kind || i.kind === P.kind)).sort((a, b) => b.ts - a.ts).map(i => ({ id: i.id, no: i.no, kind: i.kind === 'S' ? 'بيع' : 'مرتجع', date: i.date, time: i.ts ? tm(i.ts) : '', cust: nameOf('customers', i.customer), rep: nameOf('reps', i.rep) || 'الإدارة', pay: PAYT[i.pay] || '', total: i.kind === 'S' ? i.total : -i.total, paid: i.paid, rem: i.kind === 'S' ? r2(i.total - i.paid) : 0, src: i.src === 'rep' ? 'تطبيق المندوب' : 'الإدارة' }));
  return `<div class="card" style="margin-bottom:12px"><div class="frm" style="grid-template-columns:repeat(6,1fr)"><div><label>من تاريخ</label><input type="date" value="${P.from}" onchange="PSTATE.sales.from=this.value;render()"></div><div><label>إلى تاريخ</label><input type="date" value="${P.to}" onchange="PSTATE.sales.to=this.value;render()"></div>
  <div><label>المندوب</label><select onchange="PSTATE.sales.rep=this.value;render()">${opts(LS('reps'), P.rep, 'الكل')}</select></div><div><label>النوع</label><select onchange="PSTATE.sales.kind=this.value;render()">${opts([['S', 'فواتير البيع'], ['R', 'المرتجعات']], P.kind, 'الكل')}</select></div>
  <div style="align-self:end"><button class="ok" onclick="invModal('S')">➕ فاتورة بيع</button></div><div style="align-self:end"><button class="bad" onclick="invModal('R')">↩ مرتجع مبيعات</button></div></div></div>
  <div class="kpis">${kpi('صافي المبيعات', money(rows.reduce((a, r) => a + r.total, 0)), rows.filter(r => r.kind === 'بيع').length + ' فاتورة', 'g')}${kpi('المرتجعات', money(-rows.filter(r => r.total < 0).reduce((a, r) => a + r.total, 0)), '', 'r')}${kpi('المحصل من الفواتير', money(rows.reduce((a, r) => a + r.paid, 0)), '', 'o')}${kpi('المتبقي آجل', money(rows.reduce((a, r) => a + r.rem, 0)), '', 'y')}</div>
  ${dtable('sales', 'سجل المبيعات والمرتجعات من ' + P.from + ' إلى ' + P.to, [{ t: 'الرقم', k: 'no' }, { t: 'النوع', k: 'kind', f: r => `<span class="badge ${r.kind === 'بيع' ? 'g' : 'r'}">${r.kind}</span>` }, { t: 'التاريخ', k: 'date' }, { t: 'الوقت', k: 'time' }, { t: 'العميل', k: 'cust' }, { t: 'المندوب', k: 'rep' }, { t: 'السداد', k: 'pay' }, { t: 'الصافي', k: 'total', m: 1 }, { t: 'المدفوع', k: 'paid', m: 1 }, { t: 'المتبقي', k: 'rem', m: 1 }, { t: 'المصدر', k: 'src' },
  { t: 'إجراءات', f: r => `<div class="acts"><button class="sm" onclick="invActions('${r.id}')">فتح</button><button class="sec sm" onclick="printInvoice(byId('invoices','${r.id}'),'A5')">A5</button><button class="sec sm" onclick="printInvoice(byId('invoices','${r.id}'),'80')">إيصال</button>${r.rem > 0 ? `<button class="ok sm" onclick="markPaid('${r.id}')">خالص</button>` : ''}<button class="sm" style="background:#25d366" onclick="waInvoice(byId('invoices','${r.id}'))">واتساب</button></div>` }], rows, { foot: Object.assign({ no: 'الإجمالي' }, sumBy(rows, ['total', 'paid', 'rem'])) })}`;
};

/* ===== العملاء ===== */
const CUST_F = () => [{ k: 'code', t: 'الكود', req: 1 }, { k: 'name', t: 'اسم العميل', req: 1 }, { k: 'type', t: 'النوع', type: 'select', opts: ['سوبر ماركت', 'بقالة', 'كشك', 'مطعم', 'جملة', 'سلاسل'].map(x => [x, x]) }, { k: 'route', t: 'خط السير', type: 'select', opts: LS('routes') }, { k: 'area', t: 'المنطقة' }, { k: 'gov', t: 'المحافظة', def: 'الإسكندرية' }, { k: 'day', t: 'يوم الزيارة', type: 'select', opts: [6, 0, 1, 2, 3, 4, 5].map(d => [d, DAYS_AR[d]]) }, { k: 'freq', t: 'معدل الزيارة', type: 'select', opts: [[1, 'أسبوعيًا'], [0.5, 'كل أسبوعين'], [2, 'مرتان أسبوعيًا']] }, { k: 'wk', t: 'أسبوع الزيارة (لكل أسبوعين)', type: 'select', opts: [[0, 'الأسبوع الأول'], [1, 'الأسبوع الثاني']] }, { k: 'owner', t: 'المسؤول' }, { k: 'phone', t: 'الهاتف', req: 1 }, { k: 'list', t: 'قائمة الأسعار', type: 'select', opts: Object.entries(LISTS) }, { k: 'limit', t: 'حد الائتمان', type: 'number' }, { k: 'payDays', t: 'أيام السداد', type: 'number' }, { k: 'opening', t: 'الرصيد الافتتاحي', type: 'number' }, { k: 'lat', t: 'خط العرض (GPS)', type: 'number', def: 31.2 }, { k: 'lng', t: 'خط الطول (GPS)', type: 'number', def: 29.95 }];
function custEdit(id) { const d0 = id ? byId('customers', id) : { code: 'K' + pad(DB.customers.length + 1, 3), openingDate: TODAY(), grp: 0, list: 'R', limit: 10000, payDays: 15 }; const d = Object.assign({}, d0, { day: custDays(d0)[0], freq: custFreq(d0), wk: d0.wk || 0 }); crudModal('customers', id ? 'تعديل عميل' : 'إضافة عميل', CUST_F(), d, x => { x.freq = +x.freq; x.wk = +x.wk; const dd = +x.day; x.days = x.freq === 2 ? [dd, [6, 0, 1, 2, 3, 4, 5][([6, 0, 1, 2, 3, 4, 5].indexOf(dd) + 3) % 7]] : [dd]; delete x.day; delete x.grp; put('customers', x); render(); }); }
function stmtModal(cid) {
  window._st = () => openPrint('كشف حساب عميل – ' + nameOf('customers', cid), statementHTML(cid, $('#st_f').value, $('#st_t').value));
  window._stx = () => { const tx = custTx(cid).filter(x => x.date >= ($('#st_f').value || '0') && x.date <= ($('#st_t').value || '9')); exportXLS('كشف حساب ' + nameOf('customers', cid), [{ t: 'التاريخ', k: 'date' }, { t: 'البيان', k: 'desc' }, { t: 'مدين', k: 'debit', m: 1 }, { t: 'دائن', k: 'credit', m: 1 }, { t: 'الرصيد', k: 'bal', m: 1 }], tx); };
  modal('كشف حساب – ' + nameOf('customers', cid), `<div class="frm"><div><label>من</label><input type="date" id="st_f" value="${addD(TODAY(), -30)}"></div><div><label>إلى</label><input type="date" id="st_t" value="${TODAY()}"></div><div style="align-self:end" class="acts"><button onclick="_st()">🖨 طباعة / PDF</button><button class="sec" onclick="_stx()">⬇ إكسيل</button><button class="acc" onclick="payModal('${cid}')">💵 تحصيل</button></div></div><div style="max-height:55vh;overflow:auto;margin-top:10px">${statementHTML(cid, addD(TODAY(), -30), TODAY())}</div>`, true);
}
function payModal(cid, rep) {
  const F = [{ k: 'customer', t: 'العميل', type: 'select', opts: DB.customers.map(c => [c.id, c.code + ' – ' + c.name]) }, { k: 'rep', t: 'المندوب المحصل', type: 'select', opts: [['', 'الخزينة الرئيسية']].concat(LS('reps')) }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'method', t: 'طريقة التحصيل', type: 'select', opts: Object.entries(PAYM) }, { k: 'chqNo', t: 'رقم الشيك' }, { k: 'bank', t: 'البنك' }, { k: 'due', t: 'تاريخ الاستحقاق', type: 'date', def: TODAY() }, { k: 'note', t: 'ملاحظات' }];
  window._pay = () => { try { const o = readForm(F); if (o.method === 'cheque' && !o.chqNo) throw new Error('يرجى إدخال رقم الشيك.'); const p = savePayment(Object.assign(o, { visit: false })); if (!o.rep && o.method === 'cash') put('treasury', { id: uid('t'), date: TODAY(), acct: 'MAIN', dir: 1, amount: p.amount, cat: 'تحصيل من عميل', ref: nameOf('customers', o.customer), note: p.no }); closeM(); toast('تم تسجيل سند التحصيل ' + p.no); DEEB.notify('💵 سند تحصيل ' + p.no + '\nالعميل: ' + nameOf('customers', p.customer) + '\nالمبلغ: ' + money(p.amount) + ' ' + CUR + ' – ' + PAYM[p.method] + '\nالمحصل: ' + (nameOf('reps', p.rep) || 'الخزينة الرئيسية') + '\nالرصيد بعد التحصيل: ' + money(custBal(p.customer))); printReceipt(p.id); render(); } catch (e) { toast(e.message, 1); } };
  modal('سند تحصيل نقدية', `<div class="muted">رصيد العميل الحالي: <b>${cid ? money(custBal(cid)) : '-'}</b></div>` + formHTML(F, { customer: cid, rep: rep || '' }) + `<div class="mbtns"><button class="ok" onclick="_pay()">حفظ وطباعة السند</button><button class="sec" onclick="closeM()">إلغاء</button></div>`);
}
function printReceipt(pid) { const p = byId('payments', pid); openPrint('سند تحصيل ' + p.no, `<table><tr><td>رقم السند: <b>${p.no}</b></td><td>التاريخ: ${p.date}</td></tr><tr><td>استلمنا من: <b>${esc(nameOf('customers', p.customer))}</b></td><td>المبلغ: <b>${money(p.amount)} ${CUR}</b></td></tr><tr><td>طريقة التحصيل: ${PAYM[p.method]} ${p.chq ? '– شيك رقم ' + p.chq.no + ' – ' + esc(p.chq.bank) + ' – استحقاق ' + p.chq.due : ''}</td><td>المحصل: ${esc(nameOf('reps', p.rep) || 'الخزينة الرئيسية')}</td></tr><tr><td colspan="2">البيان: ${esc(p.note || '')} – الرصيد بعد التحصيل: <b>${money(custBal(p.customer))}</b></td></tr></table><div style="display:flex;justify-content:space-between;margin-top:30px"><span>توقيع المستلم: ............</span><span>الختم: ............</span></div>`); }
VIEWS.customers = () => {
  const rows = DB.customers.map(c => { const a = aging(c.id); const b = custBal(c.id); return { id: c.id, code: c.code, name: c.name, type: c.type, route: nameOf('routes', c.route), area: c.area, list: LISTS[c.list], limit: c.limit, bal: b, a90: r2(a.a60 + a.a90), status: b > c.limit ? 'تجاوز الحد' : b > c.limit * .8 ? 'قريب من الحد' : 'منتظم', phone: c.phone }; });
  return `<div class="kpis">${kpi('عدد العملاء', DB.customers.length, Object.entries(DB.customers.reduce((m, c) => (m[c.type] = (m[c.type] || 0) + 1, m), {})).map(([k, v]) => k + ' ' + v).join(' – '))}${kpi('إجمالي المديونيات', money(rows.reduce((a, r) => a + Math.max(0, r.bal), 0)), '', 'r')}${kpi('ديون أكثر من 60 يومًا', money(rows.reduce((a, r) => a + r.a90, 0)), '', 'o')}${kpi('عملاء تجاوزوا حد الائتمان', rows.filter(r => r.status === 'تجاوز الحد').length, '', 'r')}</div>
  ${dtable('cust', 'العملاء والأرصدة وأعمار الديون', [{ t: 'الكود', k: 'code' }, { t: 'العميل', k: 'name' }, { t: 'النوع', k: 'type' }, { t: 'خط السير', k: 'route' }, { t: 'القائمة', k: 'list' }, { t: 'حد الائتمان', k: 'limit', m: 1 }, { t: 'الرصيد', k: 'bal', m: 1 }, { t: 'أكثر من 60 يومًا', k: 'a90', m: 1 }, { t: 'الحالة', k: 'status', f: r => `<span class="badge ${r.status === 'منتظم' ? 'g' : r.status === 'تجاوز الحد' ? 'r' : 'y'}">${r.status}</span>` },
  { t: 'إجراءات', f: r => `<div class="acts"><button class="sm" onclick="stmtModal('${r.id}')">كشف حساب</button><button class="acc sm" onclick="payModal('${r.id}')">تحصيل</button><button class="ok sm" onclick="invModal('S',{customer:'${r.id}'})">فاتورة</button><button class="sec sm" onclick="custEdit('${r.id}')">تعديل</button><button class="sec sm" onclick="custMap('${r.id}')">📍</button></div>` }], rows, { btns: `<button class="ok sm" onclick="custEdit()">➕ عميل جديد</button><button class="acc sm" onclick="custMap()">🗺️ خريطة العملاء</button>`, foot: Object.assign({ code: 'الإجمالي' }, sumBy(rows, ['bal', 'a90'])) })}`;
};
function custMap(id) {
  modal(id ? 'موقع العميل' : 'خريطة عملاء الإسكندرية حسب خط السير', `<div id="cmap" class="map" style="height:520px"></div><div class="muted" style="margin-top:6px">${DB.routes.map(r => `<span style="color:${r.color}">●</span> ${esc(r.name)}`).join(' &nbsp; ')}</div>`, true);
  setTimeout(() => { const m = mkMap('cmap'); DB.customers.filter(c => !id || c.id === id).forEach(c => { const r = byId('routes', c.route); L_.circleMarker([c.lat, c.lng], { radius: id ? 10 : 6, color: r.color, fillOpacity: .7 }).bindTooltip(`${c.name}<br>${c.type} – رصيد ${money(custBal(c.id))}`, { permanent: !!id }).addTo(m); }); if (id) { const c = byId('customers', id); m.setView([c.lat, c.lng], 16); } }, 80);
}

/* ===== الأصناف والأسعار ===== */
const ITEM_F = () => [{ k: 'code', t: 'كود الصنف', req: 1 }, { k: 'barcode', t: 'الباركود' }, { k: 'name', t: 'اسم الصنف', req: 1, wide: 0 }, { k: 'group', t: 'المجموعة', type: 'select', opts: LS('groups') }, { k: 'company', t: 'الشركة المصنعة', type: 'select', opts: LS('companies') }, { k: 'cpc', t: 'عدد القطع (أو الكيلوات) في الكرتونة', type: 'number', req: 1 }, { k: 'kg', t: 'وحدة البيع الصغرى', type: 'select', opts: [[0, 'قطعة'], [1, 'كيلوجرام']] }, { k: 'dz', t: 'يباع بالدستة', type: 'select', opts: [[1, 'نعم'], [0, 'لا']] }, { k: 'cost', t: 'تكلفة القطعة', type: 'number' }, { k: 'pC', t: 'سعر السلاسل (قطعة)', type: 'number' }, { k: 'pW', t: 'سعر الجملة (قطعة)', type: 'number' }, { k: 'pH', t: 'سعر نصف الجملة (قطعة)', type: 'number' }, { k: 'pR', t: 'سعر القطاعي (قطعة)', type: 'number' }, { k: 'shelf', t: 'مدة الصلاحية (يوم)', type: 'number' }, { k: 'minStock', t: 'حد الطلب (قطعة)', type: 'number' }];
VIEWS.items = () => {
  const tab = PSTATE.itab || 'items';
  const tabs = `<div class="tabs">${[['items', 'الأصناف والوحدات'], ['prices', 'قوائم الأسعار'], ['special', 'الأسعار الخاصة للعملاء'], ['groups', 'مجموعات الأصناف']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="PSTATE.itab='${k}';render()">${l}</button>`).join('')}</div>`;
  const tot = {}; stockIdx().forEach((q, k) => { const [l, i] = k.split('|'); if (byId('warehouses', l)) tot[i] = (tot[i] || 0) + q; });
  if (tab === 'items') { const rows = DB.items.map(i => ({ id: i.id, code: i.code, barcode: i.barcode, name: i.name, group: nameOf('groups', i.group), comp: nameOf('companies', i.company), units: 'كرتونة = ' + i.cpc + (isKg(i) ? ' كجم' : ' قطعة') + (i.dz ? ' / دستة = 12' : ''), stock: pcsTxt(i, tot[i.id] || 0), shelf: i.shelf + ' يوم', low: (tot[i.id] || 0) < i.minStock ? 'أقل من حد الطلب' : '' }));
    return tabs + dtable('items', 'دليل الأصناف', [{ t: 'الكود', k: 'code' }, { t: 'الباركود', k: 'barcode' }, { t: 'الصنف', k: 'name' }, { t: 'المجموعة', k: 'group' }, { t: 'الشركة', k: 'comp' }, { t: 'معاملات التحويل', k: 'units' }, { t: 'الرصيد الكلي', k: 'stock' }, { t: 'الصلاحية', k: 'shelf' }, { t: 'تنبيه', k: 'low', f: r => r.low ? `<span class="badge r">${r.low}</span>` : '' }, { t: '', f: r => `<button class="sec sm" onclick="crudModal('items','تعديل صنف',ITEM_F(),byId('items','${r.id}'),()=>render())">تعديل</button>` }], rows, { btns: `<button class="ok sm" onclick="crudModal('items','إضافة صنف',ITEM_F(),{id:uid('I'),code:String(1000+DB.items.length+1),cpc:12,dz:1,active:1,shelf:365},()=>render())">➕ صنف جديد</button>` }); }
  if (tab === 'prices') { const rows = DB.items.map(i => ({ code: i.code, name: i.name, cost: i.cost, pW: i.pW, pH: i.pH, pR: i.pR, cW: r2(i.pW * i.cpc), cH: r2(i.pH * i.cpc), cR: r2(i.pR * i.cpc), mg: r2(100 * (i.pR - i.cost) / i.cost) }));
    return tabs + dtable('prices', 'قوائم الأسعار (جملة – نصف جملة – قطاعي)', [{ t: 'الكود', k: 'code' }, { t: 'الصنف', k: 'name' }, { t: 'التكلفة', k: 'cost', m: 1 }, { t: 'جملة/قطعة', k: 'pW', m: 1 }, { t: 'نصف جملة/قطعة', k: 'pH', m: 1 }, { t: 'قطاعي/قطعة', k: 'pR', m: 1 }, { t: 'كرتونة جملة', k: 'cW', m: 1 }, { t: 'كرتونة نصف جملة', k: 'cH', m: 1 }, { t: 'كرتونة قطاعي', k: 'cR', m: 1 }, { t: 'هامش القطاعي %', k: 'mg', n: 1 }], rows); }
  if (tab === 'special') { const F = [{ k: 'customer', t: 'العميل', type: 'select', opts: DB.customers.map(c => [c.id, c.name]) }, { k: 'item', t: 'الصنف', type: 'select', opts: LS('items') }, { k: 'price', t: 'السعر الخاص للقطعة', type: 'number', req: 1 }]; window._spF = F;
    const rows = DB.special.map(s => ({ id: s.id, cust: nameOf('customers', s.customer), item: nameOf('items', s.item), price: s.price, normal: (byId('items', s.item) || {})['p' + (byId('customers', s.customer) || {}).list] }));
    return tabs + dtable('special', 'الأسعار الخاصة لكل عميل', [{ t: 'العميل', k: 'cust' }, { t: 'الصنف', k: 'item' }, { t: 'السعر الخاص', k: 'price', m: 1 }, { t: 'سعر القائمة', k: 'normal', m: 1 }, { t: '', f: r => `<button class="bad sm" onclick="del('special','${r.id}');render()">حذف</button>` }], rows, { btns: `<button class="ok sm" onclick="crudModal('special','سعر خاص لعميل',_spF,null,()=>render())">➕ سعر خاص</button>` }); }
  return tabs + dtable('groups', 'مجموعات الأصناف', [{ t: 'المجموعة', k: 'name' }, { t: 'عدد الأصناف', k: 'n', n: 1 }], DB.groups.map(g => ({ name: g.name, n: DB.items.filter(i => i.group === g.id).length })), { btns: `<button class="ok sm" onclick="crudModal('groups','مجموعة جديدة',[{k:'name',t:'اسم المجموعة',req:1}],null,()=>render())">➕ مجموعة</button>` });
};

/* ===== العروض ===== */
const PROMO_F = () => [{ k: 'name', t: 'اسم العرض', req: 1 }, { k: 'kind', t: 'نوع العرض', type: 'select', opts: [['bonus', 'بونص: اشترِ X واحصل على Y'], ['qty', 'خصم كمية %'], ['inv', 'خصم على إجمالي الفاتورة %']] }, { k: 'item', t: 'الصنف', type: 'select', opts: LS('items'), blank: '— لخصم الفاتورة —' }, { k: 'unit', t: 'وحدة البونص', type: 'select', opts: [['carton', 'كرتونة'], ['piece', 'قطعة']] }, { k: 'buy', t: 'اشترِ (X)', type: 'number' }, { k: 'get', t: 'مجانًا (Y)', type: 'number' }, { k: 'min', t: 'الحد الأدنى (قطع أو قيمة)', type: 'number' }, { k: 'pct', t: 'نسبة الخصم %', type: 'number' }, { k: 'from', t: 'من تاريخ', type: 'date' }, { k: 'to', t: 'إلى تاريخ', type: 'date' }, { k: 'active', t: 'الحالة', type: 'select', opts: [[1, 'مفعل'], [0, 'موقوف']] }];
VIEWS.promos = () => {
  const K = { bonus: 'بونص', qty: 'خصم كمية', inv: 'خصم فاتورة' };
  const rows = DB.promos.map(p => ({ id: p.id, name: p.name, kind: K[p.kind], item: nameOf('items', p.item) || 'كل الأصناف', rule: p.kind === 'bonus' ? `اشترِ ${p.buy} ${p.unit === 'carton' ? 'كرتونة' : 'قطعة'} واحصل على ${p.get}` : p.kind === 'qty' ? `من ${p.min} قطعة خصم ${p.pct}%` : `من ${money(p.min)} خصم ${p.pct}%`, period: (p.from || '') + ' ← ' + (p.to || ''), st: +p.active && (!p.to || p.to >= TODAY()) ? 'ساري' : 'منتهٍ/موقوف' }));
  return `<div class="card" style="margin-bottom:12px" class="muted">تُطبق العروض تلقائيًا عند إضافة الصنف في فاتورة البيع سواء من لوحة الإدارة أو من تطبيق المندوب، ويظهر البونص كقطع مجانية تُصرف من رصيد السيارة.</div>` + dtable('promos', 'العروض والخصومات', [{ t: 'العرض', k: 'name' }, { t: 'النوع', k: 'kind' }, { t: 'الصنف', k: 'item' }, { t: 'القاعدة', k: 'rule' }, { t: 'الفترة', k: 'period' }, { t: 'الحالة', k: 'st', f: r => `<span class="badge ${r.st === 'ساري' ? 'g' : 'r'}">${r.st}</span>` }, { t: '', f: r => `<button class="sec sm" onclick="crudModal('promos','تعديل عرض',PROMO_F(),byId('promos','${r.id}'),x=>{['buy','get','min','pct','active'].forEach(k=>x[k]=+x[k]);put('promos',x);render()})">تعديل</button>` }], rows, { btns: `<button class="ok sm" onclick="crudModal('promos','عرض جديد',PROMO_F(),{active:1,from:TODAY(),to:addD(TODAY(),30),kind:'bonus',unit:'carton'},x=>{['buy','get','min','pct','active'].forEach(k=>x[k]=+x[k]);put('promos',x);render()})">➕ عرض جديد</button>` });
};

/* ===== المخازن والتشغيلات ===== */
const MOVT = { purchase: 'شراء', purchase_return: 'مرتجع شراء', transfer: 'تحويل', load: 'تحميل سيارة', unload: 'تفريغ سيارة', damage: 'تالف', repack_out: 'صرف للتصنيع', repack_in: 'ناتج التصنيع', adjust: 'تسوية جرد' };
VIEWS.stock = () => {
  const tab = PSTATE.stab || 'bal'; const loc = PSTATE.sloc || 'W1';
  const tabs = `<div class="tabs">${[['bal', 'أرصدة المخازن'], ['batch', 'التشغيلات وتواريخ الصلاحية (FEFO)'], ['exp', 'تنبيهات الصلاحية'], ['mov', 'حركة المخزون']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="PSTATE.stab='${k}';render()">${l}</button>`).join('')}<span style="margin-right:auto"></span><button class="acc" onclick="transferModal()">🔁 تحويل بين المخازن</button><button class="sec" onclick="adjustModal()">📝 تسوية جرد</button></div>`;
  const locSel = `<select style="width:260px" onchange="PSTATE.sloc=this.value;render()">${opts(DB.warehouses.map(w => [w.id, w.name]), loc)}</select>`;
  if (tab === 'bal') { const sm = stockMap(loc); const rows = DB.items.map(i => { const q = sm[i.id] || 0; return { code: i.code, name: i.name, group: nameOf('groups', i.group), ctn: Math.floor(q / i.cpc + 1e-9), pcs: r2(q - Math.floor(q / i.cpc + 1e-9) * i.cpc), total: q, value: r2(q * i.cost), st: q <= 0 ? 'نفد' : q < i.minStock && byId('warehouses', loc).kind === 'WH' ? 'أقل من حد الطلب' : 'متوفر' }; });
    return tabs + `<div class="card" style="margin-bottom:10px">المخزن: ${locSel}</div>` + dtable('stk', 'رصيد ' + nameOf('warehouses', loc), [{ t: 'الكود', k: 'code' }, { t: 'الصنف', k: 'name' }, { t: 'المجموعة', k: 'group' }, { t: 'كراتين', k: 'ctn', n: 1 }, { t: 'قطع / كجم', k: 'pcs', n: 1 }, { t: 'إجمالي القطع / كجم', k: 'total', n: 1 }, { t: 'القيمة بالتكلفة', k: 'value', m: 1 }, { t: 'الحالة', k: 'st', f: r => `<span class="badge ${r.st === 'متوفر' ? 'g' : r.st === 'نفد' ? 'r' : 'y'}">${r.st}</span>` }], rows, { foot: Object.assign({ code: 'الإجمالي' }, sumBy(rows, ['value'])) }); }
  if (tab === 'batch') { const rows = []; DB.items.forEach(i => stockBatches(loc, i.id).forEach(b => { const bt = byId('batches', b.batch); if (b.qty > 0) rows.push({ item: i.name, no: bt.no, prod: bt.prod, exp: bt.exp, days: dayDiff(bt.exp, TODAY()), qty: pcsTxt(i, b.qty), value: r2(b.qty * i.cost) }); }));
    return tabs + `<div class="card" style="margin-bottom:10px">المخزن: ${locSel} <span class="muted">– الصرف يتم آليًا بنظام الأقرب انتهاءً يُصرف أولًا (FEFO).</span></div>` + dtable('bt', 'التشغيلات بـ ' + nameOf('warehouses', loc), [{ t: 'الصنف', k: 'item' }, { t: 'رقم التشغيلة', k: 'no' }, { t: 'تاريخ الإنتاج', k: 'prod' }, { t: 'تاريخ الانتهاء', k: 'exp' }, { t: 'المتبقي (يوم)', k: 'days', f: r => `<span class="badge ${r.days < 0 ? 'r' : r.days <= S().nearExpiryDays ? 'y' : 'g'}">${r.days < 0 ? 'منتهي' : r.days}</span>` }, { t: 'الكمية', k: 'qty' }, { t: 'القيمة', k: 'value', m: 1 }], rows); }
  if (tab === 'exp') { const rows = nearExpiry(60); return tabs + dtable('ne', 'الأصناف المنتهية والقريبة من الانتهاء خلال 60 يومًا (كل المخازن والسيارات)', [{ t: 'الصنف', k: 'item' }, { t: 'المكان', k: 'loc' }, { t: 'التشغيلة', k: 'batch' }, { t: 'الانتهاء', k: 'exp' }, { t: 'المتبقي', k: 'days', f: r => `<span class="badge ${r.days <= 10 ? 'r' : 'y'}">${r.days < 0 ? 'منتهي' : r.days + ' يوم'}</span>` }, { t: 'الكمية', k: 'qty' }, { t: 'القيمة', k: 'value', m: 1 }], rows, { foot: Object.assign({ item: 'الإجمالي' }, sumBy(rows, ['value'])) }); }
  const rows = DB.moves.slice().sort((a, b) => b.ts - a.ts).map(m => ({ date: m.date, type: MOVT[m.type] || m.type, item: nameOf('items', m.item), batch: (byId('batches', m.batch) || {}).no, qty: pcsTxt(byId('items', m.item), m.qty), from: nameOf('warehouses', m.from) || (m.from === 'SUP' ? 'المورد' : m.from === 'PROD' ? 'التصنيع' : m.from), to: nameOf('warehouses', m.to) || (m.to === 'SUP' ? 'المورد' : m.to === 'DMG' ? 'التالف' : m.to === 'PROD' ? 'التصنيع' : m.to), ref: m.ref }));
  return tabs + dtable('mv', 'سجل حركة المخزون', [{ t: 'التاريخ', k: 'date' }, { t: 'الحركة', k: 'type' }, { t: 'الصنف', k: 'item' }, { t: 'التشغيلة', k: 'batch' }, { t: 'الكمية', k: 'qty' }, { t: 'من', k: 'from' }, { t: 'إلى', k: 'to' }, { t: 'المرجع', k: 'ref' }], rows);
};
function moveFEFO(type, from, to, item, pcs, ref, extra) {
  const al = fefo(from, item, pcs); if (!al) throw new Error('الرصيد غير كافٍ: ' + nameOf('items', item) + ' – المتاح ' + pcsTxt(byId('items', item), stockAt(from, item)));
  return al.map(([b, q]) => ['moves', Object.assign({ id: uid('m'), date: TODAY(), ts: Date.now(), type, item, batch: b, qty: q, from, to, ref, by: USER && USER.id }, extra || {})]);
}
function multiItemModal(title, from, to, type, ref, after) {
  const sm = stockMap(from);
  window._mi = () => { try { let ops = []; DB.items.forEach(i => { const c = +($('#mc_' + i.id) || {}).value || 0, p = +($('#mp_' + i.id) || {}).value || 0; const q = c * i.cpc + p; if (q > 0) ops = ops.concat(moveFEFO(type, from, to, i.id, q, ref)); }); if (!ops.length) throw new Error('لم يتم إدخال كميات.'); putMany(ops); closeM(); toast('تم تسجيل ' + title); after && after(); render(); } catch (e) { toast(e.message, 1); } };
  modal(title, `<div class="muted">من: <b>${esc(nameOf('warehouses', from))}</b> إلى: <b>${esc(nameOf('warehouses', to) || to)}</b> – الصرف بنظام FEFO آليًا</div><div class="tw" style="max-height:55vh"><table class="t"><thead><tr><th>الصنف</th><th>المتاح</th><th>كراتين</th><th>قطع / كجم</th></tr></thead><tbody>${DB.items.filter(i => (sm[i.id] || 0) > 0).map(i => `<tr><td>${esc(i.name)}</td><td>${pcsTxt(i, sm[i.id])}</td><td><input id="mc_${i.id}" type="number" min="0" style="width:80px"></td><td><input id="mp_${i.id}" type="number" min="0" style="width:80px"></td></tr>`).join('')}</tbody></table></div><div class="mbtns"><button class="ok" onclick="_mi()">حفظ</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
}
function transferModal() {
  const F = [{ k: 'from', t: 'من مخزن', type: 'select', opts: DB.warehouses.filter(w => w.kind === 'WH').map(w => [w.id, w.name]) }, { k: 'to', t: 'إلى مخزن', type: 'select', opts: DB.warehouses.filter(w => w.kind === 'WH').map(w => [w.id, w.name]), def: 'W2' }];
  window._tr = () => { const o = readForm(F); if (o.from === o.to) return toast('اختر مخزنين مختلفين.', 1); multiItemModal('تحويل مخزني', o.from, o.to, 'transfer', nextNo('moves', 'تحويل-')); };
  modal('تحويل بين المخازن', formHTML(F) + `<div class="mbtns"><button onclick="_tr()">التالي: تحديد الأصناف</button></div>`);
}
function adjustModal() {
  const F = [{ k: 'loc', t: 'المخزن', type: 'select', opts: DB.warehouses.map(w => [w.id, w.name]) }, { k: 'item', t: 'الصنف', type: 'select', opts: LS('items') }, { k: 'actual', t: 'الرصيد الفعلي بالجرد (قطعة)', type: 'number', req: 1 }];
  window._adj = () => { try { const o = readForm(F); const cur = stockAt(o.loc, o.item); const d = r2(o.actual - cur); if (!d) throw new Error('لا يوجد فرق.'); let ops; if (d < 0) ops = moveFEFO('adjust', o.loc, 'DMG', o.item, -d, 'عجز جرد'); else { const b = DB.batches.filter(x => x.item === o.item).sort((a, c) => a.exp < c.exp ? 1 : -1)[0]; ops = [['moves', { id: uid('m'), date: TODAY(), ts: Date.now(), type: 'adjust', item: o.item, batch: b.id, qty: d, from: 'ADJ', to: o.loc, ref: 'زيادة جرد' }]]; } putMany(ops); closeM(); toast('تمت تسوية الجرد بفرق ' + num(d) + ' قطعة.'); render(); } catch (e) { toast(e.message, 1); } };
  modal('تسوية جرد', formHTML(F) + `<div class="mbtns"><button onclick="_adj()">حفظ التسوية</button></div>`);
}

/* ===== السيارات والتسوية اليومية ===== */
VIEWS.vans = () => {
  const T = TODAY();
  return `<div class="grid g3">${DB.vans.map(v => { const rep = byId('reps', v.rep); const sm = stockMap(v.id); const val = DB.items.reduce((a, i) => a + (sm[i.id] || 0) * i.pR, 0); const s = repDay(rep.id); const st = DB.settlements.find(x => x.rep === rep.id && x.date === T); const p = repPos(rep.id);
    return `<div class="card vcard"><div class="hd"><b>🚚 ${esc(v.plate)}</b><span class="badge ${st ? 'g' : 'y'}">${st ? 'تمت تسوية اليوم' : 'لم تتم التسوية'}</span></div><div class="muted">${esc(v.model)} – حمولة ${v.capacity}</div>
    <div style="margin:6px 0">المندوب: <b>${esc(rep.name)}</b> – ${esc(nameOf('routes', rep.route))}</div>
    <table class="t"><tr><td>قيمة بضاعة السيارة (بيع)</td><td><b>${money(val)}</b></td></tr><tr><td>مبيعات اليوم</td><td>${money(s.sales)}</td></tr><tr><td>مرتجعات اليوم</td><td>${money(s.ret)}</td></tr><tr><td>النقدية بعهدة المندوب</td><td><b>${money(repCustody(rep.id))}</b></td></tr><tr><td>آخر موقع</td><td>${p ? tm(p.ts) : '-'} – ${s.km.toFixed(1)} كم اليوم</td></tr></table>
    <div class="acts" style="margin-top:8px"><button class="sm" onclick="multiItemModal('إذن تحميل سيارة','${rep.wh}','${v.id}','load','إذن تحميل')">⬆ تحميل</button><button class="sm acc" onclick="vanStock('${v.id}')">📦 الرصيد اللحظي</button><button class="sm ok" onclick="settleModal('${rep.id}')">🧮 التسوية اليومية</button><button class="sm bad" onclick="multiItemModal('تسجيل تالف','${v.id}','DMG','damage','تالف بالسيارة')">تالف</button><button class="sm sec" onclick="vanFile('${v.id}')">🗂 ملف السيارة</button></div></div>`; }).join('')}</div>
  ${dtable('stl', 'سجل التسويات اليومية', [{ t: 'التاريخ', k: 'date' }, { t: 'المندوب', k: 'rep' }, { t: 'النقدية المستحقة', k: 'exp', m: 1 }, { t: 'المستلم فعليًا', k: 'rec', m: 1 }, { t: 'الفرق', k: 'diff', m: 1 }, { t: 'مطابقة البضاعة', k: 'ok' }, { t: 'ملاحظات', k: 'notes' }], DB.settlements.slice().sort((a, b) => b.ts - a.ts).map(s => ({ date: s.date, rep: nameOf('reps', s.rep), exp: s.cashExpected, rec: s.cashReceived, diff: s.diff, ok: s.stockOk ? 'مطابقة' : 'غير مطابقة', notes: s.notes })), { h: '360px' })}`;
};
function vanDayRows(van, d) {
  d = d || TODAY(); const rep = DB.reps.find(r => r.van === van); const m = {};
  const g = id => m[id] || (m[id] = { load: 0, sold: 0, bonus: 0, ret: 0, dmg: 0, unload: 0 });
  DB.moves.filter(x => x.date === d && (x.to === van || x.from === van)).forEach(x => { const o = g(x.item); if (x.type === 'load' && x.to === van) o.load += x.qty; if (x.type === 'unload') o.unload += x.qty; if (x.type === 'damage') o.dmg += x.qty; });
  DB.invoices.filter(i => i.rep === rep.id && i.date === d && !i.loc).forEach(i => i.lines.forEach(l => { const o = g(l.item); if (i.kind === 'S') { o.sold += l.pcs; o.bonus += l.bonus || 0; } else o.ret += l.pcs; }));
  const sm = stockMap(van);
  return DB.items.filter(i => m[i.id] || (sm[i.id] || 0) > 0).map(i => { const o = g(i.id); return { item: i.name, load: pcsTxt(i, o.load), sold: pcsTxt(i, o.sold), bonus: o.bonus ? num(o.bonus) : '-', ret: o.ret ? num(o.ret) : '-', dmg: o.dmg ? num(o.dmg) : '-', unload: o.unload ? pcsTxt(i, o.unload) : '-', bal: pcsTxt(i, sm[i.id] || 0), value: r2((sm[i.id] || 0) * i.cost) }; });
}
const VDCOLS = [{ t: 'الصنف', k: 'item' }, { t: 'المحمل اليوم', k: 'load' }, { t: 'المباع', k: 'sold' }, { t: 'بونص (ق)', k: 'bonus' }, { t: 'مرتجع (ق)', k: 'ret' }, { t: 'تالف (ق)', k: 'dmg' }, { t: 'المفرغ', k: 'unload' }, { t: 'الرصيد الحالي', k: 'bal' }, { t: 'القيمة بالتكلفة', k: 'value', m: 1 }];
function vanStock(van) { const rows = vanDayRows(van); modal('الرصيد اللحظي – ' + nameOf('warehouses', van), dtable('vs', 'حركة ورصيد ' + nameOf('warehouses', van) + ' – ' + TODAY(), VDCOLS, rows, { foot: Object.assign({ item: 'الإجمالي' }, sumBy(rows, ['value'])) }), true); }
function settleModal(repId) {
  const rep = byId('reps', repId); const exp = repCustody(repId); const rows = rep.van ? vanDayRows(rep.van) : []; const s = repDay(repId);
  window._stl = () => { if ($('#st_rec').value.trim() === '') return toast('أدخل النقدية المستلمة فعليًا.', 1); const rec = +$('#st_rec').value; if (!(rec >= 0)) return toast('أدخل المبلغ المستلم.', 1); let ops = [['settlements', { id: uid('st'), date: TODAY(), rep: repId, cashExpected: exp, cashReceived: rec, diff: r2(rec - exp), stockOk: +$('#st_ok').value, notes: $('#st_n').value, by: USER.id, ts: Date.now() }], ['treasury', { id: uid('t'), date: TODAY(), acct: 'MAIN', dir: 1, amount: rec, cat: 'توريد نقدية مندوب', ref: rep.name, note: 'التسوية اليومية' }]];
    if (rep.van && $('#st_un').checked) { const sm = stockMap(rep.van); DB.items.forEach(i => { if ((sm[i.id] || 0) > 0) ops = ops.concat(moveFEFO('unload', rep.van, rep.wh, i.id, sm[i.id], 'تفريغ آخر اليوم')); }); }
    putMany(ops); closeM(); toast('تمت التسوية اليومية للمندوب ' + rep.name); DEEB.notify('🧮 التسوية اليومية – ' + rep.name + '\nالمبيعات: ' + money(s.sales) + ' – التحصيل: ' + money(s.coll) + '\nالنقدية المستحقة: ' + money(exp) + ' – المستلمة: ' + money(rec) + ' – الفرق: ' + money(r2(rec - exp)) + '\nمطابقة البضاعة: ' + ($('#st_ok') && $('#st_ok').value === '0' ? 'غير مطابقة' : 'مطابقة')); DEEB.backupDaily(true); if (DB.reps.filter(r => r.van).every(r => DB.settlements.some(x => x.rep === r.id && x.date === TODAY()))) DEEB.backupDownload('تسوية_اليوم'); render(); };
  window._stp = () => openPrint('التسوية اليومية – ' + rep.name + ' – ' + TODAY(), `<table class="tot"><tr><td>المبيعات: <b>${money(s.sales)}</b></td><td>المرتجعات: <b>${money(s.ret)}</b></td><td>التحصيل: <b>${money(s.coll)}</b></td><td>النقدية المستحقة: <b>${money(exp)}</b></td></tr></table>` + tableHTML(VDCOLS, rows) + '<div style="display:flex;justify-content:space-between;margin-top:30px"><span>توقيع المندوب ........</span><span>أمين المخزن ........</span><span>أمين الخزينة ........</span></div>');
  modal('التسوية اليومية للبضاعة والنقدية – ' + rep.name, `<div class="kpis">${kpi('مبيعات اليوم', money(s.sales), s.inv + ' فاتورة', 'g')}${kpi('مرتجعات اليوم', money(s.ret), '', 'r')}${kpi('تحصيلات اليوم', money(s.coll), '', 'o')}${kpi('النقدية المستحقة للتوريد', money(exp), 'بعد خصم مصروفات المندوب', 'y')}</div>
  <div class="tw" style="max-height:34vh">${tableHTML(VDCOLS, rows)}</div>
  <div class="frm" style="margin-top:10px"><div><label>النقدية المستلمة فعليًا</label><input id="st_rec" type="number" min="0" value="${Math.max(0, exp)}">${exp < 0 ? '<div class="muted" style="color:var(--bad)">العهدة بالسالب: مصروفات المندوب أكبر من تحصيلاته، ويُسجَّل الفرق في التسوية.</div>' : ''}</div><div><label>مطابقة البضاعة</label><select id="st_ok"><option value="1">مطابقة</option><option value="0">غير مطابقة</option></select></div><div><label>ملاحظات</label><input id="st_n"></div><div style="align-self:end"><label><input type="checkbox" id="st_un" checked style="width:auto"> تفريغ المتبقي إلى ${esc(nameOf('warehouses', rep.wh))}</label></div></div>
  <div class="mbtns"><button class="ok" onclick="_stl()">اعتماد التسوية</button><button class="sec" onclick="_stp()">🖨 طباعة محضر التسوية</button></div>`, true);
}
function vanFile(vid) {
  const v = byId('vans', vid); const ex = DB.expenses.filter(e => e.van === vid).sort((a, b) => a.date < b.date ? 1 : -1);
  const F = [{ k: 'plate', t: 'رقم اللوحة', req: 1 }, { k: 'model', t: 'الموديل' }, { k: 'capacity', t: 'الحمولة' }, { k: 'odometer', t: 'عداد الكيلومترات', type: 'number' }, { k: 'licenseExp', t: 'انتهاء الترخيص', type: 'date' }, { k: 'rep', t: 'المندوب', type: 'select', opts: LS('reps') }];
  window._vf = () => { try { put('vans', Object.assign({}, v, readForm(F))); toast('تم حفظ بيانات السيارة.'); } catch (e) { toast(e.message, 1); } };
  const byCat = {}; ex.forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + e.amount);
  modal('ملف السيارة ' + v.plate, formHTML(F, v) + `<div class="mbtns"><button onclick="_vf()">حفظ البيانات</button><button class="acc" onclick="expModal('${vid}')">➕ مصروف للسيارة</button></div><div class="grid g2"><div class="card">${bars(Object.entries(byCat).map(([l, x]) => ({ l, v: x })))}</div><div>${dayDiff(v.licenseExp, TODAY()) < 45 ? `<div class="badge r">تنبيه: الترخيص ينتهي خلال ${dayDiff(v.licenseExp, TODAY())} يومًا</div>` : '<div class="badge g">الترخيص ساري</div>'}</div></div>` + dtable('vfx', 'مصروفات السيارة ' + v.plate, [{ t: 'التاريخ', k: 'date' }, { t: 'البند', k: 'cat' }, { t: 'المبلغ', k: 'amount', m: 1 }, { t: 'البيان', k: 'note' }], ex, { h: '260px', foot: { date: 'الإجمالي', amount: r2(ex.reduce((a, e) => a + e.amount, 0)) } }), true);
}

/* ===== المشتريات والموردون ===== */
let PUR = null;
function purModal() { PUR = { company: 'C1', wh: 'W1', lines: [] }; drawPur(); }
function drawPur() {
  const its = DB.items.filter(i => i.company === PUR.company);
  modal('فاتورة شراء جديدة', `<div class="frm"><div><label>الشركة المصنعة / المورد</label><select onchange="PUR.company=this.value;PUR.lines=[];drawPur()">${opts(LS('companies'), PUR.company)}</select></div><div><label>المخزن</label><select onchange="PUR.wh=this.value">${opts(DB.warehouses.filter(w => w.kind === 'WH').map(w => [w.id, w.name]), PUR.wh)}</select></div></div>
  <div class="tw" style="max-height:50vh;margin-top:8px"><table class="t"><thead><tr><th>الصنف</th><th>كراتين</th><th>تكلفة القطعة</th><th>رقم التشغيلة</th><th>تاريخ الانتهاء</th></tr></thead><tbody>${its.map(i => `<tr><td>${esc(i.name)}</td><td><input id="pc_${i.id}" type="number" min="0" style="width:80px"></td><td><input id="pk_${i.id}" type="number" value="${i.cost}" style="width:90px"></td><td><input id="pb_${i.id}" value="L${TODAY().replace(/-/g, '').slice(2)}${i.code}" style="width:120px"></td><td><input id="pe_${i.id}" type="date" value="${addD(TODAY(), i.shelf)}"></td></tr>`).join('')}</tbody></table></div>
  <div class="mbtns"><button class="ok" onclick="purSave()">حفظ فاتورة الشراء</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
}
function purSave() {
  const its = DB.items.filter(i => i.company === PUR.company); const ops = []; const lines = []; const no = nextNo('purchases', 'مش-');
  its.forEach(i => { const c = +$('#pc_' + i.id).value || 0; if (c <= 0) return; const b = { id: uid('b'), item: i.id, no: $('#pb_' + i.id).value, exp: $('#pe_' + i.id).value, prod: TODAY() }; const q = c * i.cpc, cost = +$('#pk_' + i.id).value; ops.push(['batches', b], ['moves', { id: uid('m'), date: TODAY(), ts: Date.now(), type: 'purchase', item: i.id, batch: b.id, qty: q, from: 'SUP', to: PUR.wh, ref: no }]); lines.push({ item: i.id, q, cost, batch: b.id }); });
  if (!lines.length) return toast('أدخل كميات الشراء.', 1);
  ops.push(['purchases', { id: uid('pu'), no, kind: 'P', date: TODAY(), company: PUR.company, wh: PUR.wh, lines, total: r2(lines.reduce((a, l) => a + l.q * l.cost, 0)) }]);
  putMany(ops); closeM(); toast('تم حفظ فاتورة الشراء ' + no); DEEB.notify('📦 بضاعة واردة – فاتورة شراء ' + no + '\nالمورد: ' + nameOf('companies', PUR.company) + '\nالمخزن: ' + nameOf('warehouses', PUR.wh) + '\nالقيمة: ' + money(r2(lines.reduce((a, l) => a + l.q * l.cost, 0))) + ' ' + CUR + '\nالمستلم: ' + USER.name); render();
}
function purRetModal() {
  const F = [{ k: 'wh', t: 'المخزن', type: 'select', opts: DB.warehouses.filter(w => w.kind === 'WH').map(w => [w.id, w.name]) }, { k: 'item', t: 'الصنف', type: 'select', opts: LS('items') }, { k: 'qty', t: 'الكمية (قطعة)', type: 'number', req: 1 }, { k: 'note', t: 'السبب' }];
  window._pr = () => { try { const o = readForm(F); const it = byId('items', o.item); const no = nextNo('purchases', 'مرش-'); const ops = moveFEFO('purchase_return', o.wh, 'SUP', o.item, o.qty, no); const lines = ops.map(x => ({ item: o.item, q: x[1].qty, cost: it.cost, batch: x[1].batch })); ops.push(['purchases', { id: uid('pu'), no, kind: 'PR', date: TODAY(), company: it.company, wh: o.wh, lines, total: r2(o.qty * it.cost), note: o.note }]); putMany(ops); closeM(); toast('تم حفظ مرتجع الشراء ' + no); render(); } catch (e) { toast(e.message, 1); } };
  modal('مرتجع مشتريات', formHTML(F) + `<div class="mbtns"><button onclick="_pr()">حفظ</button></div>`);
}
function supBal(cid) { return r2(DB.purchases.filter(p => p.company === cid).reduce((a, p) => a + (p.kind === 'P' ? p.total : -p.total), 0) - DB.supPays.filter(p => p.company === cid).reduce((a, p) => a + p.amount, 0)); }
function supPayModal(cid) {
  const F = [{ k: 'company', t: 'المورد', type: 'select', opts: LS('companies') }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'acct', t: 'من حساب', type: 'select', opts: [['BANK', 'البنك'], ['MAIN', 'الخزينة الرئيسية']] }, { k: 'note', t: 'البيان', def: 'سداد مستحقات' }];
  window._sp = () => { try { const o = readForm(F); putMany([['supPays', Object.assign({ id: uid('sp'), date: TODAY() }, o)], ['treasury', { id: uid('t'), date: TODAY(), acct: o.acct, dir: -1, amount: o.amount, cat: 'سداد موردين', ref: nameOf('companies', o.company), note: o.note }]]); closeM(); toast('تم تسجيل السداد.'); DEEB.notify('🏦 سداد مورد\nالمورد: ' + nameOf('companies', o.company) + '\nالمبلغ: ' + money(o.amount) + ' ' + CUR + '\nمن: ' + (o.acct === 'BANK' ? 'البنك' : 'الخزينة الرئيسية') + '\nالرصيد بعد السداد: ' + money(supBal(o.company))); render(); } catch (e) { toast(e.message, 1); } };
  modal('سداد لمورد', formHTML(F, { company: cid }) + `<div class="mbtns"><button onclick="_sp()">حفظ</button></div>`);
}
VIEWS.purchases = () => {
  const rows = DB.purchases.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(p => ({ id: p.id, no: p.no, kind: p.kind === 'P' ? 'شراء' : 'مرتجع شراء', date: p.date, comp: nameOf('companies', p.company), wh: nameOf('warehouses', p.wh), n: p.lines.length, total: p.kind === 'P' ? p.total : -p.total }));
  const sup = DB.companies.map(c => ({ id: c.id, name: c.name, contact: c.contact, phone: c.phone, days: c.payDays, pur: r2(DB.purchases.filter(p => p.company === c.id && p.kind === 'P').reduce((a, p) => a + p.total, 0)), ret: r2(DB.purchases.filter(p => p.company === c.id && p.kind === 'PR').reduce((a, p) => a + p.total, 0)), paid: r2(DB.supPays.filter(p => p.company === c.id).reduce((a, p) => a + p.amount, 0)), bal: supBal(c.id) }));
  return dtable('pur', 'فواتير المشتريات ومرتجعاتها', [{ t: 'الرقم', k: 'no' }, { t: 'النوع', k: 'kind' }, { t: 'التاريخ', k: 'date' }, { t: 'المورد', k: 'comp' }, { t: 'المخزن', k: 'wh' }, { t: 'عدد الأصناف', k: 'n', n: 1 }, { t: 'الإجمالي', k: 'total', m: 1 }, { t: '', f: r => `<button class="sec sm" onclick="purPrint('${r.id}')">طباعة</button>` }], rows, { h: '330px', btns: `<button class="ok sm" onclick="purModal()">➕ فاتورة شراء</button><button class="bad sm" onclick="purRetModal()">↩ مرتجع شراء</button>`, foot: Object.assign({ no: 'الإجمالي' }, sumBy(rows, ['total'])) }) + '<div style="height:12px"></div>' +
    dtable('sup', 'الشركات المصنعة والموردون وأرصدتهم', [{ t: 'المورد', k: 'name' }, { t: 'المسؤول', k: 'contact' }, { t: 'الهاتف', k: 'phone' }, { t: 'أيام السداد', k: 'days', n: 1 }, { t: 'المشتريات', k: 'pur', m: 1 }, { t: 'المرتجعات', k: 'ret', m: 1 }, { t: 'المسدد', k: 'paid', m: 1 }, { t: 'الرصيد المستحق', k: 'bal', m: 1 }, { t: '', f: r => `<button class="acc sm" onclick="supPayModal('${r.id}')">سداد</button>` }], sup, { btns: `<button class="ok sm" onclick="crudModal('companies','مورد جديد',[{k:'name',t:'الاسم',req:1},{k:'contact',t:'المسؤول'},{k:'phone',t:'الهاتف'},{k:'payDays',t:'أيام السداد',type:'number'}],null,()=>render())">➕ مورد</button>`, foot: Object.assign({ name: 'الإجمالي' }, sumBy(sup, ['pur', 'ret', 'paid', 'bal'])) });
};
function purPrint(id) { const p = byId('purchases', id); openPrint((p.kind === 'P' ? 'فاتورة شراء ' : 'مرتجع شراء ') + p.no, `<div class="meta">المورد: <b>${esc(nameOf('companies', p.company))}</b> – المخزن: ${esc(nameOf('warehouses', p.wh))} – التاريخ: ${p.date}</div>` + tableHTML([{ t: 'الصنف', k: 'item' }, { t: 'التشغيلة', k: 'b' }, { t: 'الانتهاء', k: 'exp' }, { t: 'الكمية', k: 'q' }, { t: 'التكلفة', k: 'cost', m: 1 }, { t: 'الإجمالي', k: 'tot', m: 1 }], p.lines.map(l => { const b = byId('batches', l.batch) || {}; return { item: nameOf('items', l.item), b: b.no, exp: b.exp, q: pcsTxt(byId('items', l.item), l.q), cost: l.cost, tot: r2(l.q * l.cost) }; }), { item: 'الإجمالي', tot: p.total })); }

/* ===== خطوط السير والزيارات ===== */
VIEWS.routes = () => {
  const T = TODAY(), M = T.slice(0, 7); const days = [6, 0, 1, 2, 3, 4, 5];
  const wkT = weekNo(TODAY());
  const plan = DB.routes.map(r => { const o = { name: r.name, rep: nameOf('reps', r.rep) }; days.forEach(d => o['d' + d] = DB.customers.filter(c => c.route === r.id && custDays(c).includes(d) && (custFreq(c) !== 0.5 || wkT % 2 === (c.wk || 0))).length); return o; });
  const vm = DB.visits.filter(v => v.date.startsWith(M)); const rs = {}; vm.filter(v => v.result === 'nosale').forEach(v => rs[v.reason] = (rs[v.reason] || 0) + 1);
  const eff = DB.reps.map(r => { const v = vm.filter(x => x.rep === r.id); const s = v.filter(x => x.result === 'sale').length; return { l: r.name, v: v.length ? Math.round(100 * s / v.length) : 0 }; });
  const rrows = DB.routes.map(r => ({ id: r.id, name: r.name, gov: r.gov || '', kind: r.kind === 'presell' ? 'بيع مسبق (أوردر تيكر)' : 'بيع مباشر', areas: r.areas, rep: nameOf('reps', r.rep), coll: nameOf('reps', r.collector) || 'المندوب نفسه', wk: DB.customers.filter(c => c.route === r.id && custFreq(c) === 1).length, bi: DB.customers.filter(c => c.route === r.id && custFreq(c) === 0.5).length, n: DB.customers.filter(c => c.route === r.id).length, sales: r2(DB.invoices.filter(i => i.date.startsWith(M) && (byId('customers', i.customer) || {}).route === r.id).reduce((a, i) => a + (i.kind === 'S' ? i.total : -i.total), 0)) }));
  const vt = DB.visits.filter(v => v.date === T).sort((a, b) => b.ts - a.ts).map(v => ({ time: tm(v.ts), rep: nameOf('reps', v.rep), cust: nameOf('customers', v.customer), res: v.result === 'sale' ? 'بيع' : v.result === 'collect' ? 'تحصيل' : v.result === 'return' ? 'مرتجع' : 'لم يشترِ', reason: v.reason || '' }));
  return dtable('rt', 'خطوط السير والقطاعات', [{ t: 'خط السير', k: 'name', f: r => `<span style="color:${byId('routes', r.id).color}">●</span> ${esc(r.name)}` }, { t: 'المحافظة', k: 'gov' }, { t: 'نظام البيع', k: 'kind' }, { t: 'المناطق', k: 'areas' }, { t: 'المندوب', k: 'rep' }, { t: 'التحصيل', k: 'coll' }, { t: 'عدد العملاء', k: 'n', n: 1 }, { t: 'زيارة أسبوعية', k: 'wk', n: 1 }, { t: 'كل أسبوعين', k: 'bi', n: 1 }, { t: 'صافي مبيعات الشهر', k: 'sales', m: 1 }, { t: '', f: r => `<button class="sec sm" onclick="crudModal('routes','تعديل خط سير',[{k:'name',t:'الاسم',req:1},{k:'gov',t:'المحافظة'},{k:'kind',t:'نظام البيع',type:'select',opts:[['van','بيع مباشر'],['presell','بيع مسبق (أوردر تيكر)']]},{k:'areas',t:'المناطق'},{k:'rep',t:'المندوب',type:'select',opts:LS('reps')},{k:'collector',t:'مندوب التحصيل المخصص',type:'select',opts:LS('reps'),blank:'— المندوب نفسه —'},{k:'color',t:'اللون'}],byId('routes','${r.id}'),()=>render())">تعديل</button>` }], rrows) +
  `<div style="height:12px"></div>` + dtable('plan', 'خطة زيارات هذا الأسبوع (عدد العملاء المخطط زيارتهم يوميًا؛ عميل «كل أسبوعين» يظهر في أسبوعه فقط)', [{ t: 'خط السير', k: 'name' }, { t: 'المندوب', k: 'rep' }].concat(days.map(d => ({ t: DAYS_AR[d], k: 'd' + d, n: 1 }))), plan) +
  `<div class="grid g2" style="margin-top:12px"><div class="card"><h3>🚫 أسباب عدم الشراء (الشهر)</h3>${bars(Object.entries(rs).map(([l, v]) => ({ l, v })).sort((a, b) => b.v - a.v))}</div><div class="card"><h3>✅ كفاءة الزيارات: نسبة الزيارات المنتجة %</h3>${bars(eff, { pct: 1 })}</div></div><div style="height:12px"></div>` +
  dtable('vt', 'سجل زيارات اليوم', [{ t: 'الوقت', k: 'time' }, { t: 'المندوب', k: 'rep' }, { t: 'العميل', k: 'cust' }, { t: 'النتيجة', k: 'res', f: r => `<span class="badge ${r.res === 'لم يشترِ' ? 'r' : 'g'}">${r.res}</span>` }, { t: 'السبب', k: 'reason' }], vt, { h: '320px' });
};

/* ===== التحصيل والشيكات ===== */
function chqSet(id, st) { const p = byId('payments', id); const ops = [['payments', Object.assign({}, p, { chq: Object.assign({}, p.chq, { status: st, at: TODAY() }) })]]; if (st === 'collected') ops.push(['treasury', { id: uid('t'), date: TODAY(), acct: 'BANK', dir: 1, amount: p.amount, cat: 'تحصيل شيك', ref: 'شيك ' + p.chq.no, note: nameOf('customers', p.customer) }]); putMany(ops); toast(st === 'collected' ? 'تم تحصيل الشيك وإيداعه بالبنك.' : 'تم تسجيل الشيك مرفوضًا وإعادته لمديونية العميل.'); render(); }
VIEWS.collect = () => {
  const tab = PSTATE.ctab || 'pay';
  const tabs = `<div class="tabs">${[['pay', 'سندات التحصيل'], ['chq', 'الشيكات وتواريخ الاستحقاق'], ['cus', 'عهدة المندوبين النقدية']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="PSTATE.ctab='${k}';render()">${l}</button>`).join('')}<span style="margin-right:auto"></span><button class="ok" onclick="payModal()">➕ سند تحصيل</button></div>`;
  if (tab === 'pay') { const rows = DB.payments.slice().sort((a, b) => b.ts - a.ts).map(p => ({ id: p.id, no: p.no, date: p.date, cust: nameOf('customers', p.customer), rep: nameOf('reps', p.rep) || 'الخزينة', method: PAYM[p.method], amount: p.amount, note: p.note }));
    return tabs + dtable('pay', 'سندات التحصيل', [{ t: 'الرقم', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'العميل', k: 'cust' }, { t: 'المحصل', k: 'rep' }, { t: 'الطريقة', k: 'method' }, { t: 'المبلغ', k: 'amount', m: 1 }, { t: 'البيان', k: 'note' }, { t: '', f: r => `<button class="sec sm" onclick="printReceipt('${r.id}')">طباعة</button>` }], rows, { foot: { no: 'الإجمالي', amount: r2(rows.reduce((a, r) => a + r.amount, 0)) } }); }
  if (tab === 'chq') { const rows = DB.payments.filter(p => p.chq).sort((a, b) => a.chq.due < b.chq.due ? -1 : 1).map(p => ({ id: p.id, no: p.chq.no, bank: p.chq.bank, cust: nameOf('customers', p.customer), amount: p.amount, due: p.chq.due, days: dayDiff(p.chq.due, TODAY()), st: { pending: 'تحت التحصيل', collected: 'تم التحصيل', bounced: 'مرفوض' }[p.chq.status] }));
    const pend = rows.filter(r => r.st === 'تحت التحصيل');
    return tabs + `<div class="kpis">${kpi('شيكات تحت التحصيل', money(pend.reduce((a, r) => a + r.amount, 0)), pend.length + ' شيك', 'o')}${kpi('مستحقة خلال 7 أيام', money(pend.filter(r => r.days <= 7).reduce((a, r) => a + r.amount, 0)), pend.filter(r => r.days <= 7).length + ' شيك', 'r')}</div>` + dtable('chq', 'سجل الشيكات', [{ t: 'رقم الشيك', k: 'no' }, { t: 'البنك', k: 'bank' }, { t: 'العميل', k: 'cust' }, { t: 'المبلغ', k: 'amount', m: 1 }, { t: 'الاستحقاق', k: 'due' }, { t: 'المتبقي', k: 'days', f: r => r.st === 'تحت التحصيل' ? `<span class="badge ${r.days <= 0 ? 'r' : r.days <= 7 ? 'y' : 'b'}">${r.days <= 0 ? 'مستحق' : r.days + ' يوم'}</span>` : '' }, { t: 'الحالة', k: 'st' }, { t: '', f: r => r.st === 'تحت التحصيل' ? `<div class="acts"><button class="ok sm" onclick="chqSet('${r.id}','collected')">تحصيل</button><button class="bad sm" onclick="chqSet('${r.id}','bounced')">رفض</button></div>` : '' }], rows); }
  const rows = DB.reps.map(r => { const c = DB.payments.filter(p => p.rep === r.id && p.method === 'cash'); return { name: r.name, coll: r2(c.reduce((a, p) => a + p.amount, 0)), exp: r2(DB.expenses.filter(e => e.rep === r.id && e.from === 'rep').reduce((a, e) => a + e.amount, 0)), dep: r2(DB.settlements.filter(s => s.rep === r.id).reduce((a, s) => a + s.cashReceived, 0)), bal: repCustody(r.id), today: r2(c.filter(p => p.date === TODAY()).reduce((a, p) => a + p.amount, 0)) }; });
  return tabs + dtable('cus', 'عهدة المندوبين النقدية', [{ t: 'المندوب', k: 'name' }, { t: 'إجمالي التحصيل النقدي', k: 'coll', m: 1 }, { t: 'مصروفات من العهدة', k: 'exp', m: 1 }, { t: 'المورد للخزينة', k: 'dep', m: 1 }, { t: 'تحصيل اليوم', k: 'today', m: 1 }, { t: 'الرصيد بعهدة المندوب', k: 'bal', m: 1 }], rows, { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['coll', 'exp', 'dep', 'today', 'bal'])) });
};

/* ===== المستهدفات والعمولات ===== */
function comSave(k, v) { const n = +v; if (k !== 'basis' && !(n >= 0 && n <= 100)) { toast('أدخل نسبة بين 0 و100.', 1); return render(); } put('settings', Object.assign({}, S(), { commission: Object.assign({}, comCfg(), { [k]: k === 'basis' ? v : n }) })); toast('تم حفظ قاعدة العمولة.'); render(); }
function repRate(id, v) { v = String(v).trim(); if (v !== '' && !(+v >= 0 && +v <= 100)) { toast('أدخل نسبة بين 0 و100.', 1); return render(); } put('reps', Object.assign({}, byId('reps', id), { comRate: v === '' ? null : +v })); toast(v === '' ? 'عاد المندوب إلى النسبة العامة.' : 'تم حفظ نسبة ' + nameOf('reps', id)); render(); }
VIEWS.targets = () => {
  const M = PSTATE.tm || TODAY().slice(0, 7); const mi = DB.invoices.filter(i => i.date.startsWith(M)); const cm = comCfg(), CL = cm.basis === 'collect';
  const rows = DB.reps.filter(r => CL || ['van', 'presell'].includes(repKind(r))).map(r => { const c = comCalc(r.id, M); return Object.assign(c, { id: r.id, name: r.name, kind: REPK[repKind(r)].replace('مندوب ', ''), rem: r2(Math.max(0, c.target - c.ach)), own: r.comRate != null && r.comRate !== '' }); });
  const ct = DB.targets.filter(t => t.month === M && t.kind === 'company').map(t => { const a = agg(mi, (i, l) => (byId('items', l.item) || {}).company === t.company ? 1 : null)[0]; const v = a ? a.net : 0; return { name: nameOf('companies', t.company), target: t.amount, ach: r2(v), pct: Math.round(100 * v / t.amount) }; });
  const it = DB.targets.filter(t => t.month === M && t.kind === 'item').map(t => { const a = agg(mi, (i, l) => l.item === t.item ? 1 : null)[0]; const v = a ? a.net : 0; return { name: nameOf('items', t.item), target: t.amount, ach: r2(v), pct: Math.round(100 * v / t.amount) }; });
  const pcol = { t: 'نسبة التحقيق', k: 'pct', f: r => `<div style="display:flex;gap:6px;align-items:center"><div class="prog" style="flex:1;min-width:80px"><span style="width:${Math.min(100, r.pct)}%;${r.pct < 70 ? 'background:#e67e22' : ''}"></span></div><b>${r.pct}%</b></div>` };
  const edit = { t: '', f: r => ['delivery', 'collector'].includes(repKind(byId('reps', r.id))) ? '' : `<button class="sec sm" onclick="tgEdit('${r.id}','${M}')">تعديل المستهدف</button>` };
  return `<div class="card" style="margin-bottom:10px"><div class="frm"><div><label>الشهر</label><input type="month" value="${M}" onchange="if(this.value){PSTATE.tm=this.value;render()}"></div><div><label>العمولة تُحسب على</label><select onchange="comSave('basis',this.value)">${opts([['collect', 'التحصيل الفعلي'], ['sales', 'المبيعات والمستهدف']], cm.basis)}</select></div>${CL ? `<div><label>نسبة العمولة العامة من التحصيل %</label><input type="number" min="0" max="100" step="any" value="${cm.rate}" onchange="comSave('rate',this.value)"></div>` : `<div><label>نسبة العمولة حتى المستهدف %</label><input type="number" min="0" max="100" step="any" value="${cm.base}" onchange="comSave('base',this.value)"></div><div><label>نسبة إضافية لما زاد عنه %</label><input type="number" min="0" max="100" step="any" value="${cm.over}" onchange="comSave('over',this.value)"></div>`}</div>
  <p class="muted" style="margin:8px 0 0">${CL ? 'العمولة = ما حصّله المندوب فعليًا × نسبته. البيع الآجل لا يدخل العمولة إلا عند تحصيله، والشيك يُحتسب عند صرفه من البنك. اكتب نسبة خاصة لأي مندوب في الجدول، أو اتركها فارغة ليأخذ النسبة العامة. يُخصم عجز النقدية، ويُرحَّل الصافي إلى المرتب تلقائيًا.' : 'حافز 3,000 ج.م عند تحقيق 100%، و1,500 ج.م عند 90%، ويُخصم عجز النقدية من المستحق.'}</p></div>` +
    (CL ? dtable('tg', 'عمولات المندوبين على التحصيل – ' + M, [{ t: 'المندوب', k: 'name' }, { t: 'النوع', k: 'kind' }, { t: 'المحصّل فعليًا', k: 'coll', m: 1 }, { t: 'نسبته %', k: 'rate', f: r => `<input type="number" min="0" max="100" step="any" style="width:85px" value="${r.own ? r.rate : ''}" placeholder="${cm.rate}" onchange="repRate('${r.id}',this.value)">` }, { t: 'العمولة', k: 'com', m: 1 }, { t: 'خصم العجز', k: 'sh', m: 1 }, { t: 'صافي المستحق', k: 'net', m: 1 }, { t: 'مستهدف البيع', k: 'target', m: 1 }, { t: 'المبيعات', k: 'ach', m: 1 }, pcol, edit], rows, { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['coll', 'com', 'sh', 'net', 'target', 'ach'])) })
    : dtable('tg', 'مستهدفات المندوبين والعمولات والحوافز – ' + M, [{ t: 'المندوب', k: 'name' }, { t: 'النوع', k: 'kind' }, { t: 'المستهدف', k: 'target', m: 1 }, { t: 'المحقق', k: 'ach', m: 1 }, pcol, { t: 'المتبقي', k: 'rem', m: 1 }, { t: 'العمولة', k: 'com', m: 1 }, { t: 'الحافز', k: 'inc', m: 1 }, { t: 'خصم العجز', k: 'sh', m: 1 }, { t: 'صافي المستحق', k: 'net', m: 1 }, edit], rows, { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['target', 'ach', 'rem', 'com', 'inc', 'sh', 'net'])) })) +
    `<div class="grid g2" style="margin-top:12px">${dtable('tgc', 'مستهدفات الشركات المصنعة', [{ t: 'الشركة', k: 'name' }, { t: 'المستهدف', k: 'target', m: 1 }, { t: 'المحقق', k: 'ach', m: 1 }, pcol], ct)}${dtable('tgi', 'مستهدفات الأصناف', [{ t: 'الصنف', k: 'name' }, { t: 'المستهدف', k: 'target', m: 1 }, { t: 'المحقق', k: 'ach', m: 1 }, pcol], it)}</div>`;
};
function tgEdit(rep, M) { const t = DB.targets.find(x => x.month === M && x.kind === 'rep' && x.rep === rep) || { id: uid('tg'), month: M, kind: 'rep', rep, amount: 0 }; crudModal('targets', 'مستهدف ' + nameOf('reps', rep) + ' – ' + M, [{ k: 'amount', t: 'المستهدف الشهري', type: 'number', req: 1 }], t, () => render()); }

/* ===== المصروفات ===== */
function expModal(van) {
  const F = [{ k: 'date', t: 'التاريخ', type: 'date', def: TODAY() }, { k: 'cat', t: 'البند', type: 'select', opts: ['بنزين', 'صيانة سيارات', 'مصروفات خط السير', 'إيجار', 'كهرباء ومياه', 'كراتين ومستلزمات تعبئة', 'رواتب', 'نثريات'].map(x => [x, x]) }, { k: 'van', t: 'السيارة', type: 'select', opts: DB.vans.map(v => [v.id, v.plate]), blank: '— بدون —' }, { k: 'rep', t: 'المندوب', type: 'select', opts: LS('reps'), blank: '— بدون —' }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'from', t: 'الصرف من', type: 'select', opts: [['main', 'الخزينة الرئيسية'], ['rep', 'عهدة المندوب']] }, { k: 'note', t: 'البيان' }];
  window._ex = () => { try { const o = readForm(F); if (o.from === 'rep' && !o.rep) throw new Error('حدد المندوب عند الصرف من العهدة.'); const e = Object.assign({ id: uid('e') }, o); const ops = [['expenses', e]]; if (o.from === 'main') ops.push(['treasury', { id: uid('t'), date: o.date, acct: 'MAIN', dir: -1, amount: o.amount, cat: o.cat, ref: o.van ? nameOf('warehouses', o.van) : '', note: o.note }]); putMany(ops); closeM(); toast('تم تسجيل المصروف.'); DEEB.notify('💸 مصروف\nالبند: ' + o.cat + '\nالمبلغ: ' + money(o.amount) + ' ' + CUR + '\nالصرف من: ' + (o.from === 'rep' ? 'عهدة المندوب ' + nameOf('reps', o.rep) : 'الخزينة الرئيسية') + (o.note ? '\nالبيان: ' + o.note : '')); render(); } catch (e) { toast(e.message, 1); } };
  modal('تسجيل مصروف', formHTML(F, { van: van || '', rep: van ? (DB.reps.find(r => r.van === van) || {}).id : '', from: 'main' }) + `<div class="mbtns"><button onclick="_ex()">حفظ</button></div>`);
}
VIEWS.expenses = () => {
  const M = TODAY().slice(0, 7); const em = DB.expenses.filter(e => e.date.startsWith(M)); const bc = {}, bv = {}; em.forEach(e => { bc[e.cat] = (bc[e.cat] || 0) + e.amount; if (e.van) bv[e.van] = (bv[e.van] || 0) + e.amount; });
  const rows = DB.expenses.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(e => ({ date: e.date, cat: e.cat, van: e.van ? (byId('vans', e.van) || {}).plate : '', rep: nameOf('reps', e.rep), from: { rep: 'عهدة المندوب', bank: 'البنك', je: 'قيد تكلفة داخلي' }[e.from] || 'الخزينة', amount: e.amount, note: e.note }));
  return `<div class="grid g2" style="margin-bottom:12px"><div class="card"><h3>المصروفات حسب البند – الشهر الحالي</h3>${bars(Object.entries(bc).map(([l, v]) => ({ l, v })).sort((a, b) => b.v - a.v))}</div><div class="card"><h3>مصروفات كل سيارة – الشهر الحالي</h3>${bars(Object.entries(bv).map(([k, v]) => ({ l: (byId('vans', k) || {}).plate + ' – ' + nameOf('reps', (byId('vans', k) || {}).rep), v })).sort((a, b) => b.v - a.v))}</div></div>` + dtable('exp', 'سجل المصروفات', [{ t: 'التاريخ', k: 'date' }, { t: 'البند', k: 'cat' }, { t: 'السيارة', k: 'van' }, { t: 'المندوب', k: 'rep' }, { t: 'الصرف من', k: 'from' }, { t: 'المبلغ', k: 'amount', m: 1 }, { t: 'البيان', k: 'note' }], rows, { btns: `<button class="ok sm" onclick="expModal()">➕ مصروف</button>`, foot: { date: 'الإجمالي', amount: r2(rows.reduce((a, r) => a + r.amount, 0)) } });
};

/* ===== الخزينة والبنوك ===== */
VIEWS.treasury = () => {
  const ac = PSTATE.acct || 'MAIN'; let bal = 0;
  const rows = DB.treasury.filter(t => t.acct === ac).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).map(t => { bal = r2(bal + t.dir * t.amount); return { date: t.date, cat: t.cat, ref: t.ref, inn: t.dir > 0 ? t.amount : 0, out: t.dir < 0 ? t.amount : 0, bal, note: t.note }; }).reverse();
  const F = [{ k: 'acct', t: 'الحساب', type: 'select', opts: [['MAIN', 'الخزينة الرئيسية'], ['BANK', 'البنك الأهلي المصري']] }, { k: 'dir', t: 'النوع', type: 'select', opts: [[1, 'إيراد / إيداع'], [-1, 'مصروف / سحب']] }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'cat', t: 'البند', def: 'إيرادات أخرى', req: 1 }, { k: 'ref', t: 'المرجع' }, { k: 'note', t: 'البيان' }]; window._tF = F;
  window._tx = () => { try { const o = readForm(F); o.dir = +o.dir; put('treasury', Object.assign({ id: uid('t'), date: TODAY() }, o)); closeM(); render(); } catch (e) { toast(e.message, 1); } };
  window._tb = () => { const a = +prompt('المبلغ المحول من الخزينة إلى البنك:'); if (a > 0) { putMany([['treasury', { id: uid('t'), date: TODAY(), acct: 'MAIN', dir: -1, amount: a, cat: 'إيداع بنكي', ref: '', note: '' }], ['treasury', { id: uid('t'), date: TODAY(), acct: 'BANK', dir: 1, amount: a, cat: 'إيداع من الخزينة', ref: '', note: '' }]]); render(); } };
  return `<div class="kpis">${kpi('رصيد الخزينة الرئيسية', money(acctBal('MAIN')), '', 'g')}${kpi('رصيد البنك', money(acctBal('BANK')), 'البنك الأهلي المصري', 'y')}${kpi('نقدية بعهدة المندوبين', money(DB.reps.reduce((a, r) => a + repCustody(r.id), 0)), '', 'o')}${kpi('شيكات تحت التحصيل', money(DB.payments.filter(p => p.chq && p.chq.status === 'pending').reduce((a, p) => a + p.amount, 0)), '')}${kpi('مستحقات الموردين', money(DB.companies.reduce((a, c) => a + supBal(c.id), 0)), '', 'r')}</div>
  <div class="tabs">${[['MAIN', 'دفتر الخزينة الرئيسية'], ['BANK', 'دفتر البنك']].map(([k, l]) => `<button class="${ac === k ? 'on' : ''}" onclick="PSTATE.acct='${k}';render()">${l}</button>`).join('')}<span style="margin-right:auto"></span><button class="ok" onclick="modal('حركة خزينة/بنك',formHTML(_tF)+'<div class=mbtns><button onclick=_tx()>حفظ</button></div>')">➕ حركة</button><button class="acc" onclick="_tb()">🏦 إيداع بالبنك</button></div>` +
  dtable('tr', ac === 'MAIN' ? 'دفتر الخزينة الرئيسية' : 'دفتر البنك', [{ t: 'التاريخ', k: 'date' }, { t: 'البند', k: 'cat' }, { t: 'المرجع', k: 'ref' }, { t: 'وارد', k: 'inn', m: 1 }, { t: 'منصرف', k: 'out', m: 1 }, { t: 'الرصيد', k: 'bal', m: 1 }, { t: 'البيان', k: 'note' }], rows, { foot: Object.assign({ date: 'الإجمالي' }, sumBy(rows, ['inn', 'out'])) });
};

/* ===== الأرباح والتقارير ===== */
VIEWS.profits = () => {
  const P = PSTATE.pf || (PSTATE.pf = { from: TODAY().slice(0, 8) + '01', to: TODAY(), by: 'item' });
  const inv = DB.invoices.filter(i => i.date >= P.from && i.date <= P.to);
  const K = { item: ['الصنف', (i, l) => l.item, k => nameOf('items', k)], rep: ['المندوب', i => i.rep, k => nameOf('reps', k) || 'الإدارة'], route: ['خط السير', i => (byId('customers', i.customer) || {}).route, k => nameOf('routes', k)], ctype: ['نوع العميل', i => (byId('customers', i.customer) || {}).type, k => k], company: ['الشركة المصنعة', (i, l) => (byId('items', l.item) || {}).company, k => nameOf('companies', k)], group: ['مجموعة الأصناف', (i, l) => (byId('items', l.item) || {}).group, k => nameOf('groups', k)], customer: ['العميل', i => i.customer, k => nameOf('customers', k)] };
  const k = K[P.by]; const rows = agg(inv, k[1]).map(o => ({ name: k[2](o.key), sales: r2(o.sales), ret: r2(o.returns), net: o.net, cost: r2(o.cost), profit: o.profit, mg: o.net ? r2(100 * o.profit / o.net) : 0 }));
  const net = rows.reduce((a, r) => a + r.net, 0), gp = rows.reduce((a, r) => a + r.profit, 0); const ex = DB.expenses.filter(e => e.date >= P.from && e.date <= P.to).reduce((a, e) => a + e.amount, 0);
  return `<div class="card" style="margin-bottom:10px"><div class="frm" style="grid-template-columns:repeat(4,1fr)"><div><label>من</label><input type="date" value="${P.from}" onchange="PSTATE.pf.from=this.value;render()"></div><div><label>إلى</label><input type="date" value="${P.to}" onchange="PSTATE.pf.to=this.value;render()"></div><div><label>تحليل الأرباح حسب</label><select onchange="PSTATE.pf.by=this.value;render()">${opts(Object.entries(K).map(([a, b]) => [a, b[0]]), P.by)}</select></div><div style="align-self:end"><button class="acc" onclick="reportsCenter()">📑 مركز التقارير</button></div></div></div>
  <div class="kpis">${kpi('صافي المبيعات', money(net), '', 'g')}${kpi('تكلفة المبيعات', money(net - gp), '')}${kpi('مجمل الربح', money(gp), net ? r2(100 * gp / net) + '% من المبيعات' : '', 'y')}${kpi('المصروفات التشغيلية', money(ex), '', 'r')}${kpi('صافي الربح التقديري', money(gp - ex), '', 'o')}</div>
  <div class="grid g2" style="margin-bottom:12px"><div class="card"><h3>أعلى 10 من حيث الربح</h3>${bars(rows.slice().sort((a, b) => b.profit - a.profit).slice(0, 10).map(r => ({ l: r.name, v: r.profit })))}</div><div class="card"><h3>هامش الربح % (أعلى 10)</h3>${bars(rows.filter(r => r.net > 0).sort((a, b) => b.mg - a.mg).slice(0, 10).map(r => ({ l: r.name, v: r.mg })), { pct: 1 })}</div></div>` +
  dtable('pf', 'تحليل الأرباح حسب ' + k[0] + ' من ' + P.from + ' إلى ' + P.to, [{ t: k[0], k: 'name' }, { t: 'المبيعات', k: 'sales', m: 1 }, { t: 'المرتجعات', k: 'ret', m: 1 }, { t: 'صافي المبيعات', k: 'net', m: 1 }, { t: 'التكلفة', k: 'cost', m: 1 }, { t: 'مجمل الربح', k: 'profit', m: 1 }, { t: 'الهامش %', k: 'mg', n: 1 }], rows, { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['sales', 'ret', 'net', 'cost', 'profit'])) });
};
function reportsCenter() {
  const R = {
    'المبيعات اليومية': () => { const d = {}; DB.invoices.forEach(i => { const o = d[i.date] || (d[i.date] = { date: i.date, n: 0, s: 0, r: 0 }); if (i.kind === 'S') { o.n++; o.s += i.total; } else o.r += i.total; }); return [[{ t: 'التاريخ', k: 'date' }, { t: 'عدد الفواتير', k: 'n', n: 1 }, { t: 'المبيعات', k: 's', m: 1 }, { t: 'المرتجعات', k: 'r', m: 1 }, { t: 'الصافي', k: 'net', m: 1 }], Object.values(d).map(o => Object.assign(o, { s: r2(o.s), r: r2(o.r), net: r2(o.s - o.r) })).sort((a, b) => a.date < b.date ? 1 : -1)]; },
    'أعمار ديون العملاء': () => [[{ t: 'العميل', k: 'name' }, { t: 'خط السير', k: 'route' }, { t: 'حتى 30', k: 'a0', m: 1 }, { t: '31–60', k: 'a30', m: 1 }, { t: '61–90', k: 'a60', m: 1 }, { t: 'أكثر من 90', k: 'a90', m: 1 }, { t: 'الإجمالي', k: 'total', m: 1 }], DB.customers.map(c => Object.assign({ name: c.name, route: nameOf('routes', c.route) }, aging(c.id))).filter(r => r.total > 0).map(r => (['a0', 'a30', 'a60', 'a90', 'total'].forEach(k => r[k] = r2(r[k])), r)).sort((a, b) => b.total - a.total)],
    'تقييم المخزون بالتكلفة': () => { const rows = []; DB.warehouses.forEach(w => { const sm = stockMap(w.id); DB.items.forEach(i => { if ((sm[i.id] || 0) > 0) rows.push({ loc: w.name, item: i.name, qty: pcsTxt(i, sm[i.id]), value: r2(sm[i.id] * i.cost) }); }); }); return [[{ t: 'المكان', k: 'loc' }, { t: 'الصنف', k: 'item' }, { t: 'الكمية', k: 'qty' }, { t: 'القيمة', k: 'value', m: 1 }], rows]; },
    'أداء المندوبين': () => { const M = TODAY().slice(0, 7); return [[{ t: 'المندوب', k: 'name' }, { t: 'الفواتير', k: 'n', n: 1 }, { t: 'صافي المبيعات', k: 'net', m: 1 }, { t: 'التحصيل', k: 'coll', m: 1 }, { t: 'الزيارات', k: 'v', n: 1 }, { t: 'المنتجة %', k: 'eff', n: 1 }, { t: 'متوسط الفاتورة', k: 'avg', m: 1 }], DB.reps.map(r => { const iv = DB.invoices.filter(i => i.rep === r.id && i.date.startsWith(M)); const s = iv.filter(i => i.kind === 'S'); const v = DB.visits.filter(x => x.rep === r.id && x.date.startsWith(M)); const net = iv.reduce((a, i) => a + (i.kind === 'S' ? i.total : -i.total), 0); return { name: r.name, n: s.length, net: r2(net), coll: r2(DB.payments.filter(p => p.rep === r.id && p.date.startsWith(M)).reduce((a, p) => a + p.amount, 0)), v: v.length, eff: v.length ? Math.round(100 * v.filter(x => x.result === 'sale').length / v.length) : 0, avg: s.length ? r2(s.reduce((a, i) => a + i.total, 0) / s.length) : 0 }; })]; },
    'العملاء المتجاوزون لحد الائتمان': () => [[{ t: 'العميل', k: 'name' }, { t: 'الحد', k: 'limit', m: 1 }, { t: 'الرصيد', k: 'bal', m: 1 }, { t: 'التجاوز', k: 'ov', m: 1 }], DB.customers.map(c => ({ name: c.name, limit: c.limit, bal: custBal(c.id), ov: r2(custBal(c.id) - c.limit) })).filter(r => r.ov > 0)],
    'العملاء الذين لم يشتروا منذ 14 يومًا': () => { const lim = addD(TODAY(), -14); return [[{ t: 'العميل', k: 'name' }, { t: 'خط السير', k: 'route' }, { t: 'آخر شراء', k: 'last' }, { t: 'الهاتف', k: 'phone' }], DB.customers.map(c => { const l = DB.invoices.filter(i => i.customer === c.id && i.kind === 'S').map(i => i.date).sort().pop() || ''; return { name: c.name, route: nameOf('routes', c.route), last: l || 'لم يشترِ', phone: c.phone }; }).filter(r => r.last === 'لم يشترِ' || r.last < lim)]; },
    'ملخص الأرباح والخسائر': () => { const M = TODAY().slice(0, 7); const a = agg(DB.invoices.filter(i => i.date.startsWith(M)), i => 1)[0] || { net: 0, cost: 0, profit: 0 }; const ex = {}; DB.expenses.filter(e => e.date.startsWith(M)).forEach(e => ex[e.cat] = (ex[e.cat] || 0) + e.amount); const te = Object.values(ex).reduce((x, y) => x + y, 0); return [[{ t: 'البند', k: 'b' }, { t: 'المبلغ', k: 'v', m: 1 }], [{ b: 'صافي المبيعات', v: a.net }, { b: 'تكلفة المبيعات', v: -a.cost }, { b: 'مجمل الربح', v: a.profit }].concat(Object.entries(ex).map(([b, v]) => ({ b: 'مصروف: ' + b, v: -v }))).concat([{ b: 'صافي الربح', v: r2(a.profit - te) }])]; }
  };
  window._rp = n => { const [c, rows] = R[n](); modal(n, dtable('rp', n, c, rows, { h: '58vh' }), true); };
  modal('مركز التقارير', `<div class="grid g3">${Object.keys(R).map(n => `<button class="sec" style="padding:16px" onclick="_rp('${n}')">📄 ${n}</button>`).join('')}</div><p class="muted">كل تقرير يُصدَّر إلى إكسيل أو يُطبع/يُحفظ PDF من الأزرار أعلى الجدول. كما تحتوي كل شاشة في النظام على أزرار التصدير نفسها.</p>`, true);
}

/* ===== المستخدمون والصلاحيات ===== */
VIEWS.users = () => {
  const rows = DB.users.map(u => ({ id: u.id, name: u.name, role: ROLES[u.role], rep: nameOf('reps', u.rep) }));
  const UF = [{ k: 'name', t: 'الاسم', req: 1 }, { k: 'role', t: 'الدور', type: 'select', opts: Object.entries(ROLES) }, { k: 'rep', t: 'ربط بمندوب (للمندوبين)', type: 'select', opts: LS('reps'), blank: '—' }]; window._UF = UF;
  return dtable('us', 'المستخدمون', [{ t: 'الاسم', k: 'name' }, { t: 'الدور', k: 'role' }, { t: 'المندوب المرتبط', k: 'rep' }, { t: '', f: r => `<button class="sec sm" onclick="crudModal('users','تعديل مستخدم',_UF,byId('users','${r.id}'),()=>render())">تعديل</button>` }], rows, { btns: `<button class="ok sm" onclick="crudModal('users','مستخدم جديد',_UF,null,()=>render())">➕ مستخدم</button>` }) +
    `<div class="card" style="margin-top:12px"><h3>مصفوفة الصلاحيات حسب الدور</h3><div class="tw"><table class="t"><thead><tr><th>الشاشة</th>${Object.values(ROLES).map(r => `<th>${r}</th>`).join('')}</tr></thead><tbody>${PAGES.map(p => `<tr><td>${p[1]} ${p[2]}</td>${Object.keys(ROLES).map(r => `<td style="text-align:center">${p[3].split(' ').includes(r) ? '✅' : r === 'rep' ? '📱' : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="muted">📱 المندوب يعمل من تطبيق المندوب فقط: فواتير البيع والمرتجعات، التحصيل، الزيارات، رصيد السيارة، المصروفات، وطلب التسوية اليومية. في النسخة الفعلية يتم الدخول بكلمة مرور لكل مستخدم.</p></div>`;
};

/* ===== باقات النظام ===== */
VIEWS.packages = () => `<div class="card" style="margin-bottom:12px;text-align:center"><h3 style="justify-content:center">DISTRIBUTOR ERP SYSTEM – نظام إدارة شركات التوزيع الغذائي</h3><div class="muted">سعر تنفيذ لمرة واحدة + عقد صيانة ودعم فني سنوي (ليس اشتراكًا شهريًا) – <b style="color:var(--bad)">عرض الإطلاق ساري حتى 31 ديسمبر 2026</b></div></div>
<div class="grid g2"><div class="pkg"><h2>الباقة الأساسية Basic</h2><div class="price">10,999 ج.م</div><div class="muted">تنفيذ لمرة واحدة – مناسبة لشركة توزيع حتى 5 مندوبين ومخزن واحد</div><ul>
<li>لوحة الإدارة: المبيعات والمرتجعات، العملاء وحدود الائتمان وأعمار الديون، كشوف الحسابات</li><li>الأصناف بالكرتونة والدستة والقطعة والباركود، و3 قوائم أسعار (جملة/نصف جملة/قطاعي)</li><li>تطبيق المندوب (PWA) على الموبايل والتابلت: فاتورة بيع ومرتجع وتحصيل وزيارة، ويعمل دون إنترنت مع المزامنة</li><li>رصيد سيارة المندوب لحظيًا: تحميل وبيع ومرتجع وتالف وتفريغ، والتسوية اليومية للبضاعة والنقدية</li><li>طباعة الفاتورة A5 والإيصال الحراري 58/80 مم، وإرسال الفاتورة عبر واتساب</li><li>مخزن واحد مع تتبع التشغيلة وتاريخ الصلاحية (FEFO) وتنبيهات قرب الانتهاء</li><li>التحصيل النقدي والشيكات، والخزينة، والمصروفات</li><li>داشبورد أساسي وتقارير PDF وإكسيل</li><li>4 أدوار صلاحيات، وتدريب المستخدمين يومًا واحدًا</li></ul></div>
<div class="pkg pro"><h2>الباقة الاحترافية Pro ⭐</h2><div class="price">18,999 ج.م</div><div class="muted">تنفيذ لمرة واحدة – عدد غير محدود من المندوبين والمخازن</div><ul>
<li><b>كل ما في الباقة الأساسية، بالإضافة إلى:</b></li><li>التتبع اللحظي للمندوبين على الخريطة GPS، ومسار اليوم والمسافة المقطوعة والزيارات</li><li>خطوط السير والقطاعات وخطة الزيارات الأسبوعية أو كل أسبوعين، وتحليل أسباب عدم الشراء</li><li>مخازن متعددة والتحويل بينها، والمشتريات ومرتجعاتها وحسابات الموردين</li><li>العروض والخصومات: بونص (اشترِ X واحصل على Y)، وخصم كمية، وخصم فاتورة، وأسعار خاصة لكل عميل</li><li>المستهدفات لكل مندوب وشركة وصنف، وحساب العمولات والحوافز آليًا</li><li>نظام البيع المسبق: مندوب أوردر تيكر وأوامر بيع ومندوب تسليم ومندوب تحصيل مخصص</li><li>التخطيط الآلي لخطوط السير حسب المحافظة وعدد المندوبين ومعدل الزيارة</li><li>ملف لكل سيارة: الصيانة والوقود والترخيص</li><li>الخزينة والبنوك، وتحليل الأرباح حسب الصنف والمندوب وخط السير والعميل</li><li>داشبورد تحليلي احترافي لحظي ومركز تقارير متكامل</li><li>سيرفر سحابي للمزامنة اللحظية وإعداده، وتدريب يومين</li></ul></div></div>
<div class="grid g2" style="margin-top:12px"><div class="card"><h3>🛠️ عقد الصيانة والدعم الفني السنوي</h3><ul style="line-height:1.9"><li><b>عرض أول 10 عملاء:</b> 15% من قيمة الباقة سنويًا بدلًا من 20%</li><li>الأساسية: <b>1,650 ج.م</b> سنويًا بدلًا من 2,200 ج.م – الاحترافية: <b>2,850 ج.م</b> سنويًا بدلًا من 3,800 ج.م</li><li>إصلاح الأعطال والتحديثات وتعديلات الشاشات والتقارير البسيطة</li><li>دعم فني عبر واتساب والاتصال، ونسخ احتياطي دوري</li></ul></div><div class="card"><h3>📞 للتعاقد</h3>${devFooter()}</div></div>`;

/* ===== الإعدادات ===== */
VIEWS.settings = () => {
  const c = S().company; const F = [{ k: 'name', t: 'اسم الشركة' }, { k: 'en', t: 'الاسم بالإنجليزية' }, { k: 'slogan', t: 'الشعار النصي' }, { k: 'address', t: 'العنوان' }, { k: 'phone', t: 'الهاتف' }, { k: 'tax', t: 'رقم التسجيل الضريبي' }, { k: 'cr', t: 'السجل التجاري' }]; window._CF = F;
  window._cs = () => { const s = Object.assign({}, S(), { company: Object.assign({}, c, readForm(F)), nearExpiryDays: +$('#s_ne').value, commission: Object.assign({}, comCfg(), { base: +$('#s_cb').value, over: +$('#s_co').value }) }); put('settings', s); toast('تم حفظ الإعدادات.'); };
  window._rs = async () => { if (confirm('سيتم حذف كل البيانات الحالية وإعادة إنشاء بيانات العرض التجريبية بتاريخ اليوم. هل تريد المتابعة؟')) { await resetDemo(); toast('تمت إعادة تهيئة بيانات العرض.'); render(); } };
  return `<div class="card" style="margin-bottom:12px"><h3>🛡️ المعيار الموحد: القفل والأرقام السرية وتيليجرام والنسخ الاحتياطي</h3>${DEEB.panelHTML()}</div><div class="grid g2"><div class="card"><h3>🏢 بيانات الشركة</h3><div style="display:flex;gap:14px;align-items:center;margin-bottom:10px"><img src="madar.svg" style="width:80px"><div><b>الهوية المقترحة:</b> «مدار للتوزيع الغذائي – MADAR FOOD DISTRIBUTION»<br><span class="muted">الشعار: دائرة مسار متقطعة (خطوط السير) ومنحنى طريق ينتهي بدبوس موقع. الألوان: أزرق بترولي #0E4D64 وبرتقالي ذهبي #F5A623. الشعار النصي: «نصل إليك في موعدك».</span></div></div>${formHTML(F, c)}
  <div class="frm" style="margin-top:10px"><div><label>أيام تنبيه قرب انتهاء الصلاحية</label><input id="s_ne" type="number" value="${S().nearExpiryDays}"></div><div><label>عمولة المبيعات حتى المستهدف % (عند اختيار العمولة على المبيعات)</label><input id="s_cb" type="number" step="any" value="${S().commission.base}"></div><div><label>نسبة إضافية فوق المستهدف %</label><input id="s_co" type="number" step="any" value="${S().commission.over}"></div></div><div class="mbtns"><button onclick="_cs()">حفظ الإعدادات</button></div></div>
  <div class="card"><h3>🔌 وضع التشغيل والمزامنة</h3><p>الوضع الحالي: <b>${MODE === 'server' ? 'متصل بسيرفر الشركة – مزامنة لحظية لكل الأجهزة' : 'وضع العرض المحلي على هذا الجهاز'}</b></p>
  <ul style="line-height:1.9"><li><b>وضع العرض المحلي:</b> يعمل بفتح ملف admin.html مباشرة دون إنترنت، وتتم المزامنة اللحظية بين لوحة الإدارة وتطبيق المندوب المفتوحين على نفس المتصفح.</li><li><b>وضع السيرفر:</b> تشغيل START_SERVER.bat (يتطلب Node.js)، ثم يفتح المندوبون التطبيق من الموبايل على الرابط الذي يظهر في نافذة السيرفر، ويرى المدير كل فاتورة وموقع لحظيًا.</li><li><b>النسخة السحابية:</b> رفع نفس السيرفر على خدمة سحابية برابط HTTPS، وهو المطلوب لتفعيل GPS الفعلي والطباعة عبر البلوتوث من موبايل المندوب.</li></ul>
  <div class="mbtns"><button class="bad" onclick="_rs()">♻ إعادة تهيئة بيانات العرض</button><a href="rep.html" target="_blank"><button class="acc">📱 فتح تطبيق المندوب</button></a></div></div></div>`;
};

/* ===== التشغيل ===== */
setInterval(() => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleString('ar-EG', { weekday: 'long', hour: '2-digit', minute: '2-digit' }); }, 1000);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });
initStore().then(() => { renderLogin(); netPill(); if (location.hash === '#tour') return runTour(); const u = sessionStorage.getItem('madar_user'); if (u && byId('users', u)) login0(u); }).catch(e => { document.body.innerHTML = '<h2 style="padding:30px">تعذر تشغيل النظام: ' + esc(e.message) + '</h2>'; });

/* ===== وضع العرض التلقائي (Demo Tour) ===== */
function runTour() {
  login('U1'); if (!SIM) toggleSim();
  const lastInv = () => DB.invoices.filter(x => x.kind === 'S').sort((a, b) => b.ts - a.ts)[0];
  const steps = [
    () => { closeM(); go('dash'); $('#page').scrollTop = 0; },
    () => { $('#page').scrollTop = 470; },
    () => { $('#page').scrollTop = 99999; },
    () => { PSTATE.rep = null; go('live'); },
    () => { PSTATE.rep = 'P3'; go('live'); },
    () => { PSTATE.rep = null; go('sales'); },
    () => { invActions(lastInv().id); },
    () => { closeM(); go('customers'); },
    () => { custMap(); },
    () => { closeM(); PSTATE.stab = 'batch'; go('stock'); },
    () => { PSTATE.stab = 'exp'; go('stock'); },
    () => { go('vans'); },
    () => { settleModal('P1'); },
    () => { closeM(); go('targets'); },
    () => { PSTATE.ctab = 'chq'; go('collect'); },
    () => { go('routes'); },
    () => { go('plan'); PSTATE.plan.res = planCompute(PSTATE.plan); render(); },
    () => { PSTATE.ord = null; go('orders'); },
    () => { go('profits'); },
    () => { reportsCenter(); },
    () => { _rp('أعمار ديون العملاء'); },
    () => { closeM(); go('purchases'); },
    () => { go('packages'); }];
  let i = 0;
  const nx = () => { try { steps[i % steps.length](); } catch (e) { console.error(e); } i++; setTimeout(nx, 9000); };
  closeM(); go('dash'); setTimeout(nx, 15000);
}

/* ===== أوامر البيع والتسليم (البيع المسبق) ===== */
function orderHTML(o) {
  const c = byId('customers', o.customer) || {};
  return `<table style="margin-bottom:8px"><tr><td>رقم الأمر: <b>${esc(o.no)}</b></td><td>التاريخ: ${o.date}</td><td>الحالة: <b>${ORDST[o.status]}</b></td></tr><tr><td>العميل: <b>${esc(c.name)}</b></td><td>مندوب الأوردر: ${esc(nameOf('reps', o.rep) || 'الإدارة')}</td><td>التسليم: ${o.deliverDate || '-'} – ${esc(nameOf('reps', o.deliveryRep) || 'لم يُسند')}</td></tr></table>` +
    tableHTML([{ t: 'الصنف', k: 'item' }, { t: 'الوحدة', k: 'u' }, { t: 'الكمية', k: 'q', n: 1 }, { t: 'بونص (ق)', k: 'b', n: 1 }, { t: 'السعر', k: 'price', m: 1 }, { t: 'الإجمالي', k: 'total', m: 1 }], o.lines.map(l => ({ item: nameOf('items', l.item), u: uName(l.item, l.unit), q: l.q, b: l.bonus || 0, price: l.price, total: l.total })), { item: 'الصافي' + (o.idisc ? ' بعد خصم ' + o.idisc + '%' : ''), total: o.total });
}
function orderView(id) {
  const o = byId('orders', id); if (o.chain) return coView(id);
  modal('أمر بيع ' + o.no, orderHTML(o) + `<div class="mbtns">${o.status === 'new' ? `<button class="ok" onclick="ordSet('${id}','approved')">✅ اعتماد</button>` : ''}${['new', 'approved'].includes(o.status) ? `<button onclick="ordAssign(['${id}'])">🚚 إسناد للتسليم</button>` : ''}${o.status === 'assigned' ? `<button class="acc" onclick="ordDeliver('${id}')">📦 تسجيل التسليم</button>` : ''}${o.invoice ? `<button onclick="invActions('${o.invoice}')">🧾 فاتورة التسليم</button>` : ''}<button class="sec" onclick="openPrint('أمر بيع ${o.no}',orderHTML(byId('orders','${id}')))">🖨 طباعة</button>${!['delivered', 'cancelled'].includes(o.status) ? `<button class="bad" onclick="ordSet('${id}','cancelled')">إلغاء الأمر</button>` : ''}</div>`, true);
}
function ordSet(id, st) { put('orders', Object.assign({}, byId('orders', id), { status: st })); closeM(); toast(st === 'approved' ? 'تم اعتماد أمر البيع.' : 'تم إلغاء أمر البيع.'); render(); }
function ordAssign(ids) {
  const dr = DB.reps.filter(r => repKind(r) === 'delivery');
  const F = [{ k: 'rep', t: 'مندوب التسليم', type: 'select', opts: dr.map(r => [r.id, r.name + ' – ' + ((byId('vans', r.van) || {}).plate || '')]) }, { k: 'date', t: 'تاريخ التسليم', type: 'date', def: TODAY() }, { k: 'load', t: 'تجهيز إذن تحميل للسيارة الآن', type: 'select', opts: [[1, 'نعم'], [0, 'لا']] }];
  window._as = () => { try { const f = readForm(F); const rep = byId('reps', f.rep); let ops = ids.map(id => ['orders', Object.assign({}, byId('orders', id), { status: 'assigned', deliveryRep: f.rep, deliverDate: f.date })]);
    if (+f.load) { const need = {}; ids.forEach(id => byId('orders', id).lines.forEach(l => need[l.item] = (need[l.item] || 0) + l.pcs + (l.bonus || 0))); const sm = stockMap(rep.van); Object.keys(need).forEach(it => { const q = need[it] - Math.max(0, sm[it] || 0); if (q > 0) ops = ops.concat(moveFEFO('load', rep.wh || 'W1', rep.van, it, q, 'تحميل أوامر التسليم')); }); }
    putMany(ops); closeM(); toast('تم إسناد ' + ids.length + ' أمر بيع إلى ' + rep.name + (+f.load ? ' وتحميل السيارة.' : '.')); render(); } catch (e) { toast(e.message, 1); } };
  modal('إسناد أوامر البيع للتسليم (' + ids.length + ')', formHTML(F) + `<p class="muted">عند التحميل يُصرف من المخزن بنظام FEFO ما يلزم لتغطية الأوامر بعد خصم ما بالسيارة.</p><div class="mbtns"><button onclick="_as()">إسناد</button></div>`);
}
function ordDeliver(id) {
  const o = byId('orders', id);
  const F = [{ k: 'pay', t: 'طريقة السداد عند التسليم', type: 'select', req: 1, blank: '— اختر طريقة السداد —', opts: [['credit', 'آجل (يُحصَّل لاحقًا)'], ['cash', 'نقدي (خالص الثمن)'], ['partial', 'جزئي']] }, { k: 'paid', t: 'المبلغ المدفوع (للجزئي)', type: 'number' }, { k: 'collect', t: 'محصّل من المديونية السابقة (اختياري)', type: 'number' }];
  window._dl = () => { try { const f = readForm(F); const inv = deliverOrder(id, { pay: f.pay, paid: f.paid, collect: f.collect }); closeM(); toast('تم التسليم وإصدار الفاتورة ' + inv.no); notifyInv(inv); invActions(inv.id); } catch (e) { toast(e.message, 1); } };
  modal('تسجيل تسليم ' + o.no, `<div class="muted">العميل: <b>${esc(nameOf('customers', o.customer))}</b> – القيمة ${money(o.total)} – يُصرف من سيارة ${esc(nameOf('reps', o.deliveryRep))}</div>` + formHTML(F) + `<div class="mbtns"><button class="ok" onclick="_dl()">تأكيد التسليم</button></div>`);
}
VIEWS.orders = () => {
  const P = PSTATE.ord || (PSTATE.ord = { st: '', rep: '' });
  const all = DB.orders.slice().sort((a, b) => b.ts - a.ts);
  const rows = all.filter(o => (!P.st || o.status === P.st) && (!P.rep || o.rep === P.rep || o.deliveryRep === P.rep)).map(o => ({ id: o.id, no: o.no, date: o.date, taker: nameOf('reps', o.rep), cust: nameOf('customers', o.customer), route: nameOf('routes', (byId('customers', o.customer) || {}).route), total: o.total, st: o.status, sts: ORDST[o.status], dd: o.deliverDate, drep: nameOf('reps', o.deliveryRep), inv: o.invoice ? (byId('invoices', o.invoice) || {}).no : '' }));
  const cnt = st => all.filter(o => o.status === st);
  const appr = cnt('approved').map(o => o.id);
  return `<div class="kpis">${kpi('أوامر جديدة بانتظار الاعتماد', cnt('new').length, money(cnt('new').reduce((a, o) => a + o.total, 0)), 'o')}${kpi('معتمدة بانتظار الإسناد', appr.length, money(cnt('approved').reduce((a, o) => a + o.total, 0)), 'y')}${kpi('مُسندة لمندوب التسليم', cnt('assigned').length, money(cnt('assigned').reduce((a, o) => a + o.total, 0)))}${kpi('سُلمت اليوم', all.filter(o => o.status === 'delivered' && dstr(o.deliveredAt) === TODAY()).length, '', 'g')}</div>
  <div class="card" style="margin-bottom:12px"><div class="frm" style="grid-template-columns:repeat(4,1fr)"><div><label>الحالة</label><select onchange="PSTATE.ord.st=this.value;render()">${opts(Object.entries(ORDST), P.st, 'الكل')}</select></div><div><label>المندوب</label><select onchange="PSTATE.ord.rep=this.value;render()">${opts(DB.reps.filter(r => ['presell', 'delivery'].includes(repKind(r))).map(r => [r.id, r.name + ' – ' + REPK[repKind(r)]]), P.rep, 'الكل')}</select></div>
  <div style="align-self:end"><button class="ok" ${cnt('new').length ? '' : 'disabled'} onclick="putMany(DB.orders.filter(o=>o.status==='new').map(o=>['orders',Object.assign({},o,{status:'approved'})]));toast('تم اعتماد كل الأوامر الجديدة.');render()">✅ اعتماد كل الجديد</button></div><div style="align-self:end"><button ${appr.length ? '' : 'disabled'} onclick="ordAssign(${esc(JSON.stringify(appr))})">🚚 إسناد كل المعتمد للتسليم</button></div></div>
  <p class="muted" style="margin:8px 0 0">دورة البيع المسبق: مندوب الأوردر تيكر يسجل أمر البيع من الموبايل ← اعتماد المشرف أو المحاسب ← إسناد لمندوب التسليم وتحميل سيارته ← التسليم وإصدار الفاتورة ← التحصيل بواسطة مندوب الأوردر أو مندوب التحصيل المخصص لخط السير. مبيعات الأمر تُحتسب في مستهدف مندوب الأوردر.</p></div>
  ${dtable('ord', 'أوامر البيع', [{ t: 'الرقم', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'مندوب الأوردر', k: 'taker' }, { t: 'العميل', k: 'cust' }, { t: 'خط السير', k: 'route' }, { t: 'القيمة', k: 'total', m: 1 }, { t: 'الحالة', k: 'sts', f: r => `<span class="badge ${{ new: 'y', approved: 'b', assigned: '', delivered: 'g', cancelled: 'r' }[r.st]}">${r.sts}</span>` }, { t: 'تاريخ التسليم', k: 'dd' }, { t: 'مندوب التسليم', k: 'drep' }, { t: 'الفاتورة', k: 'inv' }, { t: '', f: r => `<button class="sm" onclick="orderView('${r.id}')">فتح</button>` }], rows, { foot: { no: 'الإجمالي', total: r2(rows.reduce((a, r) => a + r.total, 0)) } })}`;
};

/* ===== تخطيط خطوط السير آليًا ===== */
const PLAN_COLORS = ['#e74c3c', '#2980b9', '#27ae60', '#8e44ad', '#d35400', '#16a085', '#c0392b', '#2c3e50', '#f39c12', '#7f8c8d', '#1abc9c', '#9b59b6'];
const WEEK = [6, 0, 1, 2, 3, 4, 5];
function planCompute(P) {
  const cs = DB.customers.filter(c => (c.gov || 'الإسكندرية') === P.gov);
  const reps = P.reps.map(id => byId('reps', id)).filter(Boolean); const n = reps.length;
  if (!n) throw new Error('اختر مندوبًا واحدًا على الأقل.'); if (!cs.length) throw new Error('لا يوجد عملاء في هذه المحافظة.');
  const days = WEEK.filter(d => P.days.includes(d)); const D = days.length; if (!D) throw new Error('اختر أيام العمل.');
  const fq = c => P.freq === 'type' ? (['كشك', 'بقالة'].includes(c.type) ? 0.5 : 1) : +P.freq;
  const cy = cs.reduce((a, c) => a + c.lat, 0) / cs.length, cx = cs.reduce((a, c) => a + c.lng, 0) / cs.length;
  const kx = Math.cos(cy * Math.PI / 180);
  // تقسيم ثنائي متكرر على المحور الأطول للمنطقة: قطاعات متجاورة ومتوازنة في عبء الزيارات
  const split = (arr, k) => {
    if (k <= 1 || arr.length <= 1) return [arr];
    const my = arr.reduce((a, c) => a + c.lat, 0) / arr.length, mx = arr.reduce((a, c) => a + c.lng, 0) / arr.length;
    let sxx = 0, syy = 0, sxy = 0; arr.forEach(c => { const x = (c.lng - mx) * kx, y = c.lat - my; sxx += x * x; syy += y * y; sxy += x * y; });
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(th), uy = Math.sin(th);
    const srt = arr.slice().sort((a, b) => ((a.lng - mx) * kx * ux + (a.lat - my) * uy) - ((b.lng - mx) * kx * ux + (b.lat - my) * uy));
    const k1 = Math.floor(k / 2), W = srt.reduce((a, c) => a + fq(c), 0); let acc = 0, cut = 0;
    while (cut < srt.length && acc + fq(srt[cut]) / 2 < W * k1 / k) { acc += fq(srt[cut]); cut++; }
    return split(srt.slice(0, cut), k1).concat(split(srt.slice(cut), k - k1));
  };
  const parts = split(cs, n);
  // ربط كل قطاع بالمندوب الأقرب لخط سيره الحالي
  const free = parts.slice(); const groups = reps.map(r => { const cur = DB.customers.filter(c => c.route === r.route); if (!cur.length || !free.length) return free.shift() || [];
    const ry = cur.reduce((a, c) => a + c.lat, 0) / cur.length, rx = cur.reduce((a, c) => a + c.lng, 0) / cur.length; let bi = 0, bd = 1e9;
    free.forEach((g, j) => { const gy = g.reduce((a, c) => a + c.lat, 0) / (g.length || 1), gx = g.reduce((a, c) => a + c.lng, 0) / (g.length || 1); const d = haversine([ry, rx], [gy, gx]); if (d < bd) { bd = d; bi = j; } }); return free.splice(bi, 1)[0]; });
  return groups.map((g, i) => {
    const w = byId('warehouses', reps[i].wh || 'W1') || { lat: cy, lng: cx }; let cur = [w.lat, w.lng]; const left = g.slice(), tour = [];
    while (left.length) { let bi = 0, bd = 1e9; left.forEach((c, j) => { const d = haversine(cur, [c.lat, c.lng]); if (d < bd) { bd = d; bi = j; } }); const c = left.splice(bi, 1)[0]; tour.push(c); cur = [c.lat, c.lng]; }
    const L = tour.reduce((a, c) => a + fq(c), 0); let a2 = 0; const load = Array(D).fill(0); const bw = {};
    const asg = tour.map(c => { const f = fq(c); const di = Math.min(D - 1, Math.floor(a2 / (L / D))); a2 += f; const day = days[di]; let dd = [day], wk = 0;
      if (f === 2) dd = [day, days[(di + Math.ceil(D / 2)) % D]];
      if (f === 0.5) { bw[day] = (bw[day] || 0) + 1; wk = bw[day] % 2; }
      dd.forEach(x => load[days.indexOf(x)] += f === 0.5 ? 0.5 : 1); return { c, days: dd, freq: f, wk }; });
    const areas = {}; g.forEach(c => areas[c.area] = (areas[c.area] || 0) + 1);
    return { rep: reps[i], color: PLAN_COLORS[i % PLAN_COLORS.length], asg, load, areas: Object.entries(areas).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]).join(' / ') };
  });
}
VIEWS.plan = () => {
  const govs = [...new Set(DB.customers.map(c => c.gov || 'الإسكندرية'))];
  const P = PSTATE.plan || (PSTATE.plan = { gov: govs[0], kind: 'van', reps: null, days: [6, 0, 1, 2, 3, 4], freq: 'type', max: 30, res: null });
  const kreps = DB.reps.filter(r => repKind(r) === P.kind);
  if (!P.reps) P.reps = kreps.filter(r => (byId('routes', r.route) || {}).gov === P.gov).map(r => r.id);
  const govCust = DB.customers.filter(c => (c.gov || 'الإسكندرية') === P.gov).length;
  let out = `<div class="card" style="margin-bottom:12px"><h3>🗂️ تقسيم خطوط السير آليًا بمعرفة مشرف المبيعات</h3>
  <div class="frm" style="grid-template-columns:repeat(4,1fr)">
  <div><label>المحافظة</label><select onchange="PSTATE.plan.gov=this.value;PSTATE.plan.reps=null;PSTATE.plan.res=null;render()">${opts(govs.map(g => [g, g + ' (' + DB.customers.filter(c => (c.gov || 'الإسكندرية') === g).length + ' عميل)']), P.gov)}</select></div>
  <div><label>نظام البيع</label><select onchange="PSTATE.plan.kind=this.value;PSTATE.plan.reps=null;PSTATE.plan.res=null;render()">${opts([['van', 'بيع مباشر (سيارة)'], ['presell', 'بيع مسبق (أوردر تيكر)']], P.kind)}</select></div>
  <div><label>معدل الزيارة</label><select onchange="PSTATE.plan.freq=this.value;PSTATE.plan.res=null;render()">${opts([['1', 'زيارة واحدة أسبوعيًا لكل العملاء'], ['0.5', 'زيارة كل أسبوعين لكل العملاء'], ['type', 'أسبوعيًا، والكشك والبقالة كل أسبوعين'], ['2', 'مرتان أسبوعيًا']], P.freq)}</select></div>
  <div><label>الحد الأقصى للزيارات في اليوم</label><input type="number" value="${P.max}" onchange="PSTATE.plan.max=+this.value;render()"></div></div>
  <div style="margin-top:10px"><label class="muted">المندوبون المشاركون في التقسيم (${P.reps.length})</label><div class="acts" style="margin-top:4px">${kreps.map(r => `<label class="badge ${P.reps.includes(r.id) ? 'b' : ''}" style="cursor:pointer;padding:6px 12px"><input type="checkbox" style="width:auto" ${P.reps.includes(r.id) ? 'checked' : ''} onchange="const a=PSTATE.plan.reps;this.checked?a.push('${r.id}'):a.splice(a.indexOf('${r.id}'),1);PSTATE.plan.res=null;render()"> ${esc(r.name)}</label>`).join('') || '<span class="muted">لا يوجد مندوبون من هذا النوع.</span>'}</div></div>
  <div style="margin-top:10px"><label class="muted">أيام العمل</label><div class="acts" style="margin-top:4px">${WEEK.map(d => `<label class="badge ${P.days.includes(d) ? 'b' : ''}" style="cursor:pointer;padding:6px 12px"><input type="checkbox" style="width:auto" ${P.days.includes(d) ? 'checked' : ''} onchange="const a=PSTATE.plan.days;this.checked?a.push(${d}):a.splice(a.indexOf(${d}),1);PSTATE.plan.res=null;render()"> ${DAYS_AR[d]}</label>`).join('')}</div></div>
  <div class="mbtns"><button class="acc" onclick="try{PSTATE.plan.res=planCompute(PSTATE.plan);render()}catch(e){toast(e.message,1)}">🔍 معاينة التقسيم</button>${P.res ? '<button class="ok" onclick="planApply()">✅ اعتماد التقسيم وتحديث خطوط السير</button>' : ''}</div>
  <p class="muted">يقسم النظام عملاء المحافظة (${govCust} عميل) إلى قطاعات جغرافية متجاورة متساوية في عبء الزيارات بعدد المندوبين، ثم يرتب عملاء كل قطاع في مسار متصل، ويوزعهم على أيام العمل بحيث يكون لكل عميل يوم زيارة ثابت. عميل «كل أسبوعين» يُزار في أسبوع واحد من كل اثنين، ويوزع النظام عملاء اليوم الواحد على الأسبوعين بالتساوي لتقليل تكلفة السيارة والوقت.</p></div>`;
  if (P.res) {
    const rows = P.res.map(r => { const mx = Math.max(...r.load); return { rep: r.rep.name, color: r.color, areas: r.areas, n: r.asg.length, wk: r.asg.filter(a => a.freq === 1).length, bi: r.asg.filter(a => a.freq === 0.5).length, avg: r2(r.load.reduce((a, b) => a + b, 0) / r.load.length), mx: r2(mx), st: mx > P.max ? 'يتجاوز الحد: أضف مندوبًا' : 'مناسب' }; });
    const days = WEEK.filter(d => P.days.includes(d));
    out += `<div class="grid g2"><div class="card"><h3>🗺️ معاينة القطاعات على الخريطة</h3><div id="pmap" class="map" style="height:520px"></div></div><div>` +
      dtable('pl', 'نتيجة التقسيم – ' + P.gov, [{ t: 'المندوب', k: 'rep', f: r => `<span style="color:${r.color}">●</span> ${esc(r.rep)}` }, { t: 'المناطق', k: 'areas' }, { t: 'العملاء', k: 'n', n: 1 }, { t: 'أسبوعيًا', k: 'wk', n: 1 }, { t: 'كل أسبوعين', k: 'bi', n: 1 }, { t: 'متوسط زيارات اليوم', k: 'avg', n: 1 }, { t: 'أقصى يوم', k: 'mx', n: 1 }, { t: 'التقييم', k: 'st', f: r => `<span class="badge ${r.st === 'مناسب' ? 'g' : 'r'}">${r.st}</span>` }], rows) +
      '<div style="height:12px"></div>' + dtable('pld', 'متوسط الزيارات لكل يوم عمل', [{ t: 'المندوب', k: 'rep' }].concat(days.map((d, i) => ({ t: DAYS_AR[d], k: 'd' + i, n: 1 }))), P.res.map(r => { const o = { rep: r.rep.name }; r.load.forEach((v, i) => o['d' + i] = v); return o; })) + '</div></div>';
  }
  return out;
};
AFTER.plan = () => {
  const P = PSTATE.plan; if (!P || !P.res || !$('#pmap')) return;
  const m = mkMap('pmap'); const pts = [];
  P.res.forEach(r => r.asg.forEach(a => { pts.push([a.c.lat, a.c.lng]); L_.circleMarker([a.c.lat, a.c.lng], { radius: a.freq === 0.5 ? 4 : 6, color: r.color, fillOpacity: a.freq === 0.5 ? .35 : .85 }).bindTooltip(`${esc(a.c.name)}<br>${esc(r.rep.name)} – ${a.days.map(d => DAYS_AR[d]).join(' و')}<br>${FREQ[a.freq]}${a.freq === 0.5 ? ' (الأسبوع ' + (a.wk ? 'الثاني' : 'الأول') + ')' : ''}`).addTo(m); }));
  if (pts.length) m.fitBounds(pts, { padding: [16, 16] });
};
function planApply() {
  const P = PSTATE.plan; if (!P.res || !confirm('سيتم تحديث خطوط السير وأيام زيارة ' + P.res.reduce((a, r) => a + r.asg.length, 0) + ' عميل. هل تريد المتابعة؟')) return;
  const ops = [];
  P.res.forEach((r, i) => {
    let rt = DB.routes.find(x => x.rep === r.rep.id);
    rt = Object.assign({}, rt || { id: uid('R'), name: 'خط ' + P.gov + ' ' + (i + 1) }, { rep: r.rep.id, gov: P.gov, kind: P.kind, areas: r.areas, color: r.color });
    ops.push(['routes', rt], ['reps', Object.assign({}, r.rep, { route: rt.id })]);
    r.asg.forEach(a => { const c = Object.assign({}, a.c, { route: rt.id, days: a.days, freq: a.freq, wk: a.wk }); delete c.grp; ops.push(['customers', c]); });
  });
  putMany(ops); PSTATE.plan.res = null; toast('تم اعتماد التقسيم وتحديث خطوط السير وخطط الزيارات.'); go('routes');
}


/* ===== المعيار الموحد: الاختصارات والقفل والإشعارات والنسخ الاحتياطي ===== */
function notifyInv(inv) { DEEB.notify((inv.kind === 'S' ? '🧾 فاتورة بيع ' : '↩️ مرتجع مبيعات ') + inv.no + '\nالعميل: ' + nameOf('customers', inv.customer) + '\nالمندوب: ' + (nameOf('reps', inv.rep) || 'الإدارة') + '\nالصافي: ' + money(inv.total) + ' ' + CUR + (inv.kind === 'S' ? '\nطريقة السداد: ' + PAYT[inv.pay] + ' – المدفوع: ' + money(inv.paid) : '')); }
function dSearch() { if (!can('items')) return toast('لا تملك صلاحية شاشة الأصناف.', 1); go('items'); setTimeout(() => { const i = $('#page .tbar input'); if (i) i.focus(); }, 80); }
function dTodayPay() {
  const d = TODAY(); const inv = DB.invoices.filter(i => i.date === d); const o = { cash: 0, credit: 0, partial: 0 }; let ret = 0, n = 0;
  inv.forEach(i => { if (i.kind === 'S') { o[i.pay] = (o[i.pay] || 0) + i.total; n++; } else ret += i.total; });
  const coll = DB.payments.filter(p => p.date === d).reduce((a, p) => a + p.amount, 0);
  modal('مبيعات اليوم حسب طريقة السداد (F5)', tableHTML([{ t: 'البيان', k: 'l' }, { t: 'القيمة', k: 'v', m: 1 }], [{ l: 'نقدي (خالص الثمن)', v: o.cash }, { l: 'آجل', v: o.credit }, { l: 'سداد جزئي', v: o.partial }, { l: 'المرتجعات', v: -ret }, { l: 'صافي المبيعات (' + n + ' فاتورة)', v: r2(o.cash + o.credit + o.partial - ret) }, { l: 'إجمالي التحصيلات النقدية والشيكات', v: coll }]), true);
}
function dToday() {
  const d = TODAY(); const by = {}; DB.invoices.filter(i => i.date === d).forEach(i => { const k = i.rep || 'AD'; const o = by[k] || (by[k] = { s: 0, r: 0, n: 0 }); if (i.kind === 'S') { o.s += i.total; o.n++; } else o.r += i.total; });
  const rows = Object.entries(by).map(([k, o]) => ({ rep: k === 'AD' ? 'الإدارة' : nameOf('reps', k), n: o.n, s: r2(o.s), r: r2(o.r), net: r2(o.s - o.r) })).sort((a, b) => b.net - a.net);
  modal('مبيعات اليوم كله (F6)', tableHTML([{ t: 'المندوب', k: 'rep' }, { t: 'عدد الفواتير', k: 'n', n: 1 }, { t: 'المبيعات', k: 's', m: 1 }, { t: 'المرتجعات', k: 'r', m: 1 }, { t: 'الصافي', k: 'net', m: 1 }], rows, { rep: 'الإجمالي', n: rows.reduce((a, r) => a + r.n, 0), s: r2(rows.reduce((a, r) => a + r.s, 0)), r: r2(rows.reduce((a, r) => a + r.r, 0)), net: r2(rows.reduce((a, r) => a + r.net, 0)) }), true);
}
function dTop() {
  const d = TODAY(); const m = {}; DB.invoices.filter(i => i.date === d).forEach(i => i.lines.forEach(l => { const o = m[l.item] || (m[l.item] = { q: 0, v: 0 }); const g = i.kind === 'S' ? 1 : -1; o.q += g * l.pcs; o.v += g * l.total; }));
  modal('الأصناف الأكثر مبيعًا اليوم (F8)', tableHTML([{ t: 'الصنف', k: 'n' }, { t: 'الكمية', k: 'q' }, { t: 'القيمة', k: 'v', m: 1 }], Object.entries(m).sort((a, b) => b[1].v - a[1].v).slice(0, 20).map(([id, o]) => ({ n: nameOf('items', id), q: pcsTxt(byId('items', id), o.q), v: r2(o.v) }))), true);
}
function dCash() { modal('رصيد الخزينة والعُهد الآن (F3)', tableHTML([{ t: 'البيان', k: 'l' }, { t: 'الرصيد', k: 'v', m: 1 }], [{ l: 'الخزينة الرئيسية', v: acctBal('MAIN') }, { l: 'البنك', v: acctBal('BANK') }].concat(DB.reps.map(r => ({ l: 'عهدة المندوب ' + r.name, v: repCustody(r.id) })).filter(x => x.v))), true); }
DEEB.init({
  app: 'DISTRIBUTOR', title: 'DISTRIBUTOR ERP – لوحة الإدارة',
  company: () => S().company.name,
  users: () => DB.users.map(u => ({ id: u.id, name: u.name, role: u.role, roleName: ROLES[u.role] })),
  isManager: u => ['admin', 'accountant'].includes(u.role),
  getUserPin: id => (byId('users', id) || {}).pin || null,
  setUserPin: (id, rec) => { const d = Object.assign({}, byId('users', id)); if (rec) d.pin = rec; else delete d.pin; put('users', d); },
  currentUserId: () => USER ? USER.id : null, logout,
  cfgGet: () => (DB.settings && DB.settings[0] && S().deeb) || {}, cfgSet: o => put('settings', Object.assign({}, S(), { deeb: o })),
  snapshot: () => DB, backupNote: 'ونسخة يومية على جهاز السيرفر في المجلد data\\backups عند التشغيل بالسيرفر، وملف يُنزَّل مع اكتمال التسوية اليومية لكل المندوبين',
  rerender: () => render(), toast, modalOpen: () => $('#modal').classList.contains('show'),
  barVisible: () => !!USER,
  onKey: (c, e) => { if (c === 'Esc' && $('#modal').classList.contains('show')) { closeM(); return true; } if (c === 'Enter' && $('#modal').classList.contains('show') && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON' && e.target.id !== 'iv_i' && e.target.id !== 'iv_q') { const b = $('#mbox .mbtns button.ok') || $('#mbox .mbtns button'); if (b) { b.click(); return true; } } return false; },
  keys: () => !USER ? [] : [
    { k: 'F2', t: 'بحث عن صنف', short: 'بحث', fn: dSearch, off: !can('items') },
    { k: 'F3', t: 'رصيد الخزينة والعُهد الآن', short: 'رصيد الخزينة', fn: dCash, off: !can('treasury') },
    { k: 'F4', t: 'فواتير اليوم', short: 'الفواتير', fn: () => go('sales'), off: !can('sales') },
    { k: 'F5', t: 'مبيعات اليوم حسب طريقة السداد', short: 'حسب السداد', fn: dTodayPay, off: !can('sales') },
    { k: 'F6', t: 'مبيعات اليوم كله (كل المندوبين)', short: 'مبيعات اليوم', fn: dToday, off: !can('sales') },
    { k: 'F7', t: 'تسجيل مصروف سريع', short: 'مصروف', fn: () => expModal(), off: !can('expenses') },
    { k: 'F8', t: 'الأصناف الأكثر مبيعًا اليوم', short: 'الأكثر مبيعًا', fn: dTop, off: !can('sales') },
    { k: 'F9', t: 'فاتورة بيع جديدة (الدفع والطباعة)', short: 'فاتورة', fn: () => { if (!$('#modal').classList.contains('show')) invModal('S'); }, off: !can('sales') },
    { k: 'F10', t: 'التسوية اليومية للسيارات (بديل قفل الوردية)', short: 'التسوية', fn: () => go('vans'), off: !can('vans') },
    { k: 'Alt+0', t: 'فتح الدرج دون بيع (لا يوجد درج كاشير في هذا النشاط)', off: true, bar: false },
    { k: 'Alt+1', t: 'تحصيل من عميل', short: 'تحصيل', fn: () => payModal(), off: !can('collect') },
    { k: 'Alt+2', t: 'سداد مورد', short: 'سداد مورد', fn: () => supPayModal(), off: !can('purchases') },
    { k: 'Alt+3', t: 'بضاعة واردة (فاتورة شراء)', short: 'بضاعة واردة', fn: () => purModal(), off: !can('purchases') },
    { k: 'Alt+4', t: 'أوامر البيع المعلّقة', short: 'المعلّقة', fn: () => { PSTATE.ord = { st: 'new', rep: '' }; go('orders'); }, off: !can('orders') },
    { k: 'Alt+5', t: 'مرتجع مبيعات', short: 'مرتجع', fn: () => invModal('R'), off: !can('sales') }]
});
