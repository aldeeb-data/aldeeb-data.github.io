/* ELLAMSA ERP SYSTEM – بيانات التصنيع (المصنع / المعمل) فوق بيانات الجملة والتوزيع
   يضيف إلى قاعدة البيانات: الخامات ومواد التعبئة، وبطاقات تكلفة المنتجات (التركيبات)، وأوامر التشغيل
   بأرقام التشغيلات وتواريخ الصلاحية، والعمال ومصانع التشغيل للغير، والحضور والإنتاجية والمستحقات، ومخزن الإنتاج التام.
   في وضع البداية الحقيقية (clean) تُنشأ المجموعات فارغة مع إعدادات التصنيع فقط.
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
(function (root) {
  const baseSeed = typeof module !== 'undefined' && typeof require === 'function' ? require('./seed.js') : root.buildSeed;
  function mfgSeed(baseTs, mode) {
    const DB = baseSeed(baseTs, mode);
    const CLEAN = mode === 'clean';
    const base = new Date(baseTs); base.setHours(0, 0, 0, 0);
    let s = Math.floor(base.getTime() / 864e5) * 4271 + 13;
    const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const r2 = x => Math.round(x * 100) / 100;
    const pad = (n, l) => String(n).padStart(l, '0');
    const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
    const dayStr = n => { const d = new Date(base); d.setDate(d.getDate() + n); return dstr(d); };
    const tsOf = (n, h, m) => { const d = new Date(base); d.setDate(d.getDate() + n); d.setHours(h, m || 0, 0, 0); return d.getTime(); };

    DB.settings[0].mfg = {
      stages: [['cut', 'وزن الخامات'], ['sew', 'الخلط والتصنيع'], ['finish', 'مراقبة الجودة'], ['pack', 'التعبئة والتغليف']],
      fgLoc: 'BWS', otRate: 25, sahraRate: 120, payAcct: 'HQ', weekStart: 6, shelfM: 24
    };
    ['materials', 'matmoves', 'mgrns', 'boms', 'porders', 'workers', 'wlog', 'watt', 'wpays'].forEach(c => DB[c] = DB[c] || []);
    if (!DB.locations.find(l => l.id === 'FG')) DB.locations.push({ id: 'FG', name: 'مخزن الإنتاج التام – المصنع', kind: 'main', br: null });
    if (!DB.users.find(u => u.role === 'prod')) DB.users.splice(2, 0, { id: 'U90', name: CLEAN ? 'مسؤول الإنتاج' : 'د/ سامح عبد الفتاح', role: 'prod', br: null, title: 'مدير الإنتاج والمعمل' });
    if (CLEAN) return DB;

    /* ===== الخامات ومواد التعبئة ===== */
    DB.suppliers.push(
      { id: 'SPM1', name: 'المصرية للكيماويات وخامات التجميل – العامرية', phone: '03-0000101', terms: 30, depts: [], mat: 1 },
      { id: 'SPM2', name: 'النيل للعبوات البلاستيك والطباعة – برج العرب', phone: '03-0000102', terms: 15, depts: [], mat: 1 });
    const MAT = [
      ['MT01', 'قاعدة كريم (مستحلب إيمولسيفاير)', 'fabric', 'كجم', 180, 150, 'SPM1'], ['MT02', 'زيت أرجان مغربي', 'fabric', 'لتر', 650, 20, 'SPM1'],
      ['MT03', 'جل الصبار (ألوفيرا)', 'fabric', 'كجم', 140, 40, 'SPM1'], ['MT04', 'جلسرين نباتي', 'fabric', 'لتر', 70, 60, 'SPM1'],
      ['MT05', 'مادة رغوية SLES', 'fabric', 'كجم', 85, 300, 'SPM1'], ['MT06', 'كيراتين مائي', 'fabric', 'لتر', 420, 15, 'SPM1'],
      ['MT07', 'عطر مركز (زيوت عطرية)', 'fabric', 'لتر', 900, 10, 'SPM1'], ['MT08', 'مادة حافظة', 'fabric', 'كجم', 350, 8, 'SPM1'],
      ['MT09', 'ماء مقطر منزوع الأملاح', 'fabric', 'لتر', 3, 3000, 'SPM1'], ['MT10', 'زبدة الشيا', 'fabric', 'كجم', 260, 30, 'SPM1'],
      ['MA01', 'عبوة بلاستيك بغطاء (250 مل – 1 لتر)', 'acc', 'قطعة', 4.5, 3000, 'SPM2'], ['MA02', 'برطمان كريم (50 – 200 مل)', 'acc', 'قطعة', 5, 2000, 'SPM2'],
      ['MA03', 'عبوة بمضخة 100 مل', 'acc', 'قطعة', 7, 1500, 'SPM2'], ['MA04', 'ليبل مطبوع ببيانات التشغيلة', 'acc', 'قطعة', 0.6, 6000, 'SPM2'],
      ['MA05', 'علبة كرتون فردية', 'acc', 'قطعة', 1.8, 3000, 'SPM2'], ['MA06', 'كرتونة شحن (24 عبوة)', 'acc', 'قطعة', 14, 200, 'SPM2'],
      ['MA07', 'غطاء فليب توب', 'acc', 'قطعة', 1.2, 3000, 'SPM2'], ['MA08', 'غلاف شرنك', 'acc', 'قطعة', 0.3, 5000, 'SPM2']];
    MAT.forEach(m => DB.materials.push({ id: m[0], name: m[1], cat: m[2], unit: m[3], cost: m[4], min: m[5], sup: m[6], active: 1 }));
    const mat = id => DB.materials.find(m => m.id === id);

    /* ===== بطاقات تكلفة المنتجات المصنّعة داخليًا (التركيبة لكل عبوة) ===== */
    const B = {
      M101: { lines: [['MT01', 0.035], ['MT03', 0.008], ['MT04', 0.003], ['MT08', 0.0004], ['MT07', 0.0003], ['MT09', 0.012], ['MA02', 1], ['MA04', 1], ['MA05', 1]], labor: { cut: 0.4, sew: 1.2, finish: 0.4, pack: 0.8 }, oh: 2.5 },
      M106: { lines: [['MT05', 0.04], ['MT02', 0.002], ['MT04', 0.004], ['MT08', 0.0005], ['MT07', 0.0005], ['MT09', 0.19], ['MA01', 1], ['MA04', 1], ['MA07', 1]], labor: { cut: 0.3, sew: 0.9, finish: 0.3, pack: 0.6 }, oh: 2 },
      M107: { lines: [['MT01', 0.03], ['MT06', 0.004], ['MT04', 0.004], ['MT08', 0.0005], ['MT09', 0.2], ['MA01', 1], ['MA04', 1], ['MA07', 1]], labor: { cut: 0.3, sew: 1, finish: 0.3, pack: 0.6 }, oh: 2 },
      M111: { lines: [['MT01', 0.05], ['MT10', 0.01], ['MT04', 0.006], ['MT07', 0.0008], ['MT08', 0.0005], ['MT09', 0.17], ['MA01', 1], ['MA04', 1], ['MA07', 1]], labor: { cut: 0.3, sew: 1, finish: 0.3, pack: 0.6 }, oh: 2 },
      M113: { lines: [['MT05', 0.045], ['MT04', 0.004], ['MT07', 0.0008], ['MT08', 0.0005], ['MT09', 0.19], ['MA01', 1], ['MA04', 1], ['MA07', 1]], labor: { cut: 0.3, sew: 0.9, finish: 0.3, pack: 0.6 }, oh: 2 },
      M124: { lines: [['MT05', 0.03], ['MT03', 0.005], ['MT04', 0.004], ['MT08', 0.0005], ['MT09', 0.2], ['MA01', 1], ['MA04', 1], ['MA07', 1]], labor: { cut: 0.3, sew: 0.9, finish: 0.4, pack: 0.6 }, oh: 2 }
    };
    Object.keys(B).forEach(mid => { const m = DB.models.find(x => x.id === mid); if (!m) return; m.mfg = 1; DB.boms.push({ id: mid, model: mid, lines: B[mid].lines, labor: B[mid].labor, oh: B[mid].oh, waste: 2, upd: dayStr(-30) }); });

    /* ===== العمال ومصانع التشغيل للغير ===== */
    const W = [
      ['W01', 'د/ رانيا فوزي', 'in', 'كيميائية – وزن وتجهيز الخامات', 'day', 450], ['W02', 'محمود رجب', 'in', 'مساعد وزن وتجهيز', 'day', 300],
      ['W03', 'أم هاني', 'in', 'عاملة خلط وتصنيع', 'piece', 0], ['W04', 'سمية عبد الله', 'in', 'عاملة خلط وتصنيع', 'piece', 0],
      ['W05', 'نادية فتحي', 'in', 'عاملة تعبئة على الماكينة', 'piece', 0], ['W06', 'عبير سعيد', 'in', 'عاملة تعبئة على الماكينة', 'piece', 0],
      ['W07', 'د/ هبة سليم', 'in', 'مراقبة الجودة', 'both', 350], ['W08', 'هاني صلاح', 'in', 'فحص ولصق الليبل', 'day', 230],
      ['W09', 'أحمد عيد', 'in', 'تعبئة وتغليف وكرتنة', 'day', 220], ['W10', 'مصنع الشروق للتصنيع للغير – برج العرب', 'ext', 'مصنع تشغيل للغير (خلط وتعبئة)', 'piece', 0],
      ['W11', 'مصنع النخبة للتصنيع للغير – العاشر', 'ext', 'مصنع تشغيل للغير (شامبو ولوشن)', 'piece', 0]];
    W.forEach(w => DB.workers.push({ id: w[0], name: w[1], kind: w[2], job: w[3], pay: w[4], wage: w[5], otRate: 25, sahraRate: 120, phone: '01' + ri(0, 2) + '0000' + pad(ri(1000, 9999), 4), active: 1, start: dayStr(-400) }));
    const STG = { cut: ['W01', 'W02'], sew: ['W03', 'W04', 'W05', 'W06'], finish: ['W07', 'W08'], pack: ['W09'] };

    /* ===== فواتير شراء الخامات ===== */
    let gn = 0, mm = 0;
    const mmove = (date, ts, matId, qty, kind, ref, cost, note) => DB.matmoves.push({ id: 'MM' + (++mm), date, ts, mat: matId, qty: r2(qty), kind, ref, cost: r2(cost), note: note || '' });
    [[-32, 'SPM1'], [-32, 'SPM2'], [-16, 'SPM1'], [-15, 'SPM2'], [-4, 'SPM1']].forEach(([d, sp]) => {
      const lines = DB.materials.filter(m => m.sup === sp).map(m => [m.id, m.unit === 'قطعة' ? Math.round(m.min * (d < -20 ? 1.4 : 0.8) / 50) * 50 : Math.round(m.min * (d < -20 ? 1.5 : 0.8)), m.cost]);
      const total = r2(lines.reduce((a, l) => a + l[1] * l[2], 0)); gn++;
      const g = { id: 'MG' + gn, no: 'خام-' + pad(gn, 4), date: dayStr(d), ts: tsOf(d, 11, 0), sup: sp, lines, total, supInv: 'F-' + ri(1000, 9999), note: '' };
      DB.mgrns.push(g); lines.forEach(l => mmove(g.date, g.ts, l[0], l[1], 'buy', g.id, l[2], 'فاتورة ' + g.no));
      if (d < -10) { const amt = r2(total * (sp === 'SPM2' ? 1 : 0.6)); DB.supPays.push({ id: 'SPYM' + gn, no: 'سد-م' + pad(gn, 3), date: dayStr(d + 6), sup: sp, amount: amt, acct: 'BNK1', note: 'سداد فاتورة خامات ' + g.no }); DB.treasury.push({ id: 'TSPM' + gn, date: dayStr(d + 6), ts: tsOf(d + 6, 12, 30), acct: 'BNK1', dir: -1, amount: amt, cat: 'سداد مورد', ref: sp, note: (DB.suppliers.find(x => x.id === sp) || {}).name }); }
    });

    /* ===== أوامر التشغيل ===== */
    const itemsOf = (mid, color) => DB.items.filter(i => i.model === mid && i.color === color);
    const PO = [
      [-27, 'M101', 0, 'done', null], [-24, 'M106', 0, 'done', null], [-20, 'M111', 0, 'done', 'W11'], [-17, 'M107', 0, 'done', null],
      [-12, 'M113', 0, 'done', null], [-9, 'M124', 0, 'pack', 'W10'], [-7, 'M101', 1, 'finish', null], [-5, 'M106', 1, 'sew', 'W11'],
      [-3, 'M111', 1, 'cut', null], [-1, 'M113', 1, 'planned', null]];
    let pn = 0, wl = 0;
    const SEQ = ['cut', 'sew', 'finish', 'pack'];
    PO.forEach(([d, mid, ci, st, ext]) => {
      const m = DB.models.find(x => x.id === mid); if (!m) return; const color = m.colors[ci % m.colors.length];
      const vs = itemsOf(mid, color); const per = mid === 'M101' ? 240 : 300;
      const lines = vs.map((it, k) => [it.id, k === 0 || k === vs.length - 1 ? per / 2 : per]);
      const qty = lines.reduce((a, l) => a + l[1], 0); pn++;
      const o = { id: 'PO' + pad(pn, 3), no: 'تشغيل-' + pad(pn, 4), date: dayStr(d), ts: tsOf(d, 9, 30), due: dayStr(d + 10), model: mid, color, lines, ws: ext || 'in', stage: st === 'done' ? 'done' : st, issued: st !== 'planned', recv: {}, note: ext ? 'الخلط والتعبئة لدى مصنع تشغيل للغير' : '', by: 'U90', hist: [{ st: 'planned', ts: tsOf(d, 9, 30) }] };
      const volOf = z => { const mm = String(z || '').match(/([\d.]+)\s*(لتر|كجم|مل|جم)?/); return mm ? +mm[1] * (/لتر|كجم/.test(mm[2] || '') ? 1000 : 1) : 0; }; const vmin = Math.min.apply(null, vs.map(v => volOf(v.size)).filter(Boolean)) || 1; const qeq = lines.reduce((a, [it, n]) => { const v = volOf((DB.items.find(x => x.id === it) || {}).size); return a + n * (v ? v / vmin : 1); }, 0);
      if (o.issued) { const bm = DB.boms.find(b => b.id === mid); bm.lines.forEach(([mt, q]) => { const need = r2(q * (mat(mt).cat === 'acc' ? qty : qeq) * 1.02); mmove(o.date, tsOf(d, 10, 0), mt, -need, 'issue', o.id, mat(mt).cost, 'صرف لأمر ' + o.no); }); }
      const reached = st === 'done' ? 4 : SEQ.indexOf(st);
      SEQ.forEach((sg, k) => {
        if (k > reached || (k === reached && st !== 'done' && k > 0 && rnd() < 0.5)) return;
        const day = Math.min(-1, d + 1 + k * 2); o.hist.push({ st: sg, ts: tsOf(day, 9, 0) });
        const bm = DB.boms.find(b => b.id === mid); const rate = bm.labor[sg];
        if (k === reached && st !== 'done') { /* المرحلة الجارية: إنتاج جزئي */ const done = Math.round(qty * 0.5); const ws = sg === 'sew' && ext ? [ext] : STG[sg]; ws.forEach((w, j) => { const q = Math.round(done / ws.length); if (q > 0) DB.wlog.push({ id: 'WL' + (++wl), date: dayStr(day), ts: tsOf(day, 17, 0), worker: w, porder: o.id, stage: sg, qty: q, rate, amount: r2(q * rate) }); }); return; }
        const ws = sg === 'sew' && ext ? [ext] : STG[sg];
        ws.forEach((w, j) => { const wk = (DB.workers.find(x => x.id === w) || {}); if (wk.pay === 'day') return; const q = Math.round(qty / ws.length); DB.wlog.push({ id: 'WL' + (++wl), date: dayStr(day), ts: tsOf(day, 17, 0), worker: w, porder: o.id, stage: sg, qty: q, rate, amount: r2(q * rate) }); });
      });
      if (st === 'done') {
        const rd = Math.min(-1, d + 9); o.hist.push({ st: 'done', ts: tsOf(rd, 15, 0) }); o.closed = dayStr(rd);
        o.lot = 'LOT-' + o.no.replace('تشغيل-', ''); const ex = new Date(base); ex.setDate(ex.getDate() + rd); ex.setMonth(ex.getMonth() + 24); o.exp = dstr(ex);
        lines.forEach(([it, q]) => { const got = q - (rnd() < 0.3 ? 2 : 0); o.recv[it] = got; const bid = 'BL-' + o.id + '-' + it; DB.batches.push({ id: bid, item: it, no: o.lot, exp: o.exp, recv: dayStr(rd), porder: o.id }); DB.moves.push({ id: 'MPR' + o.id + it, date: dayStr(rd), from: null, to: DB.settings[0].mfg.fgLoc, item: it, batch: bid, qty: got, doc: o.id, kind: 'prod' }); });
      }
      DB.porders.push(o);
    });

    /* ===== الحضور اليومي (آخر 14 يومًا) وسداد الأجور الأسبوعي ===== */
    for (let d = -14; d <= -1; d++) {
      const wd = new Date(base); wd.setDate(wd.getDate() + d); if (wd.getDay() === 5) continue;
      DB.workers.filter(w => w.kind === 'in' && w.pay !== 'piece').forEach(w => {
        const abs = rnd() < 0.06; const ot = abs ? 0 : rnd() < 0.3 ? ri(1, 3) : 0; const sahra = !abs && rnd() < 0.12 ? 1 : 0;
        DB.watt.push({ id: 'A' + dayStr(d) + w.id, date: dayStr(d), worker: w.id, st: abs ? 'a' : 'p', ot, sahra, amount: abs ? 0 : r2(w.wage + ot * w.otRate + sahra * w.sahraRate) });
      });
      if (wd.getDay() === 4) {
        DB.workers.forEach(w => {
          const earned = DB.watt.filter(a => a.worker === w.id && a.date < dayStr(d - 1)).reduce((a, x) => a + x.amount, 0) + DB.wlog.filter(l => l.worker === w.id && l.date < dayStr(d - 1)).reduce((a, x) => a + x.amount, 0);
          const paid = DB.wpays.filter(p => p.worker === w.id).reduce((a, x) => a + x.amount, 0); const due = r2(earned - paid);
          if (due > 50) { const n = DB.wpays.length + 1; const p = { id: 'WP' + n, no: 'أجر-' + pad(n, 4), date: dayStr(d), ts: tsOf(d, 18, 0), worker: w.id, amount: due, acct: 'HQ', kind: 'week', note: 'أجر الأسبوع' }; DB.wpays.push(p); DB.treasury.push({ id: 'TWP' + n, date: p.date, ts: p.ts, acct: 'HQ', dir: -1, amount: due, cat: 'أجور عمال الإنتاج', ref: w.id, note: w.name }); }
        });
      }
    }

    /* ===== الشركاء: شريك في المصنع فقط، وشريك في الجملة فقط، وشريك في الاثنين ===== */
    DB.partners = []; DB.pshares = []; DB.ptx = []; DB.pdist = [];
    DB.settings[0].partners = { mfgPct: 40, dacct: 'HQ' };
    if (!CLEAN) {
      DB.partners.push({ id: 'PR1', name: 'م/ محمود عبد الحميد', phone: '01001234567', nid: 'شريك في المصنع والجملة' }, { id: 'PR2', name: 'أ/ هاني سعيد', phone: '01112345678', nid: 'شريك في المصنع فقط' }, { id: 'PR3', name: 'أ/ سامح فؤاد', phone: '01223456789', nid: 'شريك في الجملة والتوزيع فقط' });
      DB.pshares.push({ id: 'PS1', partner: 'PR1', ent: 'mfg', pct: 60, capital: 600000 }, { id: 'PS2', partner: 'PR1', ent: 'trade', pct: 50, capital: 500000 }, { id: 'PS3', partner: 'PR2', ent: 'mfg', pct: 40, capital: 400000 }, { id: 'PS4', partner: 'PR3', ent: 'trade', pct: 50, capital: 500000 });
      const m1 = new Date(base); m1.setDate(1); m1.setMonth(m1.getMonth() - 1); const m1e = new Date(base); m1e.setDate(0);
      const dist = [['mfg', 48000, [['PR1', 60], ['PR2', 40]]], ['trade', 72000, [['PR1', 50], ['PR3', 50]]]];
      dist.forEach(([e, amt, ps], i) => { const no = 'توزيع-' + pad(i + 1, 4); const d = { id: 'PD' + (i + 1), no, date: dayStr(-10), ts: tsOf(-10, 12, i), ent: e, from: dstr(m1), to: dstr(m1e), amount: amt, lines: ps.map(([p, pc]) => [p, pc, r2(amt * pc / 100)]), by: 'U01' }; DB.pdist.push(d);
        d.lines.forEach(([p, pc, v], j) => DB.ptx.push({ id: 'PTD' + i + j, no, date: d.date, ts: d.ts + j, partner: p, ent: e, kind: 'profit', amount: v, note: 'عن الفترة ' + d.from + ' إلى ' + d.to, ref: d.id, by: 'U01' })); });
      [[-25, 'PR1', 'mfg', 8000], [-18, 'PR3', 'trade', 12000], [-12, 'PR2', 'mfg', 6000], [-6, 'PR1', 'trade', 10000], [-3, 'PR3', 'trade', 5000], [-1, 'PR2', 'mfg', 4500]].forEach(([d, p, e, a], i) => {
        const t = { id: 'PTW' + i, no: 'سحب-' + pad(i + 1, 4), date: dayStr(d), ts: tsOf(d, 14, 0), partner: p, ent: e, kind: 'draw', amount: a, acct: 'HQ', note: 'مسحوبات شخصية', by: 'U01' }; DB.ptx.push(t);
        DB.treasury.push({ id: 'TPW' + i, date: t.date, ts: t.ts, acct: 'HQ', dir: -1, amount: a, cat: 'مسحوبات شريك', ref: p, note: DB.partners.find(x => x.id === p).name }); });
    }
    return DB;
  }
  if (typeof module !== 'undefined') module.exports = mfgSeed; else root.buildSeed = mfgSeed;
})(typeof window !== 'undefined' ? window : this);
