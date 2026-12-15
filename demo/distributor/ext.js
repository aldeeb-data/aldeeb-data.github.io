/* DISTRIBUTOR ERP SYSTEM – موديولات: الموارد البشرية + التصنيع وإعادة التعبئة + قطاع السلاسل (منطق مشترك وبيانات عرض)
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
/* ===== وحدات الوزن ===== */
const isKg = it => !!(it && +it.kg);
const uName = (it, u) => { it = typeof it === 'string' ? byId('items', it) : it; return u === 'piece' && isKg(it) ? 'كجم' : UNITS[u]; };

/* ===== الموارد البشرية ===== */
const HR_DEF = { days: 30, hours: 8, ot: 1.35, grace: 15, off: 5, radius: 10, acc: 30, hand: 1 };
const hrCfg = () => Object.assign({}, HR_DEF, S().hr || {});
const ATT = { P: 'حاضر', A: 'غائب', L: 'إجازة', U: 'إجازة بدون أجر', O: 'راحة' };
const hm = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
const daysInMonth = M => new Date(+M.slice(0, 4), +M.slice(5, 7), 0).getDate();
function attCalc(emp, a) {
  if (!a || a.st !== 'P') return { late: 0, ot: 0, work: 0 };
  const c = hrCfg(); const s = hm(emp.start || '09:00'), i = hm(a.in); let o = hm(a.out); const need = (+emp.hours || c.hours) * 60;
  if (i == null) return { late: 0, ot: 0, work: 0 };
  const lt = Math.max(0, i - s); const late = lt > c.grace ? lt : 0;
  if (o == null) return { late, ot: 0, work: 0 };
  if (o < i) o += 1440;
  const work = o - i; return { late, ot: Math.max(0, work - need) >= 30 ? Math.max(0, work - need) : 0, work };
}
/* العمولة: على التحصيل الفعلي (نسبة عامة أو نسبة خاصة لكل مندوب) أو على المبيعات والمستهدف */
const comCfg = () => Object.assign({ base: 1.5, over: 1, basis: 'collect', rate: 1 }, S().commission || {});
const comRate = r => r.comRate != null && r.comRate !== '' ? +r.comRate : +comCfg().rate || 0;
/* الشيك يدخل العمولة في شهر تحصيله الفعلي، والشيك المعلّق أو المرفوض لا يُحتسب */
const payMonth = p => !p.chq ? p.date.slice(0, 7) : p.chq.status === 'collected' ? (p.chq.at || (p.chq.due > p.date ? p.chq.due : p.date)).slice(0, 7) : null;
function comCalc(repId, M) {
  const r = byId('reps', repId), cm = comCfg(); const sh = r2(DB.settlements.filter(s => s.rep === repId && s.date.startsWith(M) && s.diff < 0).reduce((x, s) => x - s.diff, 0));
  const target = (DB.targets.find(x => x.month === M && x.kind === 'rep' && x.rep === repId) || { amount: 0 }).amount; const sells = ['van', 'presell'].includes(repKind(r));
  const ach = r2(DB.invoices.filter(i => i.date.startsWith(M) && creditRep(i) === repId).reduce((s, i) => s + (i.kind === 'S' ? i.total : -i.total), 0)), pct = target ? Math.round(100 * ach / target) : 0;
  const coll = r2(DB.payments.filter(p => p.rep === repId && payMonth(p) === M).reduce((s, p) => s + p.amount, 0)); const rate = comRate(r);
  let com = 0, inc = 0; if (cm.basis === 'collect') com = r2(coll * rate / 100); else if (sells) { com = r2(Math.min(ach, target) * cm.base / 100 + Math.max(0, ach - target) * (cm.base + cm.over) / 100); inc = pct >= 100 ? 3000 : pct >= 90 ? 1500 : 0; }
  return { target, ach, pct, coll, rate, com, inc, sh, net: r2(com + inc - sh) };
}
const repCommission = (repId, M) => byId('reps', repId) ? comCalc(repId, M).net : 0;
/* ===== إثبات الحضور: صورة لايف داخل نطاق مكان العمل، والانصراف بعد تسليم العهدة ===== */
const workPlace = e => { const r = e && e.rep && byId('reps', e.rep); return byId('warehouses', (r && r.wh) || 'W1') || DB.warehouses[0]; };
function handover(repId) {
  const r = byId('reps', repId), T = TODAY(); const s = DB.settlements.filter(x => x.rep === repId && x.date === T).sort((a, b) => b.ts - a.ts)[0]; const last = Math.max(0, ...DB.payments.filter(p => p.rep === repId && p.date === T && p.method === 'cash').map(p => p.ts));
  const van = r.van ? r2(Object.values(stockMap(r.van)).reduce((a, q) => a + Math.max(0, q), 0)) : 0;
  const cash = !!(s && last <= s.ts) || Math.abs(repCustody(repId)) < 0.01;
  return { cash, van: !r.van || van < 0.001, need: !!r.van, ok: cash && (!r.van || van < 0.001), s };
}
function settleNow(repId, by) {
  const r = byId('reps', repId), T = TODAY(), ts = Date.now(), c = repCustody(repId), rec = Math.max(0, c); const ops = [['settlements', { id: uid('st'), date: T, rep: repId, cashExpected: c, cashReceived: rec, diff: r2(rec - c), stockOk: 1, notes: 'تسليم آخر اليوم', by, ts }]];
  if (rec > 0) ops.push(['treasury', { id: uid('t'), date: T, acct: 'MAIN', dir: 1, amount: rec, cat: 'توريد نقدية مندوب', ref: r.name, note: 'التسوية اليومية' }]);
  if (r.van) DB.items.forEach(i => stockBatches(r.van, i.id).filter(b => b.qty > 0).forEach(b => ops.push(['moves', { id: uid('m'), date: T, ts, type: 'unload', item: i.id, batch: b.batch, qty: b.qty, from: r.van, to: r.wh, ref: 'تفريغ آخر اليوم' }])));
  putMany(ops);
}
const prDoc = M => DB.payrolls.find(p => p.month === M);
const advPaid = id => r2(DB.payrolls.filter(p => p.status === 'paid').reduce((a, p) => a + p.rows.reduce((b, r) => b + ((r.advs || []).filter(x => x[0] === id).reduce((c, x) => c + x[1], 0)), 0), 0));
const advBal = a => r2(a.amount - advPaid(a.id));
const empAdvBal = id => r2(DB.advances.filter(a => a.emp === id).reduce((s, a) => s + advBal(a), 0));
function payCalc(e, M) {
  const c = hrCfg(); const dim = daysInMonth(M); const gross = r2((+e.basic || 0) + (+e.allow || 0)); const dayR = gross / c.days, hourR = dayR / (+e.hours || c.hours);
  const at = DB.attend.filter(a => a.emp === e.id && a.date.startsWith(M)); let abs = 0, unp = 0, lateM = 0, otM = 0, pres = 0, lv = 0;
  at.forEach(a => { if (a.st === 'A') abs++; else if (a.st === 'U') unp++; else if (a.st === 'L') lv++; else if (a.st === 'P') { pres++; const k = attCalc(e, a); lateM += k.late; otM += k.ot; } });
  let baseF = 1; if (e.hired && e.hired.startsWith(M)) baseF = (dim - +e.hired.slice(8, 10) + 1) / dim; else if (e.hired && e.hired.slice(0, 7) > M) baseF = 0;
  const base = r2(gross * baseF), ot = r2(otM / 60 * hourR * c.ot), absV = r2((abs + unp) * dayR), lateV = r2(lateM / 60 * hourR);
  const adj = DB.hradj.filter(x => x.emp === e.id && x.date.startsWith(M)); const bonus = r2(adj.filter(x => x.kind === 'bonus').reduce((a, x) => a + x.amount, 0)), pen = r2(adj.filter(x => x.kind === 'ded').reduce((a, x) => a + x.amount, 0));
  const com = e.rep ? repCommission(e.rep, M) : 0; const ins = baseF ? r2(e.ins) : 0;
  const before = r2(base + ot + com + bonus - absV - lateV - pen - ins); let room = Math.max(0, before);
  const advs = []; DB.advances.filter(a => a.emp === e.id && a.date.slice(0, 7) <= M).forEach(a => { const v = r2(Math.min(advBal(a), a.amount / Math.max(1, a.months), room)); if (v > 0) { advs.push([a.id, v]); room = r2(room - v); } });
  const adv = r2(advs.reduce((a, x) => a + x[1], 0));
  return { emp: e.id, code: e.code, name: e.name, job: e.job, pres, abs: abs + unp, lv, lateH: r2(lateM / 60), otH: r2(otM / 60), base, ot, com, bonus, absV, lateV, pen, ins, adv, advs, net: r2(before - adv) };
}
const payRows = M => { const p = prDoc(M); return p ? p.rows : DB.employees.filter(e => e.st !== 'left' && !(e.hired && e.hired.slice(0, 7) > M)).map(e => payCalc(e, M)); };
const PRK = ['base', 'ot', 'com', 'bonus', 'absV', 'lateV', 'pen', 'ins', 'adv', 'net'];
function payApprove(M) {
  if (prDoc(M)) throw new Error('مرتبات هذا الشهر معتمدة بالفعل.'); if (M > TODAY().slice(0, 7)) throw new Error('لا يمكن اعتماد مرتبات شهر لم يبدأ.');
  const rows = payRows(M); const neg = rows.find(r => r.net < 0); if (neg) throw new Error('صافي مرتب ' + neg.name + ' بالسالب. يرجى مراجعة الخصومات قبل الاعتماد.');
  put('payrolls', { id: 'PR_' + M, month: M, rows, net: r2(rows.reduce((a, r) => a + r.net, 0)), status: 'approved', ts: Date.now() });
}
function payPay(M, acct) {
  const p = prDoc(M); if (!p || p.status !== 'approved') throw new Error('يجب اعتماد المرتبات أولًا، ولا يمكن صرفها مرتين.');
  if (acctBal(acct) + 0.005 < p.net) throw new Error('رصيد ' + (acct === 'BANK' ? 'البنك' : 'الخزينة') + ' لا يكفي. المتاح ' + money(acctBal(acct)) + ' والمطلوب ' + money(p.net) + '.');
  const cost = r2(p.rows.reduce((a, r) => a + r.net + r.adv + r.ins, 0));
  putMany([['payrolls', Object.assign({}, p, { status: 'paid', acct, paidAt: TODAY() })], ['treasury', { id: uid('t'), date: TODAY(), acct, dir: -1, amount: p.net, cat: 'مرتبات', ref: 'شهر ' + M, note: 'صافي مرتبات ' + p.rows.length + ' موظف' }], ['expenses', { id: uid('e'), date: M === TODAY().slice(0, 7) ? TODAY() : M + '-' + pad(daysInMonth(M), 2), cat: 'رواتب', amount: cost, from: acct === 'BANK' ? 'bank' : 'main', note: 'مرتبات شهر ' + M + ' (الصافي + السلف المستردة + التأمينات)' }]]);
}
function addAdvance(o) {
  if (!(o.amount > 0)) throw new Error('أدخل قيمة السلفة.'); if (acctBal(o.acct) < o.amount) throw new Error('رصيد الحساب لا يكفي.');
  const a = { id: uid('ad'), emp: o.emp, date: o.date || TODAY(), amount: r2(o.amount), months: Math.max(1, Math.round(+o.months || 1)), note: o.note || '', acct: o.acct };
  putMany([['advances', a], ['treasury', { id: uid('t'), date: a.date, acct: o.acct, dir: -1, amount: a.amount, cat: 'سلفة موظف', ref: nameOf('employees', o.emp), note: a.note }]]); return a;
}
const leaveUsed = (id, y) => DB.leaves.filter(l => l.emp === id && l.type !== 'بدون أجر' && l.st === 'ok' && l.from.startsWith(y)).reduce((a, l) => a + l.days, 0);
function leaveOk(id) {
  const l = byId('leaves', id); const ops = [['leaves', Object.assign({}, l, { st: 'ok' })]];
  for (let d = l.from; d <= l.to; d = addD(d, 1)) if (new Date(d + 'T00:00:00').getDay() !== hrCfg().off) ops.push(['attend', { id: l.emp + '_' + d, emp: l.emp, date: d, st: l.type === 'بدون أجر' ? 'U' : 'L', in: '', out: '' }]);
  putMany(ops);
}

