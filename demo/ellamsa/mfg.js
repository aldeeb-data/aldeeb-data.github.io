/* ELLAMSA ERP SYSTEM – وحدة التصنيع (المصنع / المعمل) داخل لوحة الإدارة
   الخامات ومواد التعبئة ← بطاقة تكلفة المنتج ← أوامر التشغيل بمراحلها (وزن – خلط وتصنيع – مراقبة جودة – تعبئة)
   ← استلام الإنتاج التام في مخزن البيع مباشرة (يظهر فورًا للكاشير والمندوب وشباك الجملة) مع تحديث تكلفة العبوة
   ← العمال ومصانع التشغيل للغير: الحضور والإضافي والسهرات والإنتاج بالعبوة والمستحقات والسداد.
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
ROLES.prod = 'مدير الإنتاج والمعمل';
(function () {
  const P = 'gm manager accountant store prod';
  const add = [
    ['sep', 'التصنيع (المصنع / المعمل)'],
    ['mfg', '🏭', 'لوحة الإنتاج', 'gm manager accountant prod'],
    ['porders', '⚙️', 'أوامر التشغيل والإنتاج', 'gm manager store prod'],
    ['bom', '📐', 'بطاقة تكلفة المنتج', 'gm manager accountant prod'],
    ['materials', '🧪', 'الخامات ومواد التعبئة', P],
    ['workers', '👷', 'العمال ومصانع التشغيل للغير', 'gm manager accountant prod']];
  const at = PAGES.findIndex(p => p[0] === 'sep' && p[1] === 'الأصناف والأسعار');
  PAGES.splice(at < 0 ? 1 : at, 0, ...add);
  /* مدير الإنتاج يرى أيضًا المنتجات والمخزون */
  PAGES.forEach(p => { if (p[0] === 'items' || p[0] === 'stock' || p[0] === 'transfers') p[3] += ' prod'; });
})();
const MF = () => S().mfg || (S().mfg = { stages: [['cut', 'وزن الخامات'], ['sew', 'الخلط والتصنيع'], ['finish', 'مراقبة الجودة'], ['pack', 'التعبئة والتغليف']], fgLoc: 'BWS', otRate: 25, sahraRate: 120, payAcct: 'HQ' });
const STAGES = () => MF().stages;
const stName = k => k === 'planned' ? 'مخطط (لم يبدأ)' : k === 'done' ? 'تم الاستلام في المخزن' : k === 'closed' ? 'مُقفل' : ((STAGES().find(x => x[0] === k) || [])[1] || k);
const COLS_MFG = ['materials', 'matmoves', 'mgrns', 'boms', 'porders', 'workers', 'wlog', 'watt', 'wpays'];
function mfgEnsure() { COLS_MFG.forEach(c => { if (!DB[c]) DB[c] = []; }); if (!DB.locations.find(l => l.id === 'FG')) DB.locations.push({ id: 'FG', name: 'مخزن الإنتاج التام – المصنع', kind: 'main', br: null }); }

