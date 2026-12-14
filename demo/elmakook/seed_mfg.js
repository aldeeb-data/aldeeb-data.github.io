/* ELMAKOOK ERP SYSTEM – بيانات التصنيع (الورشة / المصنع) فوق بيانات الجملة والتوزيع
   يضيف إلى قاعدة البيانات: الخامات والإكسسوارات، وبطاقات تكلفة الموديلات، وأوامر التشغيل،
   والعمال والورش الخارجية، والحضور والإنتاجية والمستحقات، ومخزن الإنتاج التام.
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
      stages: [['cut', 'القص'], ['sew', 'الخياطة'], ['finish', 'التشطيب والكي'], ['pack', 'التعبئة والتغليف']],
      fgLoc: 'BWS', otRate: 25, sahraRate: 120, payAcct: 'HQ', weekStart: 6
    };
    ['materials', 'matmoves', 'mgrns', 'boms', 'porders', 'workers', 'wlog', 'watt', 'wpays'].forEach(c => DB[c] = DB[c] || []);
    if (!DB.locations.find(l => l.id === 'FG')) DB.locations.push({ id: 'FG', name: 'مخزن الإنتاج التام – المصنع', kind: 'main', br: null });
    if (!DB.users.find(u => u.role === 'prod')) DB.users.splice(2, 0, { id: 'U90', name: CLEAN ? 'مسؤول الإنتاج' : 'م/ سامح عبد الفتاح', role: 'prod', br: null, title: 'مدير الإنتاج والورشة' });
    if (CLEAN) return DB;

    /* ===== الخامات والإكسسوارات ===== */
    DB.suppliers.push(
      { id: 'SPM1', name: 'توكيل المحلة للأقمشة – شارع الغورية', phone: '040-0000101', terms: 30, depts: [], mat: 1 },
      { id: 'SPM2', name: 'مؤسسة الخياط للإكسسوارات والخيوط – العطارين', phone: '03-0000102', terms: 15, depts: [], mat: 1 });
    const MAT = [
      ['MT01', 'قماش قطن كاروه', 'fabric', 'متر', 58, 300, 'SPM1'], ['MT02', 'قماش قطن سادة (بوبلين)', 'fabric', 'متر', 52, 300, 'SPM1'],
      ['MT03', 'قماش جبردين', 'fabric', 'متر', 75, 250, 'SPM1'], ['MT04', 'قماش دينم 12 أوقية', 'fabric', 'متر', 95, 250, 'SPM1'],
      ['MT05', 'قماش باراشوت مبطن', 'fabric', 'متر', 88, 150, 'SPM1'], ['MT06', 'بطانة', 'fabric', 'متر', 28, 150, 'SPM1'],
      ['MT07', 'فايبر حشو', 'fabric', 'كجم', 110, 40, 'SPM1'], ['MT08', 'خيط تريكو أكريليك', 'fabric', 'كجم', 165, 60, 'SPM1'],
      ['MA01', 'زراير قميص', 'acc', 'قطعة', 0.35, 3000, 'SPM2'], ['MA02', 'زرار جينز معدن', 'acc', 'قطعة', 1.5, 800, 'SPM2'],
      ['MA03', 'سوستة 18 سم', 'acc', 'قطعة', 3.5, 500, 'SPM2'], ['MA04', 'سوستة جاكيت 60 سم', 'acc', 'قطعة', 9, 200, 'SPM2'],
      ['MA05', 'خيط خياطة (بكرة 5000 م)', 'acc', 'بكرة', 38, 60, 'SPM2'], ['MA06', 'تيكت الماركة والمقاس', 'acc', 'قطعة', 0.6, 3000, 'SPM2'],
      ['MA07', 'كيس تغليف شفاف', 'acc', 'قطعة', 0.9, 3000, 'SPM2'], ['MA08', 'كرتونة تعبئة (24 قطعة)', 'acc', 'قطعة', 14, 150, 'SPM2']];
    MAT.forEach(m => DB.materials.push({ id: m[0], name: m[1], cat: m[2], unit: m[3], cost: m[4], min: m[5], sup: m[6], active: 1 }));
    const mat = id => DB.materials.find(m => m.id === id);

    /* ===== بطاقات تكلفة الموديلات المصنّعة داخليًا ===== */
    const B = {
      M101: { lines: [['MT01', 1.6], ['MA01', 9], ['MA05', 0.02], ['MA06', 2], ['MA07', 1]], labor: { cut: 4, sew: 22, finish: 6, pack: 2 }, oh: 10 },
      M102: { lines: [['MT02', 1.5], ['MA01', 9], ['MA05', 0.02], ['MA06', 2], ['MA07', 1]], labor: { cut: 4, sew: 20, finish: 6, pack: 2 }, oh: 10 },
      M104: { lines: [['MT03', 1.3], ['MA03', 1], ['MA02', 1], ['MA05', 0.025], ['MA06', 2], ['MA07', 1]], labor: { cut: 5, sew: 28, finish: 7, pack: 2 }, oh: 12 },
      M125: { lines: [['MT04', 1.4], ['MA02', 5], ['MA03', 1], ['MA05', 0.03], ['MA06', 2], ['MA07', 1]], labor: { cut: 6, sew: 34, finish: 10, pack: 2 }, oh: 14 },
      M128: { lines: [['MT05', 1.8], ['MT06', 1.6], ['MT07', 0.35], ['MA04', 1], ['MA05', 0.04], ['MA06', 2], ['MA07', 1]], labor: { cut: 8, sew: 55, finish: 10, pack: 3 }, oh: 18 },
      M132: { lines: [['MT05', 1.1], ['MT06', 1], ['MT07', 0.2], ['MA04', 1], ['MA05', 0.03], ['MA06', 2], ['MA07', 1]], labor: { cut: 6, sew: 40, finish: 8, pack: 2 }, oh: 14 }
    };
    Object.keys(B).forEach(mid => { const m = DB.models.find(x => x.id === mid); if (!m) return; m.mfg = 1; DB.boms.push({ id: mid, model: mid, lines: B[mid].lines, labor: B[mid].labor, oh: B[mid].oh, waste: 3, upd: dayStr(-30) }); });

    /* ===== العمال والورش الخارجية ===== */
    const W = [
      ['W01', 'عم صابر القصاص', 'in', 'قصاص', 'day', 450], ['W02', 'محمود رجب', 'in', 'مساعد قصاص', 'day', 300],
      ['W03', 'أم هاني', 'in', 'خياطة أوفرلوك', 'piece', 0], ['W04', 'سمية عبد الله', 'in', 'خياطة سنجر', 'piece', 0],
      ['W05', 'نادية فتحي', 'in', 'خياطة سنجر', 'piece', 0], ['W06', 'عبير سعيد', 'in', 'خياطة سنجر', 'piece', 0],
      ['W07', 'حسن الكواء', 'in', 'كي وتشطيب', 'both', 250], ['W08', 'هاني صلاح', 'in', 'تشطيب وقص خيط', 'day', 230],
      ['W09', 'أحمد عيد', 'in', 'تعبئة وتغليف', 'day', 220], ['W10', 'ورشة الأمل للتشغيل – كرموز', 'ext', 'ورشة تشغيل خارجي (خياطة)', 'piece', 0],
      ['W11', 'ورشة الحاج فوزي – العوايد', 'ext', 'ورشة تشغيل خارجي (جواكت)', 'piece', 0]];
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
      [-27, 'M101', 0, 'done', null], [-24, 'M125', 0, 'done', null], [-20, 'M128', 0, 'done', 'W11'], [-17, 'M102', 1, 'done', null],
      [-12, 'M104', 0, 'done', null], [-9, 'M132', 1, 'pack', 'W11'], [-7, 'M101', 1, 'finish', null], [-5, 'M125', 1, 'sew', 'W10'],
      [-3, 'M128', 1, 'cut', null], [-1, 'M102', 0, 'planned', null]];
    let pn = 0, wl = 0;
    const SEQ = ['cut', 'sew', 'finish', 'pack'];
    PO.forEach(([d, mid, ci, st, ext]) => {
      const m = DB.models.find(x => x.id === mid); if (!m) return; const color = m.colors[ci % m.colors.length];
      const vs = itemsOf(mid, color); const per = mid === 'M128' || mid === 'M132' ? 24 : 36;
      const lines = vs.map((it, k) => [it.id, k === 0 || k === vs.length - 1 ? per / 2 : per]);
      const qty = lines.reduce((a, l) => a + l[1], 0); pn++;
      const o = { id: 'PO' + pad(pn, 3), no: 'تشغيل-' + pad(pn, 4), date: dayStr(d), ts: tsOf(d, 9, 30), due: dayStr(d + 10), model: mid, color, lines, ws: ext || 'in', stage: st === 'done' ? 'done' : st, issued: st !== 'planned', recv: {}, note: ext ? 'الخياطة في ورشة خارجية' : '', by: 'U90', hist: [{ st: 'planned', ts: tsOf(d, 9, 30) }] };
      if (o.issued) { const bm = DB.boms.find(b => b.id === mid); bm.lines.forEach(([mt, q]) => { const need = r2(q * qty * 1.03); mmove(o.date, tsOf(d, 10, 0), mt, -need, 'issue', o.id, mat(mt).cost, 'صرف لأمر ' + o.no); }); }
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
        lines.forEach(([it, q]) => { const got = q - (rnd() < 0.3 ? 1 : 0); o.recv[it] = got; DB.moves.push({ id: 'MPR' + o.id + it, date: dayStr(rd), from: null, to: DB.settings[0].mfg.fgLoc, item: it, batch: 'BT-' + it, qty: got, doc: o.id, kind: 'prod' }); });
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

    /* ===== إضافات الإصدار 1.1: الأكواد الداخلية والموردون المتعددون والماكينات وتشغيل العمال بالوقت والهالك والتكاليف والصور ===== */
    DB.settings[0].mfg.workH = 9; DB.settings[0].mfg.dayStart = 8; DB.settings[0].mfg.breakM = 60; DB.settings[0].mfg.vatPct = 14;
    DB.machines = []; DB.wjobs = []; DB.mimgs = [];
    const DPC = { D01: 'RG', D02: 'HR', D03: 'WL', D04: 'BN', D05: 'BT', D06: 'JN', D07: 'SH', D08: 'AK' };
    DB.models.forEach((m, k) => { m.code = 'NR-' + (DPC[m.dept] || 'GN') + '-' + pad(k + 1, 3); m.desc = m.desc || (m.grp ? m.grp + ' – ' : '') + 'موسم ' + (m.season || 'دائم'); m.created = dayStr(-60); });
    DB.items.forEach(it => { const m = DB.models.find(x => x.id === it.model); if (m) it.code = m.code + '-' + (m.colors.indexOf(it.color) + 1) + '-' + String(it.size).replace(/\s/g, ''); });
    /* صورة توضيحية لكل موديل مصنّع (رسم مبسّط بلون الموديل) */
    const CLR = { 'أزرق': '#2f5fa8', 'أبيض': '#e9eef2', 'كحلي': '#1d2b4f', 'أسود': '#222', 'أزرق غامق': '#1f3d6b', 'أحمر': '#b3262e' };
    const svgImg = (c, kind) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="14" fill="#eef4f5"/>${kind === 'pants' ? `<path d="M38 18h44l6 86H66l-6-52-6 52H32z" fill="${c}" stroke="#0005" stroke-width="2"/>` : `<path d="M44 16l-26 14 8 22 10-5v55h48V47l10 5 8-22-26-14c-2 8-8 12-16 12s-14-4-16-12z" fill="${c}" stroke="#0005" stroke-width="2"/>${kind === 'jacket' ? '<path d="M60 30v76" stroke="#ccc" stroke-width="3"/>' : '<circle cx="60" cy="50" r="2" fill="#fff"/><circle cx="60" cy="64" r="2" fill="#fff"/><circle cx="60" cy="78" r="2" fill="#fff"/>'}`}</svg>`);
    [['M101', 'shirt'], ['M102', 'shirt'], ['M104', 'pants'], ['M125', 'pants'], ['M128', 'jacket'], ['M132', 'jacket']].forEach(([mid, kind]) => { const m = DB.models.find(x => x.id === mid); if (m) DB.mimgs.push({ id: mid, d: svgImg(CLR[m.colors[0]] || '#0f4c5c', kind), upd: dayStr(-60) }); });
    /* أكثر من مورد للخامة الواحدة: لكل مورد اسمه وكوده */
    DB.suppliers.push({ id: 'SPM3', name: 'شركة النيل للغزل والنسيج – شبرا الخيمة', phone: '02-0000103', terms: 45, depts: [], mat: 1 });
    const MCODE = { MT01: 'QM-KR-01', MT02: 'QM-BP-02', MT03: 'QM-GB-03', MT04: 'QM-DN-04', MT05: 'QM-PR-05', MT06: 'QM-BT-06', MT07: 'HS-FB-07', MT08: 'KH-TR-08', MA01: 'AK-ZR-01', MA02: 'AK-ZJ-02', MA03: 'AK-SW-03', MA04: 'AK-SJ-04', MA05: 'AK-KH-05', MA06: 'AK-TK-06', MA07: 'TG-KS-07', MA08: 'TG-KR-08' };
    const ALT = { MT01: ['كاروهات قطن 100% عرض 150', 'NL-C150-K', 0.97], MT02: ['بوبلين أبيض/ألوان عرض 150', 'NL-POP-150', 0.98], MT03: ['جبردين ليكرا', 'NL-GAB-L', 1.02], MT04: ['دنيم 12oz إندجو', 'NL-DEN12', 0.96] };
    DB.materials.forEach(m => { m.code = MCODE[m.id] || m.id; const sp = m.sup; const own = { SPM1: ['المحلة', 'MH-'], SPM2: ['الخياط', 'KH-'] }[sp] || ['', 'S-']; m.sups = [{ sup: sp, sname: m.name, scode: own[1] + m.id.slice(2) + (m.cat === 'fabric' ? '-M' : ''), last: m.cost }]; if (ALT[m.id]) m.sups.push({ sup: 'SPM3', sname: ALT[m.id][0], scode: ALT[m.id][1], last: r2(m.cost * ALT[m.id][2]) }); });
    /* بنود التكلفة الأخرى وهامش الربح لكل موديل مصنّع */
    DB.boms.forEach(b => { const big = b.id === 'M128' || b.id === 'M132'; b.extras = [['buttonholes', 'العراوي والزراير (تشغيل)', 'amt', big ? 0 : 1.5], ['print', 'الطباعة أو التطريز', 'amt', b.id === 'M101' ? 0 : 0], ['carton', 'الكرتون', 'amt', big ? 1.2 : 0.6], ['transport', 'النقل', 'pct', 2], ['storage', 'التخزين', 'pct', 1], ['tips', 'الإكراميات', 'amt', 0.5], ['oh', 'مصاريف غير مباشرة (كهرباء – إيجار – صيانة)', 'amt', b.oh]].filter(x => x[3]); b.oh = 0; b.margins = { price: 80, sp: 40, tp: 30, wp: 20 }; b.vat = { on: 1, pct: 14 }; });
    /* الماكينات */
    [['1', 'ماكينة قص كهربائي', 'صالة القص'], ['2', 'سنجر صناعي', 'صالة الخياطة'], ['3', 'سنجر صناعي', 'صالة الخياطة'], ['4', 'أوفرلوك 5 فتلة', 'صالة الخياطة'], ['5', 'ماكينة عراوي وزراير', 'صالة الخياطة'], ['6', 'مكواة بخار صناعي', 'صالة التشطيب']].forEach(([no, name, place], i) => DB.machines.push({ id: 'MC' + (i + 1), no, name, place, active: 1 }));
    /* تشغيل عمال اليومية بالوقت على الأوامر (القص والتشطيب والتعبئة) والهالك الفعلي للأوامر المنتهية */
    const MCH = { W01: 'MC1', W02: 'MC1', W07: 'MC6', W08: '', W09: '' };
    let jn = 0;
    DB.porders.forEach(o => {
      const doneS = o.hist.map(h => h.st); const qty = o.lines.reduce((a, l) => a + l[1], 0);
      [['cut', ['W01', 'W02']], ['finish', ['W07', 'W08']], ['pack', ['W09']]].forEach(([sg, ws]) => {
        const h = o.hist.find(x => x.st === sg); if (!h) return; const nextH = o.hist[o.hist.indexOf(h) + 1]; const open = !nextH && o.stage === sg;
        ws.forEach((w, j) => { const st = h.ts + j * 20 * 60000; const hrs = sg === 'cut' ? 5 + (qty > 300 ? 3 : 1) : sg === 'finish' ? 6 + j : 4; const en = open ? null : st + hrs * 3600000 + (sg === 'finish' && j === 0 && qty > 250 ? 10 * 3600000 : 0);
          DB.wjobs.push({ id: 'WJ' + (++jn), porder: o.id, model: o.model, worker: w, machine: MCH[w] || '', stage: sg, start: st, end: en, qty: open ? 0 : Math.round(qty / ws.length), by: 'U90' }); });
      });
      if (o.stage === 'done') { const bm = DB.boms.find(b => b.id === o.model); const fab = bm.lines.filter(([mt]) => mt.startsWith('MT')); o.waste = {}; fab.forEach(([mt, q]) => { o.waste[mt] = r2(q * qty * (0.018 + rnd() * 0.02)); }); o.wasteTs = o.hist[o.hist.length - 1].ts; }
      DB.wlog.filter(l => l.porder === o.id).forEach((l, k) => { l.model = o.model; const wk = DB.workers.find(x => x.id === l.worker) || {}; l.machine = wk.kind === 'ext' ? '' : ['MC2', 'MC3', 'MC4', 'MC5'][k % 4]; l.start = o.date; });
    });

    /* ===== الشركاء: شريك في المصنع فقط، وشريك في الجملة فقط، وشريك في الاثنين ===== */
    DB.partners = []; DB.pshares = []; DB.ptx = []; DB.pdist = [];
    DB.settings[0].partners = { mfgPct: 40, dacct: 'HQ' };
    if (!CLEAN) {
      DB.partners.push({ id: 'PR1', name: 'م/ محمود عبد الحميد', phone: '01001234567', nid: 'شريك في المصنع والجملة' }, { id: 'PR2', name: 'أ/ هاني سعيد', phone: '01112345678', nid: 'شريك في المصنع فقط' }, { id: 'PR3', name: 'أ/ سامح فؤاد', phone: '01223456789', nid: 'شريك في مكتب الجملة فقط' });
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