/* ===== التصنيع: تقسيم الكرتونة الكبيرة إلى كراتين أصغر بعلامة الشركة ===== */
function repackPlan(o) {
  const src = byId('items', o.src); const kg = r2(o.kg); const outs = o.outs.filter(x => x.item && x.n > 0).map(x => { const it = byId('items', x.item); return { item: x.item, n: x.n, kg: r2(x.n * it.cpc) }; });
  const outKg = r2(outs.reduce((a, x) => a + x.kg, 0)), n = outs.reduce((a, x) => a + x.n, 0); const mat = r2(kg * (src ? src.cost : 0)), pack = r2(n * (+o.pack || 0)), lab = r2(+o.labor || 0);
  outs.forEach(x => { const share = outKg ? x.kg / outKg : 0; x.cost = r2(mat * share + (+o.pack || 0) * x.n + lab * share); x.perKg = r2(x.cost / x.kg); x.perCtn = r2(x.cost / x.n); });
  return { src, kg, outs, outKg, n, waste: r2(kg - outKg), yield: kg ? r2(100 * outKg / kg) : 0, mat, pack, lab, total: r2(mat + pack + lab) };
}
function saveRepack(o) {
  const p = repackPlan(o); if (!p.src) throw new Error('اختر الصنف الخام.'); if (!(p.kg > 0)) throw new Error('أدخل الوزن الفعلي للكراتين الخام.'); if (!p.outs.length) throw new Error('أدخل عدد الكراتين الناتجة.');
  if (p.outs.some(x => x.n !== Math.round(x.n))) throw new Error('عدد الكراتين الناتجة يجب أن يكون رقمًا صحيحًا.');
  if (p.waste < 0) throw new Error('وزن الكراتين الناتجة (' + num(p.outKg) + ' كجم) أكبر من وزن الخام (' + num(p.kg) + ' كجم).');
  const al = fefo(o.wh, o.src, p.kg); if (!al) throw new Error('رصيد الخام لا يكفي. المتاح ' + pcsTxt(p.src, stockAt(o.wh, o.src)) + '.');
  const no = nextNo('repacks', 'تص-'), d = TODAY(), ts = Date.now(); const bs = al.map(([b]) => byId('batches', b)); const exp = bs.map(b => b.exp).sort()[0]; const id = uid('rp');
  const ops = al.map(([b, q]) => ['moves', { id: uid('m'), date: d, ts, type: 'repack_out', item: o.src, batch: b, qty: q, from: o.wh, to: 'PROD', ref: no }]);
  p.outs.forEach((x, i) => {
    const b = { id: uid('b'), item: x.item, no: 'P' + d.replace(/-/g, '').slice(2) + '-' + no.slice(-3) + (i ? String.fromCharCode(65 + i) : ''), exp, prod: d, src: bs.map(y => y.no).join('، ') }; x.batch = b.id;
    ops.push(['batches', b], ['moves', { id: uid('m'), date: d, ts: ts + 1, type: 'repack_in', item: x.item, batch: b.id, qty: x.kg, from: 'PROD', to: o.wh, ref: no }]);
    const it = byId('items', x.item); let have = 0; DB.warehouses.forEach(w => have += Math.max(0, stockAt(w.id, x.item)));
    ops.push(['items', Object.assign({}, it, { cost: r2((have * it.cost + x.cost) / (have + x.kg)) })]);
  });
  const r = { id, no, date: d, ts, wh: o.wh, src: o.src, srcBatches: al, ctn: +o.ctn || 0, kg: p.kg, outs: p.outs, outKg: p.outKg, n: p.n, waste: p.waste, yield: p.yield, mat: p.mat, pack: p.pack, lab: p.lab, total: p.total, exp, worker: o.worker || '', note: o.note || '' };
  ops.push(['repacks', r]);
  if (p.pack + p.lab > 0) ops.push(['expenses', { id: uid('e'), date: d, cat: 'محمّل على تكلفة التعبئة', amount: -r2(p.pack + p.lab), from: 'je', note: 'نقل تكلفة الكراتين والعمالة إلى تكلفة المنتج – ' + no }]);
  putMany(ops); return r;
}