/* ===== حسابات مشتركة ===== */
function matStock(id) { return r3(DB.matmoves.filter(m => m.mat === id).reduce((a, m) => a + m.qty, 0)); }
function matStocks() { const o = {}; DB.matmoves.forEach(m => o[m.mat] = (o[m.mat] || 0) + m.qty); Object.keys(o).forEach(k => o[k] = r3(o[k])); return o; }
const poQty = o => o.lines.reduce((a, l) => a + l[1], 0);
/* معامل الحجم: التركيبة في بطاقة التكلفة لأصغر عبوة، والعبوات الأكبر تستهلك خامات بنسبة حجمها (مثلًا 1 لتر = 4 أضعاف 250 مل) */
const volOf = s => { const m = String(s || '').match(/([\d.]+)\s*(لتر|كجم|مل|جم)?/); return m ? +m[1] * (/لتر|كجم/.test(m[2] || '') ? 1000 : 1) : 0; };
const sizeF = it => { const i = typeof it === 'string' ? byId('items', it) : it; if (!i) return 1; const v = volOf(i.size); if (!v) return 1; const all = DB.items.filter(x => x.model === i.model).map(x => volOf(x.size)).filter(Boolean); const mn = Math.min.apply(null, all); return mn ? Math.round(v / mn * 1000) / 1000 : 1; };
const poEq = o => o.lines.reduce((a, l) => a + l[1] * sizeF(l[0]), 0);
const poRecv = o => Object.values(o.recv || {}).reduce((a, q) => a + q, 0);
function bomOf(mid) { return DB.boms.find(b => b.model === mid); }
function bomCost(b) {
  if (!b) return { mat: 0, labor: 0, oh: 0, total: 0 };
  const w = 1 + (+b.waste || 0) / 100;
  const mat = r2(b.lines.reduce((a, [m, q]) => a + q * w * ((byId('materials', m) || {}).cost || 0), 0));
  const labor = r2(Object.values(b.labor || {}).reduce((a, v) => a + (+v || 0), 0));
  return { mat, labor, oh: r2(+b.oh || 0), total: r2(mat + labor + (+b.oh || 0)) };
}
function poCost(o) {
  const mat = r2(-DB.matmoves.filter(m => m.ref === o.id).reduce((a, m) => a + m.qty * m.cost, 0));
  const labor = r2(DB.wlog.filter(l => l.porder === o.id).reduce((a, l) => a + l.amount, 0));
  const b = bomOf(o.model); const got = poRecv(o);
  /* أجور العمال باليومية تُحمَّل على الإنتاج من بطاقة التكلفة لأنها لا ترتبط بأمر بعينه */
  /* المراحل التي وصلها الأمر فقط، ولم يُسجَّل فيها إنتاج بالعبوة (نفّذها عمال اليومية) */
  const seq = STAGES().map(x => x[0]); const cur = o.stage === 'done' || o.stage === 'closed' ? seq.length - 1 : seq.indexOf(o.stage);
  const dayLabor = r2(seq.filter((st, i) => i <= cur && !DB.wlog.some(l => l.porder === o.id && l.stage === st)).reduce((a, st) => a + (+((b || {}).labor || {})[st] || 0), 0) * (got || poQty(o)));
  const oh = r2((b ? +b.oh || 0 : 0) * (got || poQty(o)));
  const total = r2(mat + labor + dayLabor + oh);
  return { mat, labor, dayLabor, oh, total, unit: got ? r2(total / got) : poQty(o) ? r2(total / poQty(o)) : 0 };
}
function workerEarned(id, to) { return r2(DB.watt.filter(a => a.worker === id && (!to || a.date <= to)).reduce((a, x) => a + x.amount, 0) + DB.wlog.filter(l => l.worker === id && (!to || l.date <= to)).reduce((a, x) => a + x.amount, 0)); }
function workerPaid(id) { return r2(DB.wpays.filter(p => p.worker === id).reduce((a, x) => a + x.amount, 0)); }
const workerBal = id => r2(workerEarned(id) - workerPaid(id));
function itemTotalStock(item) { let t = 0; stockIdx().forEach((v, k) => { if (k.endsWith('|' + item)) t += v.total; }); return r3(t); }
const mfgTabs = (key, list, cur) => `<div class="tabs">${list.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" onclick="PSTATE.${key}='${k}';render()">${l}</button>`).join('')}</div>`;
const badge = (t, c) => `<span class="badge ${c || 'b'}">${esc(t)}</span>`;
const stBadge = st => badge(stName(st), st === 'done' || st === 'closed' ? 'g' : st === 'planned' ? 'b' : 'y');

/* ===== لوحة الإنتاج ===== */
R.mfg = () => {
  mfgEnsure(); const td = TODAY(), m0 = td.slice(0, 7);
  const open = DB.porders.filter(o => o.stage !== 'done' && o.stage !== 'closed');
  const wip = open.reduce((a, o) => a + poQty(o) - poRecv(o), 0);
  const doneM = DB.porders.filter(o => (o.closed || '').startsWith(m0)).reduce((a, o) => a + poRecv(o), 0);
  const ms = matStocks(); const matVal = r2(DB.materials.reduce((a, m) => a + (ms[m.id] || 0) * m.cost, 0));
  const low = DB.materials.filter(m => m.active !== 0 && (ms[m.id] || 0) < m.min);
  const dues = r2(DB.workers.reduce((a, w) => a + Math.max(0, workerBal(w.id)), 0));
  const late = open.filter(o => o.due && o.due < td);
  const byStage = [['planned', 'مخطط']].concat(STAGES()).map(([k, l], i) => ({ l, v: open.filter(o => o.stage === k).reduce((a, o) => a + poQty(o), 0), c: PAL[i % PAL.length] }));
  const lab7 = r2(DB.wlog.filter(l => l.date >= addD(td, -6)).reduce((a, l) => a + l.amount, 0) + DB.watt.filter(a => a.date >= addD(td, -6)).reduce((a, x) => a + x.amount, 0));
  return `<div class="kpis">${kpi('أوامر تشغيل مفتوحة', num(open.length), late.length ? `<span class="dn">${late.length} متأخر عن موعده</span>` : 'كلها في موعدها', late.length ? 'r' : '')}${kpi('عبوات تحت التشغيل', num(wip), 'عبوة في مراحل الإنتاج')}${kpi('إنتاج تام هذا الشهر', num(doneM), 'عبوة دخلت مخزن البيع')}${kpi('رصيد الخامات', money(matVal), low.length ? `<span class="dn">${low.length} خامة تحت حد الطلب</span>` : 'كل الخامات فوق حد الطلب', low.length ? 'r' : '')}${kpi('مستحقات العمال ومصانع التشغيل', money(dues), 'أجور آخر 7 أيام ' + money(lab7))}</div>
  <div class="grid" style="grid-template-columns:1fr 1fr"><div class="card"><h3>العبوات تحت التشغيل حسب المرحلة</h3>${bars(byStage, { raw: 1 })}</div>
  <div class="card"><h3>خامات تحت حد الطلب</h3>${low.length ? tableHTML([{ t: 'الخامة', k: 'n' }, { t: 'الرصيد', k: 'q' }, { t: 'حد الطلب', k: 'm' }], low.map(m => ({ n: m.name, q: num(ms[m.id] || 0) + ' ' + m.unit, m: num(m.min) + ' ' + m.unit }))) + `<button class="sm" style="margin-top:8px" onclick="go('materials');setTimeout(mgNew,50)">+ فاتورة شراء خامات</button>` : '<div class="muted">لا توجد نواقص في الخامات.</div>'}</div></div>`
    + dtable('mfgopen', 'أوامر التشغيل المفتوحة', [{ t: 'رقم الأمر', k: 'no' }, { t: 'المنتج', k: 'mn' }, { t: 'النوع', k: 'color' }, { t: 'الكمية', k: 'q', n: 1 }, { t: 'المرحلة', k: 'st', f: r => stBadge(r.stage) }, { t: 'التنفيذ', k: 'ws' }, { t: 'موعد التسليم', k: 'due', f: r => r.due < td ? `<b style="color:#c62828">${esc(r.due)} (متأخر)</b>` : esc(r.due) }, { t: '', f: r => `<button class="sm" onclick="poView('${r.id}')">فتح</button>` }],
      open.map(o => ({ ...o, mn: nameOf('models', o.model), q: poQty(o), ws: o.ws === 'in' ? 'داخل المصنع' : nameOf('workers', o.ws) })), { btns: `<button class="sm" onclick="poNew()">+ أمر تشغيل</button>` });
};

/* ===== الخامات ومواد التعبئة ===== */
R.materials = () => {
  mfgEnsure(); const tab = PSTATE.mtab || 'bal'; const ms = matStocks();
  const tabs = mfgTabs('mtab', [['bal', 'أرصدة الخامات'], ['buy', 'فواتير شراء الخامات'], ['mv', 'حركة الخامات']], tab);
  const btns = `<button class="sm" onclick="matNew()">+ خامة جديدة</button> <button class="sm" onclick="mgNew()">+ فاتورة شراء خامات</button> <button class="sm sec" onclick="matAdj()">تسوية جرد</button>`;
  if (tab === 'buy') return tabs + dtable('mgr', 'فواتير شراء الخامات', [{ t: 'الرقم', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'المورد', k: 'sn' }, { t: 'فاتورة المورد', k: 'supInv' }, { t: 'البنود', k: 'n', n: 1 }, { t: 'الإجمالي', k: 'total', m: 1 }, { t: '', f: r => `<button class="sm sec" onclick="mgView('${r.id}')">عرض</button>` }],
    DB.mgrns.slice().reverse().map(g => ({ ...g, sn: nameOf('suppliers', g.sup), n: g.lines.length })), { btns, foot: { total: r2(DB.mgrns.reduce((a, g) => a + g.total, 0)) } });
  if (tab === 'mv') { const K = { buy: 'شراء', issue: 'صرف لأمر تشغيل', ret: 'مرتجع من التشغيل', adj: 'تسوية جرد' };
    return tabs + dtable('mmv', 'حركة الخامات', [{ t: 'التاريخ', k: 'date' }, { t: 'الخامة', k: 'mn' }, { t: 'الحركة', k: 'kn' }, { t: 'الكمية', k: 'qty', n: 1 }, { t: 'التكلفة', k: 'cost', m: 1 }, { t: 'المرجع', k: 'rf' }, { t: 'بيان', k: 'note' }],
      DB.matmoves.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).map(m => ({ ...m, mn: nameOf('materials', m.mat), kn: K[m.kind] || m.kind, rf: (byId('porders', m.ref) || byId('mgrns', m.ref) || {}).no || '' })), { btns }); }
  const rows = DB.materials.map(m => ({ ...m, catn: m.cat === 'fabric' ? 'خامات ومواد فعالة' : 'مواد تعبئة وتغليف', q: ms[m.id] || 0, val: r2((ms[m.id] || 0) * m.cost), sn: nameOf('suppliers', m.sup) }));
  return tabs + `<div class="kpis">${kpi('عدد الخامات', num(rows.length))}${kpi('قيمة رصيد الخامات', money(r2(rows.reduce((a, r) => a + r.val, 0))))}${kpi('تحت حد الطلب', num(rows.filter(r => r.q < r.min).length), '', rows.some(r => r.q < r.min) ? 'r' : '')}</div>`
    + dtable('mats', 'أرصدة الخامات ومواد التعبئة', [{ t: 'الكود', k: 'id' }, { t: 'الخامة', k: 'name' }, { t: 'النوع', k: 'catn' }, { t: 'الوحدة', k: 'unit' }, { t: 'الرصيد', k: 'q', f: r => `<b style="color:${r.q < r.min ? '#c62828' : 'inherit'}">${num(r.q)}</b>` }, { t: 'حد الطلب', k: 'min', n: 1 }, { t: 'متوسط التكلفة', k: 'cost', m: 1 }, { t: 'القيمة', k: 'val', m: 1 }, { t: 'المورد المعتاد', k: 'sn' }, { t: '', f: r => `<button class="sm sec" onclick="matNew('${r.id}')">تعديل</button>` }],
      rows, { btns, foot: { val: r2(rows.reduce((a, r) => a + r.val, 0)) } });
};
const MAT_F = () => [{ k: 'name', t: 'اسم الخامة', req: 1, wide: 1 }, { k: 'cat', t: 'النوع', type: 'select', opts: [['fabric', 'خامات ومواد فعالة'], ['acc', 'مواد تعبئة وتغليف']] }, { k: 'unit', t: 'الوحدة (لتر – كجم – عبوة – بكرة)', req: 1, def: 'متر' }, { k: 'cost', t: 'التكلفة الحالية للوحدة', type: 'number' }, { k: 'min', t: 'حد الطلب', type: 'number' }, { k: 'sup', t: 'المورد المعتاد', type: 'select', opts: () => LS('suppliers'), blank: '—' }];
function matNew(id) { mfgEnsure(); const d = id ? byId('materials', id) : null; crudModal('materials', d ? 'تعديل خامة' : 'خامة جديدة', MAT_F(), d || { id: nextNo('materials', 'MX', 3), active: 1 }); }
let MG = [];
function mgNew() {
  mfgEnsure(); MG = [];
  modal('فاتورة شراء خامات (تدخل مخزن الخامات وحساب المورد)', `<div class="frm"><div><label>المورد *</label><select id="mgSup">${opts(LS('suppliers'), (DB.suppliers.find(s => s.mat) || {}).id)}</select></div><div><label>رقم فاتورة المورد</label><input id="mgInv"></div><div><label>التاريخ</label><input id="mgDate" type="date" value="${TODAY()}"></div><div><label>المدفوع الآن (اختياري)</label><input id="mgPaid" type="number" value="0"></div><div><label>الدفع من</label><select id="mgAcct">${opts(DB.accounts.map(a => [a.id, a.name]), MF().payAcct)}</select></div></div>
  <table class="t" id="mgl" style="margin-top:10px"><tr><th>الخامة</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th><th></th></tr></table><button class="sm sec" onclick="mgLine()">+ بند</button> <b id="mgTot" style="margin-inline-start:12px"></b>
  <div class="mbtns"><button class="ok" onclick="mgSave()">حفظ الفاتورة</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
  mgLine();
}
function mgLine() { const tr = document.createElement('tr'); tr.innerHTML = `<td><select class="lm" onchange="this.closest('tr').querySelector('.lp').value=(byId('materials',this.value)||{}).cost||0;mgTot()">${opts(LS('materials'))}</select></td><td><input class="lq" type="number" value="1" style="width:90px" oninput="mgTot()"></td><td><input class="lp" type="number" step="any" style="width:90px" oninput="mgTot()"></td><td class="lt"></td><td><button class="sm bad" onclick="this.closest('tr').remove();mgTot()">✕</button></td>`; $('#mgl').appendChild(tr); $('.lp', tr).value = (byId('materials', $('.lm', tr).value) || {}).cost || 0; mgTot(); }
function mgTot() { let t = 0; $$('#mgl tr').slice(1).forEach(tr => { const v = r2(+$('.lq', tr).value * +$('.lp', tr).value); $('.lt', tr).textContent = money(v); t += v; }); $('#mgTot').textContent = 'إجمالي الفاتورة: ' + money(t) + ' ' + CUR; }
function mgSave() {
  try {
    const lines = $$('#mgl tr').slice(1).map(tr => [$('.lm', tr).value, +$('.lq', tr).value, +$('.lp', tr).value]).filter(l => l[0] && l[1] > 0);
    if (!lines.length) throw new Error('أضف بندًا واحدًا على الأقل.');
    const sup = $('#mgSup').value, date = $('#mgDate').value || TODAY(), paid = +$('#mgPaid').value || 0, acct = $('#mgAcct').value; const ts = Date.now();
    const total = r2(lines.reduce((a, l) => a + l[1] * l[2], 0)); const no = nextNo('mgrns', 'خام-', 4); const g = { id: uid('MG'), no, date, ts, sup, lines, total, supInv: $('#mgInv').value.trim(), user: USER.id };
    const ms = matStocks(); const ops = [['mgrns', g]];
    lines.forEach(([m, q, c]) => { const md = byId('materials', m); const old = Math.max(0, ms[m] || 0); const nc = old + q > 0 ? r2((old * md.cost + q * c) / (old + q)) : c; ops.push(['materials', { ...md, cost: nc }]); ops.push(['matmoves', { id: uid('MM'), date, ts, mat: m, qty: q, kind: 'buy', ref: g.id, cost: c, note: 'فاتورة ' + no }]); });
    if (paid > 0) { const pno = nextNo('supPays', 'سد-', 4); ops.push(['supPays', { id: uid('SPY'), no: pno, date, sup, amount: paid, acct, note: 'سداد فاتورة خامات ' + no }]); ops.push(['treasury', { id: uid('T'), date, ts, acct, dir: -1, amount: paid, cat: 'سداد مورد', ref: sup, note: nameOf('suppliers', sup) }]); }
    putMany(ops); closeM(); toast('تم حفظ فاتورة الخامات ' + no + ' وتحديث الأرصدة ومتوسط التكلفة.'); render();
  } catch (e) { toast(e.message, 1); }
}
function mgView(id) { const g = byId('mgrns', id); const html = `<div class="meta">المورد: <b>${esc(nameOf('suppliers', g.sup))}</b> – فاتورة المورد ${esc(g.supInv || '')} – التاريخ ${esc(g.date)}</div>` + tableHTML([{ t: 'الخامة', k: 'n' }, { t: 'الكمية', k: 'q' }, { t: 'السعر', k: 'p', m: 1 }, { t: 'الإجمالي', k: 'v', m: 1 }], g.lines.map(([m, q, p]) => ({ n: nameOf('materials', m), q: num(q) + ' ' + ((byId('materials', m) || {}).unit || ''), p, v: r2(q * p) })), { v: g.total }); modal('فاتورة شراء خامات ' + g.no, html + `<div class="mbtns"><button onclick="openPrint('فاتورة خامات ${g.no}',companyBlock()+'<h2>فاتورة شراء خامات ${g.no}</h2>'+$('#mbox').querySelector('.meta').outerHTML+$('#mbox table').outerHTML)">🖨 طباعة</button></div>`, true); }
function matAdj() {
  mfgEnsure(); const ms = matStocks();
  modal('تسوية جرد الخامات (اكتب الرصيد الفعلي بعد العد)', `<table class="t" id="madj"><tr><th>الخامة</th><th>الرصيد الدفتري</th><th>الرصيد الفعلي</th></tr>${DB.materials.map(m => `<tr data-m="${m.id}"><td>${esc(m.name)}</td><td>${num(ms[m.id] || 0)} ${esc(m.unit)}</td><td><input type="number" step="any" style="width:100px" placeholder="${num(ms[m.id] || 0)}"></td></tr>`).join('')}</table><div class="mbtns"><button class="ok" onclick="matAdjSave()">حفظ التسوية</button></div>`, true);
}
function matAdjSave() { const ms = matStocks(); const ops = []; const ts = Date.now(); $$('#madj tr[data-m]').forEach(tr => { const v = $('input', tr).value; if (v === '') return; const m = tr.dataset.m; const d = r3(+v - (ms[m] || 0)); if (Math.abs(d) < 1e-6) return; ops.push(['matmoves', { id: uid('MM'), date: TODAY(), ts, mat: m, qty: d, kind: 'adj', ref: '', cost: (byId('materials', m) || {}).cost || 0, note: 'تسوية جرد بواسطة ' + USER.name }]); }); if (!ops.length) return toast('لم يتم إدخال أي فروق.', 1); putMany(ops); closeM(); toast('تم حفظ تسوية الجرد (' + ops.length + ' خامة).'); render(); }

