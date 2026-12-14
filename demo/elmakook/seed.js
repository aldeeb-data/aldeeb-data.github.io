/* ELMAKOOK ERP SYSTEM – بيانات التشغيل (بيانات عرض: النور للملابس الجاهزة – مصنع وجملة)
   buildSeed(ts)          : بيانات العرض التجريبية كاملة (30 يومًا من الحركة) تُولَّد بصورة حتمية من تاريخ التهيئة.
   buildSeed(ts, 'clean') : بداية تشغيل حقيقية: الشركة والفروع والمستخدمون والأصناف فقط، بدون أي حركة (يُستخدم عند تسليم النظام للعميل).
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
function buildSeed(baseTs, mode) {
  const CLEAN = mode === 'clean';
  const base = new Date(baseTs); base.setHours(0, 0, 0, 0);
  let s = Math.floor(base.getTime() / 864e5) * 7919 + 29;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[Math.floor(rnd() * a.length)];
  const r2 = x => Math.round(x * 100) / 100;
  const r5 = x => Math.round(x / 5) * 5;
  const pad = (n, l) => String(n).padStart(l, '0');
  const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
  const dayStr = n => { const d = new Date(base); d.setDate(d.getDate() + n); return dstr(d); };
  const tsOf = (n, h, m) => { const d = new Date(base); d.setDate(d.getDate() + n); d.setHours(h, m, ri(0, 59), 0); return d.getTime(); };
  const ean = p => { let t = 0; for (let i = 0; i < 12; i++) t += +p[i] * (i % 2 ? 3 : 1); return p + ((10 - t % 10) % 10); };
  const DB = {};

  DB.settings = [{
    id: 'S', seedTs: base.getTime(),
    company: { name: 'النور للملابس الجاهزة', en: 'AL NOUR GARMENTS', slogan: 'من الماكينة للعميل… تصنيع وجملة وتوزيع', address: 'الإدارة العامة: 14 شارع الميدان – المنشية – الإسكندرية', phone: '03-0000000', hotline: '00000', taxNo: '000-000-000', cr: 'سجل تجاري 00000 الإسكندرية' },
    loyalty: { earnPer: 20, pointValue: 0.25, minRedeem: 100 },
    scale: { prefix: '21', mode: 'off' },
    /* شرائح أسعار الجملة حسب نوع العميل */
    tiers: { office: { name: 'مكاتب الجملة', field: 'wp' }, trader: { name: 'التجار', field: 'tp' }, shop: { name: 'محلات الملابس', field: 'sp' } },
    returns: { days: 14, wholesaleDays: 30, toLoc: 'R' },
    packages: {
      basic: { name: 'Basic', list: 14999, launch: 10999, branches: 2, pos: 4 },
      pro: { name: 'Pro', list: 24999, launch: 18999, branches: 6, pos: 'غير محدود' },
      extraBranch: 3999, maintFirst10: 15, maintNormal: 20, offerEnd: '2026-12-31'
    }
  }];

  DB.branches = [
    { id: 'B1', name: 'فرع المنشية', addr: '14 شارع الميدان – المنشية', phone: '03-0000011', w: 1.2, regs: 2, kind: 'retail', lat: 31.1990, lng: 29.8960 },
    { id: 'B2', name: 'فرع سيدي بشر', addr: '62 شارع خالد بن الوليد – سيدي بشر', phone: '03-0000022', w: 1.0, regs: 2, kind: 'retail', lat: 31.2590, lng: 29.9870 },
    { id: 'BW', name: 'الجملة والتوزيع – العطارين', addr: 'مخزن الجملة: 9 شارع النبي دانيال – العطارين', phone: '03-0000033', w: 1.0, regs: 1, kind: 'wholesale', lat: 31.1950, lng: 29.9030 }];
  DB.locations = [{ id: 'MW', name: 'المستودع الرئيسي – محرم بك', kind: 'main', br: null }];
  DB.branches.forEach(b => {
    DB.locations.push({ id: b.id + 'S', name: (b.kind === 'wholesale' ? 'مخزن الجملة (البيع والتوزيع) – ' : 'صالة العرض – ') + b.name, kind: 'shelf', br: b.id });
    DB.locations.push({ id: b.id + 'B', name: 'المخزن الخلفي – ' + b.name, kind: 'back', br: b.id });
    DB.locations.push({ id: b.id + 'R', name: 'مخزن المرتجعات – ' + b.name, kind: 'returns', br: b.id });
  });

  /* ===== المستخدمون ===== */
  const FN = ['أحمد', 'محمد', 'محمود', 'مصطفى', 'عمرو', 'كريم', 'إسلام', 'شريف', 'طارق', 'وليد', 'هاني', 'ياسر', 'سامح', 'حسن', 'خالد', 'أيمن', 'رامي', 'تامر', 'إبراهيم', 'علي'];
  const FF = ['منى', 'سارة', 'ياسمين', 'نهى', 'هبة', 'دينا', 'مروة', 'رحاب', 'إيمان', 'آية', 'شيماء', 'نورهان', 'رانيا', 'أسماء', 'سلمى', 'ندى'];
  const LN = ['عبد الحميد', 'السيد', 'الشافعي', 'فتحي', 'عبد العزيز', 'الجمال', 'منصور', 'سليمان', 'عبد الرحمن', 'حجازي', 'زكي', 'رمضان', 'البنا', 'عثمان', 'شعبان', 'النجار', 'صبري', 'الحسيني', 'فوزي', 'عطية', 'قاسم', 'بدوي'];
  let ni = 0; const nm = f => (f ? FF[(ni * 5) % FF.length] : FN[(ni * 7) % FN.length]) + ' ' + LN[(ni++ * 3) % LN.length];
  DB.users = [
    { id: 'U01', name: 'أ/ مجدي النوري', role: 'gm', br: null, title: 'المدير العام' },
    { id: 'U02', name: 'أ/ هالة عبد العزيز', role: 'accountant', br: null, title: 'رئيس الحسابات' }];
  let uc = 3;
  DB.branches.forEach(b => {
    const add = (role, f, title) => { const u = { id: 'U' + pad(uc++, 2), name: nm(f), role, br: b.id }; if (title) u.title = title; DB.users.push(u); return u; };
    if (b.kind === 'wholesale') {
      add('manager', 0, 'مدير مبيعات الجملة والتوزيع'); add('accountant', 1, 'محاسب الجملة'); add('treasurer'); add('store', 0, 'أمين مخزن الجملة'); add('supervisor', 0, 'مشرف المناديب');
      add('cashier', 1, 'كاشير شباك الجملة'); add('cashier', 0, 'كاشير شباك الجملة');
      for (let i = 0; i < 3; i++) add('rep', 0, 'مندوب مبيعات جملة');
    } else {
      add('manager'); add('treasurer'); add('store'); add('supervisor', 1);
      for (let i = 0; i < b.regs + 1; i++) add('cashier', i % 2);
    }
  });
  const REPS = DB.users.filter(u => u.role === 'rep');
  const REP_AREA = ['خط المنشية والعطارين والجمرك', 'خط محرم بك وكرموز والعامرية', 'خط سيدي بشر والمندرة وأبو قير'];
  REPS.forEach((u, k) => { u.area = REP_AREA[k]; u.car = ['سيارة 1 – نقل خفيف', 'سيارة 2 – نقل خفيف', 'سيارة 3 – فان'][k]; });

  /* ===== الأقسام والموديلات والمقاسات والألوان ===== */
  DB.depts = [
    { id: 'D01', name: 'رجالي' }, { id: 'D02', name: 'حريمي' }, { id: 'D03', name: 'أطفال ولادي' }, { id: 'D04', name: 'أطفال بناتي' },
    { id: 'D05', name: 'ملابس داخلية وبيتي' }, { id: 'D06', name: 'جينز' }, { id: 'D07', name: 'شتوي (جواكت وتريكو)' }, { id: 'D08', name: 'إكسسوارات وشنط' }];
  const SZ = { A: ['M', 'L', 'XL', '2XL'], F: ['S', 'M', 'L', 'XL'], J: ['30', '32', '34', '36'], K: ['2', '4', '6', '8', '10'], T: ['10', '12', '14'], U: ['مقاس موحد'] };
  /* [القسم، المجموعة، اسم الموديل، المقاسات، الألوان، التكلفة، سعر القطاعي، الشعبية، الماركة، الموسم] */
  const MOD = [
    ['D01', 'قمصان', 'قميص رجالي كاروه قطن', 'A', ['أزرق', 'أحمر', 'أخضر'], 190, 350, 8, 'النور', 'شتاء 2026'],
    ['D01', 'قمصان', 'قميص رجالي سادة كلاسيك', 'A', ['أبيض', 'سماوي', 'بيج'], 170, 320, 7, 'النور', 'دائم'],
    ['D01', 'تيشيرتات', 'بولو رجالي بيكيه', 'A', ['كحلي', 'أسود', 'نبيتي'], 140, 260, 7, 'سبورتي', 'دائم'],
    ['D01', 'بناطيل', 'بنطلون رجالي جبردين', 'J', ['كحلي', 'بيج', 'رمادي'], 230, 420, 6, 'النور', 'دائم'],
    ['D01', 'سويت شيرت', 'سويت شيرت رجالي بكابيشون', 'A', ['أسود', 'رمادي', 'زيتي'], 210, 390, 8, 'سبورتي', 'شتاء 2026'],
    ['D01', 'بيجامات', 'ترينج رجالي قطن', 'A', ['كحلي', 'أسود'], 280, 520, 5, 'سبورتي', 'شتاء 2026'],
    ['D02', 'بلوزات', 'بلوزة حريمي فيسكوز مشجرة', 'F', ['وردي', 'أوف وايت', 'أسود'], 150, 290, 8, 'ليالي', 'دائم'],
    ['D02', 'فساتين', 'فستان حريمي طويل كريب', 'F', ['كحلي', 'نبيتي', 'زيتي'], 380, 690, 5, 'ليالي', 'شتاء 2026'],
    ['D02', 'جيبات', 'جيبة حريمي بليسيه', 'F', ['أسود', 'بيج', 'كحلي'], 170, 320, 5, 'ليالي', 'دائم'],
    ['D02', 'عبايات', 'عباية حريمي كريب مطرزة', 'U', ['أسود', 'كحلي'], 420, 790, 6, 'ليالي', 'دائم'],
    ['D02', 'بلوزات', 'تونيك حريمي قطن', 'F', ['سماوي', 'روز', 'أبيض'], 160, 300, 6, 'ليالي', 'دائم'],
    ['D02', 'بيجامات', 'بيجامة حريمي شتوي قطيفة', 'F', ['روز', 'كحلي', 'رمادي'], 240, 450, 7, 'نعومة', 'شتاء 2026'],
    ['D03', 'أطقم', 'طقم ولادي سويت شيرت وبنطلون', 'K', ['كحلي', 'رمادي', 'أزرق'], 190, 350, 8, 'كيدز', 'شتاء 2026'],
    ['D03', 'تيشيرتات', 'تيشيرت ولادي مطبوع', 'K', ['أبيض', 'أصفر', 'أزرق'], 75, 150, 7, 'كيدز', 'دائم'],
    ['D03', 'بناطيل', 'بنطلون ولادي جينز', 'K', ['أزرق غامق', 'أزرق فاتح'], 140, 260, 6, 'كيدز', 'دائم'],
    ['D03', 'بيجامات', 'بيجامة ولادي قطن', 'T', ['كحلي', 'أخضر'], 130, 240, 5, 'كيدز', 'شتاء 2026'],
    ['D04', 'فساتين', 'فستان بناتي تول', 'K', ['وردي', 'أبيض', 'لبني'], 210, 390, 7, 'كيدز', 'دائم'],
    ['D04', 'أطقم', 'طقم بناتي بلوزة وجيبة', 'K', ['روز', 'بيج', 'نبيتي'], 180, 340, 7, 'كيدز', 'شتاء 2026'],
    ['D04', 'ليجن', 'ليجن بناتي قطن', 'T', ['أسود', 'كحلي', 'رمادي'], 55, 110, 6, 'كيدز', 'دائم'],
    ['D04', 'بيجامات', 'بيجامة بناتي قطيفة', 'K', ['روز', 'موف'], 140, 260, 6, 'كيدز', 'شتاء 2026'],
    ['D05', 'داخلي رجالي', 'فانلة رجالي قطن (دستة 3 قطع)', 'A', ['أبيض'], 95, 170, 9, 'نعومة', 'دائم'],
    ['D05', 'داخلي رجالي', 'بوكسر رجالي قطن (3 قطع)', 'A', ['ألوان متنوعة'], 110, 195, 8, 'نعومة', 'دائم'],
    ['D05', 'بيتي', 'روب حريمي قطيفة', 'F', ['روز', 'كحلي'], 230, 430, 4, 'نعومة', 'شتاء 2026'],
    ['D05', 'جوارب', 'شراب رجالي قطن (6 أزواج)', 'U', ['ألوان متنوعة'], 60, 115, 7, 'نعومة', 'دائم'],
    ['D06', 'جينز رجالي', 'بنطلون جينز رجالي سليم', 'J', ['أزرق غامق', 'أسود', 'أزرق فاتح'], 260, 480, 9, 'دينم', 'دائم'],
    ['D06', 'جينز حريمي', 'بنطلون جينز حريمي واسع', 'F', ['أزرق', 'أسود'], 250, 460, 7, 'دينم', 'دائم'],
    ['D06', 'جواكت جينز', 'جاكيت جينز رجالي', 'A', ['أزرق', 'أسود'], 340, 620, 4, 'دينم', 'شتاء 2026'],
    ['D07', 'جواكت', 'جاكيت رجالي بافر مبطن', 'A', ['أسود', 'كحلي', 'زيتي'], 520, 950, 7, 'النور', 'شتاء 2026'],
    ['D07', 'جواكت', 'جاكيت حريمي جلد صناعي', 'F', ['أسود', 'بني'], 480, 880, 5, 'ليالي', 'شتاء 2026'],
    ['D07', 'تريكو', 'بلوفر رجالي تريكو', 'A', ['رمادي', 'بني', 'كحلي'], 220, 410, 7, 'النور', 'شتاء 2026'],
    ['D07', 'تريكو', 'كارديجان حريمي تريكو', 'F', ['بيج', 'رمادي', 'أوف وايت'], 230, 430, 6, 'ليالي', 'شتاء 2026'],
    ['D07', 'جواكت', 'جاكيت أطفال مبطن بكابيشون', 'K', ['أحمر', 'كحلي', 'روز'], 300, 560, 6, 'كيدز', 'شتاء 2026'],
    ['D08', 'شنط', 'شنطة حريمي كروس', 'U', ['أسود', 'بيج', 'بني'], 160, 320, 5, 'ليالي', 'دائم'],
    ['D08', 'أحزمة', 'حزام رجالي جلد', 'U', ['أسود', 'بني'], 80, 160, 4, 'النور', 'دائم'],
    ['D08', 'طواقي', 'طاقية وكوفية شتوي (طقم)', 'U', ['أسود', 'رمادي', 'نبيتي'], 70, 140, 5, 'النور', 'شتاء 2026'],
    ['D08', 'إيشاربات', 'إيشارب حريمي شيفون', 'U', ['أسود', 'بيج', 'روز', 'كحلي'], 45, 95, 6, 'ليالي', 'دائم']];
  const CCODE = { 'أزرق': 'BL', 'أحمر': 'RD', 'أخضر': 'GR', 'أبيض': 'WH', 'سماوي': 'SK', 'بيج': 'BG', 'كحلي': 'NV', 'أسود': 'BK', 'نبيتي': 'WN', 'رمادي': 'GY', 'زيتي': 'OL', 'وردي': 'PK', 'أوف وايت': 'OW', 'روز': 'RS', 'أصفر': 'YL', 'أزرق غامق': 'DB', 'أزرق فاتح': 'LB', 'لبني': 'BB', 'موف': 'MV', 'ألوان متنوعة': 'MX', 'بني': 'BR' };
  DB.models = []; DB.items = [];
  let vi = 0;
  MOD.forEach((m, mi) => {
    const mid = 'M' + pad(101 + mi, 3);
    const sizes = SZ[m[3]];
    const cost = m[5], price = m[6];
    /* شرائح الجملة: مكاتب الجملة (أقل سعر) – التجار – محلات الملابس */
    const wp = r5(cost * 1.14), tp = r5(cost * 1.22), sp = r5(cost * 1.32);
    DB.models.push({ id: mid, name: m[2], dept: m[0], grp: m[1], sizes: m[3], colors: m[4], brand: m[8], season: m[9], cost, price, wp, tp, sp });
    m[4].forEach((c, ci) => sizes.forEach((z, zi) => {
      vi++;
      const big = /2XL|XL|36|10|14/.test(z) && sizes.length > 2 ? 1 : 0;
      const it = {
        id: mid + '-' + (CCODE[c] || ('C' + ci)) + '-' + z.replace(/\s/g, ''), model: mid, base: m[2], size: z, color: c,
        name: m[2] + ' – ' + c + ' – ' + z, dept: m[0], grp: m[1], unit: 'قطعة', cpc: 12,
        cost: r2(cost + big * cost * 0.05), price: price + big * r5(price * 0.05), wp: wp + big * 5, tp: tp + big * 5, sp: sp + big * 10,
        pop: Math.max(1, m[7] - (zi === 0 || zi === sizes.length - 1 ? 2 : 0) - ci), shelf: 9999, vat: 14, w: 0,
        brand: m[8], season: m[9], active: 1, bc: [ean('622' + pad(3100 + mi, 4) + pad(vi, 5))]
      };
      it.min = it.pop >= 6 ? 6 : 3; it.max = it.min * 4;
      DB.items.push(it);
    }));
  });
  const IT = DB.items; const itemById = {}; IT.forEach(i => itemById[i.id] = i);

  DB.suppliers = [
    { id: 'SP1', name: 'مصنع النيل للملابس الجاهزة – شبرا الخيمة', phone: '02-0000001', terms: 45, depts: ['D01', 'D07'] },
    { id: 'SP2', name: 'مصنع ليالي للأزياء الحريمي – المحلة', phone: '040-0000002', terms: 30, depts: ['D02'] },
    { id: 'SP3', name: 'مصنع كيدز لملابس الأطفال – الإسكندرية', phone: '03-0000003', terms: 30, depts: ['D03', 'D04'] },
    { id: 'SP4', name: 'نعومة للملابس الداخلية والبيتي', phone: '03-0000004', terms: 21, depts: ['D05'] },
    { id: 'SP5', name: 'دينم مصر للجينز – العاشر من رمضان', phone: '015-0000005', terms: 60, depts: ['D06'] },
    { id: 'SP6', name: 'مؤسسة الأناقة للإكسسوارات والشنط', phone: '03-0000006', terms: 15, depts: ['D08'] }];
  const supOf = it => (DB.suppliers.find(s => s.depts.includes(it.dept)) || DB.suppliers[0]).id;
  IT.forEach(it => it.sup = supOf(it)); DB.models.forEach(m => m.sup = supOf(m));

  DB.bprices = []; DB.pricelog = [];
  DB.promos = []; DB.coupons = [];
  DB.customers = [];
  DB.accounts = [{ id: 'BNK1', name: 'البنك الأهلي المصري – الحساب الجاري', kind: 'bank' }, { id: 'BNK2', name: 'بنك مصر – حساب التحصيلات الإلكترونية (فيزا/إنستاباي)', kind: 'bank' }, { id: 'WAL1', name: 'محفظة فودافون كاش للشركة', kind: 'wallet' }, { id: 'HQ', name: 'الخزينة الرئيسية – الإدارة العامة', kind: 'box' }];
  DB.branches.forEach(b => DB.accounts.push({ id: 'BX' + b.id, name: 'خزينة ' + b.name, kind: 'box', br: b.id }));
  DB.registers = [];
  DB.branches.forEach(b => { for (let k = 1; k <= b.regs; k++) DB.registers.push({ id: b.id + '-P' + k, name: (b.kind === 'wholesale' ? 'شباك الجملة ' : 'كاشير ') + k + ' – ' + b.name, br: b.id, kind: 'pos' }); });
  REPS.forEach((u, k) => DB.registers.push({ id: 'BW-R' + (k + 1), name: 'عهدة المندوب ' + u.name.split(' ')[0] + ' – ' + u.car, br: 'BW', kind: 'rep', rep: u.id }));
  DB.sales = []; DB.shifts = []; DB.moves = []; DB.treasury = []; DB.held = []; DB.approvals = []; DB.track = []; DB.visits = [];
  DB.batches = []; DB.pos = []; DB.grns = []; DB.preturns = []; DB.supPays = []; DB.transfers = []; DB.counts = []; DB.waste = []; DB.custPays = []; DB.expenses = []; DB.log = [];
  IT.forEach(it => DB.batches.push({ id: 'BT-' + it.id, item: it.id, no: 'دفعة أساسية', exp: '2099-12-31', recv: dayStr(-31) }));
  const BT = id => 'BT-' + id;

  /* عملاء الجملة والتوزيع (مكاتب جملة – تجار – محلات) */
  const WH = [
    ['office', 'مكتب الحرمين للجملة – العطارين', 250000, 45, 0, 31.1938, 29.9021], ['office', 'مكتب الأمانة لتجارة الملابس – الجمرك', 200000, 45, 0, 31.2035, 29.8790],
    ['office', 'مكتب النور للجملة – سوق الخميس', 180000, 30, 1, 31.1886, 29.9320], ['office', 'مكتب السلام للملابس الجاهزة – كفر الدوار', 150000, 30, 1, 31.1340, 30.1290],
    ['trader', 'الحاج سعيد عبد الله – تاجر ملابس سوق المنشية', 90000, 30, 0, 31.1985, 29.8945], ['trader', 'محمد فتحي – تاجر ملابس أطفال', 70000, 30, 0, 31.1972, 29.9002],
    ['trader', 'أولاد رمضان للتجارة – كرموز', 80000, 30, 1, 31.1880, 29.9150], ['trader', 'إبراهيم الشافعي – تاجر جينز', 60000, 21, 1, 31.1750, 29.8990],
    ['trader', 'مؤسسة البركة للملابس – العامرية', 75000, 30, 1, 31.0300, 29.7900], ['trader', 'شريف منصور – تاجر شنط وإكسسوارات', 40000, 21, 2, 31.2400, 29.9650],
    ['trader', 'الأخوة للتجارة – المندرة', 65000, 30, 2, 31.2780, 30.0150], ['trader', 'عبد الرحمن زكي – تاجر حريمي أبو قير', 50000, 21, 2, 31.3170, 30.0640],
    ['shop', 'بوتيك لمسة – محطة الرمل', 30000, 15, 0, 31.2010, 29.9020], ['shop', 'محل الفراشة لملابس الأطفال – المنشية', 25000, 15, 0, 31.1995, 29.8970],
    ['shop', 'محلات العائلة – الجمرك', 35000, 15, 0, 31.2040, 29.8820], ['shop', 'ستايل مان – شارع فرنسا', 20000, 15, 0, 31.1965, 29.8930],
    ['shop', 'محل سما للحريمي – محرم بك', 25000, 15, 1, 31.1890, 29.9180], ['shop', 'كيدز زون – كرموز', 20000, 15, 1, 31.1860, 29.9120],
    ['shop', 'بوتيك ريم – العامرية', 20000, 15, 1, 31.0350, 29.7950], ['shop', 'محل الأمل للملابس – الحضرة', 25000, 15, 1, 31.2070, 29.9440],
    ['shop', 'دار الأزياء – سيدي بشر', 30000, 15, 2, 31.2600, 29.9860], ['shop', 'محل جوري للبنات – المندرة', 20000, 15, 2, 31.2790, 30.0170],
    ['shop', 'سبورت لاين – ميامي', 30000, 15, 2, 31.2700, 30.0040], ['shop', 'بيت الشياكة – أبو قير', 20000, 15, 2, 31.3180, 30.0650]];
  WH.forEach((c, k) => DB.customers.push({ id: 'K' + pad(k + 1, 3), name: c[1], phone: '01' + pick(['0', '1', '2']) + '0000' + pad(1000 + k * 37, 4), kind: 'credit', cls: c[0], limit: c[2], terms: c[3], rep: REPS[c[4]] ? REPS[c[4]].id : null, br: 'BW', lat: c[5], lng: c[6], addr: c[1].split(' – ')[1] || '', points: 0, opening: 0, openingDate: dayStr(-31) }));

  if (CLEAN) {
    /* بداية تشغيل حقيقية: أرصدة البنوك والخزائن صفر، ولا توجد حركة؛ يتم إدخال الأرصدة الافتتاحية من شاشة الجرد والخزينة */
    DB.customers.forEach(c => { c.opening = 0; });
    return DB;
  }

  /* ===== العروض والكوبونات ===== */
  DB.promos = [
    { id: 'PR1', name: 'خصم 15% على الشتوي (جواكت وتريكو)', kind: 'pct', target: 'dept', ref: 'D07', val: 15, from: dayStr(-10), to: dayStr(20), active: 1, br: '' },
    { id: 'PR2', name: 'اشتري 2 شراب وخد الثالث مجانًا', kind: 'bxgy', target: 'model', ref: 'M124', buy: 2, get: 1, from: dayStr(-20), to: dayStr(15), active: 1, br: '' },
    { id: 'PR3', name: 'خصم 50 جنيه على جينز رجالي سليم', kind: 'amt', target: 'model', ref: 'M125', val: 50, from: dayStr(-5), to: dayStr(20), active: 1, br: '' },
    { id: 'PR4', name: 'خصم 10% على ملابس الأطفال – فرع سيدي بشر', kind: 'pct', target: 'dept', ref: 'D03', val: 10, from: dayStr(-3), to: dayStr(10), active: 1, br: 'B2' }];
  DB.coupons = [
    { id: 'CP1', code: 'NOUR100', name: 'خصم 100 جنيه على مشتريات 1000 جنيه', kind: 'amt', val: 100, min: 1000, to: dayStr(25), uses: 0, max: 500, active: 1 },
    { id: 'CP2', code: 'NEW10', name: 'خصم 10% للعملاء الجدد (حتى 150 جنيه)', kind: 'pct', val: 10, cap: 150, min: 300, to: dayStr(40), uses: 0, max: 1000, active: 1 }];

  /* عملاء القطاعي (برنامج الولاء) */
  for (let i = 1; i <= 120; i++) {
    const f = rnd() < 0.6;
    DB.customers.push({ id: 'C' + pad(i, 4), name: (f ? FF[i % FF.length] : FN[i % FN.length]) + ' ' + LN[(i * 7) % LN.length], phone: '01' + pick(['0', '1', '2', '5']) + '0000' + pad(ri(1000, 9999), 4), kind: 'loyal', br: DB.branches[i % 2].id, points: 0, tier: '', since: dayStr(-ri(40, 700)) });
  }
  DB.customers.filter(c => c.kind === 'credit').forEach((c, k) => { if (k % 5 === 1) c.opening = r5(c.limit * 0.18); });
  const WHC = DB.customers.filter(c => c.kind === 'credit');
  const tierPrice = (it, c) => c.cls === 'office' ? it.wp : c.cls === 'trader' ? it.tp : it.sp;

  /* ===== حركة البيع لمدة 30 يومًا ===== */
  const retailItems = IT; const popW = IT.map(i => i.pop); const popT = popW.reduce((a, b) => a + b, 0);
  const pickItem = () => { let x = rnd() * popT; for (let k = 0; k < IT.length; k++) { x -= popW[k]; if (x <= 0) return IT[k]; } return IT[0]; };
  const HOURS = [[10, 2], [11, 3], [12, 5], [13, 6], [14, 6], [15, 5], [16, 5], [17, 7], [18, 9], [19, 11], [20, 12], [21, 11], [22, 8], [23, 4]];
  const hT = HOURS.reduce((a, h) => a + h[1], 0);
  const pickHour = () => { let x = rnd() * hT; for (const h of HOURS) { x -= h[1]; if (x <= 0) return h[0]; } return 20; };
  const sold = {}; const sell = (loc, id, q) => { const k = loc + '|' + id; sold[k] = (sold[k] || 0) + q; };
  const retIn = {}; const rin = (loc, id, q) => { const k = loc + '|' + id; retIn[k] = (retIn[k] || 0) + q; };
  const cashiersOf = br => DB.users.filter(u => u.br === br && u.role === 'cashier');
  const regsOf = br => DB.registers.filter(r => r.br === br && r.kind === 'pos');
  const treasurerOf = br => DB.users.find(u => u.br === br && u.role === 'treasurer');
  const promoDisc = (it, pr, qty, d, br) => {
    let disc = 0;
    if (it.dept === 'D07' && d >= -10) disc = Math.max(disc, r2(pr * qty * 0.15));
    if (it.model === 'M124' && d >= -20) disc = Math.max(disc, r2(Math.floor(qty / 3) * pr));
    if (it.model === 'M125' && d >= -5) disc = Math.max(disc, r2(50 * qty));
    if (it.dept === 'D03' && br === 'B2' && d >= -3) disc = Math.max(disc, r2(pr * qty * 0.10));
    return disc;
  };
  let rno = {};
  const nextSale = br => { rno[br] = (rno[br] || 0) + 1; return { id: 'S' + br + rno[br], no: br + '-' + pad(rno[br], 6) }; };
  const repSt = {};
  for (let d = -30; d <= 0; d++) {
    const date = dayStr(d); const dow = new Date(date + 'T00:00:00').getDay();
    const dayF = (dow === 4 || dow === 5 ? 1.35 : dow === 6 ? 1.1 : 1) * (0.88 + rnd() * 0.24);
    DB.branches.forEach(b => {
      const cs = cashiersOf(b.id), regs = regsOf(b.id);
      const shifts = {};
      /* ورديتان: صباحية 10–17 ومسائية 17–24 لكل نقطة بيع (الجملة: وردية واحدة 9–18) */
      regs.forEach((rg, k) => {
        const plan = b.kind === 'wholesale' ? [['M', 9, 18]] : [['M', 10, 17], ['E', 17, 24]];
        plan.forEach(([sh, h1, h2], j) => {
          const cas = cs[(k + j * 2 + (d & 1)) % cs.length];
          const openTs = tsOf(d, h1, ri(0, 5));
          if (d === 0 && openTs > baseTs) return;
          shifts[rg.id + sh] = { id: 'SH' + b.id + rg.id.slice(-2) + date.replace(/-/g, '') + sh, no: '', br: b.id, reg: rg.id, cashier: cas.id, date, openTs, opening: b.kind === 'wholesale' ? 1000 : 500, closeTs: null, status: 'open', h1, h2, cash: 0 };
        });
      });
      if (b.kind === 'retail') {
        const n = Math.round(55 * b.w * dayF); const list = [];
        for (let k = 0; k < n; k++) { const h = pickHour(); const ts = tsOf(d, h, ri(0, 59)); if (ts > baseTs) continue; list.push(ts); }
        list.sort((a, b2) => a - b2);
        list.forEach(ts => {
          const h = new Date(ts).getHours(); const rg = regs[Math.floor(rnd() * regs.length)]; const sh = shifts[rg.id + (h < 17 ? 'M' : 'E')]; if (!sh) return;
          const nl = ri(1, 2) + (rnd() < 0.3 ? ri(1, 2) : 0); const lines = []; const seen = {};
          for (let q = 0; q < nl; q++) {
            const it = pickItem(); if (seen[it.id]) continue; seen[it.id] = 1;
            const qty = it.model === 'M124' ? pick([1, 2, 3, 3]) : (rnd() < 0.82 ? 1 : 2);
            const pr = it.price; const disc = promoDisc(it, pr, qty, d, b.id);
            lines.push([it.id, qty, pr, disc]); sell(b.id + 'S', it.id, qty);
          }
          if (!lines.length) return;
          const sub = r2(lines.reduce((a, l) => a + l[1] * l[2], 0)); const ld = r2(lines.reduce((a, l) => a + l[3], 0)); const total = r2(sub - ld);
          let cust = null; if (rnd() < 0.3) cust = DB.customers.filter(c => c.kind === 'loyal')[Math.floor(Math.pow(rnd(), 1.5) * 120)].id;
          const x = rnd(); const pays = {};
          if (x < 0.55) pays.cash = total; else if (x < 0.80) pays.visa = total; else if (x < 0.90) pays.insta = total; else if (x < 0.95) pays.voda = total;
          else { const c = r5(total * 0.4); pays.cash = c; pays.visa = r2(total - c); }
          const n0 = nextSale(b.id);
          const sale = { id: n0.id, no: n0.no, kind: 'S', br: b.id, reg: rg.id, cashier: sh.cashier, shift: sh.id, ts, date, lines, sub, ldisc: ld, idisc: 0, total, pays, cust, earn: cust ? Math.floor(total / 20) : 0, redeem: 0, src: 'pos' };
          DB.sales.push(sale); sh.cash = r2(sh.cash + (pays.cash || 0));
          /* مرتجعات قليلة: جزئية ومرتبطة بالفاتورة الأصلية، وتدخل مخزن المرتجعات */
          if (rnd() < 0.018) {
            const l = lines[0]; const q = 1; const amt = r2(q * l[2] - (l[3] / l[1]) * q); const n1 = nextSale(b.id);
            DB.sales.push({ id: n1.id, no: n1.no, kind: 'R', ref: sale.id, br: b.id, reg: rg.id, cashier: sh.cashier, shift: sh.id, ts: ts + ri(30, 180) * 60000, date, lines: [[l[0], q, l[2], r2((l[3] / l[1]) * q)]], sub: r2(q * l[2]), ldisc: r2((l[3] / l[1]) * q), idisc: 0, total: amt, pays: { cash: amt }, cust, earn: 0, redeem: 0, src: 'pos', reason: pick(['المقاس غير مناسب', 'تغيير اللون', 'عيب في الخياطة']) });
            rin(b.id + 'R', l[0], q); sh.cash = r2(sh.cash - amt);
          }
        });
      } else {
        /* شباك الجملة: فواتير لمكاتب الجملة والتجار */
        const sh = shifts['BW-P1M'];
        const n = dow === 5 ? 0 : ri(2, 5);
        for (let k = 0; k < n && sh; k++) {
          const ts = tsOf(d, ri(10, 17), ri(0, 59)); if (ts > baseTs) continue;
          const c = pick(WHC.filter(x => x.cls !== 'shop'));
          const lines = []; const nm2 = ri(2, 5);
          for (let q = 0; q < nm2; q++) { const m = pick(DB.models); IT.filter(i => i.model === m.id).forEach(it => { if (lines.find(l => l[0] === it.id) || rnd() < 0.25) return; const qty = c.cls === 'office' ? ri(6, 12) : ri(3, 6); lines.push([it.id, qty, tierPrice(it, c), 0]); sell('BWS', it.id, qty); }); }
          if (!lines.length) continue;
          const sub = r2(lines.reduce((a, l) => a + l[1] * l[2], 0)); const total = sub;
          const pays = {}; const cashPart = rnd() < 0.4 ? r5(total * pick([0.3, 0.5, 1])) : 0; if (cashPart) pays.cash = Math.min(cashPart, total); if (total - (pays.cash || 0) > 0) pays.credit = r2(total - (pays.cash || 0));
          const n0 = nextSale('BW');
          DB.sales.push({ id: n0.id, no: n0.no, kind: 'S', br: 'BW', reg: 'BW-P1', cashier: sh.cashier, shift: sh.id, ts, date, lines, sub, ldisc: 0, idisc: 0, total, pays, cust: c.id, tier: c.cls, earn: 0, redeem: 0, src: 'wholesale' });
          sh.cash = r2(sh.cash + (pays.cash || 0));
        }
        /* المناديب: زيارات وفواتير ومرتجعات وتحصيل بالسيارة */
        if (dow !== 5) REPS.forEach((u, k) => {
          const reg = 'BW-R' + (k + 1); const openTs = tsOf(d, 9, ri(0, 20)); if (d === 0 && openTs > baseTs) return;
          const rsh = { id: 'SHR' + (k + 1) + date.replace(/-/g, ''), no: '', br: 'BW', reg, cashier: u.id, date, openTs, opening: 0, closeTs: null, status: 'open', cash: 0, rep: 1 };
          const mine = WHC.filter(c => c.rep === u.id); let t = openTs + 30 * 60000;
          const route = mine.filter(() => rnd() < 0.55);
          route.forEach(c => {
            t += ri(25, 70) * 60000; if (t > baseTs || new Date(t).getHours() >= 19) return;
            DB.track.push({ id: 'TK' + DB.track.length, rep: u.id, ts: t, lat: c.lat + (rnd() - 0.5) * 0.0006, lng: c.lng + (rnd() - 0.5) * 0.0006, date });
            if (rnd() < 0.25) { DB.visits.push({ id: 'V' + DB.visits.length, rep: u.id, cust: c.id, ts: t, date, result: 'no', reason: pick(['المحل مغلق', 'صاحب المحل غير موجود', 'لديه بضاعة كافية', 'طلب الزيارة الأسبوع القادم']) }); return; }
            const lines = []; const nm2 = ri(1, 3);
            for (let q = 0; q < nm2; q++) { const m = pick(DB.models); const sizes = IT.filter(i => i.model === m.id); const col = pick(m.colors); sizes.filter(i => i.color === col).forEach(it => { if (lines.find(l => l[0] === it.id)) return; const qty = c.cls === 'shop' ? ri(1, 3) : ri(3, 6); lines.push([it.id, qty, tierPrice(it, c), 0]); sell('BWS', it.id, qty); }); }
            if (!lines.length) return;
            const total = r2(lines.reduce((a, l) => a + l[1] * l[2], 0)); const pays = {};
            const cp = rnd() < 0.55 ? r5(total * pick([0.25, 0.5, 1])) : 0; if (cp) pays.cash = Math.min(cp, total); if (total - (pays.cash || 0) > 0) pays.credit = r2(total - (pays.cash || 0));
            const n0 = nextSale('BW');
            const sale = { id: n0.id, no: n0.no, kind: 'S', br: 'BW', reg, cashier: u.id, shift: rsh.id, ts: t, date, lines, sub: total, ldisc: 0, idisc: 0, total, pays, cust: c.id, tier: c.cls, earn: 0, redeem: 0, src: 'rep', gps: [c.lat, c.lng] };
            DB.sales.push(sale); rsh.cash = r2(rsh.cash + (pays.cash || 0));
            DB.visits.push({ id: 'V' + DB.visits.length, rep: u.id, cust: c.id, ts: t, date, result: 'sale', ref: sale.id });
            if (rnd() < 0.05) {
              const l = lines[0]; const q = 1; const n1 = nextSale('BW');
              DB.sales.push({ id: n1.id, no: n1.no, kind: 'R', ref: sale.id, br: 'BW', reg, cashier: u.id, shift: rsh.id, ts: t + 5 * 60000, date, lines: [[l[0], q, l[2], 0]], sub: l[2], ldisc: 0, idisc: 0, total: l[2], pays: { credit: l[2] }, cust: c.id, tier: c.cls, earn: 0, redeem: 0, src: 'rep', reason: 'عيب صناعة' });
              rin('BWR', l[0], q);
            }
          });
          /* تحصيلات المندوب النقدية من المديونيات */
          if (rnd() < 0.5 && mine.length) { const c = pick(mine); const amt = r5(ri(1000, 6000)); t += 20 * 60000; if (t <= baseTs) { DB.custPays.push({ id: 'CPR' + DB.custPays.length, no: '', date, ts: t, cust: c.id, amount: amt, acct: 'DRAWER', shift: rsh.id, br: 'BW', user: u.id, note: 'تحصيل نقدي بمعرفة المندوب' }); rsh.cash = r2(rsh.cash + amt); } }
          repSt[rsh.id] = rsh; shifts['REP' + k] = rsh;
        });
      }
      /* إغلاق الورديات */
      Object.values(shifts).forEach(sh => {
        const h2 = sh.rep ? 19 : sh.h2;
        const closeTs = tsOf(d, h2 === 24 ? 23 : h2, h2 === 24 ? 58 : 5);
        if (d === 0 && closeTs > baseTs) return;
        const extra = DB.custPays.filter(p => p.shift === sh.id && !sh.rep).reduce((a, p) => a + p.amount, 0);
        const expected = r2(sh.opening + sh.cash + extra);
        const r = rnd(); const diff = sh.rep ? 0 : r < 0.8 ? 0 : r < 0.92 ? -ri(5, 60) : ri(5, 30);
        Object.assign(sh, { closeTs, status: 'closed', expected, counted: r2(expected + diff), diff, handed: r2(expected + diff - sh.opening), handTo: treasurerOf(sh.br).id, handTs: closeTs + 600000 });
        if (sh.handed > 0) DB.treasury.push({ id: 'TH' + sh.id, date: sh.date, ts: closeTs + 600000, acct: 'BX' + sh.br, dir: 1, amount: sh.handed, cat: sh.rep ? 'تسليم نقدية مندوب' : 'تسليم نقدية وردية', ref: sh.id, note: 'استلام من ' + (DB.users.find(u => u.id === sh.cashier) || {}).name });
      });
      Object.values(shifts).forEach(sh => { delete sh.h1; delete sh.h2; delete sh.cash; DB.shifts.push(sh); });
    });
  }
  DB.shifts.sort((a, b) => a.openTs - b.openTs).forEach((s, k) => s.no = 'و-' + pad(k + 1, 5));
  DB.custPays.forEach((p, k) => p.no = 'تحص-' + pad(k + 1, 4));

  /* تحصيلات الكروت والمحافظ تُورد للبنك يوميًا، والنقدية من خزائن الفروع للبنك */
  const dailyBy = {};
  DB.sales.forEach(x => { const k = x.date + '|' + x.br; const o = dailyBy[k] || (dailyBy[k] = { visa: 0, insta: 0, voda: 0 }); const sg = x.kind === 'S' ? 1 : -1; o.visa += sg * (x.pays.visa || 0); o.insta += sg * (x.pays.insta || 0); o.voda += sg * (x.pays.voda || 0); });
  Object.entries(dailyBy).forEach(([k, o], j) => {
    const [date, br] = k.split('|'); const bn = DB.branches.find(b => b.id === br).name; const ts = new Date(date + 'T23:59:00').getTime();
    if (o.visa > 0) DB.treasury.push({ id: 'TV' + j, date, ts, acct: 'BNK2', dir: 1, amount: r2(o.visa * 0.985), cat: 'تحصيلات فيزا (بعد عمولة 1.5%)', ref: br, note: bn });
    if (o.insta > 0) DB.treasury.push({ id: 'TI' + j, date, ts, acct: 'BNK2', dir: 1, amount: r2(o.insta), cat: 'تحصيلات إنستاباي', ref: br, note: bn });
    if (o.voda > 0) DB.treasury.push({ id: 'TW' + j, date, ts, acct: 'WAL1', dir: 1, amount: r2(o.voda), cat: 'تحصيلات فودافون كاش', ref: br, note: bn });
  });
  for (let d = -30; d < 0; d++) DB.branches.forEach(b => {
    const inBox = DB.treasury.filter(t => t.acct === 'BX' + b.id && t.date === dayStr(d)).reduce((a, t) => a + t.amount, 0);
    if (inBox > 0) { const dep = Math.floor(inBox * 0.9 / 100) * 100; DB.treasury.push({ id: 'TD' + d + b.id, date: dayStr(d + 1), ts: tsOf(d + 1, 11, 0), acct: 'BX' + b.id, dir: -1, amount: dep, cat: 'إيداع بنكي', ref: 'BNK1', note: 'إيداع نقدية الفرع' }, { id: 'TE' + d + b.id, date: dayStr(d + 1), ts: tsOf(d + 1, 11, 5), acct: 'BNK1', dir: 1, amount: dep, cat: 'إيداع من خزينة ' + b.name, ref: 'BX' + b.id, note: '' }); }
  });

  /* ===== المصروفات ===== */
  let ex = 1;
  DB.branches.forEach(b => {
    const add = (d, cat, amt, note) => { const e = { id: 'E' + ex++, no: 'مص-' + pad(ex, 4), date: dayStr(d), br: b.id, cat, amount: r2(amt), acct: 'BX' + b.id, note, user: treasurerOf(b.id).id }; DB.expenses.push(e); DB.treasury.push({ id: 'TX' + e.id, date: e.date, ts: tsOf(d, 14, 0), acct: e.acct, dir: -1, amount: e.amount, cat: 'مصروف: ' + cat, ref: e.id, note }); };
    add(-28, 'إيجار', 30000 * b.w, 'إيجار الفرع الشهري'); add(-25, 'كهرباء', 6500 * b.w, 'فاتورة الكهرباء والتكييف');
    add(-3, 'رواتب', 72000 * b.w, 'رواتب العاملين بالفرع'); add(-15, 'أكياس وتغليف', ri(2500, 4500), 'أكياس وشماعات بشعار المحل');
    if (b.kind === 'wholesale') { for (let d = -30; d <= 0; d += 2) add(d, 'وقود ومصروفات السيارات', ri(400, 900), 'سيارات المناديب'); add(-12, 'صيانة سيارات', ri(1500, 3500), 'صيانة دورية'); }
    for (let d = -30; d <= 0; d += 3) add(d, 'نثريات', ri(100, 500), pick(['بوفيه', 'أدوات نظافة', 'نقل', 'مستلزمات مكتبية']));
  });

  /* ===== المخزون: أرصدة افتتاحية ومشتريات وتحويلات ===== */
  let mv = 1; const move = (date, from, to, item, batch, qty, doc, kind) => DB.moves.push({ id: 'M' + mv++, date, from, to, item, batch, qty: r2(qty), doc, kind });
  const low = new Set(['M101-BL-L', 'M125-DB-32', 'M128-BK-XL', 'M117-PK-4', 'M113-NV-6']);
  IT.forEach(it => {
    ['B1', 'B2'].forEach(br => {
      const s = sold[br + 'S|' + it.id] || 0;
      const target = low.has(it.id) && br === 'B1' ? 1 : ri(Math.max(2, it.min - 1), it.max);
      move(dayStr(-31), null, br + 'S', it.id, BT(it.id), Math.round(s + target), 'رصيد افتتاحي', 'open');
      if (rnd() < 0.5) move(dayStr(-31), null, br + 'B', it.id, BT(it.id), ri(2, 8), 'رصيد افتتاحي', 'open');
    });
    const sw = sold['BWS|' + it.id] || 0;
    move(dayStr(-31), null, 'BWS', it.id, BT(it.id), Math.round(sw + ri(12, 48)), 'رصيد افتتاحي', 'open');
    move(dayStr(-31), null, 'MW', it.id, BT(it.id), it.cpc * ri(1, 6), 'رصيد افتتاحي', 'open');
  });

  /* المشتريات من المصانع */
  let pn = 1;
  for (let k = 0; k < 18; k++) {
    const d = -28 + k * 1.5 | 0; const sp = DB.suppliers[k % DB.suppliers.length]; const ms = DB.models.filter(m => m.sup === sp.id);
    if (!ms.length) continue; const lines = [];
    ms.slice(k % 2, k % 2 + 2).forEach(m => IT.filter(i => i.model === m.id).forEach(it => lines.push({ item: it.id, qty: it.cpc * ri(1, 2), cost: it.cost })));
    if (!lines.length) continue;
    const total = r2(lines.reduce((a, l) => a + l.qty * l.cost, 0));
    const po = { id: 'PO' + pn, no: 'أش-' + pad(pn, 5), date: dayStr(d), sup: sp.id, to: 'MW', lines, total, status: k > 15 ? 'open' : 'received', user: 'U02', auto: k % 4 === 0 };
    DB.pos.push(po);
    if (po.status === 'received') {
      const gl = lines.map((l, j) => { const rq = j === 0 && k % 4 === 1 ? l.qty - 2 : l.qty; move(dayStr(d + 2), null, 'MW', l.item, BT(l.item), rq, 'استلام ' + po.no, 'grn'); return { item: l.item, ordered: l.qty, qty: rq, cost: l.cost, batch: BT(l.item) }; });
      const gt = r2(gl.reduce((a, l) => a + l.qty * l.cost, 0));
      DB.grns.push({ id: 'GR' + pn, no: 'است-' + pad(pn, 5), po: po.id, date: dayStr(d + 2), sup: sp.id, to: 'MW', lines: gl, total: gt, supInv: 'INV-' + ri(10000, 99999), user: DB.users.find(u => u.role === 'store').id, match: gl.every(l => l.qty === l.ordered) ? 'مطابق' : 'فرق في الكمية' });
      if (k % 2 === 0) { const amt = r2(gt * 0.5); DB.supPays.push({ id: 'SPY' + pn, no: 'سد-' + pad(pn, 4), date: dayStr(d + 5), sup: sp.id, amount: amt, acct: 'BNK1', note: 'دفعة من فاتورة ' + po.no }); DB.treasury.push({ id: 'TSP' + pn, date: dayStr(d + 5), ts: tsOf(d + 5, 12, 0), acct: 'BNK1', dir: -1, amount: amt, cat: 'سداد مورد', ref: sp.id, note: sp.name }); }
    }
    pn++;
  }
  DB.suppliers.forEach((s, k) => s.opening = [185000, 96000, 74000, 22000, 130000, 18000][k]);
  DB.preturns.push({ id: 'PRT1', no: 'مرش-00001', date: dayStr(-9), sup: 'SP2', from: 'MW', lines: [{ item: IT.find(i => i.model === 'M108').id, qty: 4, cost: 380, batch: null }], total: 1520, reason: 'عيب صباغة عند الاستلام' });
  move(dayStr(-9), 'MW', null, DB.preturns[0].lines[0].item, BT(DB.preturns[0].lines[0].item), 4, 'مرش-00001', 'pret');

  /* التحويلات من المستودع للفروع وللجملة */
  let tn = 1;
  const tr = (d, from, to, mid, status) => {
    const lines = IT.filter(i => i.model === mid).map(it => ({ item: it.id, qty: ri(2, 4), batch: BT(it.id) }));
    const t = { id: 'TR' + tn, no: 'تح-' + pad(tn, 5), date: dayStr(d), from, to, lines, status, reqBy: (DB.users.find(u => u.br === to.slice(0, 2) && u.role === 'store') || { id: 'U01' }).id, note: '' };
    if (status !== 'requested') { t.issuedBy = 'U01'; t.issueTs = tsOf(d, 10, 0); }
    if (status === 'received') { t.recvBy = t.reqBy; t.recvTs = tsOf(d, 15, 0); lines.forEach(l => move(t.date, from, to, l.item, l.batch, l.qty, t.no, 'transfer')); }
    else if (status === 'issued') lines.forEach(l => move(t.date, from, 'TRANSIT', l.item, l.batch, l.qty, t.no, 'transfer'));
    DB.transfers.push(t); tn++;
  };
  tr(-20, 'MW', 'B1B', 'M128', 'received'); tr(-14, 'MW', 'B2B', 'M113', 'received'); tr(-9, 'MW', 'BWS', 'M125', 'received');
  tr(-6, 'B1B', 'B1S', 'M128', 'received'); tr(-2, 'MW', 'BWS', 'M101', 'received'); tr(-1, 'MW', 'B2B', 'M117', 'issued'); tr(0, 'MW', 'B1B', 'M130', 'requested');

  /* المرتجعات المسجلة في مخزن المرتجعات (للعرض فقط؛ الأرصدة تُحسب من فواتير المرتجع نفسها) */
  /* الجرد والهالك */
  const st0 = DB.users.find(u => u.br === 'B1' && u.role === 'store').id;
  DB.counts.push({ id: 'CN1', no: 'جرد-00001', date: dayStr(-15), loc: 'B1S', kind: 'periodic', dept: 'D01', status: 'posted', by: st0, lines: [[IT[0].id, 0, -1], [IT[5].id, 0, 1]] });
  DB.counts.forEach(c => c.lines.forEach(l => move(c.date, l[2] < 0 ? c.loc : null, l[2] < 0 ? null : c.loc, l[0], BT(l[0]), Math.abs(l[2]), c.no, 'count')));
  const W = [[-12, 'B1R', IT[3].id, 1, 'عيب خياطة لا يصلح للبيع'], [-5, 'B2R', IT[40].id, 1, 'بقعة لا تزول']];
  W.forEach((w, k) => { const it = itemById[w[2]]; DB.waste.push({ id: 'WS' + (k + 1), no: 'هلك-' + pad(k + 1, 4), date: dayStr(w[0]), loc: w[1], item: w[2], qty: w[3], cost: r2(w[3] * it.cost), reason: w[4], by: DB.users.find(u => u.br === w[1].slice(0, 2) && u.role === 'store').id, approvedBy: DB.users.find(u => u.br === w[1].slice(0, 2) && u.role === 'manager').id }); move(dayStr(w[0] - 1), null, w[1], w[2], BT(w[2]), w[3], 'مرتجع سابق', 'open'); move(dayStr(w[0]), w[1], null, w[2], BT(w[2]), w[3], 'هلك-' + pad(k + 1, 4), 'waste'); });

  /* نقاط الولاء */
  const ptsBy = {}; DB.sales.forEach(x => { if (x.cust && x.earn) ptsBy[x.cust] = (ptsBy[x.cust] || 0) + x.earn; });
  DB.customers.forEach(c => { if (c.kind === 'loyal') { c.points = Math.round((ptsBy[c.id] || 0) * 0.5) + ri(0, 80); c.tier = c.points > 450 ? 'ذهبي' : c.points > 200 ? 'فضي' : 'برونزي'; } });
  /* تحصيلات بنكية وشيكات من عملاء الجملة */
  [['K001', 60000, -20, 'شيك رقم 554120'], ['K002', 45000, -12, 'تحويل بنكي'], ['K005', 15000, -6, 'شيك رقم 220931'], ['K003', 30000, -3, 'تحويل بنكي']].forEach(([c, a, d, n], k) => {
    const p = { id: 'CPB' + k, no: 'تحص-' + pad(DB.custPays.length + 1, 4), date: dayStr(d), ts: tsOf(d, 12, 0), cust: c, amount: a, acct: 'BNK1', note: n }; DB.custPays.push(p);
    DB.treasury.push({ id: 'TCP' + k, date: p.date, ts: p.ts, acct: 'BNK1', dir: 1, amount: a, cat: 'تحصيل عميل جملة', ref: c, note: n });
  });
  /* تحصيلات دورية تحافظ على مديونية كل عميل جملة في حدود 35–65% من حد الائتمان */
  WHC.forEach((c, k) => {
    let bal = c.opening || 0; DB.sales.forEach(x => { if (x.cust === c.id && x.pays.credit) bal += (x.kind === 'R' ? -1 : 1) * x.pays.credit; }); DB.custPays.forEach(p => { if (p.cust === c.id) bal -= p.amount; });
    const target = c.limit * (0.35 + rnd() * 0.3); let ex2 = bal - target; let d = -27 + (k % 4);
    while (ex2 > 100 && d < 0) { const amt = d >= -3 ? r5(ex2) : r5(Math.min(ex2, Math.max(c.limit * 0.15, ex2 / 3))); const acct = c.cls === 'shop' ? 'BXBW' : 'BNK1'; const p = { id: 'CPX' + k + '_' + d, no: '', date: dayStr(d), ts: tsOf(d, 13, 0), cust: c.id, amount: amt, acct, note: acct === 'BNK1' ? pick(['تحويل بنكي', 'شيك مصرفي']) : 'نقدي بخزينة الجملة' }; DB.custPays.push(p); DB.treasury.push({ id: 'TCX' + k + '_' + d, date: p.date, ts: p.ts, acct, dir: 1, amount: amt, cat: 'تحصيل عميل جملة', ref: c.id, note: p.note }); ex2 -= amt; d = Math.min(d + 6, d < -3 ? -2 : 0); }
  });
  DB.custPays.sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach((p, k) => p.no = 'تحص-' + pad(k + 1, 4));
  DB.accounts.forEach(a => { if (a.kind === 'bank') DB.treasury.push({ id: 'TO' + a.id, date: dayStr(-31), ts: tsOf(-31, 8, 0), acct: a.id, dir: 1, amount: a.id === 'BNK1' ? 850000 : 120000, cat: 'رصيد افتتاحي', ref: '', note: '' }); if (a.kind === 'box') DB.treasury.push({ id: 'TO' + a.id, date: dayStr(-31), ts: tsOf(-31, 8, 0), acct: a.id, dir: 1, amount: a.id === 'HQ' ? 100000 : 15000, cat: 'رصيد افتتاحي', ref: '', note: '' }); });
  return DB;
}
if (typeof module !== 'undefined') module.exports = buildSeed;