/* ===== قطاع السلاسل ===== */
const chainAccts = () => DB.customers.filter(c => c.chain);
function saveChainOrder(o) {
  const c = byId('customers', o.customer); if (!c) throw new Error('اختر حساب السلسلة.'); const tot = {}; const alloc = {};
  Object.keys(o.alloc).forEach(b => Object.keys(o.alloc[b]).forEach(i => { const q = +o.alloc[b][i] || 0; if (q < 0 || q !== Math.round(q)) throw new Error('عدد الكراتين يجب أن يكون رقمًا صحيحًا.'); if (q > 0) { (alloc[b] = alloc[b] || {})[i] = q; tot[i] = (tot[i] || 0) + q; } }));
  if (!Object.keys(tot).length) throw new Error('أدخل كميات الفروع.');
  return saveOrder({ rep: (byId('routes', c.route) || {}).rep, customer: c.id, lines: Object.keys(tot).map(i => calcLine(byId('items', i), c, 'carton', tot[i])), note: o.note, deliverDate: o.deliverDate, visit: false, ext: { chain: 1, po: o.po || '', alloc } });
}
/* توزيع قيمة الفاتورة المركزية على الفروع حسب كراتين كل فرع */
function chainShares(from, to) {
  const out = []; DB.orders.filter(o => o.chain && o.invoice).forEach(o => { const inv = byId('invoices', o.invoice); if (!inv || inv.date < from || inv.date > to) return; const k = inv.sub ? inv.total / inv.sub : 1;
    Object.entries(o.alloc).forEach(([b, its]) => Object.entries(its).forEach(([i, q]) => { const l = inv.lines.find(x => x.item === i); if (l) out.push({ branch: b, customer: o.customer, item: i, ctn: q, v: l.total * k * q / l.q }); })); });
  return out;
}