/* ===== بطاقة تكلفة المنتج ===== */
R.bom = () => {
  mfgEnsure(); const showAll = PSTATE.bomAll;
  const rows = DB.models.filter(m => showAll || m.mfg).map(m => { const b = bomOf(m.id); const c = bomCost(b); return { id: m.id, name: m.name, mfg: m.mfg, has: !!b, ...c, wp: m.wp, price: m.price, mg: c.total && m.wp ? Math.round(100 * (m.wp - c.total) / m.wp) : '' }; });
  return `<div class="card muted" style="margin-bottom:10px">بطاقة التكلفة تحدد لكل عبوة من المنتج: الخامات ومواد التعبئة بكمياتها، ونسبة الهالك، وأجر كل مرحلة (وزن – خلط وتصنيع – مراقبة جودة – تعبئة)، والمصاريف غير المباشرة. ومنها يحسب النظام صرف الخامات لأمر التشغيل وأجور الإنتاج بالعبوة وتكلفة العبوة وهامش الربح لكل شريحة.</div>
  <div class="tabs"><button class="${!showAll ? 'on' : ''}" onclick="PSTATE.bomAll=0;render()">المنتجات المصنّعة داخليًا</button><button class="${showAll ? 'on' : ''}" onclick="PSTATE.bomAll=1;render()">كل المنتجات</button></div>`
    + dtable('bom', 'بطاقات تكلفة المنتجات', [{ t: 'الكود', k: 'id' }, { t: 'المنتج', k: 'name' }, { t: 'تصنيع داخلي', k: 'mfg', f: r => r.mfg ? badge('نعم', 'g') : badge('شراء جاهز', 'b') }, { t: 'الخامات', k: 'mat', m: 1 }, { t: 'الأجور', k: 'labor', m: 1 }, { t: 'غير مباشرة', k: 'oh', m: 1 }, { t: 'تكلفة العبوة', k: 'total', m: 1 }, { t: 'سعر الموزعين', k: 'wp', m: 1 }, { t: 'سعر القطاعي', k: 'price', m: 1 }, { t: 'هامش الجملة', k: 'mg', f: r => r.mg === '' ? '' : `<b style="color:${r.mg < 10 ? '#c62828' : '#2e7d32'}">${r.mg}%</b>` }, { t: '', f: r => `<button class="sm" onclick="bomEdit('${r.id}')">${r.has ? 'تعديل البطاقة' : 'إنشاء بطاقة'}</button>` }], rows);
};
function bomEdit(mid) {
  mfgEnsure(); const m = byId('models', mid); const b = bomOf(mid) || { id: mid, model: mid, lines: [], labor: {}, oh: 0, waste: 3 };
  modal('بطاقة تكلفة: ' + m.name, `<div class="frm"><div><label>يُصنَّع داخليًا</label><select id="bMfg">${opts([['1', 'نعم – يظهر في أوامر التشغيل'], ['0', 'لا – يُشترى جاهزًا']], m.mfg ? '1' : '0')}</select></div><div><label>نسبة الهالك في الخامات %</label><input id="bWaste" type="number" value="${b.waste || 0}"></div><div><label>مصاريف غير مباشرة للعبوة (كهرباء – إيجار – صيانة)</label><input id="bOh" type="number" step="any" value="${b.oh || 0}"></div></div>
  <h4 style="margin:12px 0 4px">الخامات ومواد التعبئة للعبوة الواحدة</h4><table class="t" id="bml"><tr><th>الخامة</th><th>الكمية للعبوة</th><th></th></tr></table><button class="sm sec" onclick="bomLine()">+ خامة</button>
  <h4 style="margin:12px 0 4px">أجر العبوة في كل مرحلة</h4><div class="frm">${STAGES().map(([k, l]) => `<div><label>${esc(l)}</label><input class="bl" data-st="${k}" type="number" step="any" value="${(b.labor || {})[k] || 0}"></div>`).join('')}</div>
  <div class="mbtns"><button class="ok" onclick="bomSave('${mid}')">حفظ البطاقة</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
  b.lines.forEach(([mt, q]) => bomLine(mt, q)); if (!b.lines.length) bomLine();
}
function bomLine(mt, q) { const tr = document.createElement('tr'); tr.innerHTML = `<td><select class="bm">${opts(DB.materials.map(x => [x.id, x.name + ' (' + x.unit + ')']), mt)}</select></td><td><input class="bq" type="number" step="any" value="${q || 1}" style="width:100px"></td><td><button class="sm bad" onclick="this.closest('tr').remove()">✕</button></td>`; $('#bml').appendChild(tr); }
function bomSave(mid) {
  const lines = $$('#bml tr').slice(1).map(tr => [$('.bm', tr).value, +$('.bq', tr).value]).filter(l => l[0] && l[1] > 0);
  const labor = {}; $$('.bl').forEach(i => labor[i.dataset.st] = +i.value || 0);
  const b = { id: mid, model: mid, lines, labor, oh: +$('#bOh').value || 0, waste: +$('#bWaste').value || 0, upd: TODAY() };
  const m = byId('models', mid); putMany([['boms', b], ['models', { ...m, mfg: $('#bMfg').value === '1' ? 1 : 0 }]]); closeM(); toast('تم حفظ بطاقة التكلفة – تكلفة العبوة ' + money(bomCost(b).total) + ' ' + CUR); render();
}

/* ===== أوامر التشغيل ===== */
R.porders = () => {
  mfgEnsure(); const tab = PSTATE.potab || 'open'; const td = TODAY();
  const tabs = mfgTabs('potab', [['open', 'الأوامر المفتوحة'], ['done', 'الأوامر المنتهية'], ['all', 'كل الأوامر']], tab);
  const list = DB.porders.filter(o => tab === 'all' ? true : tab === 'done' ? (o.stage === 'done' || o.stage === 'closed') : (o.stage !== 'done' && o.stage !== 'closed')).slice().reverse();
  return `<div class="card muted" style="margin-bottom:10px">دورة أمر التشغيل: إنشاء الأمر بالمنتج والنوع وكميات العبوات ← صرف الخامات آليًا من بطاقة التكلفة ← وزن الخامات ← الخلط والتصنيع (داخل المصنع أو لدى مصنع تشغيل للغير) ← مراقبة الجودة ← التعبئة ← استلام الإنتاج التام في مخزن البيع، فيظهر فورًا لشباك الجملة والمناديب والكاشير بتكلفته الفعلية.</div>` + tabs
    + dtable('pos', 'أوامر التشغيل', [{ t: 'رقم الأمر', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'المنتج', k: 'mn' }, { t: 'النوع', k: 'color' }, { t: 'المطلوب', k: 'q', n: 1 }, { t: 'المستلم', k: 'r', n: 1 }, { t: 'المرحلة', k: 'stage', f: r => stBadge(r.stage) }, { t: 'التنفيذ', k: 'ws' }, { t: 'التسليم', k: 'due', f: r => r.due < td && r.stage !== 'done' && r.stage !== 'closed' ? `<b style="color:#c62828">${esc(r.due)}</b>` : esc(r.due) }, { t: 'تكلفة العبوة', k: 'unit', m: 1 }, { t: '', f: r => `<button class="sm" onclick="poView('${r.id}')">فتح</button>` }],
      list.map(o => ({ ...o, mn: nameOf('models', o.model), q: poQty(o), r: poRecv(o), ws: o.ws === 'in' ? 'داخل المصنع' : nameOf('workers', o.ws), unit: poCost(o).unit })), { btns: `<button class="sm" onclick="poNew()">+ أمر تشغيل جديد</button>` });
};
function poNew() {
  mfgEnsure(); const ms = DB.models.filter(m => m.mfg); if (!ms.length) return toast('لا توجد منتجات مصنّعة داخليًا. افتح «بطاقة تكلفة المنتج» وفعّل التصنيع لمنتج أولًا.', 1);
  modal('أمر تشغيل جديد', `<div class="frm"><div><label>المنتج *</label><select id="pM" onchange="poGrid()">${opts(ms.map(m => [m.id, m.name]))}</select></div><div><label>النوع *</label><select id="pC" onchange="poGrid()"></select></div><div><label>جهة التنفيذ (الخلط والتصنيع)</label><select id="pW">${opts([['in', 'داخل المصنع']].concat(DB.workers.filter(w => w.kind === 'ext' && w.active !== 0).map(w => [w.id, w.name])))}</select></div><div><label>موعد التسليم</label><input id="pD" type="date" value="${addD(TODAY(), 10)}"></div><div style="grid-column:1/-1"><label>ملاحظات</label><input id="pN"></div></div><div id="pG" style="margin-top:10px"></div>
  <div class="mbtns"><button class="ok" onclick="poSave()">حفظ الأمر</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
  poGrid();
}
function poGrid() {
  const m = byId('models', $('#pM').value); const cs = $('#pC'); if (!cs.dataset.m || cs.dataset.m !== m.id) { cs.innerHTML = opts(m.colors.map(c => [c, c])); cs.dataset.m = m.id; }
  const vs = DB.items.filter(i => i.model === m.id && i.color === cs.value);
  const bc = bomCost(bomOf(m.id));
  $('#pG').innerHTML = `<table class="t"><tr><th>العبوة</th>${vs.map(v => `<th>${esc(v.size)}</th>`).join('')}<th>الإجمالي</th></tr><tr><td>الكمية</td>${vs.map(v => `<td><input class="pq" data-i="${v.id}" type="number" value="12" style="width:70px" oninput="poNeed()"></td>`).join('')}<td id="pT"></td></tr></table><div id="pNeed" class="muted" style="margin-top:6px"></div><div class="muted">تكلفة العبوة المتوقعة من بطاقة التكلفة: <b>${money(bc.total)}</b> ${CUR}</div>`;
  poNeed();
}
function poNeed() {
  const q0 = $$('.pq').reduce((a, i) => a + (+i.value || 0), 0); $('#pT').textContent = num(q0); const q = $$('.pq').reduce((a, i) => a + (+i.value || 0) * sizeF(i.dataset.i), 0);
  const b = bomOf($('#pM').value); if (!b) { $('#pNeed').innerHTML = '<b style="color:#c62828">لا توجد بطاقة تكلفة لهذا المنتج؛ لن يتم صرف خامات آليًا.</b>'; return; }
  const ms = matStocks(); const w = 1 + (+b.waste || 0) / 100;
  $('#pNeed').innerHTML = 'الخامات المطلوبة: ' + b.lines.map(([m, x]) => { const need = r2(x * ((byId('materials', m) || {}).cat === 'acc' ? q0 : q) * w); const have = ms[m] || 0; const md = byId('materials', m) || {}; return `<span style="${have < need ? 'color:#c62828;font-weight:bold' : ''}">${esc(md.name)} ${num(need)} ${esc(md.unit)}${have < need ? ' (الرصيد ' + num(have) + ' فقط)' : ''}</span>`; }).join(' – ');
}
function poSave() {
  try {
    const lines = $$('.pq').map(i => [i.dataset.i, Math.round(+i.value || 0)]).filter(l => l[1] > 0); if (!lines.length) throw new Error('اكتب كمية عبوة واحد على الأقل.');
    const no = nextNo('porders', 'تشغيل-', 4); const ts = Date.now();
    const o = { id: uid('PO'), no, date: TODAY(), ts, due: $('#pD').value, model: $('#pM').value, color: $('#pC').value, lines, ws: $('#pW').value, stage: 'planned', issued: false, recv: {}, note: $('#pN').value.trim(), by: USER.id, hist: [{ st: 'planned', ts, by: USER.id }] };
    put('porders', o); closeM(); toast('تم إنشاء أمر التشغيل ' + no + ' (' + num(poQty(o)) + ' عبوة).'); DEEB.notify('⚙️ أمر تشغيل جديد ' + no + '\nالمنتج: ' + nameOf('models', o.model) + ' – ' + o.color + '\nالكمية: ' + num(poQty(o)) + ' عبوة\nالتسليم: ' + o.due); poView(o.id);
  } catch (e) { toast(e.message, 1); }
}
function poView(id) {
  const o = byId('porders', id); if (!o) return; const c = poCost(o); const seq = ['planned'].concat(STAGES().map(s => s[0])).concat(['done']); const ci = seq.indexOf(o.stage);
  const steps = seq.map((k, i) => `<div style="flex:1;text-align:center;padding:6px 2px;border-radius:6px;font-size:12px;background:${i < ci ? '#e3f2e5' : i === ci ? '#fff3cd' : '#f1f1f1'};${i === ci ? 'font-weight:bold;border:1px solid #e0a800' : ''}">${esc(stName(k))}</div>`).join('');
  const prog = {}; DB.wlog.filter(l => l.porder === id).forEach(l => prog[l.stage] = (prog[l.stage] || 0) + l.qty);
  const open = o.stage !== 'done' && o.stage !== 'closed'; const nx = seq[ci + 1];
  const btn = [];
  if (open && !o.issued) btn.push(`<button class="ok" onclick="poIssue('${id}')">📦 صرف الخامات من بطاقة التكلفة</button>`);
  if (open && o.issued && nx && nx !== 'done') btn.push(`<button onclick="poStage('${id}','${nx}')">⏭ نقل إلى: ${esc(stName(nx))}</button>`);
  if (open && o.stage !== 'planned') btn.push(`<button onclick="poLabor('${id}')">👷 تسجيل إنتاج العمال (بالعبوة)</button>`);
  if (open && o.issued && o.stage !== 'planned' && o.stage !== 'cut') btn.push(`<button class="ok" onclick="poReceive('${id}')">✅ استلام إنتاج تام في المخزن</button>`);
  if (open && o.issued) btn.push(`<button class="sec" onclick="poMatRet('${id}')">↩ رد خامات زائدة</button>`);
  if (o.stage === 'done') btn.push(`<button class="sec" onclick="poCloseO('${id}')">🔒 إقفال الأمر</button>`);
  btn.push(`<button class="sec" onclick="poPrint('${id}')">🖨 كارتة التشغيل</button>`);
  modal('أمر التشغيل ' + o.no, `<div class="meta">المنتج: <b>${esc(nameOf('models', o.model))}</b> – النوع <b>${esc(o.color)}</b> – التنفيذ: <b>${o.ws === 'in' ? 'داخل المصنع' : esc(nameOf('workers', o.ws))}</b> – التاريخ ${esc(o.date)} – التسليم ${esc(o.due || '')}${o.note ? ' – ' + esc(o.note) : ''}</div><div style="display:flex;gap:4px;margin:8px 0">${steps}</div>
  ${tableHTML([{ t: 'الصنف (العبوة)', k: 'n' }, { t: 'المطلوب', k: 'q', n: 1 }, { t: 'المستلم في المخزن', k: 'r', n: 1 }, { t: 'المتبقي', k: 'b', n: 1 }], o.lines.map(([it, q]) => ({ n: (byId('items', it) || {}).size || it, q, r: (o.recv || {})[it] || 0, b: q - ((o.recv || {})[it] || 0) })), { n: 'الإجمالي', q: poQty(o), r: poRecv(o), b: poQty(o) - poRecv(o) })}
  <div class="muted" style="margin:6px 0">الإنتاج المسجل للعمال: ${STAGES().map(([k, l]) => esc(l) + ' ' + num(prog[k] || 0)).join(' – ')}</div>
  <div class="kpis">${kpi('تكلفة الخامات المصروفة', money(c.mat))}${kpi('أجور بالعبوة', money(c.labor))}${kpi('أجور يومية محمّلة', money(c.dayLabor))}${kpi('غير مباشرة', money(c.oh))}${kpi('تكلفة العبوة', money(c.unit), 'بطاقة التكلفة: ' + money(bomCost(bomOf(o.model)).total))}</div>
  <div class="mbtns" style="flex-wrap:wrap">${btn.join('')}</div>`, true);
}
function poIssue(id) {
  const o = byId('porders', id); const b = bomOf(o.model); if (!b) return toast('لا توجد بطاقة تكلفة للمنتج.', 1);
  const q = poEq(o), w = 1 + (+b.waste || 0) / 100, ms = matStocks(), ts = Date.now();
  const qc = poQty(o), qOf = m => ((byId('materials', m) || {}).cat === 'acc' ? qc : q); /* مواد التعبئة بعدد العبوات، والخامات بنسبة الحجم */
  const short = b.lines.filter(([m, x]) => (ms[m] || 0) < r2(x * qOf(m) * w)); if (short.length && !confirm2('الرصيد غير كافٍ في: ' + short.map(([m]) => nameOf('materials', m)).join('، ') + '. هل تريد الصرف بالسالب وتسويته لاحقًا؟')) return;
  const ops = b.lines.map(([m, x]) => ['matmoves', { id: uid('MM'), date: TODAY(), ts, mat: m, qty: -r2(x * qOf(m) * w), kind: 'issue', ref: id, cost: (byId('materials', m) || {}).cost || 0, note: 'صرف لأمر ' + o.no }]);
  ops.push(['porders', { ...o, issued: true, stage: o.stage === 'planned' ? 'cut' : o.stage, hist: (o.hist || []).concat([{ st: 'cut', ts, by: USER.id }]) }]);
  putMany(ops); toast('تم صرف الخامات وبدء مرحلة وزن الخامات.'); poView(id);
}
function confirm2(msg) { return window.confirm(msg); }
function poStage(id, st) { const o = byId('porders', id); put('porders', { ...o, stage: st, hist: (o.hist || []).concat([{ st, ts: Date.now(), by: USER.id }]) }); toast('تم نقل الأمر ' + o.no + ' إلى: ' + stName(st)); poView(id); }
function poLabor(id) {
  const o = byId('porders', id); const b = bomOf(o.model) || { labor: {} }; window._lab = b.labor || {};
  const ws = DB.workers.filter(w => w.active !== 0 && w.pay !== 'day');
  modal('تسجيل إنتاج العمال – ' + o.no, `<div class="muted">لأصحاب الأجر بالعبوة ومصانع التشغيل للغير. عمال اليومية يُسجَّل لهم الحضور من شاشة العمال.</div><div class="frm"><div><label>المرحلة</label><select id="lSt" onchange="$('#lR').value=(window._lab||{})[this.value]||0">${opts(STAGES(), o.stage === 'planned' ? 'cut' : o.stage)}</select></div><div><label>العامل / جهة التشغيل</label><select id="lW">${opts(ws.map(w => [w.id, w.name + ' – ' + w.job]), o.ws !== 'in' ? o.ws : '')}</select></div><div><label>عدد العبوات</label><input id="lQ" type="number" value="${poQty(o)}"></div><div><label>أجر العبوة</label><input id="lR" type="number" step="any" value="${(b.labor || {})[o.stage === 'planned' ? 'cut' : o.stage] || 0}"></div><div><label>التاريخ</label><input id="lD" type="date" value="${TODAY()}"></div></div><div class="mbtns"><button class="ok" onclick="poLaborSave('${id}')">حفظ</button><button class="sec" onclick="poView('${id}')">رجوع</button></div>`);
}
function poLaborSave(id) { const o = byId('porders', id); const q = Math.round(+$('#lQ').value || 0), rate = +$('#lR').value || 0; if (q <= 0) return toast('اكتب عدد العبوات.', 1); const l = { id: uid('WL'), date: $('#lD').value || TODAY(), ts: Date.now(), worker: $('#lW').value, porder: id, stage: $('#lSt').value, qty: q, rate, amount: r2(q * rate) }; put('wlog', l); toast('تم تسجيل ' + num(q) + ' عبوة لـ ' + nameOf('workers', l.worker) + ' = ' + money(l.amount) + ' ' + CUR); poView(id); }
function poReceive(id) {
  const o = byId('porders', id); const locs = DB.locations.filter(l => l.kind !== 'returns').map(l => [l.id, l.name]);
  const lot = o.lot || ('LOT-' + String(o.no || '').replace(/[^\d]/g, '')); const ex = new Date(TODAY() + 'T12:00:00'); ex.setMonth(ex.getMonth() + (+MF().shelfM || 24)); const exp = o.exp || ex.toISOString().slice(0, 10);
  modal('استلام إنتاج تام – ' + o.no, `<div class="frm"><div style="grid-column:1/-1"><label>يدخل مخزن</label><select id="rL">${opts(locs, MF().fgLoc || 'BWS')}</select></div><div><label>رقم التشغيلة (Batch / LOT)</label><input id="rLot" value="${esc(lot)}"></div><div><label>تاريخ انتهاء الصلاحية</label><input id="rExp" type="date" value="${esc(exp)}"></div></div><table class="t" style="margin-top:8px"><tr><th>العبوة</th><th>المتبقي</th><th>المستلم الآن</th></tr>${o.lines.map(([it, q]) => { const rem = q - ((o.recv || {})[it] || 0); return `<tr><td>${esc((byId('items', it) || {}).size || it)}</td><td>${num(rem)}</td><td><input class="rq" data-i="${it}" type="number" value="${Math.max(0, rem)}" style="width:80px"></td></tr>`; }).join('')}</table><div class="muted">يُطبع رقم التشغيلة وتاريخ الصلاحية على الليبل، ويُصرف المخزون بنظام FEFO (الأقرب انتهاءً أولًا). وتُحدَّث تكلفة العبوة بالمتوسط المرجح، والعبوات الأكبر تُحمَّل بنسبة حجمها.</div><div class="mbtns"><button class="ok" onclick="poReceiveSave('${id}')">تأكيد الاستلام</button><button class="sec" onclick="poView('${id}')">رجوع</button></div>`, true);
}
function poReceiveSave(id) {
  const o = byId('porders', id); const loc = $('#rL').value; const lot = ($('#rLot').value || '').trim(), exp = $('#rExp').value; if (!lot) return toast('اكتب رقم التشغيلة.', 1); if (!exp) return toast('اختر تاريخ انتهاء الصلاحية.', 1);
  const got = $$('.rq').map(i => [i.dataset.i, Math.round(+i.value || 0)]).filter(l => l[1] > 0); if (!got.length) return toast('اكتب الكميات المستلمة.', 1);
  const recv = { ...(o.recv || {}) }; got.forEach(([it, q]) => recv[it] = (recv[it] || 0) + q);
  const o2 = { ...o, recv, lot, exp }; const tot = poCost(o2).total; const eqGot = Object.keys(recv).reduce((a, it) => a + recv[it] * sizeF(it), 0); const unitEq = eqGot ? tot / eqGot : 0; const ts = Date.now(); const ops = [];
  got.forEach(([it, q]) => {
    const item = byId('items', it); const unit = r2(unitEq * sizeF(it)); const old = Math.max(0, itemTotalStock(it)); const nc = r2((old * item.cost + q * unit) / (old + q));
    const bid = 'BL-' + id + '-' + it; if (!byId('batches', bid)) ops.push(['batches', { id: bid, item: it, no: lot, exp, recv: TODAY(), porder: id }]);
    ops.push(['moves', { id: uid('MPR'), date: TODAY(), from: null, to: loc, item: it, batch: bid, qty: q, doc: id, kind: 'prod' }]);
    ops.push(['items', { ...item, cost: nc }]);
  });
  const full = o.lines.every(([it, q]) => (recv[it] || 0) >= q);
  if (full) { o2.stage = 'done'; o2.closed = TODAY(); o2.hist = (o.hist || []).concat([{ st: 'done', ts, by: USER.id }]); }
  ops.push(['porders', o2]); putMany(ops);
  const n = got.reduce((a, l) => a + l[1], 0); toast('تم استلام ' + num(n) + ' عبوة (تشغيلة ' + lot + ') في ' + nameOf('locations', loc) + (full ? ' واكتمل الأمر.' : '.'));
  DEEB.notify('✅ استلام إنتاج تام – ' + o.no + '\n' + nameOf('models', o.model) + ' – ' + o.color + '\nالتشغيلة: ' + lot + ' – صلاحية حتى ' + exp + '\nالكمية: ' + num(n) + ' عبوة في ' + nameOf('locations', loc)); poView(id);
}
function poMatRet(id) { const o = byId('porders', id); const issued = {}; DB.matmoves.filter(m => m.ref === id).forEach(m => issued[m.mat] = (issued[m.mat] || 0) - m.qty);
  modal('رد خامات زائدة من ' + o.no, `<table class="t" id="mret"><tr><th>الخامة</th><th>المصروف للأمر</th><th>المرتجع للمخزن</th></tr>${Object.entries(issued).filter(([, q]) => q > 0).map(([m, q]) => `<tr data-m="${m}"><td>${esc(nameOf('materials', m))}</td><td>${num(r3(q))}</td><td><input type="number" step="any" style="width:90px" value="0"></td></tr>`).join('')}</table><div class="mbtns"><button class="ok" onclick="poMatRetSave('${id}')">حفظ</button><button class="sec" onclick="poView('${id}')">رجوع</button></div>`); }
function poMatRetSave(id) { const ts = Date.now(); const ops = []; $$('#mret tr[data-m]').forEach(tr => { const q = +$('input', tr).value || 0; if (q > 0) { const m = tr.dataset.m; const last = DB.matmoves.filter(x => x.ref === id && x.mat === m).pop(); ops.push(['matmoves', { id: uid('MM'), date: TODAY(), ts, mat: m, qty: q, kind: 'ret', ref: id, cost: last ? last.cost : 0, note: 'رد خامات زائدة' }]); } }); if (!ops.length) return toast('لم تُكتب كميات.', 1); putMany(ops); toast('تم رد الخامات إلى المخزن.'); poView(id); }
function poCloseO(id) { const o = byId('porders', id); put('porders', { ...o, stage: 'closed', hist: (o.hist || []).concat([{ st: 'closed', ts: Date.now(), by: USER.id }]) }); closeM(); toast('تم إقفال الأمر ' + o.no); render(); }
function poPrint(id) {
  const o = byId('porders', id); const b = bomOf(o.model); const q = poEq(o); const w = b ? 1 + (+b.waste || 0) / 100 : 1;
  const body = companyBlock() + `<h2>كارتة تشغيل رقم ${esc(o.no)}</h2><div class="meta">المنتج: <b>${esc(nameOf('models', o.model))}</b> – النوع: <b>${esc(o.color)}</b> – التاريخ: ${esc(o.date)} – التسليم: ${esc(o.due || '')} – التنفيذ: ${o.ws === 'in' ? 'داخل المصنع' : esc(nameOf('workers', o.ws))}</div>`
    + tableHTML([{ t: 'العبوة', k: 's' }, { t: 'الكمية', k: 'q' }], o.lines.map(([it, x]) => ({ s: (byId('items', it) || {}).size || it, q: x })), { s: 'الإجمالي', q })
    + (b ? '<h3>الخامات المطلوبة</h3>' + tableHTML([{ t: 'الخامة', k: 'n' }, { t: 'للعبوة', k: 'p' }, { t: 'الإجمالي شامل الهالك', k: 't' }], b.lines.map(([m, x]) => { const md = byId('materials', m) || {}; return { n: md.name, p: num(x) + ' ' + (md.unit || ''), t: num(r2(x * q * w)) + ' ' + (md.unit || '') }; })) : '')
    + '<h3>المراحل</h3>' + tableHTML([{ t: 'المرحلة', k: 'l' }, { t: 'المسؤول', k: 'w' }, { t: 'تاريخ الاستلام', k: 'a' }, { t: 'تاريخ التسليم', k: 'b' }, { t: 'التوقيع', k: 'c' }], STAGES().map(([k, l]) => ({ l, w: '', a: '', b: '', c: '' })));
  openPrint('كارتة تشغيل ' + o.no, body);
}

/* ===== العمال ومصانع التشغيل للغير ===== */
R.workers = () => {
  mfgEnsure(); const tab = PSTATE.wtab || 'list';
  const tabs = mfgTabs('wtab', [['list', 'العمال ومصانع التشغيل وأرصدتهم'], ['att', 'الحضور اليومي'], ['prod', 'الإنتاج بالعبوة'], ['pay', 'سداد الأجور والسلف']], tab);
  const btns = `<button class="sm" onclick="wkNew()">+ عامل / مصنع تشغيل</button> <button class="sm" onclick="PSTATE.wtab='att';render()">الحضور اليوم</button>`;
  if (tab === 'att') return tabs + attHTML();
  if (tab === 'prod') { const rows = DB.wlog.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).map(l => ({ ...l, wn: nameOf('workers', l.worker), pn: (byId('porders', l.porder) || {}).no || '', sn: stName(l.stage) }));
    return tabs + dtable('wlog', 'الإنتاج المسجل بالعبوة', [{ t: 'التاريخ', k: 'date' }, { t: 'العامل / جهة التشغيل', k: 'wn' }, { t: 'أمر التشغيل', k: 'pn' }, { t: 'المرحلة', k: 'sn' }, { t: 'العبوات', k: 'qty', n: 1 }, { t: 'أجر العبوة', k: 'rate', m: 1 }, { t: 'المستحق', k: 'amount', m: 1 }], rows, { foot: { qty: rows.reduce((a, r) => a + r.qty, 0), amount: r2(rows.reduce((a, r) => a + r.amount, 0)) } }); }
  if (tab === 'pay') { const rows = DB.wpays.slice().reverse().map(p => ({ ...p, wn: nameOf('workers', p.worker), an: nameOf('accounts', p.acct), kn: p.kind === 'advance' ? 'سلفة' : 'أجر' }));
    return tabs + dtable('wpay', 'سداد الأجور والسلف', [{ t: 'الرقم', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'العامل / جهة التشغيل', k: 'wn' }, { t: 'النوع', k: 'kn' }, { t: 'المبلغ', k: 'amount', m: 1 }, { t: 'من خزينة', k: 'an' }, { t: 'بيان', k: 'note' }], rows, { foot: { amount: r2(rows.reduce((a, r) => a + r.amount, 0)) } }); }
  const rows = DB.workers.map(w => ({ ...w, kn: w.kind === 'ext' ? 'مصنع تشغيل للغير' : 'عامل بالمصنع', pn: { day: 'يومية', piece: 'بالعبوة', both: 'يومية + عبوة' }[w.pay] || w.pay, earned: workerEarned(w.id), paid: workerPaid(w.id), bal: workerBal(w.id) }));
  return tabs + `<div class="kpis">${kpi('عمال المصنع', num(rows.filter(r => r.kind === 'in').length))}${kpi('مصانع تشغيل للغير', num(rows.filter(r => r.kind === 'ext').length))}${kpi('إجمالي المستحق الآن', money(r2(rows.reduce((a, r) => a + Math.max(0, r.bal), 0))))}</div>`
    + dtable('wks', 'العمال ومصانع التشغيل للغير', [{ t: 'الاسم', k: 'name' }, { t: 'النوع', k: 'kn' }, { t: 'الوظيفة', k: 'job' }, { t: 'نظام الأجر', k: 'pn' }, { t: 'اليومية', k: 'wage', m: 1 }, { t: 'المكتسب', k: 'earned', m: 1 }, { t: 'المدفوع', k: 'paid', m: 1 }, { t: 'الرصيد المستحق', k: 'bal', f: r => `<b style="color:${r.bal > 0 ? '#c62828' : '#2e7d32'}">${money(r.bal)}</b>` }, { t: '', f: r => `<button class="sm" onclick="wkPay('${r.id}')">سداد</button> <button class="sm sec" onclick="wkStmt('${r.id}')">كشف</button> <button class="sm sec" onclick="wkNew('${r.id}')">تعديل</button>` }],
      rows, { btns, foot: { earned: r2(rows.reduce((a, r) => a + r.earned, 0)), paid: r2(rows.reduce((a, r) => a + r.paid, 0)) } });
};
const WK_F = () => [{ k: 'name', t: 'الاسم', req: 1, wide: 1 }, { k: 'kind', t: 'النوع', type: 'select', opts: [['in', 'عامل بالمصنع'], ['ext', 'مصنع تشغيل للغير']] }, { k: 'job', t: 'الوظيفة / التخصص', req: 1 }, { k: 'pay', t: 'نظام الأجر', type: 'select', opts: [['day', 'يومية'], ['piece', 'بالعبوة'], ['both', 'يومية + عبوة']] }, { k: 'wage', t: 'اليومية', type: 'number' }, { k: 'otRate', t: 'أجر ساعة الإضافي', type: 'number', def: MF().otRate }, { k: 'sahraRate', t: 'أجر السهرة', type: 'number', def: MF().sahraRate }, { k: 'phone', t: 'الموبايل' }];
function wkNew(id) { mfgEnsure(); const d = id ? byId('workers', id) : null; crudModal('workers', d ? 'تعديل بيانات' : 'عامل / مصنع تشغيل جديدة', WK_F(), d || { id: nextNo('workers', 'W', 2), active: 1, start: TODAY() }); }
function attHTML() {
  const d = PSTATE.attD || TODAY(); const ws = DB.workers.filter(w => w.kind === 'in' && w.pay !== 'piece' && w.active !== 0);
  const rows = ws.map(w => { const a = DB.watt.find(x => x.date === d && x.worker === w.id) || {}; return `<tr data-w="${w.id}"><td>${esc(w.name)}<br><small class="muted">${esc(w.job)} – يومية ${money(w.wage)}</small></td><td><select class="as">${opts([['p', 'حاضر'], ['h', 'نصف يوم'], ['a', 'غائب']], a.st || 'p')}</select></td><td><input class="ao" type="number" step="any" value="${a.ot || 0}" style="width:70px"></td><td><select class="ah">${opts([['0', 'لا'], ['1', 'نعم']], String(a.sahra || 0))}</select></td><td>${a.id ? money(a.amount) : '<span class="muted">لم يُسجَّل</span>'}</td></tr>`; }).join('');
  return `<div class="card"><div class="tbar"><b>الحضور والانصراف والإضافي والسهرات</b><input type="date" value="${d}" onchange="PSTATE.attD=this.value;render()" style="max-width:170px"><button class="sm ok" onclick="attSave('${d}')">حفظ حضور اليوم</button></div><table class="t" id="att"><tr><th>العامل</th><th>الحضور</th><th>ساعات إضافي</th><th>سهرة</th><th>مستحق اليوم</th></tr>${rows}</table><div class="muted" style="margin-top:6px">مستحق اليوم = اليومية (أو نصفها) + ساعات الإضافي × أجر الساعة + أجر السهرة. أصحاب الأجر بالعبوة يُحسب لهم الإنتاج من أوامر التشغيل.</div></div>`;
}
function attSave(d) { const ops = []; $$('#att tr[data-w]').forEach(tr => { const w = byId('workers', tr.dataset.w); const st = $('.as', tr).value, ot = +$('.ao', tr).value || 0, sahra = +$('.ah', tr).value || 0; const base = st === 'a' ? 0 : st === 'h' ? w.wage / 2 : w.wage; ops.push(['watt', { id: 'A' + d + w.id, date: d, worker: w.id, st, ot: st === 'a' ? 0 : ot, sahra: st === 'a' ? 0 : sahra, amount: r2(base + (st === 'a' ? 0 : ot * (w.otRate || 0) + sahra * (w.sahraRate || 0))), by: USER.id }]); }); putMany(ops); toast('تم حفظ حضور يوم ' + d + ' (' + ops.length + ' عامل).'); render(); }
function wkPay(id) { const w = byId('workers', id); modal('سداد أجر / سلفة: ' + w.name, `<p>الرصيد المستحق الآن: <b>${money(workerBal(id))}</b> ${CUR}</p>` + formHTML([{ k: 'kind', t: 'النوع', type: 'select', opts: [['week', 'أجر'], ['advance', 'سلفة']] }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1, def: Math.max(0, workerBal(id)) }, { k: 'acct', t: 'من خزينة / حساب', type: 'select', opts: DB.accounts.map(a => [a.id, a.name]), def: MF().payAcct }, { k: 'note', t: 'البيان', wide: 1, def: 'أجر الأسبوع' }]) + `<div class="mbtns"><button class="ok" onclick="wkPaySave('${id}')">حفظ وطباعة الإيصال</button></div>`); }
function wkPaySave(id) { try { const o = readForm([{ k: 'kind' }, { k: 'amount', type: 'number', req: 1, t: 'المبلغ' }, { k: 'acct' }, { k: 'note' }]); const w = byId('workers', id); const no = nextNo('wpays', 'أجر-', 4); const ts = Date.now(); const p = { id: uid('WP'), no, date: TODAY(), ts, worker: id, amount: o.amount, acct: o.acct, kind: o.kind, note: o.note, by: USER.id }; putMany([['wpays', p], ['treasury', { id: uid('T'), date: p.date, ts, acct: o.acct, dir: -1, amount: o.amount, cat: o.kind === 'advance' ? 'سلف عمال الإنتاج' : 'أجور عمال الإنتاج', ref: id, note: w.name }]]); closeM(); toast('تم السداد ' + no); openPrint('إيصال صرف ' + no, companyBlock() + `<h2>إيصال صرف ${o.kind === 'advance' ? 'سلفة' : 'أجر'} رقم ${no}</h2><div class="meta">صُرف إلى: <b>${esc(w.name)}</b> (${esc(w.job)}) مبلغ <b>${money(o.amount)} ${CUR}</b> من ${esc(nameOf('accounts', o.acct))} – ${esc(o.note || '')} – التاريخ ${p.date}</div><div class="meta">الرصيد المتبقي بعد السداد: ${money(workerBal(id))} ${CUR}</div><div style="display:flex;justify-content:space-between;margin-top:40px"><span>توقيع المستلم: ..................</span><span>توقيع أمين الخزينة: ..................</span></div>`); render(); } catch (e) { toast(e.message, 1); } }
function wkStmt(id) { const w = byId('workers', id); const tx = [];
  DB.watt.filter(a => a.worker === id).forEach(a => tx.push({ date: a.date, d: (a.st === 'a' ? 'غياب' : a.st === 'h' ? 'نصف يوم' : 'حضور') + (a.ot ? ' + إضافي ' + a.ot + ' س' : '') + (a.sahra ? ' + سهرة' : ''), c: a.amount, p: 0 }));
  DB.wlog.filter(l => l.worker === id).forEach(l => tx.push({ date: l.date, d: 'إنتاج ' + stName(l.stage) + ' – ' + ((byId('porders', l.porder) || {}).no || '') + ' – ' + num(l.qty) + ' عبوة × ' + money(l.rate), c: l.amount, p: 0 }));
  DB.wpays.filter(p => p.worker === id).forEach(p => tx.push({ date: p.date, d: (p.kind === 'advance' ? 'سلفة ' : 'صرف أجر ') + p.no, c: 0, p: p.amount }));
  tx.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0); let bal = 0; tx.forEach(x => { bal = r2(bal + x.c - x.p); x.b = bal; });
  const cols = [{ t: 'التاريخ', k: 'date' }, { t: 'البيان', k: 'd' }, { t: 'مستحق', k: 'c', m: 1 }, { t: 'مدفوع', k: 'p', m: 1 }, { t: 'الرصيد', k: 'b', m: 1 }];
  modal('كشف حساب: ' + w.name, tableHTML(cols, tx) + `<div class="mbtns"><button onclick="openPrint('كشف حساب ${esc(w.name)}',companyBlock()+'<h2>كشف حساب ${esc(w.name)}</h2>'+$('#mbox table').outerHTML)">🖨 طباعة</button><button class="sec" onclick="exportXLS(window._wtt,window._wcols,window._wtx)">⬇ إكسيل</button></div>`, true); window._wtx = tx; window._wcols = cols; window._wtt = 'كشف حساب ' + w.name; }

