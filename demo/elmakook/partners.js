/* ELMAKOOK ERP SYSTEM – وحدة الشركاء والمسحوبات
   الشراكة قد تكون في المصنع وحده، أو في مكتب الجملة وحده، أو في الاثنين معًا، ولكل شريك نسبة مستقلة في كل نشاط.
   - رأس مال كل شريك في كل نشاط (افتتاحي + زيادات – تخفيضات)
   - المسحوبات النقدية من أي خزينة أو بنك، والمسحوبات العينية (بضاعة بسعر التكلفة تُخصم من المخزون)
   - توزيع صافي الربح على الشركاء حسب نسبة كل منهم في كل نشاط، وكشف حساب جاري لكل شريك
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
(function () {
  const at = PAGES.findIndex(p => p[0] === 'profits');
  PAGES.splice(at < 0 ? PAGES.length - 1 : at + 1, 0, ['partners', '🤝', 'الشركاء والمسحوبات', 'gm accountant']);
})();
const ENTS = [['mfg', 'المصنع / الورشة'], ['trade', 'مكتب الجملة والتوزيع والمحلات']];
const entName = k => k === 'all' ? 'النشاطان معًا' : ((ENTS.find(e => e[0] === k) || [])[1] || k);
const PKIND = { cap: 'زيادة رأس مال', capout: 'تخفيض رأس مال', draw: 'مسحوبات نقدية', goods: 'مسحوبات بضاعة (بالتكلفة)', profit: 'نصيب من الأرباح', loss: 'نصيب من الخسائر' };
const PCFG = () => S().partners || { mfgPct: 40 };
function ptEnsure() { ['partners', 'pshares', 'ptx', 'pdist'].forEach(c => { if (!DB[c]) DB[c] = []; }); }
const pShares = pid => DB.pshares.filter(s => s.partner === pid && +s.pct > 0);
const pShare = (pid, ent) => +((DB.pshares.find(s => s.partner === pid && s.ent === ent) || {}).pct || 0);
/* أرصدة الشريك في نشاط معيّن (أو كل الأنشطة): رأس المال – الجاري (أرباح ناقص مسحوبات) */
function pBal(pid, ent) {
  const sh = DB.pshares.filter(s => s.partner === pid && (!ent || s.ent === ent));
  const tx = DB.ptx.filter(t => t.partner === pid && (!ent || t.ent === ent));
  const sum = k => r2(tx.filter(t => t.kind === k).reduce((a, t) => a + t.amount, 0));
  const capital = r2(sh.reduce((a, s) => a + (+s.capital || 0), 0) + sum('cap') - sum('capout'));
  const profit = r2(sum('profit') - sum('loss')), draws = r2(sum('draw') + sum('goods'));
  return { capital, profit, draws, cur: r2(profit - draws), total: r2(capital + profit - draws) };
}
/* صافي ربح الشركة للفترة بنفس طريقة الحسابات العامة: مجمل الربح – المصروفات – عمولات البطاقات – الهالك */
function coNet(from, to) {
  const sl = DB.sales.filter(s => s.date >= from && s.date <= to); const T = totals(sl);
  const ex = DB.expenses.filter(e => e.date >= from && e.date <= to).reduce((a, e) => a + e.amount, 0);
  const ws = DB.waste.filter(w => w.date >= from && w.date <= to).reduce((a, w) => a + w.cost, 0);
  const visa = r2(sl.reduce((a, s) => a + (s.kind === 'R' ? -1 : 1) * ((s.pays || {}).visa || 0), 0) * 0.015);
  return { sales: T.net, gross: T.profit, ex: r2(ex), visa, ws: r2(ws), net: r2(T.profit - ex - visa - ws) };
}

