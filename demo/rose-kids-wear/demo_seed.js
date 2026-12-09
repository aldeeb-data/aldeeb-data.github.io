/* بيانات تجريبية وهمية لنظام مصانع ملابس الأطفال – تُولَّد بتواريخ نسبية لليوم الحالي
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
(function () {
  var s = 20261209;
  function rnd() { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }
  function ri(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function pad(n, l) { return String(n).padStart(l, '0'); }
  function ds(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); }
  var base = new Date(); if (base.getHours() < 2) base.setDate(base.getDate() - 1);
  function day(n) { var d = new Date(base.getFullYear(), base.getMonth(), base.getDate()); d.setDate(d.getDate() - n); return ds(d); }
  var D = { suppliers: [], customers: [], workshops: [], models: [], sales: [], receipts: [], expenses: [], payments: [], adjust: [] };

  var SUP = [['مصنع الأمل للأقمشة', 'أقمشة'], ['النساجون العرب', 'أقمشة'], ['الفجر للتريكو', 'أقمشة'], ['مؤسسة النور للإكسسوارات', 'إكسسوارات'], ['البدر للزراير والسوست', 'إكسسوارات'], ['الشروق للتغليف', 'تغليف'], ['مطبعة الوفاء', 'خدمات'], ['الريادة للخيوط', 'متعدد']];
  SUP.forEach(function (x, i) { D.suppliers.push({ id: 'dS' + pad(i + 1, 3), name: x[0], type: x[1], phone: '0100000' + pad(1100 + i, 4), address: pick(['العامرية', 'برج العرب', 'المنشية', 'كرموز', 'محرم بك']), manager: pick(['أ/ سامي', 'أ/ عادل', 'م/ وائل', 'أ/ ناصر', 'أ/ هشام']), opening: 0, notes: '' }); });

  var SHOPS = ['محلات الفرحة', 'بوتيك بيبي ستار', 'معرض الأطفال الحديث', 'محلات النجمة', 'ملابس براعم', 'بيبي لاند', 'محلات السعادة', 'كيدز زون', 'محلات الهدى', 'بوتيك فرح', 'ملابس العائلة', 'محلات الصفا', 'بيبي شيك', 'محلات الأمير', 'أطفالنا', 'محلات الرحمة', 'كيدز فاشون', 'ملابس الربيع', 'محلات الزهراء', 'توتة للأطفال', 'محلات المدينة', 'بيبي هوم', 'محلات الإخلاص', 'جملة الشاطبي', 'جملة الموسكي', 'مكتب الأمانة للجملة', 'مكتب الحرمين للجملة', 'مكتب النصر للجملة', 'متجر أونلاين – لولو كيدز', 'متجر أونلاين – بيبي بوكس'];
  var AREAS = ['الإسكندرية', 'طنطا', 'دمنهور', 'كفر الشيخ', 'المنصورة', 'القاهرة', 'الزقازيق', 'مرسى مطروح', 'بنها', 'شبين الكوم'];
  var TYPES = ['تاجر جملة', 'موزع', 'محل تجزئة', 'عميل مباشر', 'أونلاين'];
  SHOPS.forEach(function (n, i) {
    var t = /جملة/.test(n) ? 'تاجر جملة' : /أونلاين/.test(n) ? 'أونلاين' : i % 7 === 0 ? 'موزع' : 'محل تجزئة';
    D.customers.push({ id: 'dC' + pad(i + 1, 3), name: n + (t === 'أونلاين' ? '' : ' – ' + AREAS[i % AREAS.length]), type: t, phone: '01' + pick(['0', '1', '2', '5']) + '0000' + pad(2000 + i, 4), area: AREAS[i % AREAS.length], address: '', manager: '', disc: t === 'تاجر جملة' ? 10 : 0, priceLevel: 'سعر التاجر', creditLimit: t === 'تاجر جملة' ? 80000 : 30000, opening: 0, notes: '' });
  });
  D.workshops.push({ id: 'dW001', name: 'ورشة الإتقان للخياطة', type: 'خياطة', phone: '01000003001', opening: 0, notes: '' }, { id: 'dW002', name: 'ورشة النجاح للعراوي والزراير', type: 'عراوي وزراير', phone: '01000003002', opening: 0, notes: '' }, { id: 'dW003', name: 'مطبعة الألوان', type: 'طباعة', phone: '01000003003', opening: 0, notes: '' });

  var SZ_K = ['2 سنة', '4 سنوات', '6 سنوات', '8 سنوات', '10 سنوات'], SZ_B = ['3-6 شهور', '6-12 شهر', '1 سنة', '2 سنة'], SZ_T = ['8 سنوات', '10 سنوات', '12 سنة', '14 سنة'];
  var MOD = [['ترننج أولادي قطن', 'طقم', 'شتوي', SZ_K, 260], ['ترننج بناتي فليس', 'طقم', 'شتوي', SZ_K, 280], ['سويت شيرت ميلتون بطبعة', 'سويت شيرت', 'شتوي', SZ_T, 210], ['جاكيت مبطن أولادي', 'جاكيت', 'شتوي', SZ_K, 390], ['بيجامة قطن بناتي', 'بيجامة', 'شتوي', SZ_K, 190], ['بيجامة بيبي إنترلوك', 'بيجامة', 'شتوي', SZ_B, 150], ['بادي بيبي قطن (3 قطع)', 'بادي', 'صيفي', SZ_B, 165], ['أوفرول بيبي جينز', 'أوفرول', 'صيفي', SZ_B, 230], ['تيشيرت أولادي نصف كم', 'تيشيرت', 'صيفي', SZ_K, 95], ['تيشيرت بناتي مطبوع', 'تيشيرت', 'صيفي', SZ_K, 105], ['شورت جينز أولادي', 'شورت', 'صيفي', SZ_K, 120], ['فستان بناتي قطن', 'فستان', 'صيفي', SZ_K, 220], ['جيبة بناتي تول', 'جيبة', 'صيفي', SZ_K, 140], ['بنطلون جينز بناتي', 'بنطلون', 'شتوي', SZ_T, 230], ['بنطلون قطن أولادي', 'بنطلون', 'شتوي', SZ_K, 160], ['طقم بولو أولادي', 'طقم', 'صيفي', SZ_K, 240], ['هودي مراهقين', 'سويت شيرت', 'شتوي', SZ_T, 260], ['طقم بيبي مولود (5 قطع)', 'طقم', 'شتوي', SZ_B, 310], ['ليجنز بناتي', 'بنطلون', 'صيفي', SZ_K, 85], ['طقم تدفئة بناتي', 'طقم', 'شتوي', SZ_K, 245]];
  var COL = ['كحلي', 'رمادي', 'وردي', 'أبيض', 'بيج', 'أزرق سماوي', 'أحمر نبيتي', 'أسود'];
  MOD.forEach(function (m, i) {
    var cols = [COL[i % COL.length], COL[(i + 3) % COL.length]];
    D.models.push({ id: 'dM' + pad(i + 1, 3), code: 'K' + (201 + i), name: m[0], season: m[2] + ' 2026', category: m[1], sizes: m[3].join(','), colors: cols.join(','),
      prices: m[3].map(function (z, k) { return { size: z, price: m[4] + k * 10 }; }), traderMargin: 25, consumerMargin: 40, bom: [], ops: [], notes: '' });
  });

  var PAYS = ['نقدي', 'نقدي', 'تحويل بنكي', 'إنستاباي', 'فودافون كاش', 'آجل', 'آجل'];
  var sn = 0, rn = 0;
  for (var d = 120; d >= 0; d--) {
    var n = d === 0 ? 4 : (rnd() < 0.55 ? ri(1, 3) : 0);
    for (var k = 0; k < n; k++) {
      var c = pick(D.customers); var lines = []; var nm = ri(1, 4); var tot = 0;
      for (var j = 0; j < nm; j++) {
        var md = D.models[ri(0, D.models.length - 1)]; var szs = md.sizes.split(','); var cl = md.colors.split(',');
        var q0 = c.type === 'تاجر جملة' || c.type === 'موزع' ? ri(6, 24) : ri(2, 8);
        szs.forEach(function (z, zi) { if (rnd() < 0.8) { var pr = md.prices[zi].price; var q = Math.max(1, q0 - zi * ri(0, 2)); lines.push({ model: md.id, size: z, color: pick(cl), grade: 'أول', qty: q, price: pr }); tot += q * pr; } });
      }
      if (!lines.length) continue;
      var pm = pick(PAYS); var disc = c.disc ? Math.round(tot * c.disc / 100) : 0; var net = tot - disc;
      var paid = pm === 'آجل' ? (rnd() < 0.4 ? Math.round(net * 0.3 / 100) * 100 : 0) : net;
      D.sales.push({ id: 'dI' + pad(++sn, 4), no: 'S26-' + pad(sn, 4), date: day(d), kind: 'بيع', customer: c.id, discount: disc, shipping: 0, paid: paid, payMethod: pm === 'آجل' && paid ? 'نقدي' : pm, items: lines, notes: '' });
    }
    if (d % 19 === 7 && D.sales.length > 3) {
      var src = D.sales[D.sales.length - 2]; var it = src.items[0];
      D.sales.push({ id: 'dI' + pad(++sn, 4), no: 'S26-' + pad(sn, 4), date: day(d), kind: 'مرتجع بيع', customer: src.customer, discount: 0, shipping: 0, paid: 0, payMethod: 'آجل', items: [{ model: it.model, size: it.size, color: it.color, grade: 'أول', qty: Math.min(2, it.qty), price: it.price }], notes: 'عيب في الخياطة' });
    }
    if (d % 4 === 0) {
      var cc = pick(D.customers.filter(function (x) { return x.type === 'تاجر جملة' || x.type === 'موزع' || x.type === 'محل تجزئة'; }));
      D.receipts.push({ id: 'dR' + pad(++rn, 4), no: 'R26-' + pad(rn, 4), date: day(d), customer: cc.id, amount: ri(10, 60) * 250, payMethod: pick(['نقدي', 'تحويل بنكي', 'إنستاباي']), notes: 'دفعة تحت الحساب' });
    }
    if (d % 6 === 0) D.expenses.push({ id: 'dE' + pad(d, 4), no: 'E26-' + pad(121 - d, 4), date: day(d), cat: pick(['نقل ومشاوير', 'إكراميات', 'صيانة ماكينات', 'قطع غيار وإبر', 'ضيافة', 'نثريات', 'أجور ويوميات']), amount: ri(4, 40) * 50, payMethod: 'نقدي', notes: '' });
    if (d % 30 === 3) { D.expenses.push({ id: 'dEk' + d, no: 'E26-K' + d, date: day(d), cat: 'كهرباء', amount: ri(28, 45) * 100, payMethod: 'نقدي', notes: 'فاتورة الكهرباء' }, { id: 'dEr' + d, no: 'E26-R' + d, date: day(d), cat: 'إيجار', amount: 12000, payMethod: 'تحويل بنكي', notes: 'إيجار الورشة' }); }
    if (false) D.payments.push({ id: 'dP' + d, no: 'P26-' + pad(121 - d, 4), date: day(d), supplier: pick(D.suppliers).id, amount: ri(8, 40) * 500, payMethod: pick(['نقدي', 'تحويل بنكي']), notes: 'دفعة للمورد' });
  }
  /* رصيد افتتاحي للمنتج التام يغطي المبيعات ويترك رصيدًا متاحًا للبيع */
  var sold = {};
  D.sales.forEach(function (x) { var g = x.kind === 'مرتجع بيع' ? -1 : 1; x.items.forEach(function (r) { var k = r.model + '|' + r.size + '|' + r.color; sold[k] = (sold[k] || 0) + g * r.qty; }); });
  var an = 0;
  D.models.forEach(function (m) { m.sizes.split(',').forEach(function (z) { m.colors.split(',').forEach(function (cl) { var k = m.id + '|' + z + '|' + cl; D.adjust.push({ id: 'dA' + pad(++an, 4), date: day(125), kind: 'منتج تام', model: m.id, size: z, color: cl, qty: Math.max(0, sold[k] || 0) + ri(24, 72), notes: 'رصيد أول المدة' }); }); }); });
  window.ELMORSHED_SEED = { source: 'بيانات تجريبية وهمية للعرض', builtAt: 'demo-' + day(0), lists: { prodCat: [], custType: [], supType: [], expCat: [] }, data: D,
    report: { customers: D.customers.length, suppliers: D.suppliers.length, models: D.models.length, sales_docs: D.sales.length, receipts: D.receipts.length } };
})();