/* ===== حسابات الموردين: فواتير الخامات تدخل كشف حساب المورد ===== */
(function () {
  const base = supTx;
  supTx = function (sid) {
    const out = base(sid); if (!DB.mgrns || !DB.mgrns.some(g => g.sup === sid)) return out;
    DB.mgrns.forEach(g => { if (g.sup === sid) out.push({ date: g.date, desc: 'فاتورة خامات ' + g.no + (g.supInv ? ' – فاتورة المورد ' + g.supInv : ''), debit: 0, credit: g.total, due: addD(g.date, (byId('suppliers', sid) || {}).terms || 0) }); });
    out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0); let bal = 0; out.forEach(x => { bal = r2(bal + x.credit - x.debit); x.bal = bal; }); return out;
  };
})();

/* ===== الاسم والشعار من بيانات الشركة ===== */
function mfgBrand() { try { const c = S().company; const a = $('#coName'), b = $('#coName2'); if (a) a.textContent = c.name; if (b) b.textContent = c.name; document.title = 'اللمسة – ' + SYS.name + ' | ' + c.name; } catch (e) { } }
(function wait() { if (DB && DB.settings && DB.settings[0]) { mfgEnsure(); mfgBrand(); onData(() => mfgBrand()); } else setTimeout(wait, 200); })();