R.partners = () => {
  ptEnsure(); const tab = PSTATE.prtab || 'list';
  const tabs = `<div class="tabs">${[['list', 'الشركاء ونسبهم وأرصدتهم'], ['tx', 'المسحوبات والحركات'], ['dist', 'توزيع الأرباح'], ['cfg', 'إعدادات الشراكة']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="PSTATE.prtab='${k}';render()">${l}</button>`).join('')}</div>`;
  const m0 = TODAY().slice(0, 7);
  if (tab === 'list') {
    const rows = DB.partners.map(p => { const b = pBal(p.id); return { id: p.id, name: p.name, phone: p.phone || '', mfg: pShare(p.id, 'mfg'), trade: pShare(p.id, 'trade'), capital: b.capital, profit: b.profit, draws: b.draws, cur: b.cur, total: b.total }; });
    const drM = r2(DB.ptx.filter(t => (t.kind === 'draw' || t.kind === 'goods') && t.date.startsWith(m0)).reduce((a, t) => a + t.amount, 0));
    const sumE = e => DB.pshares.filter(s => s.ent === e).reduce((a, s) => a + (+s.pct || 0), 0);
    const warn = ENTS.filter(([e]) => { const t = sumE(e); return t > 0 && Math.abs(t - 100) > 0.01; }).map(([e, l]) => `<div class="card" style="background:#fff4dc;border-right:4px solid #d9961a;margin-bottom:10px">⚠️ مجموع نسب الشركاء في «${l}» = ${r2(sumE(e))}% وليس 100%. راجع النسب من زر «تعديل».</div>`).join('');
    return tabs + `<div class="kpis">${kpi('عدد الشركاء', num(DB.partners.length), ENTS.map(([e, l]) => l.split(' ')[0] + ': ' + DB.pshares.filter(s => s.ent === e && s.pct > 0).length).join(' – '))}${kpi('إجمالي رؤوس الأموال', money(rows.reduce((a, r) => a + r.capital, 0)), 'المصنع ' + money(DB.partners.reduce((a, p) => a + pBal(p.id, 'mfg').capital, 0)) + ' – الجملة ' + money(DB.partners.reduce((a, p) => a + pBal(p.id, 'trade').capital, 0)))}${kpi('مسحوبات هذا الشهر', money(drM), 'نقدية وبضاعة', drM ? 'o' : '')}${kpi('صافي جاري الشركاء', money(rows.reduce((a, r) => a + r.cur, 0)), 'الأرباح الموزعة ناقص المسحوبات', rows.some(r => r.cur < 0) ? 'r' : 'g')}</div>` + warn
      + dtable('prt', 'الشركاء ونسبهم وأرصدتهم', [{ t: 'الشريك', k: 'name' }, { t: 'الموبايل', k: 'phone' }, { t: 'نسبته في المصنع %', k: 'mfg', n: 1 }, { t: 'نسبته في الجملة %', k: 'trade', n: 1 }, { t: 'رأس المال', k: 'capital', m: 1 }, { t: 'أرباح موزعة', k: 'profit', m: 1 }, { t: 'المسحوبات', k: 'draws', m: 1 }, { t: 'الجاري', k: 'cur', m: 1, f: r => `<b class="${r.cur < 0 ? 'dn' : 'up'}">${money(r.cur)}</b>` }, { t: 'إجمالي حقوقه', k: 'total', m: 1 }, { t: '', k: '', f: r => `<button class="sm" onclick="ptDraw('${r.id}')">سحب</button> <button class="sec sm" onclick="ptCap('${r.id}')">رأس مال</button> <button class="sec sm" onclick="ptStmt('${r.id}')">كشف</button> <button class="sec sm" onclick="ptEdit('${r.id}')">تعديل</button>` }], rows, { foot: Object.assign({ name: 'الإجمالي' }, sumBy(rows, ['capital', 'profit', 'draws', 'cur', 'total'])), btns: `<button class="sm" onclick="ptEdit()">+ شريك</button>` });
  }
  if (tab === 'tx') {
    const fe = PSTATE.pte || '', fp = PSTATE.ptp || '';
    const list = DB.ptx.filter(t => (!fe || t.ent === fe) && (!fp || t.partner === fp)).slice().sort((a, b) => b.ts - a.ts);
    const byP = {}; list.filter(t => t.kind === 'draw' || t.kind === 'goods').forEach(t => byP[t.partner] = (byP[t.partner] || 0) + t.amount);
    return tabs + `<div class="card" style="margin-bottom:12px"><div class="tbar"><span>النشاط</span><select onchange="PSTATE.pte=this.value;render()">${opts(ENTS, fe, 'كل الأنشطة')}</select><span>الشريك</span><select onchange="PSTATE.ptp=this.value;render()">${opts(DB.partners.map(p => [p.id, p.name]), fp, 'كل الشركاء')}</select><button onclick="ptDraw(PSTATE.ptp||'')">+ مسحوبات نقدية</button><button class="sec" onclick="ptGoods(PSTATE.ptp||'')">+ مسحوبات بضاعة</button></div></div>
      <div class="grid g23"><div class="card"><h3>المسحوبات حسب الشريك</h3>${bars(Object.entries(byP).map(([k, v]) => ({ l: nameOf('partners', k), v })))}</div>`
      + dtable('ptx', 'حركات الشركاء', [{ t: 'الرقم', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'الشريك', k: 'p' }, { t: 'النشاط', k: 'e' }, { t: 'النوع', k: 'k' }, { t: 'المبلغ', k: 'amount', m: 1 }, { t: 'الخزينة / المخزن', k: 'acct' }, { t: 'البيان', k: 'note' }], list.map(t => ({ no: t.no, date: t.date, p: nameOf('partners', t.partner), e: entName(t.ent), k: PKIND[t.kind], amount: t.amount, acct: t.acct ? nameOf('accounts', t.acct) : t.loc ? nameOf('locations', t.loc) : '—', note: t.note || '' })), { foot: { no: 'إجمالي المسحوبات', amount: r2(list.filter(t => t.kind === 'draw' || t.kind === 'goods').reduce((a, t) => a + t.amount, 0)) } }) + '</div>';
  }
  if (tab === 'dist') {
    const from = PSTATE.pdf || m0 + '-01', to = PSTATE.pdt || TODAY(), ent = PSTATE.pde || 'trade';
    const N = coNet(from, to); const pct = ent === 'mfg' ? +PCFG().mfgPct : ent === 'trade' ? 100 - PCFG().mfgPct : 100;
    const sug = r2(N.net * pct / 100); const amt = PSTATE.pda != null ? PSTATE.pda : sug;
    const lines = ptLines(ent, amt);
    const done = DB.pdist.slice().sort((a, b) => b.ts - a.ts);
    const over = DB.pdist.filter(d => (d.ent === ent || d.ent === 'all' || ent === 'all') && !(d.to < from || d.from > to));
    return tabs + `<div class="grid g2"><div class="card"><h3>1) الفترة والنشاط</h3><div class="tbar"><span>من</span><input type="date" value="${from}" onchange="PSTATE.pdf=this.value;PSTATE.pda=null;render()" style="width:150px"><span>إلى</span><input type="date" value="${to}" onchange="PSTATE.pdt=this.value;PSTATE.pda=null;render()" style="width:150px"></div>
      <div class="tbar"><span>النشاط</span><select onchange="PSTATE.pde=this.value;PSTATE.pda=null;render()">${opts(ENTS.concat([['all', 'النشاطان معًا (شراكة واحدة بنفس النسب)']]), ent)}</select></div>
      ${tableHTML([{ t: 'البند', k: 'a' }, { t: 'المبلغ', k: 'b' }], [{ a: 'صافي المبيعات', b: money(N.sales) }, { a: 'مجمل الربح', b: money(N.gross) }, { a: 'المصروفات التشغيلية', b: '(' + money(N.ex) + ')' }, { a: 'عمولات البطاقات (تقديري 1.5%)', b: '(' + money(N.visa) + ')' }, { a: 'الهالك والتالف', b: '(' + money(N.ws) + ')' }, { a: '= صافي ربح الشركة للفترة', b: money(N.net) }, { a: '◄ نصيب «' + entName(ent) + '» (' + pct + '%)', b: money(sug) }])}
      <div class="muted">نصيب المصنع من صافي الربح ${PCFG().mfgPct}% ونصيب الجملة ${100 - PCFG().mfgPct}% (يُعدَّل من «إعدادات الشراكة»). الربح المقترح قابل للتعديل قبل الاعتماد، والخسارة تُوزَّع بالنسب نفسها.</div></div>
      <div class="card"><h3>2) المبلغ المعتمد للتوزيع وأنصبة الشركاء</h3><div class="tbar"><span>المبلغ المعتمد</span><input type="number" step="any" value="${amt}" onchange="PSTATE.pda=+this.value;render()" style="width:170px"><button class="sec sm" onclick="PSTATE.pda=null;render()">المقترح</button></div>
      ${lines.length ? tableHTML([{ t: 'الشريك', k: 'n' }, { t: 'النسبة', k: 'p' }, { t: 'النصيب', k: 'v' }, { t: 'جاريه بعد التوزيع', k: 'c' }], lines.map(l => ({ n: nameOf('partners', l[0]), p: l[1] + '%', v: money(l[2]), c: money(r2(pBal(l[0], ent === 'all' ? null : ent).cur + l[2])) }))) : '<div class="muted">لا يوجد شركاء بنسب في هذا النشاط. أضف النسب من تبويب «الشركاء».</div>'}
      ${over.length ? `<div style="background:#fff4dc;border-radius:6px;padding:6px 10px;margin:6px 0">⚠️ يوجد توزيع سابق يتداخل مع هذه الفترة: ${over.map(d => d.no + ' (' + d.from + ' إلى ' + d.to + ')').join('، ')}</div>` : ''}
      <div class="mbtns"><button class="ok" ${lines.length ? '' : 'disabled'} onclick="ptDistSave()">اعتماد التوزيع وإضافته لجاري الشركاء</button></div></div></div>`
      + dtable('pdist', 'توزيعات الأرباح المعتمدة', [{ t: 'الرقم', k: 'no' }, { t: 'التاريخ', k: 'date' }, { t: 'النشاط', k: 'e' }, { t: 'الفترة', k: 'per' }, { t: 'المبلغ الموزع', k: 'amount', m: 1 }, { t: 'الشركاء', k: 'ps' }, { t: 'بواسطة', k: 'by' }, { t: '', k: '', f: r => `<button class="sec sm" onclick="ptDistPrint('${r.id}')">🖨</button>` }], done.map(d => ({ id: d.id, no: d.no, date: d.date, e: entName(d.ent), per: d.from + ' إلى ' + d.to, amount: d.amount, ps: d.lines.map(l => nameOf('partners', l[0]) + ' ' + money(l[2])).join(' – '), by: nameOf('users', d.by) })));
  }
  return tabs + `<div class="card" style="max-width:640px"><h3>إعدادات الشراكة</h3>${formHTML([{ k: 'mfgPct', t: 'نصيب المصنع من صافي ربح الشركة %', type: 'number', def: PCFG().mfgPct }, { k: 'dacct', t: 'الخزينة الافتراضية للمسحوبات', type: 'select', opts: DB.accounts.map(a => [a.id, a.name]), def: PCFG().dacct || 'HQ' }])}
    <div class="muted">نصيب مكتب الجملة = 100% ناقص نصيب المصنع. لو الشركاء أنفسهم بنفس النسب في النشاطين، استخدم «النشاطان معًا» عند التوزيع.</div><div class="mbtns"><button class="ok" onclick="ptCfgSave()">حفظ</button></div></div>`;
};
function ptLines(ent, amt) {
  const ps = DB.partners.map(p => [p.id, ent === 'all' ? r2((pShare(p.id, 'mfg') + pShare(p.id, 'trade')) / (DB.pshares.some(s => s.ent === 'mfg' && s.pct > 0) && DB.pshares.some(s => s.ent === 'trade' && s.pct > 0) ? 2 : 1)) : pShare(p.id, ent)]).filter(x => x[1] > 0);
  const out = ps.map(([id, p]) => [id, p, r2(amt * p / 100)]);
  const diff = r2(r2(amt * ps.reduce((a, x) => a + x[1], 0) / 100) - out.reduce((a, l) => a + l[2], 0)); if (out.length && diff) out[0][2] = r2(out[0][2] + diff);
  return out;
}
function ptCfgSave() { try { const o = readForm([{ k: 'mfgPct', type: 'number' }, { k: 'dacct' }]); if (o.mfgPct < 0 || o.mfgPct > 100) throw new Error('النسبة يجب أن تكون بين 0 و100.'); put('settings', Object.assign({}, S(), { partners: Object.assign({}, PCFG(), o) })); toast('تم الحفظ.'); render(); } catch (e) { toast(e.message, 1); } }

/* ===== إضافة / تعديل شريك ونسبه ===== */
function ptEdit(id) {
  ptEnsure(); const p = id ? byId('partners', id) : {}; const sh = e => DB.pshares.find(s => s.partner === id && s.ent === e) || {};
  modal(id ? 'تعديل الشريك: ' + p.name : 'إضافة شريك', formHTML([{ k: 'name', t: 'اسم الشريك', req: 1 }, { k: 'phone', t: 'الموبايل' }, { k: 'nid', t: 'ملاحظات (العقد / الصفة)', wide: 1 }], p)
    + `<h3 style="margin:10px 0 4px">نسبة الشريك ورأس ماله في كل نشاط</h3><div class="muted">اكتب صفر في النشاط الذي ليس شريكًا فيه.</div>`
    + formHTML(ENTS.flatMap(([e, l]) => [{ k: 'pct_' + e, t: 'نسبته في ' + l + ' %', type: 'number', def: sh(e).pct || 0 }, { k: 'cap_' + e, t: 'رأس ماله الافتتاحي في ' + l, type: 'number', def: sh(e).capital || 0 }]))
    + `<div class="mbtns"><button class="ok" onclick="ptEditSave('${id || ''}')">حفظ</button></div>`);
}
function ptEditSave(id) {
  try {
    const o = readForm([{ k: 'name', req: 1, t: 'اسم الشريك' }, { k: 'phone' }, { k: 'nid' }].concat(ENTS.flatMap(([e]) => [{ k: 'pct_' + e, type: 'number' }, { k: 'cap_' + e, type: 'number' }])));
    ENTS.forEach(([e, l]) => { if (o['pct_' + e] < 0 || o['pct_' + e] > 100) throw new Error('نسبة ' + l + ' يجب أن تكون بين 0 و100.'); const others = DB.pshares.filter(s => s.ent === e && s.partner !== id).reduce((a, s) => a + (+s.pct || 0), 0); if (others + o['pct_' + e] > 100.001) throw new Error('مجموع النسب في ' + l + ' سيتجاوز 100% (باقي الشركاء ' + r2(others) + '%).'); });
    if (!ENTS.some(([e]) => o['pct_' + e] > 0)) throw new Error('حدد نسبة الشريك في نشاط واحد على الأقل.');
    const pid = id || uid('PR'); const ops = [['partners', Object.assign({}, byId('partners', pid) || {}, { id: pid, name: o.name, phone: o.phone, nid: o.nid })]];
    ENTS.forEach(([e]) => { const s = DB.pshares.find(x => x.partner === pid && x.ent === e); ops.push(['pshares', { id: s ? s.id : uid('PS'), partner: pid, ent: e, pct: o['pct_' + e], capital: o['cap_' + e] }]); });
    putMany(ops); closeM(); toast('تم الحفظ.'); render();
  } catch (e) { toast(e.message, 1); }
}
const ptEntOpts = pid => pid ? pShares(pid).map(s => [s.ent, entName(s.ent)]) : ENTS;

/* ===== المسحوبات النقدية ===== */
function ptDraw(pid) {
  ptEnsure(); if (!DB.partners.length) return toast('أضف الشركاء أولًا.', 1);
  pid = pid || DB.partners[0].id;
  modal('مسحوبات نقدية لشريك', formHTML([{ k: 'partner', t: 'الشريك', type: 'select', opts: DB.partners.map(p => [p.id, p.name]), def: pid }, { k: 'ent', t: 'على حساب نشاط', type: 'select', opts: ptEntOpts(pid) }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'acct', t: 'من خزينة / حساب', type: 'select', opts: DB.accounts.map(a => [a.id, a.name]), def: PCFG().dacct || 'HQ' }, { k: 'note', t: 'البيان', wide: 1, def: 'مسحوبات شخصية' }])
    + `<div id="ptInfo" class="muted"></div><div class="mbtns"><button class="ok" onclick="ptDrawSave()">حفظ وطباعة الإيصال</button></div>`);
  const upd = () => { const p = $('#f_partner').value; const e = $('#f_ent'); const cur = e.value; e.innerHTML = opts(ptEntOpts(p), cur); const b = pBal(p, e.value); $('#ptInfo').innerHTML = `جاري الشريك في هذا النشاط الآن: <b class="${b.cur < 0 ? 'dn' : 'up'}">${money(b.cur)}</b> ${CUR} – رأس ماله: ${money(b.capital)} – رصيد الخزينة: ${money(acctBal($('#f_acct').value))}`; };
  $('#f_partner').onchange = upd; $('#f_ent').onchange = upd; $('#f_acct').onchange = upd; upd();
}
function ptDrawSave() {
  try {
    const o = readForm([{ k: 'partner' }, { k: 'ent' }, { k: 'amount', type: 'number', req: 1, t: 'المبلغ' }, { k: 'acct' }, { k: 'note' }]);
    if (o.amount <= 0) throw new Error('المبلغ يجب أن يكون أكبر من صفر.'); if (!o.ent) throw new Error('الشريك ليس له نسبة في أي نشاط.');
    if (acctBal(o.acct) < o.amount) throw new Error('رصيد ' + nameOf('accounts', o.acct) + ' لا يكفي (' + money(acctBal(o.acct)) + ').');
    const b = pBal(o.partner, o.ent); if (o.amount > b.cur && !confirm('المسحوبات أكبر من جاري الشريك (' + money(b.cur) + ')، وسيصبح جاريه مدينًا يُخصم من أرباحه القادمة. متابعة؟')) return;
    const no = nextNo('ptx', 'سحب-', 4), ts = Date.now(); const t = { id: uid('PT'), no, date: TODAY(), ts, partner: o.partner, ent: o.ent, kind: 'draw', amount: o.amount, acct: o.acct, note: o.note, by: USER.id };
    putMany([['ptx', t], ['treasury', { id: uid('T'), date: t.date, ts, acct: o.acct, dir: -1, amount: o.amount, cat: 'مسحوبات شريك', ref: o.partner, note: nameOf('partners', o.partner) + ' – ' + entName(o.ent) }]]);
    closeM(); toast('تم تسجيل المسحوبات ' + no); DEEB.notify('🤝 مسحوبات شريك ' + no + '\nالشريك: ' + nameOf('partners', o.partner) + '\nالنشاط: ' + entName(o.ent) + '\nالمبلغ: ' + money(o.amount) + ' ' + CUR + '\nمن: ' + nameOf('accounts', o.acct)); ptReceipt(t); render();
  } catch (e) { toast(e.message, 1); }
}
function ptReceipt(t) {
  const b = pBal(t.partner, t.ent);
  openPrint('إيصال ' + PKIND[t.kind] + ' ' + t.no, companyBlock() + `<h2>إيصال ${PKIND[t.kind]} رقم ${t.no}</h2><div class="meta">الشريك: <b>${esc(nameOf('partners', t.partner))}</b> – على حساب نشاط: <b>${esc(entName(t.ent))}</b> – التاريخ ${t.date}</div><div class="meta">المبلغ: <b>${money(t.amount)} ${CUR}</b> ${t.acct ? '– من ' + esc(nameOf('accounts', t.acct)) : t.loc ? '– من مخزن ' + esc(nameOf('locations', t.loc)) : ''} – ${esc(t.note || '')}</div>${t.lines ? tableHTML([{ t: 'الصنف', k: 'n' }, { t: 'الكمية', k: 'q' }, { t: 'التكلفة', k: 'c' }], t.lines.map(l => ({ n: nameOf('items', l[0]), q: num(l[1]), c: money(l[2]) }))) : ''}<div class="meta">جاري الشريك في هذا النشاط بعد الحركة: ${money(b.cur)} ${CUR}</div><div style="display:flex;justify-content:space-between;margin-top:40px"><span>توقيع الشريك: ..................</span><span>توقيع المحاسب: ..................</span></div>`);
}

/* ===== المسحوبات العينية: بضاعة بسعر التكلفة تُخصم من المخزون ===== */
function ptGoods(pid) {
  ptEnsure(); if (!DB.partners.length) return toast('أضف الشركاء أولًا.', 1); pid = pid || DB.partners[0].id;
  modal('مسحوبات بضاعة لشريك (بسعر التكلفة)', formHTML([{ k: 'partner', t: 'الشريك', type: 'select', opts: DB.partners.map(p => [p.id, p.name]), def: pid }, { k: 'ent', t: 'على حساب نشاط', type: 'select', opts: ptEntOpts(pid) }, { k: 'loc', t: 'من مخزن', type: 'select', opts: DB.locations.map(l => [l.id, l.name]), def: (MF() || {}).fgLoc }, { k: 'item', t: 'الصنف (موديل – لون – مقاس)', type: 'select', opts: LS('items') }, { k: 'qty', t: 'الكمية', type: 'number', req: 1 }, { k: 'note', t: 'البيان', wide: 1, def: 'مسحوبات بضاعة' }])
    + `<div id="ptInfo" class="muted"></div><div class="mbtns"><button class="ok" onclick="ptGoodsSave()">حفظ وخصم من المخزون</button></div>`);
  const upd = () => { const p = $('#f_partner').value; const e = $('#f_ent'); e.innerHTML = opts(ptEntOpts(p), e.value); const it = byId('items', $('#f_item').value) || {}; $('#ptInfo').innerHTML = `المتاح في المخزن: <b>${num(stockAt($('#f_loc').value, it.id))}</b> – تكلفة القطعة: ${money(it.cost)} ${CUR} – جاري الشريك: ${money(pBal(p, e.value).cur)}`; };
  ['partner', 'ent', 'loc', 'item'].forEach(k => $('#f_' + k).onchange = upd); upd();
}
function ptGoodsSave() {
  try {
    const o = readForm([{ k: 'partner' }, { k: 'ent' }, { k: 'loc' }, { k: 'item' }, { k: 'qty', type: 'number', req: 1, t: 'الكمية' }, { k: 'note' }]);
    if (o.qty <= 0) throw new Error('الكمية يجب أن تكون أكبر من صفر.'); if (!o.ent) throw new Error('الشريك ليس له نسبة في أي نشاط.');
    const av = stockAt(o.loc, o.item); if (av + 1e-6 < o.qty) throw new Error('الكمية غير متاحة في المخزن – المتاح ' + num(av));
    const it = byId('items', o.item); const cost = r2(o.qty * it.cost); const no = nextNo('ptx', 'سحب-', 4), ts = Date.now();
    const t = { id: uid('PT'), no, date: TODAY(), ts, partner: o.partner, ent: o.ent, kind: 'goods', amount: cost, loc: o.loc, lines: [[o.item, o.qty, cost]], note: o.note, by: USER.id };
    const ops = fefoAlloc(o.loc, o.item, o.qty).map(([b, q]) => ['moves', { id: uid('M'), date: t.date, from: o.loc, to: null, item: o.item, batch: b, qty: q, doc: no, kind: 'pdraw' }]); ops.push(['ptx', t]);
    putMany(ops); closeM(); toast('تم تسجيل مسحوبات البضاعة ' + no); ptReceipt(t); render();
  } catch (e) { toast(e.message, 1); }
}

/* ===== زيادة / تخفيض رأس المال ===== */
function ptCap(pid) {
  modal('رأس مال الشريك: ' + nameOf('partners', pid), formHTML([{ k: 'kind', t: 'النوع', type: 'select', opts: [['cap', 'زيادة رأس مال (إيداع)'], ['capout', 'تخفيض رأس مال (سحب من رأس المال)']] }, { k: 'ent', t: 'النشاط', type: 'select', opts: ptEntOpts(pid) }, { k: 'amount', t: 'المبلغ', type: 'number', req: 1 }, { k: 'acct', t: 'الخزينة / الحساب', type: 'select', opts: DB.accounts.map(a => [a.id, a.name]), def: PCFG().dacct || 'HQ' }, { k: 'note', t: 'البيان', wide: 1 }]) + `<div class="mbtns"><button class="ok" onclick="ptCapSave('${pid}')">حفظ</button></div>`);
}
function ptCapSave(pid) {
  try {
    const o = readForm([{ k: 'kind' }, { k: 'ent' }, { k: 'amount', type: 'number', req: 1, t: 'المبلغ' }, { k: 'acct' }, { k: 'note' }]); if (o.amount <= 0) throw new Error('المبلغ يجب أن يكون أكبر من صفر.');
    if (o.kind === 'capout') { if (acctBal(o.acct) < o.amount) throw new Error('رصيد الخزينة لا يكفي.'); if (o.amount > pBal(pid, o.ent).capital) throw new Error('المبلغ أكبر من رأس مال الشريك في هذا النشاط.'); }
    const no = nextNo('ptx', 'رأس-', 4), ts = Date.now(); const t = { id: uid('PT'), no, date: TODAY(), ts, partner: pid, ent: o.ent, kind: o.kind, amount: o.amount, acct: o.acct, note: o.note, by: USER.id };
    putMany([['ptx', t], ['treasury', { id: uid('T'), date: t.date, ts, acct: o.acct, dir: o.kind === 'cap' ? 1 : -1, amount: o.amount, cat: PKIND[o.kind] + ' – شريك', ref: pid, note: nameOf('partners', pid) + ' – ' + entName(o.ent) }]]);
    closeM(); toast('تم الحفظ ' + no); ptReceipt(t); render();
  } catch (e) { toast(e.message, 1); }
}

/* ===== اعتماد توزيع الأرباح ===== */
function ptDistSave() {
  try {
    const m0 = TODAY().slice(0, 7); const from = PSTATE.pdf || m0 + '-01', to = PSTATE.pdt || TODAY(), ent = PSTATE.pde || 'trade';
    const pct = ent === 'mfg' ? +PCFG().mfgPct : ent === 'trade' ? 100 - PCFG().mfgPct : 100;
    const amt = PSTATE.pda != null ? PSTATE.pda : r2(coNet(from, to).net * pct / 100); if (!amt) throw new Error('لا يوجد مبلغ للتوزيع.');
    const lines = ptLines(ent, amt); if (!lines.length) throw new Error('لا يوجد شركاء بنسب في هذا النشاط.');
    if (!confirm('اعتماد توزيع ' + (amt < 0 ? 'خسارة ' : 'ربح ') + money(Math.abs(amt)) + ' على ' + lines.length + ' شريك؟')) return;
    const no = nextNo('pdist', 'توزيع-', 4), ts = Date.now(); const d = { id: uid('PD'), no, date: TODAY(), ts, ent, from, to, amount: amt, lines, by: USER.id };
    const ops = [['pdist', d]];
    lines.forEach(([p, pc, v], i) => { const tents = ent === 'all' ? pShares(p).map(s => [s.ent, s.pct]) : [[ent, pc]]; const tot = tents.reduce((a, x) => a + x[1], 0);
      tents.forEach(([e, w], j) => { const part = r2(v * w / tot); ops.push(['ptx', { id: uid('PT') + i + j, no, date: d.date, ts: ts + i, partner: p, ent: e, kind: amt < 0 ? 'loss' : 'profit', amount: Math.abs(part), note: 'عن الفترة ' + from + ' إلى ' + to, ref: d.id, by: USER.id }]); }); });
    putMany(ops); PSTATE.pda = null; toast('تم اعتماد التوزيع ' + no); render(); ptDistPrint(d.id);
  } catch (e) { toast(e.message, 1); }
}
function ptDistPrint(id) {
  const d = byId('pdist', id) || DB.pdist.find(x => x.id === id); if (!d) return;
  openPrint('محضر توزيع أرباح ' + d.no, companyBlock() + `<h2>محضر توزيع ${d.amount < 0 ? 'خسائر' : 'أرباح'} رقم ${d.no}</h2><div class="meta">النشاط: <b>${esc(entName(d.ent))}</b> – الفترة من ${d.from} إلى ${d.to} – تاريخ الاعتماد ${d.date}</div><div class="meta">المبلغ الموزع: <b>${money(d.amount)} ${CUR}</b></div>` + tableHTML([{ t: 'الشريك', k: 'n' }, { t: 'النسبة', k: 'p' }, { t: 'النصيب', k: 'v' }, { t: 'التوقيع', k: 's' }], d.lines.map(l => ({ n: nameOf('partners', l[0]), p: l[1] + '%', v: money(l[2]), s: '................' }))));
}

/* ===== كشف حساب الشريك ===== */
function ptStmt(pid, ent) {
  const p = byId('partners', pid); ent = ent || '';
  const tx = []; DB.pshares.filter(s => s.partner === pid && (!ent || s.ent === ent) && (+s.capital || 0)).forEach(s => tx.push({ date: '—', d: 'رأس مال افتتاحي – ' + entName(s.ent), cap: +s.capital, c: 0, dr: 0 }));
  DB.ptx.filter(t => t.partner === pid && (!ent || t.ent === ent)).sort((a, b) => a.ts - b.ts).forEach(t => tx.push({ date: t.date, d: PKIND[t.kind] + ' ' + (t.no || '') + ' – ' + entName(t.ent) + (t.note ? ' – ' + t.note : ''), cap: t.kind === 'cap' ? t.amount : t.kind === 'capout' ? -t.amount : 0, c: t.kind === 'profit' ? t.amount : 0, dr: t.kind === 'draw' || t.kind === 'goods' || t.kind === 'loss' ? t.amount : 0 }));
  let cur = 0, cap = 0; tx.forEach(x => { cap = r2(cap + x.cap); cur = r2(cur + x.c - x.dr); x.capb = cap; x.b = cur; });
  const cols = [{ t: 'التاريخ', k: 'date' }, { t: 'البيان', k: 'd' }, { t: 'رأس المال', k: 'capb', m: 1 }, { t: 'دائن (أرباح)', k: 'c', m: 1 }, { t: 'مدين (مسحوبات)', k: 'dr', m: 1 }, { t: 'رصيد الجاري', k: 'b', m: 1 }];
  const b = pBal(pid, ent || null);
  modal('كشف حساب الشريك: ' + p.name, `<div class="tbar"><span>النشاط</span><select onchange="ptStmt('${pid}',this.value)">${opts(ptEntOpts(pid), ent, 'كل الأنشطة')}</select><span>النسب: ${pShares(pid).map(s => entName(s.ent) + ' ' + s.pct + '%').join(' – ')}</span></div>` + tableHTML(cols, tx) + `<div class="meta" style="margin-top:6px">رأس المال: <b>${money(b.capital)}</b> – الأرباح الموزعة: <b>${money(b.profit)}</b> – المسحوبات: <b>${money(b.draws)}</b> – الجاري: <b class="${b.cur < 0 ? 'dn' : 'up'}">${money(b.cur)}</b> – إجمالي حقوق الشريك: <b>${money(b.total)}</b></div>
    <div class="mbtns"><button onclick="openPrint('كشف حساب شريك',companyBlock()+'<h2>كشف حساب الشريك ${esc(p.name)} – ${esc(ent ? entName(ent) : 'كل الأنشطة')}</h2>'+$('#mbox table').outerHTML+$('#mbox .meta').outerHTML)">🖨 طباعة PDF</button><button class="sec" onclick="exportXLS(window._ptt,window._ptc,window._ptx)">⬇ إكسيل</button></div>`, true);
  window._ptx = tx; window._ptc = cols; window._ptt = 'كشف حساب الشريك ' + p.name;
}

/* ===== الحسابات العامة: إظهار حقوق الشركاء ===== */
(function () { const base = R.treasury; R.treasury = () => { const h = base(); if ((PSTATE.ttab || 'acc') !== 'gl' || !DB.partners || !DB.partners.length) return h; const cap = DB.partners.reduce((a, p) => a + pBal(p.id).capital, 0), cur = DB.partners.reduce((a, p) => a + pBal(p.id).cur, 0); return h + `<div class="card" style="margin-top:10px"><h3>حقوق الشركاء</h3>${tableHTML([{ t: 'البند', k: 'a' }, { t: 'المبلغ', k: 'b' }], [{ a: 'رؤوس أموال الشركاء', b: money(cap) }, { a: 'جاري الشركاء (أرباح موزعة ناقص المسحوبات)', b: money(cur) }, { a: 'إجمالي حقوق الشركاء', b: money(r2(cap + cur)) }])}<button class="sm" onclick="go('partners')">فتح الشركاء والمسحوبات</button></div>`; }; })();

/* ===== المساعد الذكي: أسئلة الشركاء ===== */
window.DEEB_EXTRA_TASKS = (window.DEEB_EXTRA_TASKS || []).concat([
  { title: 'تسجيل مسحوبات شريك', q: ['مسحوبات', 'سحب شريك', 'الشريك سحب', 'مسحوبات شخصيه', 'شريك اخد فلوس'], pages: ['partners'], steps: ['افتح شاشة «{page}».', 'اضغط «سحب» أمام الشريك، واختر النشاط الذي يُخصم عليه (المصنع أو الجملة) والخزينة والمبلغ.', 'احفظ؛ يُخصم المبلغ من الخزينة ومن جاري الشريك ويُطبع إيصال بتوقيعه.'] },
  { title: 'مسحوبات بضاعة لشريك', q: ['شريك اخد بضاعه', 'مسحوبات بضاعه', 'سحب هدوم', 'مسحوبات عينيه'], pages: ['partners'], steps: ['افتح شاشة «{page}» ثم تبويب «المسحوبات والحركات».', 'اضغط «+ مسحوبات بضاعة» واختر الشريك والمخزن والصنف والكمية.', 'احفظ؛ تُخصم البضاعة من المخزون وتُحمَّل على جاري الشريك بسعر التكلفة.'] },
  { title: 'توزيع الأرباح على الشركاء', q: ['توزيع الارباح', 'نصيب الشريك', 'ارباح الشركاء', 'قسمه الربح'], pages: ['partners'], steps: ['افتح شاشة «{page}» ثم تبويب «توزيع الأرباح».', 'اختر الفترة والنشاط (المصنع أو الجملة أو الاثنين).', 'راجع صافي الربح المقترح وعدّله إن لزم، ثم اضغط «اعتماد التوزيع» فيُضاف نصيب كل شريك لجاريه ويُطبع محضر التوزيع.'] },
  { title: 'إضافة شريك أو تعديل نسبته', q: ['اضافه شريك', 'نسبه الشريك', 'شريك جديد', 'شريك في المصنع', 'شريك في الجمله'], pages: ['partners'], steps: ['افتح شاشة «{page}».', 'اضغط «+ شريك» أو «تعديل» واكتب نسبته ورأس ماله في كل نشاط (صفر في النشاط الذي ليس شريكًا فيه).', 'البرنامج يمنع أن يتجاوز مجموع النسب في أي نشاط 100%.'] }]);
(function wait() { if (DB && DB.settings && DB.settings[0]) ptEnsure(); else setTimeout(wait, 200); })();
