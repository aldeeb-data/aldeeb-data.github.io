/* DEEB TAX – محرك الحساب الضريبي (القيمة المضافة – الخصم والإضافة – الضريبة النسبية للنظام المبسط)
   يطابق منطق ملفات «متابعة الضرائب» المعتمدة (الأوروبية والباهي) معادلةً بمعادلة.
   يعمل في المتصفح وفي Node.js.
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis – aldeebdata.com */
(function (root) {
  'use strict';

  /* ===================== أدوات التاريخ (أرقام تسلسلية مثل Excel) ===================== */
  const EPOCH = Date.UTC(1899, 11, 30);
  const DAY = 86400000;
  const DATE = (y, m, d) => { const t = Date.UTC(y, m - 1, d); return Math.round((t - EPOCH) / DAY); };
  const parts = s => { const d = new Date(EPOCH + Math.floor(s) * DAY); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay() + 1 }; };
  const YEAR = s => parts(s).y;
  const MONTH = s => parts(s).m;
  const MSTART = s => { const p = parts(s); return DATE(p.y, p.m, 1); };
  const QSTART = s => { const p = parts(s); return DATE(p.y, (Math.ceil(p.m / 3) - 1) * 3 + 1, 1); };
  const EDATE = (s, n) => { const p = parts(s); const t = new Date(Date.UTC(p.y, p.m - 1 + n, 1)); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return DATE(t.getUTCFullYear(), t.getUTCMonth() + 1, Math.min(p.d, last)); };
  const EOMONTH = (s, n) => { const p = parts(s); const t = new Date(Date.UTC(p.y, p.m + n, 0)); return DATE(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
  const WEEKDAY = s => parts(s).wd;
  const MOD = (a, b) => a - b * Math.floor(a / b);
  const todaySerial = () => { const n = new Date(); return DATE(n.getFullYear(), n.getMonth() + 1, n.getDate()); };
  const toISO = s => { if (s === '' || s == null) return ''; const p = parts(s); return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0'); };
  const fromISO = t => { if (!t) return ''; const m = String(t).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); return m ? DATE(+m[1], +m[2], +m[3]) : ''; };
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const monthLabel = s => { const p = parts(s); return MONTHS_AR[p.m - 1] + ' ' + p.y; };
  const qLabel = s => { const p = parts(s); return 'الربع ' + Math.ceil(p.m / 3) + ' - ' + p.y; };

  /* DATEVALUE(LEFT(x,10)) + TIMEVALUE(MID(x,12,8)) */
  function parseDateRaw(v) {
    if (v === '' || v == null) return '';
    if (typeof v === 'number') return v;
    if (v instanceof Date) return (v.getTime() - EPOCH) / DAY;
    const s = String(v).trim();
    let m = s.slice(0, 10).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/) || s.slice(0, 10).match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    let base;
    if (m) base = DATE(+m[1], +m[2], +m[3]);
    else { m = s.slice(0, 10).match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/); if (m) base = DATE(+m[3], +m[1], +m[2]); }
    if (base == null) return '';
    let t = 0; const tm = s.slice(11, 19).match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (tm) t = (+tm[1] * 3600 + +tm[2] * 60 + +(tm[3] || 0)) / 86400;
    return base + t;
  }
  /* VALUE() */
  function VAL(v) {
    if (v === '' || v == null) return null;
    if (typeof v === 'number') return v;
    const s = String(v).replace(/,/g, '').trim();
    if (s === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
    return +s;
  }
  const NUM0 = v => { const x = VAL(v); return x == null ? 0 : x; };
  const STR = v => (v == null ? '' : String(v));
  const has = (s, w) => STR(s).toLowerCase().indexOf(w.toLowerCase()) >= 0;
  const keyRin = v => { const x = VAL(v); return x == null ? STR(v).trim() : String(x); };

  /* اليوم بعد تصحيح التوقيت */
  function dayFix(M, mode) {
    if (M === '' || M == null) return '';
    if (mode === '21h') { // الأوروبية: 21:00:00 تمامًا = منتصف الليل
      const frac = M - Math.floor(M); const sec = Math.round(frac * 86400);
      return Math.floor(M + (sec === 75600 ? 3 / 24 : 0));
    }
    if (mode === 'egypt') { // الباهي: تحويل من جرينتش إلى توقيت مصر بالتوقيت الصيفي
      const y = YEAR(M);
      const a = DATE(y, 4, 30) - MOD(WEEKDAY(DATE(y, 4, 30)) - 6, 7) - 2 / 24;
      const b = DATE(y, 10, 31) - MOD(WEEKDAY(DATE(y, 10, 31)) - 5, 7) + 21 / 24;
      const dst = y >= 2023 && M >= a && M < b;
      return Math.floor(M + (dst ? 3 : 2) / 24);
    }
    return Math.floor(M);
  }

  /* ===================== أسماء أعمدة ملفات البوابة ===================== */
  const normH = s => STR(s).replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ه\b/g, 'ه').replace(/[\s_\-:]+/g, ' ').replace(/[()]/g, '').trim().toLowerCase();
  const INV_COLS = {
    type: ['نوع الفاتورة', 'نوع المستند', 'Document Type', 'Type'],
    status: ['حالة الفاتورة', 'الحالة', 'Status'],
    uuid: ['الرقم الإلكتروني', 'الرقم الإلكترونى', 'UUID', 'الرقم الإلكتروني (UUID)'],
    dir: ['اتجاه الفاتورة', 'اتجاه المستند', 'Direction'],
    docno: ['رقم المستند', 'الرقم الداخلى', 'الرقم الداخلي', 'Internal ID'],
    date: ['تاريخ الإصدار', 'تاريخ الاصدار', 'Date Issued', 'Issue Date'],
    rrin: ['رقم التسجيل للمستلم', 'الرقم الضريبى للمشترى', 'Receiver ID'],
    rname: ['اسم المستلم', 'إسم المشترى', 'Receiver Name'],
    srin: ['رقم تسجيل البائع', 'الرقم الضريبى للبائع', 'Issuer ID'],
    sname: ['اسم البائع', 'إسم البائع', 'Issuer Name'],
    rtype: ['نوع المستلم', 'نوع المشتري', 'Receiver Type'],
    tag: ['الموقف الضريبي', 'توجيه', 'التوجيه'],
    net: ['القيمة بعد الخصم', 'قيمة الفاتورة', 'Net Amount'],
    orig: ['الفاتورة الأصلية', 'الفاتورة الاصلية'],
    vat: ['ضريبة القيمة المضافة (قيمة)', 'ضريبة القيمة المضافة', 'VAT Amount'],
    tab: ['ضريبة الجدول (نسبية) (قيمة)', 'ضريبة الجدول النسبية'],
    wht: ['الخصم تحت حساب الضريبة (قيمة)', 'الخصم تحت حساب الضريبة'],
    total: ['الإجمالي بعد الضريبة', 'إجمالى الفاتورة', 'Total Amount'],
    po: ['مرجع طلب المشتريات', 'مرجع طلب الشراء']
  };
  const REC_COLS = {
    type: ['نوع الإيصال', 'نوع المستند'],
    status: ['حالة الإيصال', 'الحالة'],
    uuid: ['الرقم الإلكتروني (UUID)', 'الرقم الإلكتروني'],
    docno: ['الرقم الداخلي', 'رقم الإيصال'],
    date: ['تاريخ الإصدار', 'تاريخ الاصدار'],
    buyer: ['اسم المشتري', 'إسم المشترى'],
    btype: ['نوع المشتري', 'نوع المستلم'],
    pay: ['طريقة الدفع', 'طريقة السداد'],
    net: ['القيمة بعد الخصم', 'صافي المبلغ'],
    vat: ['قيمة ضريبه القيمه المضافه', 'قيمة ضريبة القيمة المضافة'],
    total: ['الإجمالي النهائي', 'الإجمالي']
  };
  /* يطابق MATCH(اسم،العناوين) ثم الاسم البديل؛ ثم مطابقة مرنة بعد توحيد الحروف */
  function mapHeaders(hdr, spec) {
    const map = {}; const H = hdr.map(STR);
    const HN = H.map(normH);
    Object.keys(spec).forEach(k => {
      const names = spec[k]; let idx = -1;
      for (let i = 0; i < names.length && idx < 0; i++) idx = H.indexOf(names[i]);
      for (let i = 0; i < names.length && idx < 0; i++) idx = HN.indexOf(normH(names[i]));
      map[k] = idx;
    });
    return map;
  }
  function detectKind(hdr) {
    const H = hdr.map(normH); const any = list => list.some(n => H.includes(normH(n)));
    if (any(['حالة الإيصال', 'نوع الإيصال']) && any(REC_COLS.uuid)) return 'receipts';
    if (any(['رقم الإيصال الداخلي (*)', 'تاريخ الإصدار (YYYY-MM-DD)'])) return 'template';
    if (any(INV_COLS.uuid) && any(INV_COLS.srin.concat(INV_COLS.type)) && any(INV_COLS.net.concat(INV_COLS.vat))) return 'invoices';
    return '';
  }
  /* يبحث عن صف العناوين داخل أول 15 صفًا */
  function findHeaderRow(rows) {
    for (let r = 0; r < Math.min(rows.length, 15); r++) { if (detectKind(rows[r] || [])) return r; }
    return -1;
  }
  /* تحويل صفوف ملف البوابة إلى سجلات */
  function parsePortalRows(rows) {
    const hr = findHeaderRow(rows); if (hr < 0) return { kind: '', records: [], map: {}, missing: [] };
    const hdr = rows[hr]; const kind = detectKind(hdr); if (kind === 'template') return { kind, records: [], map: {}, missing: [] }; const spec = kind === 'receipts' ? REC_COLS : INV_COLS;
    const map = mapHeaders(hdr, spec);
    const need = kind === 'receipts' ? ['uuid', 'date', 'net', 'status'] : ['type', 'uuid', 'date', 'net', 'vat', 'status'];
    const missing = need.filter(k => map[k] < 0);
    const records = [];
    for (let r = hr + 1; r < rows.length; r++) {
      const row = rows[r] || []; if (!row.some(c => c !== '' && c != null)) continue;
      const rec = {}; Object.keys(spec).forEach(k => { const v = map[k] >= 0 ? row[map[k]] : ''; rec[k] = v == null ? '' : v; });
      rec.uuid = STR(rec.uuid).trim(); if (!rec.uuid) continue;
      records.push(rec);
    }
    const present = Object.keys(map).filter(k => map[k] >= 0); const uniq = new Set(records.map(r => r.uuid)).size === records.length;
    return { kind, records, map, missing, header: hdr, present, uniq };
  }

  /* مقارنة قيمتين من ملفات البوابة بعد التوحيد (أرقام – تواريخ – نصوص) */
  function sameVal(k, a, b) {
    a = a == null ? '' : a; b = b == null ? '' : b;
    if (k === 'date') { const x = parseDateRaw(a), y = parseDateRaw(b); return x === y || (x !== '' && y !== '' && Math.abs(x - y) < 1 / 86400 * 2); }
    if (['net', 'vat', 'tab', 'wht', 'total'].includes(k)) { const x0 = VAL(a), y0 = VAL(b); return Math.abs((x0 == null ? 0 : x0) - (y0 == null ? 0 : y0)) < 0.005; }
    const x = VAL(a), y = VAL(b);
    if (x != null && y != null) return Math.abs(x - y) < 0.005;
    if (['srin', 'rrin'].includes(k)) return keyRin(a) === keyRin(b);
    if (k === 'status') { const m = v => { const n = normH(v); return /valid|صحيح|سليم/.test(n) ? 'ok' : /cancel|ملغ/.test(n) ? 'cx' : /reject|مرفوض/.test(n) ? 'rj' : n; }; return m(a) === m(b); }
    return normH(a) === normH(b);
  }

  /* ===================== الحساب الرئيسي ===================== */
  const DEF = {
    regime: 'standard', vatPeriod: 'monthly', hasWHT: true, hasProjects: true, hasReceipts: false,
    startDate: '', openBal: 0, minBal: 100000, critBal: 50000, gaugeMax: 500000, vatRate: 0.14, whtRate: 0.01,
    showInvalid: 'نعم', defaultDecl: 'نعم', declLife: 6, tzMode: '21h', qDueM: 1, rvatFix: 'نعم',
    certExp: '', turnLimit: 20000000, turnWarn: 0.85, simpYear: 2025, contribRate: 0.0025, annDueM: 3,
    brackets: [[500000, 0.004], [2000000, 0.005], [3000000, 0.0075], [10000000, 0.01], [20000000, 0.015]], tyOverride: {}
  };

  function compute(coIn, data, opts) {
    const co = Object.assign({}, DEF, coIn || {});
    const T = (opts && opts.today) || todaySerial();
    const RIN = keyRin(co.rin);
    const start = co.startDate ? (typeof co.startDate === 'number' ? co.startDate : fromISO(co.startDate)) : '';
    const quarterly = co.vatPeriod === 'quarterly';
    const decl = {}; (data.decl || []).forEach((d, i) => { if (d.uuid && !(d.uuid in decl)) decl[d.uuid] = d; });
    const supIdx = {}; (data.suppliers || []).forEach(s => { const k = keyRin(s.rin); if (k && !(k in supIdx)) supIdx[k] = s; });
    const prjNames = new Set((data.projects || []).map(p => STR(p.name)).filter(Boolean));
    const pays = (data.payments || []).map(p => {
      const per = typeof p.period === 'number' ? p.period : fromISO(p.period);
      return Object.assign({}, p, { per, mon: per === '' ? '' : MSTART(per), qtr: per === '' ? '' : QSTART(per), yr: per === '' ? '' : YEAR(per), amtN: NUM0(p.amt), feeN: NUM0(p.fee) });
    });

    /* ---- الفواتير والإشعارات ---- */
    const docs = [];
    (data.docs || []).forEach(r => {
      const C = STR(r.type);
      const D = (has(C, 'فاتورة') || has(C, 'إشعار') || has(C, 'اشعار') || has(C, 'invoice') || has(C, 'note')) ? 1 : 0;
      if (!D) return;
      const E = (has(C, 'دائن') || has(C, 'credit')) ? -1 : 1;
      const F = E === -1 ? 'إشعار دائن' : ((has(C, 'مدين') || has(C, 'debit')) ? 'إشعار مدين' : 'فاتورة');
      const G = STR(r.status); const H = (G === 'صحيحة' || G === 'Valid' || G === 'valid') ? 1 : 0;
      const I = STR(r.dir); const J = keyRin(r.srin);
      const K = I === 'صادر' ? 'مبيعات' : I === 'مستلم' ? 'مشتريات' : (J === RIN ? 'مبيعات' : 'مشتريات');
      const M = parseDateRaw(r.date); const N = dayFix(M, co.tzMode);
      const O = N === '' ? '' : YEAR(N), P = N === '' ? '' : MSTART(N), Q = N === '' ? '' : QSTART(N);
      const party = K === 'مبيعات' ? STR(r.rname).trim() : STR(r.sname).trim();
      const U = K === 'مبيعات' ? keyRin(r.rrin) : J;
      const V = STR(r.tag);
      const W = NUM0(r.net), X = NUM0(r.vat), Y = NUM0(r.tab), Z = NUM0(r.wht), AA = NUM0(r.total);
      const AD = (H === 1 && N !== '') ? ((start === '' || N >= start) ? 1 : 0) : 0;
      const doc = { uuid: STR(r.uuid), type: F, status: G, valid: H, dir: K, date: N, yr: O, mon: P, qtr: Q, docno: STR(r.docno), party, rin: U, tag: V, rtype: STR(r.rtype), net: W, vat: X, tab: Y, wht: Z, total: AA, orig: STR(r.orig), inPer: AD, sign: E,
        snet: E * W * H, svat: E * X * H, stab: E * Y * H, swht: E * Z * H, stot: E * AA * H, show: (H === 1 || co.showInvalid === 'نعم') ? 1 : 0 };
      if (K === 'مشتريات') {
        /* تصنيف المورد للخصم والإضافة */
        const sup = supIdx[U];
        let AK = '';
        if (sup && O !== '' && O >= 2021) { const yrs = sup.years || {}; for (let y = 2021; y <= Math.min(2030, O); y++) { if (yrs[y]) AK = STR(yrs[y]); } }
        const AL = AK !== '' ? AK : (has(V, 'دفعات') ? 'دفعات مقدمة' : (has(V, 'غير خاضع') ? 'غير خاضع' : 'خاضع للخصم'));
        const rate = AL === 'خاضع للخصم' ? (sup && VAL(sup.rate) ? VAL(sup.rate) : co.whtRate) : 0;
        doc.supSt = co.hasWHT ? AL : ''; doc.supKnown = !!sup; doc.whtRate = co.hasWHT ? rate : 0; doc.whtDue = (co.hasWHT && AL === 'خاضع للخصم') ? doc.snet * rate : 0;
        /* الإدراج في الإقرار */
        const dr = decl[doc.uuid]; const AR = dr ? (dr.period === '' || dr.period == null ? '' : dr.period) : '';
        let dper = '';
        if (H === 1) {
          if (!quarterly) {
            const n = typeof AR === 'number' ? AR : (/^\d{4}-\d{1,2}-\d{1,2}/.test(STR(AR)) ? fromISO(AR) : null);
            if (n != null && n !== '') dper = MSTART(n); else if (AR !== '') dper = ''; else if (co.defaultDecl === 'نعم') dper = P;
          } else {
            const n = typeof AR === 'number' ? AR : (/^\d{4}-\d{1,2}-\d{1,2}$/.test(STR(AR)) ? fromISO(AR) : null);
            if (AR === '') dper = co.defaultDecl === 'نعم' ? Q : '';
            else if (n != null && n !== '') dper = QSTART(n);
            else if (has(AR, 'لم')) dper = '';
            else { const s = STR(AR); const m = s.match(/(\d{4})\s*-?\s*ر\s*(\d)/) || s.match(/ر\s*(\d)\s*-?\s*(\d{4})/); if (m) { const y = m[1].length === 4 ? +m[1] : +m[2]; const q = m[1].length === 4 ? +m[2] : +m[1]; dper = DATE(y, q * 3 - 2, 1); } }
          }
        }
        const startP = start === '' ? '' : (quarterly ? QSTART(start) : MSTART(start));
        doc.declRec = dr ? STR(dr.period) : ''; doc.declPer = dper; doc.inIn = dper === '' ? 0 : ((start === '' || dper >= startP) ? 1 : 0);
        doc.declExp = N === '' ? '' : EDATE(N, +co.declLife || 6);
        doc.declSt = H === 0 ? '' : (dper !== '' ? ('مُدرج ' + (quarterly ? (YEAR(dper) + '-ر' + Math.ceil(MONTH(dper) / 3)) : (String(MONTH(dper)).padStart(2, '0') + '/' + YEAR(dper)))) : (T > doc.declExp ? 'انتهت مدة الإدراج' : 'متاح للإدراج'));
        const pr = dr ? STR(dr.project) : '';
        doc.project = co.hasProjects ? (pr !== '' ? pr : (V !== '' && prjNames.has(V) ? V : 'غير موجّه')) : '';
        doc.inDeclTable = !!dr; doc.note = dr ? STR(dr.note) : '';
      }
      docs.push(doc);
    });

    /* ---- الإيصالات ---- */
    const recs = [];
    (data.receipts || []).forEach(r => {
      const M = parseDateRaw(r.date); const S = STR(r.uuid);
      if (!(S !== '' && typeof M === 'number')) return;
      const C = STR(r.type); const E = (has(C, 'مرتجع') || has(C, 'return')) ? -1 : 1;
      const G = STR(r.status); const H = ['Valid', 'صحيح', 'صحيحة', 'سليم', 'valid'].includes(G) ? 1 : 0;
      const N = dayFix(M, co.tzMode);
      const T1 = NUM0(r.net);
      const AE = (STR(r.vat).trim() === '' && T1 !== 0) ? 1 : 0;
      const U = (co.rvatFix === 'نعم' && AE === 1) ? T1 * co.vatRate : NUM0(r.vat);
      const V = NUM0(r.total);
      const W = (H === 1 && N !== '') ? ((start === '' || N >= start) ? 1 : 0) : 0;
      recs.push({ uuid: S, type: E === -1 ? 'إيصال مرتجع' : 'إيصال بيع', status: G, valid: H, date: N, yr: YEAR(N), mon: MSTART(N), qtr: QSTART(N), docno: STR(r.docno), buyer: STR(r.buyer).trim(), btype: STR(r.btype), pay: STR(r.pay), net: T1, vat: U, total: V, noVat: AE, inPer: W, sign: E, snet: E * T1 * H, svat: E * U * H, stot: E * V * H, show: (H === 1 || co.showInvalid === 'نعم') ? 1 : 0 });
    });

    /* ---- آخر فترة ---- */
    let maxDay = T; docs.forEach(d => { if (d.date !== '' && d.date > maxDay) maxDay = d.date; }); recs.forEach(d => { if (d.date > maxDay) maxDay = d.date; });
    const sum = (arr, f) => arr.reduce((a, x) => a + (f(x) || 0), 0);

    /* ---- إقرار القيمة المضافة (شهري أو ربع سنوي) ---- */
    const periods = [];
    let first = start !== '' ? (quarterly ? QSTART(start) : MSTART(start)) : '';
    if (first === '') { const ms = docs.map(d => quarterly ? d.qtr : d.mon).filter(x => x !== ''); first = ms.length ? Math.min.apply(null, ms) : ''; }
    const lastP = quarterly ? QSTART(maxDay) : MSTART(maxDay);
    let bal = +co.openBal || 0;
    if (first !== '') {
      for (let p = first, guard = 0; p <= lastP && guard < 200; p = EDATE(p, quarterly ? 3 : 1), guard++) {
        const key = quarterly ? 'qtr' : 'mon';
        const sales = docs.filter(d => d[key] === p && d.dir === 'مبيعات' && d.inPer === 1);
        const rc = quarterly || co.hasReceipts ? recs.filter(r => r[key] === p && r.inPer === 1) : [];
        const pin = docs.filter(d => d.dir === 'مشتريات' && d.declPer === p && d.inIn === 1);
        const out = sum(sales, d => d.svat) + sum(sales, d => d.stab) + sum(rc, r => r.svat);
        const inp = sum(pin, d => d.svat);
        const payM = pays.filter(x => x[key] === p && (x.type === 'سداد ضريبة القيمة المضافة' || x.type === 'تسوية رصيد القيمة المضافة'));
        const pay = sum(payM, x => x.amtN);
        bal = bal + (inp - out) + pay;
        const end = quarterly ? EOMONTH(p, 2) : EOMONTH(p, 0);
        const due = quarterly ? EOMONTH(p, 2 + (+co.qDueM || 1)) : EOMONTH(p, 1);
        let st;
        if (quarterly && T <= end) st = 'الربع جاري';
        else if (bal >= 0) st = bal < co.critBal ? 'رصيد لصالح الشركة - خطر' : (bal < co.minBal ? 'رصيد لصالح الشركة - تحت الحد' : 'رصيد لصالح الشركة');
        else st = T > due ? 'متأخر - مطلوب سداد' : 'مطلوب سداد';
        periods.push({ p, label: quarterly ? qLabel(p) : monthLabel(p), end, salesCount: sales.length, salesNet: sum(sales, d => d.snet), recCount: rc.length, recNet: sum(rc, r => r.snet), out, tab: sum(sales, d => d.stab), pCount: pin.length, pNet: sum(pin, d => d.snet), inp, net: inp - out, pay, bal, dueAmt: Math.max(0, -bal), due, status: st, daysLeft: bal >= 0 ? '' : due - T });
      }
    }
    const curBal = periods.length ? periods[periods.length - 1].bal : (+co.openBal || 0);

    /* ---- الخصم والإضافة ---- */
    const wht = [];
    if (co.hasWHT) {
      let fq = start !== '' ? QSTART(start) : '';
      if (fq === '') { const qs = docs.map(d => d.qtr).filter(x => x !== ''); fq = qs.length ? Math.min.apply(null, qs) : ''; }
      const lq = QSTART(maxDay);
      if (fq !== '') for (let q = fq, g = 0; q <= lq && g < 80; q = EDATE(q, 3), g++) {
        const inQ = docs.filter(d => d.qtr === q && d.inPer === 1);
        const subj = inQ.filter(d => d.supSt === 'خاضع للخصم');
        const due = sum(inQ, d => d.whtDue);
        const paid = sum(pays.filter(x => x.qtr === q && x.type === 'سداد ضريبة الخصم والإضافة'), x => x.amtN);
        const rem = Math.round((due - paid) * 100) / 100;
        const end = EOMONTH(q, 2), dl = EOMONTH(q, 3);
        const st = due === 0 ? 'لا يوجد خصم' : (rem <= 0 ? 'تم السداد' : (T <= end ? 'الربع الجاري' : (T > dl ? 'متأخر - مطلوب سداد' : 'مطلوب سداد')));
        wht.push({ q, label: qLabel(q), end, subjCount: subj.length, subjNet: sum(subj, d => d.snet), due, onInv: sum(inQ.filter(d => d.dir === 'مشتريات'), d => d.swht), advNet: sum(inQ.filter(d => d.supSt === 'دفعات مقدمة'), d => d.snet), exNet: sum(inQ.filter(d => d.supSt === 'غير خاضع'), d => d.snet), paid, rem, deadline: dl, daysLeft: rem <= 0 ? '' : dl - T, status: st, custWht: sum(inQ.filter(d => d.dir === 'مبيعات'), d => d.swht) });
      }
    }

    /* ---- الضريبة النسبية (النظام المبسط) ---- */
    const ty = [];
    if (co.regime === 'simplified') {
      const ys = docs.map(d => d.yr).filter(x => x !== '').concat(recs.map(r => r.yr));
      if (ys.length) {
        const y0 = Math.min.apply(null, ys), y1 = Math.max(YEAR(T), Math.max.apply(null, ys));
        const br = co.brackets || DEF.brackets;
        const rateFor = v => { const n = br.filter(b => b[0] < v).length; return n + 1 > br.length ? '' : br[n][1]; };
        for (let y = y0; y <= y1; y++) {
          const B = sum(docs.filter(d => d.yr === y && d.dir === 'مبيعات'), d => d.snet), C = sum(recs.filter(r => r.yr === y), r => r.snet);
          const D = B + C; const ov = co.tyOverride && VAL(co.tyOverride[y]) ? VAL(co.tyOverride[y]) : null; const F = ov != null ? ov : D;
          const isSimp = y >= co.simpYear;
          const R = y === YEAR(T) ? F / (T - DATE(y, 1, 1) + 1) * (DATE(y, 12, 31) - DATE(y, 1, 1) + 1) : '';
          const G = F / co.turnLimit;
          const H = Math.max(F, +R || 0) > co.turnLimit ? '⛔ تجاوز حد 20 مليون' : (y < co.simpYear ? 'قبل تطبيق النظام المبسط' : (Math.max(G, (+R || 0) / co.turnLimit) >= co.turnWarn ? '⚠ قريب من الحد' : '✓ داخل النظام المبسط'));
          const I = isSimp ? rateFor(F) : ''; const J = isSimp && I !== '' ? Math.round(F * I) : '';
          const K = isSimp ? sum(docs.filter(d => d.yr === y && d.dir === 'مبيعات'), d => d.swht) : '';
          const L = sum(pays.filter(x => x.yr === y && x.type === 'سداد الضريبة النسبية (رقم الأعمال)'), x => x.amtN);
          const Mr = isSimp && J !== '' ? (J - K - L < 1 ? 0 : Math.round((J - K - L) * 100) / 100) : '';
          const Nc = isSimp ? Math.round(F * co.contribRate) : '';
          const O = sum(pays.filter(x => x.yr === y && x.type === 'سداد المساهمة التكافلية'), x => x.amtN);
          const Pd = isSimp ? EOMONTH(DATE(y + 1, +co.annDueM || 3, 1), 0) : '';
          const Q = !isSimp || J === '' ? '' : (y === YEAR(T) ? 'السنة جارية' : (Mr <= 0 && Nc - O < 1 ? 'تم السداد' : (Mr <= 0 ? 'سُدِّدت الضريبة — ولم يُسجَّل سداد المساهمة التكافلية' : (T > Pd ? 'متأخر - مطلوب سداد' : 'مطلوب سداد قبل ' + toISO(Pd)))));
          const S = R !== '' && isSimp ? (rateFor(R) === '' ? '' : Math.round(R * rateFor(R))) : '';
          ty.push({ y, invNet: B, recNet: C, total: D, override: ov, base: F, pct: G, status: H, rate: I, tax: J, custWht: K, paid: L, rem: Mr, contrib: Nc, contribPaid: O, due: Pd, payStatus: Q, proj: R, projTax: S });
        }
      }
    }

    /* ---- الموردون غير المصنفين والمشروعات ---- */
    const supSeen = {}; const newSup = [];
    docs.forEach(d => { if (d.dir !== 'مشتريات') return; if (!(d.rin in supSeen)) { supSeen[d.rin] = { rin: d.rin, name: d.party, count: 0, net: 0 }; if (!d.supKnown) newSup.push(supSeen[d.rin]); } if (d.valid) { supSeen[d.rin].count++; supSeen[d.rin].net += d.snet; } });
    const unrouted = co.hasProjects ? docs.filter(d => d.dir === 'مشتريات' && d.inPer === 1 && d.project === 'غير موجّه') : [];
    const notInTable = docs.filter(d => d.dir === 'مشتريات' && d.valid === 1 && !d.inDeclTable && d.inPer === 1);
    const availVat = sum(docs.filter(d => d.declSt === 'متاح للإدراج'), d => d.svat);
    const expiredVat = sum(docs.filter(d => d.declSt === 'انتهت مدة الإدراج'), d => d.svat);

    /* ---- لوحة التحكم ---- */
    const last = periods[periods.length - 1] || null, prev = periods[periods.length - 2] || null;
    let alertLvl = 'ok';
    if (curBal < 0) alertLvl = 'due'; else if (curBal < co.critBal) alertLvl = 'crit'; else if (curBal < co.minBal) alertLvl = 'low';
    const coverNeeded = curBal < co.minBal ? (co.minBal - curBal) / co.vatRate : 0;
    /* أقرب موعد سداد قادم */
    const deadlines = [];
    /* موعد الإقرار القادم (التقديم واجب حتى لو كان الرصيد دائنًا)، والمتأخر فقط إذا كان عليه مبلغ مستحق */
    const nextVat = periods.filter(x => x.due >= T).sort((a, b) => a.due - b.due)[0];
    if (nextVat) deadlines.push({ kind: 'vat', label: 'إقرار القيمة المضافة — ' + nextVat.label, date: nextVat.due, amount: nextVat.dueAmt, days: nextVat.due - T, period: nextVat.p });
    periods.filter(x => x.due < T && x.dueAmt > 0 && x === periods[periods.length - 1]).forEach(x => deadlines.push({ kind: 'vat', label: 'سداد القيمة المضافة — ' + x.label, date: x.due, amount: x.dueAmt, days: x.due - T, period: x.p }));
    const whtOpen = wht.filter(w => w.rem > 0);
    whtOpen.forEach(w => deadlines.push({ kind: 'wht', label: 'الخصم والإضافة — ' + w.label, date: w.deadline, amount: w.rem, days: w.deadline - T }));
    ty.filter(t => t.y < YEAR(T) && t.tax !== '' && (t.rem > 0 || t.contrib - t.contribPaid >= 1)).forEach(t => deadlines.push({ kind: 'ty', label: (t.rem > 0 ? 'الضريبة النسبية والمساهمة التكافلية — ' : 'المساهمة التكافلية (غير مسجل سدادها) — ') + t.y, date: t.due, amount: (+t.rem || 0) + Math.max(0, (+t.contrib || 0) - t.contribPaid), days: t.due - T }));
    const cyT = ty.find(t => t.y === YEAR(T)); if (cyT && cyT.tax !== '') deadlines.push({ kind: 'ty', label: 'الإقرار السنوي ' + cyT.y + ' (الضريبة النسبية المتوقعة)', date: cyT.due, amount: (+cyT.projTax || 0) + Math.round((+cyT.proj || 0) * co.contribRate) - (+cyT.custWht || 0), days: cyT.due - T, projected: true });
    deadlines.sort((a, b) => a.date - b.date);
    const alerts = [];
    if (alertLvl === 'due') alerts.push({ lvl: 'red', text: 'يوجد مبلغ مستحق السداد لمصلحة الضرائب: ' + fmt(-curBal) + ' ج' });
    else if (alertLvl === 'crit') alerts.push({ lvl: 'red', text: 'الرصيد الدائن تحت حد الخطر (' + fmt(co.critBal) + ')' });
    else if (alertLvl === 'low') alerts.push({ lvl: 'amber', text: 'الرصيد الدائن تحت حد الأمان (' + fmt(co.minBal) + ') — مطلوب مشتريات بقيمة ' + fmt(coverNeeded) + ' ج تقريبًا لتغطية العجز' });
    deadlines.filter(d => d.days >= 0 && d.days <= 15).forEach(d => alerts.push({ lvl: 'amber', text: 'متبقٍ ' + d.days + ' يومًا على ' + d.label }));
    deadlines.filter(d => d.days < 0).forEach(d => alerts.push({ lvl: 'red', text: 'تأخر سداد ' + d.label + ' منذ ' + (-d.days) + ' يومًا' }));
    if (co.hasWHT && newSup.length) alerts.push({ lvl: 'amber', text: newSup.length + ' مورد جديد غير مصنف في الخصم والإضافة' });
    if (unrouted.length) alerts.push({ lvl: 'info', text: unrouted.length + ' فاتورة مشتريات غير موجّهة لمشروع' });
    if (co.regime === 'simplified') {
      const cy = ty.find(t => t.y === YEAR(T)); if (cy && /قريب|تجاوز/.test(cy.status)) alerts.push({ lvl: /تجاوز/.test(cy.status) ? 'red' : 'amber', text: 'رقم الأعمال ' + cy.status });
      const ce = co.certExp ? (typeof co.certExp === 'number' ? co.certExp : fromISO(co.certExp)) : '';
      if (ce !== '' && ce - T <= 30) alerts.push({ lvl: ce < T ? 'red' : 'amber', text: 'شهادة التيسيرات تنتهي في ' + toISO(ce) });
    }
    if (expiredVat > 0) alerts.push({ lvl: 'info', text: 'ضريبة مدخلات انتهت مدة إدراجها: ' + fmt(expiredVat) + ' ج' });

    return {
      co, today: T, docs, recs, periods, wht, ty, curBal, alertLvl, coverNeeded, deadlines, alerts, newSup, unrouted, notInTable, availVat, expiredVat,
      totals: {
        salesNet: sum(docs.filter(d => d.dir === 'مبيعات' && d.inPer), d => d.snet), purchNet: sum(docs.filter(d => d.dir === 'مشتريات' && d.inPer), d => d.snet),
        out: sum(periods, p => p.out), inp: sum(periods, p => p.inp), pay: sum(periods, p => p.pay), recNet: sum(recs.filter(r => r.inPer), r => r.snet),
        salesCount: docs.filter(d => d.dir === 'مبيعات' && d.valid).length, purchCount: docs.filter(d => d.dir === 'مشتريات' && d.valid).length, recCount: recs.filter(r => r.valid).length,
        invalidCount: docs.filter(d => !d.valid).length + recs.filter(r => !r.valid).length,
        customers: new Set(docs.filter(d => d.dir === 'مبيعات').map(d => d.rin)).size, suppliers: Object.keys(supSeen).length,
        whtDue: sum(wht, w => w.due), whtPaid: sum(wht, w => w.paid), whtRem: sum(wht, w => w.rem)
      },
      last, prev
    };
  }
  function fmt(x) { return (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  const API = { compute, sameVal, parsePortalRows, detectKind, mapHeaders, INV_COLS, REC_COLS, parseDateRaw, dayFix, DATE, parts, toISO, fromISO, MSTART, QSTART, EDATE, EOMONTH, monthLabel, qLabel, todaySerial, VAL, keyRin, fmt, DEF };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TaxEngine = API;
})(typeof window !== 'undefined' ? window : this);