/* ===== المساعد الذكي: أسئلة التصنيع ===== */
window.DEEB_EXTRA_TASKS = [
  { title: 'إنشاء أمر تشغيل جديد', q: ['امر تشغيل', 'أمر تشغيل جديد', 'تشغيل منتج', 'انتاج منتج', 'عايز اشغل', 'ابدأ انتاج'], pages: ['porders'], steps: ['افتح شاشة «{page}».', 'اضغط «+ أمر تشغيل جديد» واختر المنتج والنوع وجهة التنفيذ (داخل المصنع أو لدى مصنع تشغيل للغير).', 'اكتب كمية كل عبوة، وسيعرض النظام الخامات المطلوبة ورصيدها.', 'احفظ الأمر ثم اضغط «صرف الخامات من بطاقة التكلفة» لبدء وزن الخامات.'] },
  { title: 'استلام إنتاج تام في مخزن البيع', q: ['استلام انتاج', 'الانتاج خلص', 'دخل الجاهز المخزن', 'استلام من المعمل', 'انتاج تام'], pages: ['porders'], steps: ['افتح شاشة «{page}» ثم افتح أمر التشغيل.', 'اضغط «استلام إنتاج تام في المخزن» واختر المخزن (مخزن الجملة افتراضيًا).', 'اكتب الكمية المستلمة لكل عبوة وأكّد؛ فتظهر العبوات فورًا للبيع وتتحدث تكلفتها.'] },
  { title: 'تسجيل حضور العمال والإضافي والسهرات', q: ['حضور', 'غياب', 'اضافي', 'سهره', 'يوميه العمال', 'حضور العمال'], pages: ['workers'], steps: ['افتح شاشة «{page}» ثم تبويب «الحضور اليومي».', 'اختر التاريخ، وحدد لكل عامل: حاضر أو نصف يوم أو غائب، وساعات الإضافي والسهرة.', 'اضغط «حفظ حضور اليوم».'] },
  { title: 'صرف أجر عامل أو سلفة', q: ['قبض العمال', 'صرف اجر', 'سلفه عامل', 'مرتبات العمال', 'حساب ورشه'], pages: ['workers'], steps: ['افتح شاشة «{page}».', 'اضغط «سداد» أمام العامل أو جهة التشغيل، واختر أجر أو سلفة والخزينة.', 'احفظ، وسيُطبع إيصال الصرف ويُخصم المبلغ من الخزينة.'] },
  { title: 'شراء خامات من مورد', q: ['شراء خامات', 'زيوت', 'فاتوره خامات', 'عبوات', 'ليبل', 'سوست'], pages: ['materials'], steps: ['افتح شاشة «{page}».', 'اضغط «+ فاتورة شراء خامات» واختر المورد واكتب البنود والأسعار.', 'اكتب المدفوع الآن إن وُجد؛ والباقي يُضاف لحساب المورد.'] },
  { title: 'حساب تكلفة العبوة وهامش الربح', q: ['تكلفه القطعه', 'بطاقه تكلفه', 'هامش الربح', 'القطعه بتتكلف كام'], pages: ['bom'], steps: ['افتح شاشة «{page}».', 'اضغط «تعديل البطاقة» للمنتج واكتب خامات العبوة وأجر كل مرحلة والمصاريف غير المباشرة.', 'يعرض الجدول تكلفة العبوة وهامش الربح على سعر الجملة.'] }];