/* ===== بيانات العرض للموديولات الجديدة: تُضاف مرة واحدة ولا تمس أي بيانات سجّلها المستخدم ===== */
function extSeed() { const a = extSeed1(), b = extSeed2(); return a || b; }
function extSeed2() {
  if (!DB.settings || !DB.settings[0] || S().ext >= 2) return false; _idx = {};
  DB.settings[0] = Object.assign({}, S(), { ext: 2, commission: Object.assign({}, S().commission, { basis: 'collect', rate: 1 }), hr: Object.assign({}, HR_DEF, S().hr || {}) });
  /* المندوبون يسجلون حضور اليوم بأنفسهم بالصورة */
  const T = TODAY(), re = new Set(DB.employees.filter(e => e.rep).map(e => e.id)); DB.attend = DB.attend.filter(a => !(a.date === T && re.has(a.emp) && !a.src && !a.out)); _idx = {}; return true;
}
function extSeed1() {
  if (!DB.settings || !DB.settings[0] || S().ext >= 1) return false; _idx = {}; _stock = null; _bal = null;
  const T = TODAY(), M = T.slice(0, 7); let n = 0; const id = p => p + 'x' + (++n).toString(36); let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const ri = (a, b) => Math.floor(a + rnd() * (b - a + 1)); const at = (d, h) => +new Date(d + 'T00:00:00') + h * 3600e3;
  DB.settings[0] = Object.assign({}, S(), { ext: 1, hr: HR_DEF });
  DB.items = DB.items.map(i => i.pC != null ? i : Object.assign({}, i, { pC: r2(i.cost * 1.05) }));
  /* الأسماك واللحوم والدواجن */
  DB.companies.push({ id: 'C7', name: 'مورد الأسماك واللحوم المجمدة', phone: '03-4200000', payDays: 21, contact: 'أ/ ماهر عيد' });
  DB.groups.push({ id: 'G8', name: 'أسماك مجمدة' }, { id: 'G9', name: 'لحوم مجمدة' }, { id: 'G10', name: 'دواجن مجمدة' });
  [['FZ01', 'ماكريل مجمد – كرتونة خام 25 كجم', 'G8', 25, 96, 1], ['FZ02', 'فيليه باسا – كرتونة خام 20 كجم', 'G8', 20, 84, 1], ['FZ03', 'لحم مجمد – كرتونة خام 28 كجم', 'G9', 28, 238, 1], ['FZ04', 'أوراك دجاج – كرتونة خام 30 كجم', 'G10', 30, 82, 1],
    ['FZ11', 'ماكريل – كرتونة 5 كجم بعلامتنا', 'G8', 5, 101, 0], ['FZ12', 'ماكريل – كرتونة 10 كجم بعلامتنا', 'G8', 10, 99.5, 0], ['FZ13', 'فيليه باسا – كرتونة 5 كجم بعلامتنا', 'G8', 5, 89, 0], ['FZ14', 'لحم مجمد – كرتونة 7 كجم بعلامتنا', 'G9', 7, 243, 0], ['FZ15', 'أوراك دجاج – كرتونة 10 كجم بعلامتنا', 'G10', 10, 85.5, 0]].forEach((a, i) =>
    DB.items.push({ id: a[0], code: String(2001 + i), barcode: '6229' + pad(100000000 + i * 7919, 9), name: a[1], group: a[2], company: 'C7', cpc: a[3], dz: 0, kg: 1, raw: a[5], src: { FZ11: 'FZ01', FZ12: 'FZ01', FZ13: 'FZ02', FZ14: 'FZ03', FZ15: 'FZ04' }[a[0]] || '', cost: a[4], pC: r2(a[4] * 1.07), pW: r2(a[4] * 1.08), pH: r2(a[4] * 1.12), pR: r2(a[4] * 1.18), shelf: 270, minStock: a[3] * 5, active: 1 }));
  const bt = {}; const pd = addD(T, -9); const lines = [['FZ01', 90], ['FZ02', 40], ['FZ03', 30], ['FZ04', 70]].map(([i, c]) => { const it = DB.items.find(x => x.id === i); const b = { id: id('b'), item: i, no: 'F' + pd.slice(2).replace(/-/g, '') + i.slice(-2), prod: addD(pd, -30), exp: addD(pd, 240) }; DB.batches.push(b); bt[i] = b; DB.moves.push({ id: id('m'), date: pd, ts: at(pd, 10), type: 'purchase', item: i, batch: b.id, qty: c * it.cpc, from: 'SUP', to: 'W1', ref: 'مش-9001' }); return { item: i, q: c * it.cpc, cost: it.cost, batch: b.id }; });
  DB.purchases.push({ id: id('pu'), no: 'مش-9001', kind: 'P', date: pd, company: 'C7', wh: 'W1', lines, total: r2(lines.reduce((a, l) => a + l.q * l.cost, 0)), note: 'مجمدات' });
  DB.expenses.push({ id: id('e'), date: pd, cat: 'كراتين ومستلزمات تعبئة', amount: 6000, from: 'main', note: 'كراتين مطبوعة بعلامة الشركة' }); DB.treasury.push({ id: id('t'), date: pd, acct: 'MAIN', dir: -1, amount: 6000, cat: 'كراتين ومستلزمات تعبئة', ref: '', note: '' });
  [[-7, 'FZ01', 50, 1250, [['FZ11', 90], ['FZ12', 78]], 600], [-5, 'FZ02', 10, 200, [['FZ13', 39]], 200], [-3, 'FZ03', 8, 224, [['FZ14', 31]], 250], [-6, 'FZ04', 24, 720, [['FZ15', 70]], 400]].forEach((r, k) => {
    const d = addD(T, r[0]); const o = repackPlanRaw(r); const no = 'تص-' + pad(k + 1, 5); DB.moves.push({ id: id('m'), date: d, ts: at(d, 11), type: 'repack_out', item: r[1], batch: bt[r[1]].id, qty: r[3], from: 'W1', to: 'PROD', ref: no });
    o.outs.forEach((x, i) => { const b = { id: id('b'), item: x.item, no: 'P' + d.slice(2).replace(/-/g, '') + '-' + pad(k + 1, 3) + (i ? 'B' : ''), prod: d, exp: bt[r[1]].exp, src: bt[r[1]].no }; x.batch = b.id; bt[x.item] = b; DB.batches.push(b); DB.moves.push({ id: id('m'), date: d, ts: at(d, 12), type: 'repack_in', item: x.item, batch: b.id, qty: x.kg, from: 'PROD', to: 'W1', ref: no }); });
    DB.repacks.push({ id: id('rp'), no, date: d, ts: at(d, 12), wh: 'W1', src: r[1], srcBatches: [[bt[r[1]].id, r[3]]], ctn: r[2], kg: r[3], outs: o.outs, outKg: o.outKg, n: o.n, waste: o.waste, yield: o.yield, mat: o.mat, pack: o.pack, lab: o.lab, total: o.total, exp: bt[r[1]].exp, worker: 'E14', note: '' });
    DB.expenses.push({ id: id('e'), date: d, cat: 'محمّل على تكلفة التعبئة', amount: -r2(o.pack + o.lab), from: 'je', note: 'نقل تكلفة الكراتين والعمالة إلى تكلفة المنتج – ' + no });
  });
  function repackPlanRaw(r) { _idx = {}; return repackPlan({ src: r[1], kg: r[3], outs: r[4].map(x => ({ item: x[0], n: x[1] })), pack: 8, labor: r[5] }); }
  DB.reps.filter(r => r.van && repKind(r) === 'van').slice(0, 4).forEach(r => [['FZ11', 4], ['FZ13', 3], ['FZ15', 3]].forEach(([i, c]) => DB.moves.push({ id: id('m'), date: T, ts: Date.now() - 1000, type: 'load', item: i, batch: bt[i].id, qty: c * DB.items.find(x => x.id === i).cpc, from: 'W1', to: r.van, ref: 'إذن تحميل مجمدات' })));
  /* السلاسل */
  DB.routes.push({ id: 'R9', name: 'قطاع السلاسل', areas: 'توريد مركزي', rep: 'P11', color: '#b7950b', gov: 'كل المحافظات', kind: 'presell', collector: '' });
  DB.reps.push({ id: 'P11', kind: 'presell', name: 'طارق نبيل', phone: '01000000075', van: null, route: 'R9', wh: 'W1', lat: null, lng: null, seen: 0 }); DB.users.push({ id: 'U15', name: 'طارق نبيل', role: 'rep', rep: 'P11' }, { id: 'U16', name: 'أ/ منى فؤاد', role: 'hr' }); DB.targets.push({ id: id('tg'), month: M, kind: 'rep', rep: 'P11', amount: 900000 });
  const GV = ['الإسكندرية', 'القاهرة', 'الجيزة', 'القليوبية', 'الغربية', 'الدقهلية', 'الشرقية', 'المنوفية', 'البحيرة', 'بورسعيد', 'السويس', 'أسيوط'];
  [['S1', 'فتح الله', 'جملة ماركت', [0, 1, 2, 4, 5, 8], 600000, 2, 31.03, 29.81], ['S2', 'فتح الله', 'أسواق فتح الله', [0, 1, 2, 3, 7, 8], 600000, 2, 31.035, 29.815], ['S3', 'كارفور', 'الحساب المركزي', [0, 1, 2, 3, 6, 9, 10], 900000, 3, 31.17, 29.93], ['S4', 'بيت الجملة', 'الحساب المركزي', [0, 1, 4, 5, 6, 11], 500000, 2, 31.15, 29.88]].forEach((c, k) => {
    DB.customers.push({ id: c[0], code: c[0], name: c[1] + ' – ' + c[2], type: 'سلاسل', chain: c[1], div: c[2], rebate: c[5], dc: 'المخزن المركزي – الإسكندرية', route: 'R9', area: 'مخزن مركزي', gov: 'الإسكندرية', days: [[0, 1, 2, 3][k]], freq: 1, wk: 0, lat: c[6], lng: c[7], phone: '0100000009' + k, owner: 'مسؤول المشتريات', limit: c[4], payDays: 45, list: 'C', opening: 0, openingDate: addD(T, -60) });
    c[3].forEach((g, j) => DB.branches.push({ id: c[0] + 'B' + (j + 1), cust: c[0], code: c[0] + '-' + pad(j + 1, 2), name: 'فرع ' + GV[g], gov: GV[g], active: 1 }));
  });
  _idx = {}; _stock = null; let ono = 0;
  chainAccts().forEach((c, k) => [-16 + k, -6 + k, 0].forEach((off, w) => {
    const d = addD(T, off); const its = w === 1 ? ['FZ12', 'FZ15'].slice(k % 2, k % 2 + 1).concat(['I01', 'I09', 'I20']) : ['I01', 'I05', 'I10', 'I26', 'I09'].slice(k % 2, k % 2 + 4); const alloc = {}, tot = {};
    DB.branches.filter(b => b.cust === c.id).forEach(b => its.forEach(i => { const q = i.startsWith('FZ') ? 1 : ri(2, 6); (alloc[b.id] = alloc[b.id] || {})[i] = q; tot[i] = (tot[i] || 0) + q; }));
    const L = its.map(i => { const it = DB.items.find(x => x.id === i); const q = tot[i], pcs = q * it.cpc, price = r2(it.pC * it.cpc); return { item: i, unit: 'carton', q, pcs, bonus: 0, price, disc: 0, total: r2(price * q), notes: [] }; });
    const sub = r2(L.reduce((a, l) => a + l.total, 0)); const o = { id: id('or'), no: 'أ-P11-' + pad(++ono, 5), date: d, ts: at(d, 10), rep: 'P11', customer: c.id, lines: L, sub, idisc: 0, total: sub, status: k % 2 ? 'approved' : 'new', note: '', deliverDate: addD(d, 1), deliveryRep: null, chain: 1, po: 'PO-' + (4100 + k * 10 + w), alloc };
    if (off < 0) { _stock = null; const AL = L.map(l => fefo('W1', l.item, l.pcs)); if (AL.some(x => !x)) return; const dd = addD(d, 1); const inv = { id: id('in'), no: 'ف-P9-9' + pad(ono, 4), kind: 'S', date: dd, ts: at(dd, 12), rep: 'P9', taker: 'P11', order: o.id, customer: c.id, loc: 'W1', lines: L.map((l, i) => Object.assign({}, l, { alloc: AL[i] })), sub, idisc: 0, total: sub, paid: 0, pay: 'credit', lat: c.lat, lng: c.lng, src: 'delivery' };
      DB.invoices.push(inv); Object.assign(o, { status: 'delivered', invoice: inv.id, deliveredAt: inv.ts, deliveryRep: 'P9' });
      if (w === 0) { const pdt = addD(T, -2); const amt = r2(Math.round(sub * 0.6)); DB.payments.push({ id: id('pa'), no: 'ت-AD-9' + pad(ono, 4), date: pdt, ts: at(pdt, 13), customer: c.id, rep: null, amount: amt, method: 'transfer', inv: null, note: 'تحويل بنكي – دفعة من الحساب المركزي' }); DB.treasury.push({ id: id('t'), date: pdt, acct: 'BANK', dir: 1, amount: amt, cat: 'تحويل بنكي من عميل', ref: c.name, note: '' }); } }
    DB.orders.push(o);
  }));
  /* الموظفون */
  const E = [['خالد إبراهيم', 'مدير عام', 'الإدارة', 22000, 3000, 0, ''], ['نهى سعيد', 'محاسب أول', 'الحسابات', 12000, 1000, 0, ''], ['منى فؤاد', 'مسؤول موارد بشرية', 'الإدارة', 9500, 800, 0, ''], ['سامح فوزي', 'أمين مخزن', 'المخزن', 9000, 900, 0, ''], ['هشام عادل', 'مشرف مبيعات', 'المبيعات', 13000, 1500, 0, '']].concat(DB.reps.slice(0, 8).map(r => [r.name, 'مندوب مبيعات', 'المبيعات', 7000, 1200, 0, r.id]), [['رضا شوقي', 'رئيس وردية تعبئة', 'التصنيع والتعبئة', 8500, 700, 0, ''], ['صابر كامل', 'عامل تعبئة', 'التصنيع والتعبئة', 7000, 500, 0, ''], ['وليد حنفي', 'عامل تعبئة', 'التصنيع والتعبئة', 7000, 500, 0, ''], ['سيد عبد الرحمن', 'مندوب تسليم', 'المبيعات', 7500, 900, 0, 'P9'], ['أشرف كمال', 'مندوب تحصيل', 'المبيعات', 7200, 900, 0, 'P10'], ['طارق نبيل', 'مسؤول السلاسل', 'المبيعات', 10000, 1500, 0, 'P11']]);
  E.forEach((e, i) => DB.employees.push({ id: 'E' + (i + 1), code: 'M' + pad(i + 1, 3), name: e[0], job: e[1], dept: e[2], basic: e[3], allow: e[4], ins: 0, rep: e[6], phone: '0100000' + pad(1200 + i * 37, 4), hired: addD(T, -ri(200, 1500)), start: e[2] === 'المبيعات' ? '08:30' : '09:00', hours: 8, leave: 21, st: 'active' }));
  const t2 = m => pad(Math.floor(m / 60), 2) + ':' + pad(m % 60, 2); const pm = addD(M + '-01', -1).slice(0, 7);
  for (let d = pm + '-01'; d <= T; d = addD(d, 1)) { const dow = new Date(d + 'T00:00:00').getDay(); DB.employees.forEach((e, i) => { if (dow === 5) return; const x = rnd(); const st = x < 0.025 ? 'A' : x < 0.05 ? 'L' : 'P'; const in_ = hm(e.start) + (rnd() < 0.12 ? ri(20, 50) : ri(-10, 12)); const a = { id: e.id + '_' + d, emp: e.id, date: d, st, in: st === 'P' ? t2(in_) : '', out: st === 'P' && d < T ? t2(hm(e.start) + 480 + (rnd() < 0.2 ? ri(60, 150) : ri(0, 20))) : '' }; DB.attend.push(a); }); }
  DB.advances.push({ id: 'AD1', emp: 'E7', date: pm + '-10', amount: 3000, months: 3, note: 'سلفة شخصية', acct: 'MAIN' }, { id: 'AD2', emp: 'E15', date: M + '-02', amount: 1500, months: 2, note: '', acct: 'MAIN' });
  [['AD1', 'محمود عبد الله'], ['AD2', 'صابر كامل']].forEach(([a, nm]) => { const x = DB.advances.find(y => y.id === a); DB.treasury.push({ id: id('t'), date: x.date, acct: 'MAIN', dir: -1, amount: x.amount, cat: 'سلفة موظف', ref: nm, note: '' }); });
  DB.hradj.push({ id: id('hj'), emp: 'E14', date: M + '-01', kind: 'bonus', amount: 500, reason: 'انضباط وجودة تعبئة' }, { id: id('hj'), emp: 'E16', date: M + '-01', kind: 'ded', amount: 150, reason: 'مخالفة تعليمات المخزن' });
  DB.leaves.push({ id: id('lv'), emp: 'E2', type: 'سنوية', from: addD(T, 3), to: addD(T, 4), days: 2, st: 'new', note: '' });
  _idx = {}; _stock = null; _bal = null; return true;
}