/* تنسيق الجداول داخل النوافذ المنبثقة */
(function () { const st = document.createElement('style'); st.textContent = '#mbox table:not(.t){width:100%;border-collapse:collapse;margin:6px 0;font-size:13px}#mbox table:not(.t) th{background:#f3e3ee;color:#41163a;padding:6px;border:1px solid #e8d2e1;text-align:right}#mbox table:not(.t) td{padding:5px 6px;border:1px solid #eee}#mbox table:not(.t) tfoot td{font-weight:bold;background:#f6fafb}'; document.head.appendChild(st); })();

/* ===== بيانات الترخيص والتعاقد (license.json يُكتب عند تسطيب البرنامج لكل عميل) ===== */
let LIC = null;
fetch('license.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(l => { LIC = l; licShow(); }).catch(() => { });
function licShow() {
  if (!LIC) return;
  const demo = /demo/i.test(LIC.contractNo || '');
  const box = $('#licBox'); if (box) box.innerHTML = `<div style="margin:10px auto 4px;max-width:520px;border:1px solid #e8d2e1;background:#f3f8f9;border-radius:10px;padding:8px 12px;font-size:12.5px;line-height:1.8">${demo ? '<b>نسخة عرض وتدريب ببيانات تجريبية</b>' : `مرخّص لـ: <b>${esc(LIC.client)}</b><br>رقم التعاقد: <b>${esc(LIC.contractNo)}</b> – تاريخ التعاقد: ${esc(LIC.date || '')} – الباقة: ${esc(LIC.package || '')}`}</div>`;
  const sd = $('#licSide'); if (sd) sd.textContent = demo ? 'نسخة عرض وتدريب' : 'مرخّص لـ ' + LIC.client + ' – عقد ' + LIC.contractNo;
}
function licAbout() {
  const l = LIC || {};
  modal('عن البرنامج والترخيص', `<div style="text-align:center"><img src="logo.svg" style="width:110px"><h2 style="margin:6px 0">اللمسة – ELLAMSA ERP SYSTEM</h2><div class="muted">نظام مصانع مستحضرات التجميل مع الجملة والتوزيع والبيع – ضمن أنظمة DEEB ERP – الإصدار ${esc(SYS.ver)}</div></div>`
    + tableHTML([{ t: 'البيان', k: 'a' }, { t: 'القيمة', k: 'b' }], [{ a: 'مرخّص لـ', b: l.client || '—' }, { a: 'رقم التعاقد', b: l.contractNo || '—' }, { a: 'تاريخ التعاقد', b: l.date || '—' }, { a: 'الباقة', b: l.package || '—' }, { a: 'عدد الأجهزة المرخّصة', b: l.devices || '—' }, { a: 'الضمان حتى', b: l.warranty || '—' }, { a: 'المسؤول عن التنفيذ', b: l.engineer || '—' }, { a: 'الدعم الفني', b: 'واتساب ' + DEV.whatsapp + ' – ' + DEV.email }])
    + `<div style="margin-top:10px">${devHTMLf()}</div>`, true);
}
(function () { const base = R.settings; R.settings = () => `<div class="card" style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><img src="logo.svg" style="width:46px"><div style="flex:1"><b>اللمسة – ELLAMSA ERP SYSTEM</b><div class="muted">${LIC && !/demo/i.test(LIC.contractNo || '') ? 'مرخّص لـ ' + esc(LIC.client) + ' – رقم التعاقد ' + esc(LIC.contractNo) : 'نسخة عرض وتدريب'}</div></div><button class="sm" onclick="licAbout()">عن البرنامج والترخيص</button></div>` + base(); })();
