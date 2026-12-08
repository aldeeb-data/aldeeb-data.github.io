/* DISTRIBUTOR ERP SYSTEM - بيانات العرض التجريبية (مدار للتوزيع الغذائي)
   Developed and provided by : Mohammad Aldeeb */
(function (root) {
  function buildSeed(nowMs) {
    const NOW = nowMs ? new Date(nowMs) : new Date();
    let s = 20261127;
    const rnd = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ri = (a, b) => Math.floor(a + rnd() * (b - a + 1));
    const pick = a => a[Math.floor(rnd() * a.length)];
    const r2 = x => Math.round(x * 100) / 100;
    const pad = (n, l) => String(n).padStart(l, '0');
    const dayStr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
    const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
    const today = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
    const T = dayStr(today);
    let idc = 0; const uid = p => p + (++idc).toString(36);

    const DB = { settings: [], users: [], companies: [], groups: [], items: [], warehouses: [], vans: [], reps: [], routes: [], customers: [], special: [], promos: [], batches: [], moves: [], invoices: [], payments: [], visits: [], track: [], expenses: [], purchases: [], supPays: [], treasury: [], settlements: [], targets: [], orders: [] };

    DB.settings.push({ id: 'S', company: { name: 'مدار للتوزيع الغذائي', en: 'MADAR FOOD DISTRIBUTION', slogan: 'نصل إليك في موعدك', address: 'الإسكندرية – طريق 14 مايو، سموحة', phone: '03-0000000', tax: '000-000-000', cr: '00000 تجاري الإسكندرية' }, commission: { base: 1.5, over: 1.0 }, nearExpiryDays: 30, demoSeeded: T });

    // الشركات المصنعة والموردون
    const comps = [
      ['C1', 'النيل للزيوت والسمن'], ['C2', 'الدلتا للمطاحن والمكرونة'], ['C3', 'الوادي للحاصلات الزراعية'],
      ['C4', 'الريف الأخضر للألبان'], ['C5', 'النسيم للمشروبات'], ['C6', 'الفجر للأغذية والحلويات']];
    comps.forEach(([id, name], i) => DB.companies.push({ id, name, phone: '03-42' + pad(5100 + i * 37, 5), payDays: [30, 45, 30, 15, 30, 45][i], contact: ['م/ شريف علي', 'أ/ ياسر نبيل', 'أ/ طارق منير', 'م/ هالة حسين', 'أ/ وليد صبري', 'أ/ رامي عزت'][i] }));
    const groups = [['G1', 'زيوت وسمن'], ['G2', 'مكرونة ودقيق'], ['G3', 'سكر وأرز وبقوليات'], ['G4', 'ألبان وأجبان'], ['G5', 'مشروبات وشاي وبن'], ['G6', 'معلبات'], ['G7', 'حلويات وسناكس']];
    groups.forEach(([id, name]) => DB.groups.push({ id, name }));

    // [الاسم، مجموعة، شركة، قطع/كرتونة، دستة؟، تكلفة القطعة، الصلاحية بالأيام]
    const IT = [
      ['زيت عباد الشمس 1 لتر', 'G1', 'C1', 12, 1, 78, 365], ['زيت ذرة 1.5 لتر', 'G1', 'C1', 6, 0, 132, 365], ['زيت خليط 800 مل', 'G1', 'C1', 12, 1, 58, 365], ['سمن نباتي 1 كجم', 'G1', 'C1', 12, 1, 96, 300],
      ['مكرونة إسباجتي 400 جم', 'G2', 'C2', 20, 0, 14.5, 540], ['مكرونة قلم 400 جم', 'G2', 'C2', 20, 0, 14.5, 540], ['شعرية 350 جم', 'G2', 'C2', 20, 0, 12, 540], ['دقيق فاخر 1 كجم', 'G2', 'C2', 10, 0, 27, 240],
      ['سكر أبيض 1 كجم', 'G3', 'C3', 10, 0, 33, 720], ['أرز مصري 1 كجم', 'G3', 'C3', 10, 0, 31, 540], ['أرز مصري 5 كجم', 'G3', 'C3', 4, 0, 152, 540], ['عدس أصفر 500 جم', 'G3', 'C3', 20, 0, 36, 365], ['فول مدشوش 500 جم', 'G3', 'C3', 20, 0, 24, 365],
      ['لبن كامل الدسم 1 لتر', 'G4', 'C4', 12, 1, 38, 120], ['جبنة بيضاء 500 جم', 'G4', 'C4', 12, 1, 46, 90], ['زبادي 105 جم', 'G4', 'C4', 24, 1, 6.5, 21], ['جبنة مثلثات 8 قطع', 'G4', 'C4', 24, 1, 28, 180], ['لبن رايب 1 لتر', 'G4', 'C4', 12, 1, 34, 14], ['زبدة 200 جم', 'G4', 'C4', 24, 1, 52, 150],
      ['شاي ناعم 250 جم', 'G5', 'C5', 24, 1, 58, 720], ['بن محوج 200 جم', 'G5', 'C5', 24, 1, 92, 365], ['مياه معدنية 1.5 لتر', 'G5', 'C5', 6, 0, 6.2, 365], ['عصير مانجو 1 لتر', 'G5', 'C5', 12, 1, 29, 270], ['مشروب غازي 1 لتر', 'G5', 'C5', 12, 1, 17, 180],
      ['فول مدمس 400 جم', 'G6', 'C6', 24, 1, 13.5, 720], ['تونة قطع 160 جم', 'G6', 'C6', 48, 1, 42, 900], ['صلصة طماطم 360 جم', 'G6', 'C6', 24, 1, 15, 540], ['ذرة حلوة 340 جم', 'G6', 'C6', 24, 1, 26, 720],
      ['بسكويت شاي 70 جم', 'G7', 'C6', 48, 1, 4.6, 270], ['ويفر شوكولاتة 30 جم', 'G7', 'C6', 24, 1, 5.5, 240], ['كيك محشو 60 جم', 'G7', 'C6', 24, 1, 6.8, 120], ['شيبس ملح 35 جم', 'G7', 'C6', 48, 1, 4.7, 180], ['حلاوة طحينية 500 جم', 'G7', 'C6', 12, 1, 61, 365]];
    IT.forEach((a, i) => {
      const cost = a[5];
      DB.items.push({ id: 'I' + pad(i + 1, 2), code: '1' + pad(i + 1, 3), barcode: '622' + pad(1000000000 + i * 7919, 10), name: a[0], group: a[1], company: a[2], cpc: a[3], dz: a[4], cost, pW: r2(cost * 1.06), pH: r2(cost * 1.10), pR: r2(cost * 1.18), shelf: a[6], minStock: a[3] * 10, active: 1 });
    });

    // المخازن والسيارات
    DB.warehouses.push({ id: 'W1', name: 'المخزن الرئيسي – سموحة', kind: 'WH', keeper: 'أ/ سامح فوزي', lat: 31.2010, lng: 29.9590 });
    DB.warehouses.push({ id: 'W2', name: 'مخزن فرعي – العجمي', kind: 'WH', keeper: 'أ/ جمال شعبان', lat: 31.0950, lng: 29.7800 });

    const repNames = ['أحمد سمير', 'محمود عبد الله', 'كريم فتحي', 'مصطفى حسن', 'عمرو جمال', 'إسلام رضا'];
    const routesDef = [
      ['خط شرق 1', [['سيدي بشر', 31.2575, 29.9905], ['ميامي', 31.2660, 29.9995], ['العصافرة', 31.2700, 30.0110]], '#e74c3c'],
      ['خط المنتزه', [['المندرة', 31.2790, 30.0190], ['المعمورة', 31.2840, 30.0430], ['أبو قير', 31.3100, 30.0640]], '#8e44ad'],
      ['خط سموحة', [['سموحة', 31.2120, 29.9420], ['سيدي جابر', 31.2180, 29.9440], ['سبورتنج', 31.2230, 29.9320]], '#2980b9'],
      ['خط وسط البلد', [['محطة الرمل', 31.1985, 29.9015], ['المنشية', 31.1965, 29.8890], ['الجمرك', 31.1960, 29.8770]], '#16a085'],
      ['خط غرب المدينة', [['كرموز', 31.1880, 29.9000], ['محرم بك', 31.1890, 29.9150], ['الحضرة', 31.2005, 29.9300]], '#d35400'],
      ['خط العجمي', [['العجمي', 31.0960, 29.7700], ['البيطاش', 31.1050, 29.7860], ['الهانوفيل', 31.1120, 29.7930]], '#c0392b']];
    const models = ['سوزوكي كاري 2022', 'شيفروليه N300 2021', 'هيونداي H100 2020', 'سوزوكي كاري 2023', 'شيفروليه N300 2022', 'دبابة نقل DFSK 2021'];
    const plates = ['ر ط ب 4521', 'س م ع 7384', 'ن ص ي 1296', 'أ ب د 8843', 'ق و ل 6107', 'ه ج م 3958'];
    routesDef.forEach((r, i) => {
      const rid = 'R' + (i + 1), vid = 'V' + (i + 1), pid = 'P' + (i + 1);
      DB.routes.push({ id: rid, name: r[0], areas: r[1].map(x => x[0]).join(' / '), rep: pid, color: r[2], gov: 'الإسكندرية', kind: 'van' });
      DB.warehouses.push({ id: vid, name: 'سيارة ' + plates[i], kind: 'VAN' });
      DB.vans.push({ id: vid, plate: plates[i], model: models[i], rep: pid, odometer: ri(42000, 160000), licenseExp: dayStr(addDays(today, ri(20, 300))), capacity: ['1 طن', '1.5 طن', '1.2 طن', '1 طن', '1.5 طن', '1.2 طن'][i] });
      DB.reps.push({ id: pid, kind: 'van', name: repNames[i], phone: '0100000' + pad(ri(1000, 9999), 4), van: vid, route: rid, wh: i === 5 ? 'W2' : 'W1', lat: null, lng: null, seen: 0 });
    });

    DB.users.push({ id: 'U1', name: 'م/ خالد إبراهيم', role: 'admin' }, { id: 'U2', name: 'أ/ نهى سعيد', role: 'accountant' }, { id: 'U3', name: 'أ/ سامح فوزي', role: 'store' }, { id: 'U4', name: 'أ/ هشام عادل', role: 'supervisor' });
    DB.reps.forEach((r, i) => DB.users.push({ id: 'U' + (5 + i), name: r.name, role: 'rep', rep: r.id }));

    // العملاء
    const types = [['سوبر ماركت', 'H', 0.22], ['بقالة', 'R', 0.38], ['كشك', 'R', 0.18], ['مطعم', 'H', 0.1], ['جملة', 'W', 0.12]];
    const nm = ['النور', 'الأمانة', 'السعادة', 'الرحمة', 'الفتح', 'الهدى', 'البركة', 'الإخلاص', 'الحرمين', 'الصفا', 'المروة', 'الوفاء', 'الأمل', 'الشروق', 'الياسمين', 'الزهراء', 'التوحيد', 'الفاروق', 'الإيمان', 'الخير', 'المدينة', 'الرضوان', 'الجوهرة', 'النجمة', 'الأصدقاء', 'أولاد رجب', 'أبو علي', 'الحاج سعيد', 'أبو يوسف', 'العائلة', 'الملك', 'الصياد'];
    const owners = ['محمد', 'علي', 'حسن', 'سيد', 'رجب', 'عادل', 'جمال', 'سعيد', 'إبراهيم', 'فتحي', 'شعبان', 'رمضان', 'ناصر', 'عصام', 'وائل', 'هاني'];
    const reasons = ['المحل مغلق', 'لديه مخزون كافٍ', 'السعر مرتفع مقارنة بالمنافس', 'صاحب المحل غير موجود', 'ينتظر عرضًا أفضل', 'مشكلة في السيولة'];
    let cno = 0;
    DB.routes.forEach((r, ri_) => {
      let kk = 0;
      routesDef[ri_][1].forEach((a, g) => {
        for (let k = 0; k < 15; k++) {
          const dayIx = Math.floor(kk * 7 / 45); kk++;
          const t = (() => { let x = rnd(), acc = 0; for (const tt of types) { acc += tt[2]; if (x <= acc) return tt; } return types[1]; })();
          cno++;
          const name = (t[0] === 'مطعم' ? 'مطعم ' : t[0] === 'جملة' ? 'جملة ' : t[0] + ' ') + pick(nm);
          const limit = t[0] === 'جملة' ? ri(6, 12) * 10000 : t[0] === 'سوبر ماركت' ? ri(3, 6) * 10000 : t[0] === 'مطعم' ? ri(2, 4) * 10000 : ri(5, 15) * 1000;
          DB.customers.push({ id: 'K' + pad(cno, 3), code: 'K' + pad(cno, 3), name: name + ' – ' + a[0], type: t[0], route: r.id, area: a[0], gov: 'الإسكندرية', days: [[6, 0, 1, 2, 3, 4, 5][dayIx]], freq: t[0] === 'كشك' ? 0.5 : 1, wk: kk % 2, lat: r2x(a[1] + (rnd() * -0.0065) + 0.0008), lng: r2x(a[2] + (rnd() - 0.5) * 0.0105), phone: '01' + pick(['0', '1', '2', '5']) + '0000' + pad(ri(1000, 9999), 4), owner: 'أ/ ' + pick(owners) + ' ' + pick(owners), limit, payDays: t[0] === 'جملة' ? 30 : t[0] === 'كشك' ? 7 : pick([7, 15, 21, 30]), list: t[1], ...(rnd() < 0.3 ? { slow: 1, opening: ri(30, 180) * 100, openingDate: dayStr(addDays(today, -ri(40, 150))) } : { opening: rnd() < 0.5 ? ri(5, 40) * 100 : 0, openingDate: dayStr(addDays(today, -ri(35, 60))) }) });
        }
      });
    });
    function r2x(x) { return Math.round(x * 1e6) / 1e6; }
    // نموذج البيع المسبق: أوردر تيكر + مندوب تسليم + مندوب تحصيل (محافظة البحيرة)
    DB.routes.push({ id: 'R7', name: 'خط دمنهور', areas: 'وسط البلد / المحطة / شبرا', rep: 'P7', color: '#34495e', gov: 'البحيرة', kind: 'presell', collector: 'P10' });
    DB.routes.push({ id: 'R8', name: 'خط كفر الدوار', areas: 'وسط المدينة / الحدائق / السوق', rep: 'P8', color: '#7d3c98', gov: 'البحيرة', kind: 'presell', collector: 'P10' });
    DB.warehouses.push({ id: 'V7', name: 'سيارة تسليم ط ل ع 2741', kind: 'VAN' });
    DB.vans.push({ id: 'V7', plate: 'ط ل ع 2741', model: 'إيسوزو NPR 2022', rep: 'P9', odometer: 88400, licenseExp: dayStr(addDays(today, 140)), capacity: '3 طن' });
    DB.reps.push({ id: 'P7', kind: 'presell', name: 'حسام علي', phone: '01000000071', van: null, route: 'R7', wh: 'W1', lat: null, lng: null, seen: 0 });
    DB.reps.push({ id: 'P8', kind: 'presell', name: 'ياسر محمود', phone: '01000000072', van: null, route: 'R8', wh: 'W1', lat: null, lng: null, seen: 0 });
    DB.reps.push({ id: 'P9', kind: 'delivery', name: 'سيد عبد الرحمن', phone: '01000000073', van: 'V7', route: null, wh: 'W1', lat: null, lng: null, seen: 0 });
    DB.reps.push({ id: 'P10', kind: 'collector', name: 'أشرف كمال', phone: '01000000074', van: null, route: null, wh: 'W1', lat: null, lng: null, seen: 0 });
    DB.reps.slice(6).forEach((r, i) => DB.users.push({ id: 'U' + (11 + i), name: r.name, role: 'rep', rep: r.id }));
    const WD = [6, 0, 1, 2, 3, 4, 5];
    [['R7', [['وسط البلد', 31.0345, 30.4690], ['المحطة', 31.0420, 30.4640], ['شبرا', 31.0290, 30.4590]]], ['R8', [['وسط المدينة', 31.1340, 30.1300], ['الحدائق', 31.1410, 30.1240], ['السوق', 31.1290, 30.1380]]]].forEach(([rid, areas]) => {
      let k = 0;
      areas.forEach(a => { for (let j = 0; j < 7; j++) {
        const t = pick(types.filter(x => x[0] !== 'مطعم')); cno++; k++;
        const fq = (t[0] === 'كشك' || t[0] === 'بقالة') ? 0.5 : 1;
        DB.customers.push({ id: 'K' + pad(cno, 3), code: 'K' + pad(cno, 3), name: (t[0] === 'جملة' ? 'جملة ' : t[0] + ' ') + pick(nm) + ' – ' + a[0], type: t[0], route: rid, area: a[0], gov: 'البحيرة', days: [WD[k % 7]], freq: fq, wk: k % 2, lat: r2x(a[1] + (rnd() - 0.5) * 0.011), lng: r2x(a[2] + (rnd() - 0.5) * 0.013), phone: '01' + pick(['0', '1', '2', '5']) + '0000' + pad(ri(1000, 9999), 4), owner: 'أ/ ' + pick(owners) + ' ' + pick(owners), limit: t[0] === 'جملة' ? ri(6, 10) * 10000 : ri(1, 4) * 10000, payDays: 15, list: t[1], opening: rnd() < 0.5 ? ri(10, 80) * 100 : 0, openingDate: dayStr(addDays(today, -ri(40, 120))) });
      } });
    });
    const weekNoS = s => Math.floor((Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5) - 2) / 7);
    const dueOn = (c, ds, dow) => { const d = c.days || daysOf(c.grp); if (!d.includes(dow)) return false; return c.freq !== 0.5 || weekNoS(ds) % 2 === (c.wk || 0); };
    const daysOf = g => [[6, 2, 5], [0, 3], [1, 4]][g];

    // أسعار خاصة وعروض
    DB.customers.filter(c => c.type === 'جملة').slice(0, 8).forEach(c => { const it = pick(DB.items); DB.special.push({ id: uid('sp'), customer: c.id, item: it.id, price: r2(it.cost * 1.04) }); });
    DB.promos.push({ id: 'PR1', name: 'اشترِ 10 كراتين مكرونة إسباجتي واحصل على كرتونة مجانًا', kind: 'bonus', item: 'I05', buy: 10, get: 1, unit: 'carton', from: dayStr(addDays(today, -20)), to: dayStr(addDays(today, 25)), active: 1 });
    DB.promos.push({ id: 'PR2', name: 'شاي ناعم: 12 قطعة + 1 مجانًا', kind: 'bonus', item: 'I20', buy: 12, get: 1, unit: 'piece', from: dayStr(addDays(today, -10)), to: dayStr(addDays(today, 40)), active: 1 });
    DB.promos.push({ id: 'PR3', name: 'خصم كمية 3% على زيت عباد الشمس من 5 كراتين', kind: 'qty', item: 'I01', min: 60, pct: 3, from: dayStr(addDays(today, -15)), to: dayStr(addDays(today, 30)), active: 1 });
    DB.promos.push({ id: 'PR4', name: 'خصم فاتورة 2% للفواتير من 10,000 ج.م', kind: 'inv', min: 10000, pct: 2, from: dayStr(addDays(today, -30)), to: dayStr(addDays(today, 60)), active: 1 });

    // المشتريات والتشغيلات (FEFO)
    const stock = {}; // loc|item|batch -> qty
    const addS = (loc, it, b, q) => { const k = loc + '|' + it + '|' + b; stock[k] = (stock[k] || 0) + q; if (Math.abs(stock[k]) < 1e-9) delete stock[k]; };
    const batchExp = {};
    const fefo = (loc, it, q) => {
      const arr = Object.keys(stock).filter(k => k.startsWith(loc + '|' + it + '|') && stock[k] > 0).map(k => [k.split('|')[2], stock[k]]).sort((a, b) => batchExp[a[0]] < batchExp[b[0]] ? -1 : 1);
      const out = []; let rem = q;
      for (const [b, have] of arr) { if (rem <= 0) break; const t = Math.min(have, rem); out.push([b, t]); rem -= t; }
      return rem > 0 ? null : out;
    };
    const start = addDays(today, -29);
    let pno = 0;
    const purchase = (date, comp, wh, lines, kind) => {
      pno++;
      let total = 0;
      const L = lines.map(l => { total += l.q * l.cost; return l; });
      DB.purchases.push({ id: uid('pu'), no: (kind === 'PR' ? 'مرش-' : 'مش-') + pad(pno, 4), kind: kind || 'P', date: dayStr(date), company: comp, wh, lines: L, total: r2(total), note: '' });
      return r2(total);
    };
    DB.companies.forEach((c, ci) => {
      const its = DB.items.filter(i => i.company === c.id);
      [-29, -15, -4].forEach((off, k) => {
        const d = addDays(today, off);
        const lines = its.map(it => {
          const shortShelf = it.shelf <= 30;
          const prodOff = shortShelf ? ri(2, 6) : ri(10, 60);
          let exp = dayStr(addDays(d, it.shelf - prodOff));
          // تشغيلة قريبة الانتهاء لإظهار التنبيهات
          if (k === 0 && ['I14', 'I17', 'I30', 'I31', 'I23'].includes(it.id)) exp = dayStr(addDays(today, ri(6, 24)));
          const bid = uid('b');
          DB.batches.push({ id: bid, item: it.id, no: 'L' + d.getFullYear() % 100 + pad(d.getMonth() + 1, 2) + pad(ri(1, 999), 3), exp, prod: dayStr(addDays(d, -prodOff)) });
          batchExp[bid] = exp;
          const cartons = it.shelf <= 30 ? ri(260, 320) : ri(230, 330);
          const q = cartons * it.cpc;
          addS('W1', it.id, bid, q);
          return { item: it.id, q, cost: it.cost, batch: bid };
        });
        const tot = purchase(d, c.id, 'W1', lines);
        DB.moves.push(...lines.map(l => ({ id: uid('m'), date: dayStr(d), ts: +d + 9 * 3600e3, type: 'purchase', item: l.item, batch: l.batch, qty: l.q, from: 'SUP', to: 'W1', ref: 'مش-' + pad(pno, 4) })));
        if (k < 2) { const amt = r2(tot * (k === 0 ? 1 : 0.6)); const pd = addDays(d, 7); DB.supPays.push({ id: uid('sp'), date: dayStr(pd), company: c.id, amount: amt, acct: 'BANK', note: 'سداد مشتريات' }); DB.treasury.push({ id: uid('t'), date: dayStr(pd), acct: 'BANK', dir: -1, amount: amt, cat: 'سداد موردين', ref: c.name, note: '' }); }
      });
    });
    // مرتجع شراء واحد
    { const it = DB.items.find(i => i.id === 'I16'); const al = fefo('W1', it.id, 48); const d = addDays(today, -6); const lines = al.map(([b, q]) => ({ item: it.id, q, cost: it.cost, batch: b })); purchase(d, 'C4', 'W1', lines, 'PR'); lines.forEach(l => { addS('W1', l.item, l.batch, -l.q); DB.moves.push({ id: uid('m'), date: dayStr(d), ts: +d + 11 * 3600e3, type: 'purchase_return', item: l.item, batch: l.batch, qty: l.q, from: 'W1', to: 'SUP', ref: 'مرش-' + pad(pno, 4) }); }); }
    // تحويل للمخزن الفرعي
    { const d = addDays(today, -25); DB.items.forEach(it => { const q = it.cpc * ri(15, 30); const al = fefo('W1', it.id, q); if (!al) return; al.forEach(([b, qq]) => { addS('W1', it.id, b, -qq); addS('W2', it.id, b, qq); DB.moves.push({ id: uid('m'), date: dayStr(d), ts: +d + 10 * 3600e3, type: 'transfer', item: it.id, batch: b, qty: qq, from: 'W1', to: 'W2', ref: 'تحويل-0001' }); }); }); }

    // الأرصدة الافتتاحية للخزينة
    DB.treasury.push({ id: uid('t'), date: dayStr(addDays(start, -1)), acct: 'MAIN', dir: 1, amount: 150000, cat: 'رصيد افتتاحي', ref: '', note: '' });
    DB.treasury.push({ id: uid('t'), date: dayStr(addDays(start, -1)), acct: 'BANK', dir: 1, amount: 6500000, cat: 'رصيد افتتاحي', ref: 'البنك الأهلي المصري', note: '' });

    // المبيعات والزيارات اليومية
    let ino = 0, payno = 0, ono = 0;
    const priceOf = (it, cust) => { const sp = DB.special.find(x => x.customer === cust.id && x.item === it.id); return sp ? sp.price : it['p' + cust.list]; };
    const nowMs2 = +NOW;
    const custBal = {};
    DB.customers.forEach(c => custBal[c.id] = c.opening);
    for (let dOff = -29; dOff <= 0; dOff++) {
      const d = addDays(today, dOff); const ds = dayStr(d); const dow = d.getDay();
      DB.reps.filter(r => r.kind === 'van').forEach((rep, rI) => {
        const custs = DB.customers.filter(c => c.route === rep.route && dueOn(c, ds, dow));
        if (!custs.length) return;
        // تحميل السيارة صباحًا: نحمل ما سيُباع اليوم + فائض
        const wh = rep.wh;
        let t = +d + (8 * 60 + 40 + ri(0, 20)) * 60e3;
        const dayLoad = {};
        const plan = [];
        custs.forEach(c => {
          t += ri(18, 40) * 60e3;
          if (dOff === 0 && t > nowMs2) return;
          const sold = rnd() < 0.78;
          if (!sold) { DB.visits.push({ id: uid('v'), date: ds, ts: t, rep: rep.id, customer: c.id, result: 'nosale', reason: pick(reasons), lat: c.lat, lng: c.lng }); return; }
          const nl = c.type === 'جملة' ? ri(4, 8) : c.type === 'كشك' ? ri(2, 4) : ri(3, 6);
          const its = []; while (its.length < nl) { const it = pick(DB.items); if (!its.includes(it)) its.push(it); }
          const lines = its.map(it => {
            let unit, q;
            if (c.type === 'جملة') { unit = 'carton'; q = ri(3, 12); }
            else if (c.type === 'كشك') { unit = it.dz ? 'dozen' : 'piece'; q = it.dz ? ri(1, 3) : ri(4, 12); }
            else if (rnd() < 0.5) { unit = 'carton'; q = ri(1, 4); } else { unit = it.dz ? 'dozen' : 'piece'; q = it.dz ? ri(1, 4) : ri(5, 15); }
            const f = unit === 'carton' ? it.cpc : unit === 'dozen' ? 12 : 1;
            let bonus = 0, disc = 0;
            if (it.id === 'I05' && unit === 'carton' && q >= 10) bonus = Math.floor(q / 10) * f;
            const pcs = q * f;
            const price = r2(priceOf(it, c) * f);
            if (it.id === 'I01' && pcs >= 60) disc = 3;
            const total = r2(price * q * (1 - disc / 100));
            return { item: it.id, unit, q, pcs, bonus, price, disc, total };
          });
          plan.push({ c, t, lines });
          lines.forEach(l => dayLoad[l.item] = (dayLoad[l.item] || 0) + l.pcs + l.bonus);
        });
        // تحميل اليوم
        const loadTs = +d + 8 * 3600e3 + rI * 4 * 60e3;
        const loadItems = Object.assign({}, dayLoad);
        if (dOff === 0) DB.items.forEach(it => { loadItems[it.id] = (loadItems[it.id] || 0) + it.cpc * (it.shelf <= 30 ? 2 : ri(2, 5)); });
        Object.keys(loadItems).forEach(itId => {
          let q = loadItems[itId];
          let al = fefo(wh, itId, q);
          if (!al) { // نفاد المخزن الفرعي: تحويل من الرئيسي
            const need = q + DB.items.find(i => i.id === itId).cpc * 20; const al2 = fefo('W1', itId, need); if (al2) al2.forEach(([b, qq]) => { addS('W1', itId, b, -qq); addS(wh, itId, b, qq); DB.moves.push({ id: uid('m'), date: ds, ts: loadTs - 3600e3, type: 'transfer', item: itId, batch: b, qty: qq, from: 'W1', to: wh, ref: 'تحويل آلي' }); });
            al = fefo(wh, itId, q);
          }
          if (!al) return;
          al.forEach(([b, qq]) => { addS(wh, itId, b, -qq); addS(rep.van, itId, b, qq); DB.moves.push({ id: uid('m'), date: ds, ts: loadTs, type: 'load', item: itId, batch: b, qty: qq, from: wh, to: rep.van, ref: 'إذن تحميل' }); });
        });
        // الفواتير
        plan.forEach(({ c, t, lines }) => {
          lines.forEach(l => { const al = fefo(rep.van, l.item, l.pcs + l.bonus) || []; l.alloc = al; al.forEach(([b, q]) => addS(rep.van, l.item, b, -q)); });
          const sub = r2(lines.reduce((a, l) => a + l.total, 0));
          const idisc = sub >= 10000 ? 2 : 0;
          const total = r2(sub * (1 - idisc / 100));
          let pay = rnd(); let paid;
          const overLimit = custBal[c.id] + total > c.limit;
          if (c.slow && !overLimit && pay < 0.75) { paid = 0; pay = 'credit'; } else if (pay < 0.58 || overLimit) { paid = total; pay = 'cash'; } else if (pay < 0.82) { paid = 0; pay = 'credit'; } else { paid = Math.round(total * (ri(3, 7) / 10)); pay = 'partial'; }
          ino++;
          const inv = { id: uid('in'), no: 'ف-' + pad(ino, 5), kind: 'S', date: ds, ts: t, rep: rep.id, customer: c.id, lines, sub, idisc, total, paid, pay, lat: c.lat, lng: c.lng, src: 'rep' };
          DB.invoices.push(inv);
          custBal[c.id] += total;
          if (paid > 0) { payno++; DB.payments.push({ id: uid('pa'), no: 'ت-' + pad(payno, 5), date: ds, ts: t + 60e3, customer: c.id, rep: rep.id, amount: paid, method: 'cash', inv: inv.id, note: 'سداد فاتورة ' + inv.no }); custBal[c.id] -= paid; }
          DB.visits.push({ id: uid('v'), date: ds, ts: t, rep: rep.id, customer: c.id, result: 'sale', inv: inv.id, lat: c.lat, lng: c.lng });
          // تحصيل مديونية سابقة أحيانًا
          if (pay === 'cash' && !c.slow && custBal[c.id] > 1500 && rnd() < 0.35) {
            const m = rnd() < 0.75 ? 'cash' : rnd() < 0.5 ? 'cheque' : 'transfer';
            const amt = Math.round(custBal[c.id] * (ri(3, 8) / 10) / 50) * 50;
            if (amt > 0) {
              payno++;
              const p = { id: uid('pa'), no: 'ت-' + pad(payno, 5), date: ds, ts: t + 120e3, customer: c.id, rep: rep.id, amount: amt, method: m, note: 'تحصيل مديونية' };
              if (m === 'cheque') { const due = addDays(d, ri(5, 45)); p.chq = { no: String(ri(1000000, 9999999)), bank: pick(['البنك الأهلي المصري', 'بنك مصر', 'بنك القاهرة', 'البنك التجاري الدولي']), due: dayStr(due), status: due < today ? 'collected' : 'pending' }; if (p.chq.status === 'collected') DB.treasury.push({ id: uid('t'), date: p.chq.due, acct: 'BANK', dir: 1, amount: amt, cat: 'تحصيل شيك', ref: 'شيك ' + p.chq.no, note: '' }); }
              if (m === 'transfer') DB.treasury.push({ id: uid('t'), date: ds, acct: 'BANK', dir: 1, amount: amt, cat: 'تحويل بنكي من عميل', ref: c.name, note: '' });
              DB.payments.push(p); custBal[c.id] -= amt;
            }
          }
        });
        // مرتجع أحيانًا
        if (plan.length && rnd() < 0.3 && (dOff < 0)) {
          const { c } = pick(plan); const it = pick(DB.items.filter(i => i.shelf <= 180));
          const q = ri(2, 8);
          const b = DB.batches.filter(x => x.item === it.id).sort((a, b) => a.exp < b.exp ? -1 : 1)[0];
          const price = r2(priceOf(it, c));
          ino++;
          const total = r2(price * q);
          DB.invoices.push({ id: uid('in'), no: 'م-' + pad(ino, 5), kind: 'R', date: ds, ts: t + 600e3, rep: rep.id, customer: c.id, lines: [{ item: it.id, unit: 'piece', q, pcs: q, bonus: 0, price, disc: 0, total, alloc: [[b.id, q]], reason: pick(['تالف من العميل', 'قرب انتهاء الصلاحية', 'خطأ في الطلب']) }], sub: total, idisc: 0, total, paid: 0, pay: 'credit', src: 'rep' });
          custBal[c.id] -= total;
          addS(rep.van, it.id, b.id, q);
        }
        // تالف في السيارة أحيانًا
        if (rnd() < 0.12) { const it = DB.items.find(i => i.id === 'I16'); const al = fefo(rep.van, it.id, 6); if (al) al.forEach(([b, q]) => { addS(rep.van, it.id, b, -q); DB.moves.push({ id: uid('m'), date: ds, ts: t + 900e3, type: 'damage', item: it.id, batch: b, qty: q, from: rep.van, to: 'DMG', ref: 'تالف أثناء النقل' }); }); }
        // المصروفات
        if (dOff % 2 === 0) DB.expenses.push({ id: uid('e'), date: ds, cat: 'بنزين', van: rep.van, rep: rep.id, amount: ri(350, 600), from: 'rep', note: 'تموين وقود' });
        DB.expenses.push({ id: uid('e'), date: ds, cat: 'مصروفات خط السير', van: rep.van, rep: rep.id, amount: ri(40, 120), from: 'rep', note: 'انتظار وتحميل' });
        if (rnd() < 0.05) { const a = ri(800, 3500); DB.expenses.push({ id: uid('e'), date: ds, cat: 'صيانة سيارات', van: rep.van, rep: rep.id, amount: a, from: 'main', note: pick(['تغيير زيت وفلاتر', 'إصلاح فرامل', 'كاوتش جديد', 'كهرباء السيارة']) }); DB.treasury.push({ id: uid('t'), date: ds, acct: 'MAIN', dir: -1, amount: a, cat: 'صيانة سيارات', ref: rep.van, note: '' }); }
        // التفريغ والتسوية للأيام السابقة
        if (dOff < 0) {
          const endTs = +d + 18 * 3600e3;
          Object.keys(stock).filter(k => k.startsWith(rep.van + '|') && stock[k] > 0).forEach(k => { const [, it, b] = k.split('|'); const q = stock[k]; addS(rep.van, it, b, -q); addS(wh, it, b, q); DB.moves.push({ id: uid('m'), date: ds, ts: endTs, type: 'unload', item: it, batch: b, qty: q, from: rep.van, to: wh, ref: 'تفريغ آخر اليوم' }); });
          const cash = DB.payments.filter(p => p.rep === rep.id && p.date === ds && p.method === 'cash').reduce((a, p) => a + p.amount, 0) - DB.expenses.filter(e => e.rep === rep.id && e.date === ds && e.from === 'rep').reduce((a, e) => a + e.amount, 0);
          const diff = rnd() < 0.1 ? -ri(1, 6) * 10 : 0;
          DB.settlements.push({ id: uid('st'), date: ds, rep: rep.id, cashExpected: r2(cash), cashReceived: r2(cash + diff), diff, stockOk: 1, notes: diff ? 'عجز نقدية يُخصم من العمولة' : '', by: 'U3', ts: endTs + 1800e3 });
          DB.treasury.push({ id: uid('t'), date: ds, acct: 'MAIN', dir: 1, amount: r2(cash + diff), cat: 'توريد نقدية مندوب', ref: rep.name, note: '' });
        }
      });
      // البيع المسبق: تسليم أوامر الأمس، ثم أوامر اليوم، ثم التحصيل
      {
        const V = 'V7';
        const due = DB.orders.filter(o => o.deliverDate === ds && o.status !== 'delivered');
        if (due.length) {
          const need = {}; due.forEach(o => o.lines.forEach(l => need[l.item] = (need[l.item] || 0) + l.pcs + l.bonus));
          const lts = +d + 8.5 * 3600e3;
          Object.keys(need).forEach(it => { const al = fefo('W1', it, need[it]); if (!al) return; al.forEach(([b, q]) => { addS('W1', it, b, -q); addS(V, it, b, q); DB.moves.push({ id: uid('m'), date: ds, ts: lts, type: 'load', item: it, batch: b, qty: q, from: 'W1', to: V, ref: 'تحميل أوامر التسليم' }); }); });
          let t = +d + 9.5 * 3600e3;
          due.forEach(o => {
            o.deliveryRep = 'P9'; o.status = 'assigned'; t += ri(15, 30) * 60e3; if (dOff === 0 && t > nowMs2) return;
            const c = DB.customers.find(x => x.id === o.customer);
            o.lines.forEach(l => { const al = fefo(V, l.item, l.pcs + l.bonus) || []; l.alloc = al; al.forEach(([b, q]) => addS(V, l.item, b, -q)); });
            const pay = rnd() < 0.45 ? 'cash' : 'credit'; const paid = pay === 'cash' ? o.total : 0;
            ino++; const inv = { id: uid('in'), no: 'ف-P9-' + pad(ino, 5), kind: 'S', date: ds, ts: t, rep: 'P9', taker: o.rep, order: o.id, customer: o.customer, lines: o.lines, sub: o.sub, idisc: o.idisc, total: o.total, paid, pay, lat: c.lat, lng: c.lng, src: 'delivery' };
            DB.invoices.push(inv); custBal[c.id] += o.total; o.status = 'delivered'; o.invoice = inv.id; o.deliveredAt = t;
            DB.visits.push({ id: uid('v'), date: ds, ts: t, rep: 'P9', customer: c.id, result: 'sale', inv: inv.id, lat: c.lat, lng: c.lng });
            if (paid) { payno++; DB.payments.push({ id: uid('pa'), no: 'ت-' + pad(payno, 5), date: ds, ts: t + 60e3, customer: c.id, rep: 'P9', amount: paid, method: 'cash', inv: inv.id, note: 'سداد عند التسليم ' + inv.no }); custBal[c.id] -= paid; }
          });
          if (dOff < 0) Object.keys(stock).filter(k => k.startsWith(V + '|') && stock[k] > 0).forEach(k => { const [, it, b] = k.split('|'); const q = stock[k]; addS(V, it, b, -q); addS('W1', it, b, q); DB.moves.push({ id: uid('m'), date: ds, ts: +d + 18 * 3600e3, type: 'unload', item: it, batch: b, qty: q, from: V, to: 'W1', ref: 'تفريغ آخر اليوم' }); });
        }
        DB.reps.filter(r => r.kind === 'presell').forEach(rep => {
          let t = +d + 9 * 3600e3;
          DB.customers.filter(c => c.route === rep.route && dueOn(c, ds, dow)).forEach(c => {
            t += ri(15, 30) * 60e3; if (dOff === 0 && t > nowMs2) return;
            if (rnd() < 0.2) { DB.visits.push({ id: uid('v'), date: ds, ts: t, rep: rep.id, customer: c.id, result: 'nosale', reason: pick(reasons), lat: c.lat, lng: c.lng }); return; }
            const its = []; const nl = ri(3, 6); while (its.length < nl) { const it = pick(DB.items); if (!its.includes(it)) its.push(it); }
            const lines = its.map(it => { const unit = (c.type === 'جملة' || rnd() < 0.5) ? 'carton' : (it.dz ? 'dozen' : 'piece'); const q = unit === 'carton' ? ri(1, c.type === 'جملة' ? 8 : 3) : ri(2, 10); const f = unit === 'carton' ? it.cpc : unit === 'dozen' ? 12 : 1; const pcs = q * f; let bonus = 0, disc = 0; if (it.id === 'I05' && unit === 'carton' && q >= 10) bonus = Math.floor(q / 10) * f; if (it.id === 'I01' && pcs >= 60) disc = 3; const price = r2(priceOf(it, c) * f); return { item: it.id, unit, q, pcs, bonus, price, disc, total: r2(price * q * (1 - disc / 100)) }; });
            const sub = r2(lines.reduce((a, l) => a + l.total, 0)); const idisc = sub >= 10000 ? 2 : 0; const total = r2(sub * (1 - idisc / 100));
            const ord = { id: uid('or'), no: 'أ-' + rep.id + '-' + pad(++ono, 5), date: ds, ts: t, rep: rep.id, customer: c.id, lines, sub, idisc, total, status: dOff === 0 ? (rnd() < 0.5 ? 'new' : 'approved') : 'approved', deliverDate: dayStr(addDays(d, 1)), deliveryRep: null, note: '' };
            DB.orders.push(ord); DB.visits.push({ id: uid('v'), date: ds, ts: t, rep: rep.id, customer: c.id, result: 'order', order: ord.id, lat: c.lat, lng: c.lng });
          });
        });
        { let t = +d + 11 * 3600e3;
          DB.customers.filter(c => (c.route === 'R7' || c.route === 'R8') && custBal[c.id] > 1000).sort(() => rnd() - 0.5).slice(0, ri(3, 6)).forEach(c => {
            t += ri(20, 40) * 60e3; if (dOff === 0 && t > nowMs2) return;
            const m = rnd() < 0.8 ? 'cash' : 'cheque'; const amt = Math.round(custBal[c.id] * ri(3, 7) / 10 / 50) * 50; if (amt <= 0) return;
            payno++; const p = { id: uid('pa'), no: 'ت-' + pad(payno, 5), date: ds, ts: t, customer: c.id, rep: 'P10', amount: amt, method: m, note: 'تحصيل مديونية' };
            if (m === 'cheque') { const dd = addDays(d, ri(7, 40)); p.chq = { no: String(ri(1000000, 9999999)), bank: pick(['البنك الأهلي المصري', 'بنك مصر', 'بنك القاهرة']), due: dayStr(dd), status: dd < today ? 'collected' : 'pending' }; if (p.chq.status === 'collected') DB.treasury.push({ id: uid('t'), date: p.chq.due, acct: 'BANK', dir: 1, amount: amt, cat: 'تحصيل شيك', ref: 'شيك ' + p.chq.no, note: '' }); }
            DB.payments.push(p); custBal[c.id] -= amt; DB.visits.push({ id: uid('v'), date: ds, ts: t, rep: 'P10', customer: c.id, result: 'collect', lat: c.lat, lng: c.lng });
          }); }
        if (dOff < 0) ['P9', 'P10'].forEach(rid => { const cash = DB.payments.filter(p => p.rep === rid && p.date === ds && p.method === 'cash').reduce((a, p) => a + p.amount, 0); if (!cash) return; DB.settlements.push({ id: uid('st'), date: ds, rep: rid, cashExpected: r2(cash), cashReceived: r2(cash), diff: 0, stockOk: 1, notes: '', by: 'U2', ts: +d + 18.5 * 3600e3 }); DB.treasury.push({ id: uid('t'), date: ds, acct: 'MAIN', dir: 1, amount: r2(cash), cat: 'توريد نقدية مندوب', ref: DB.reps.find(r => r.id === rid).name, note: '' }); });
      }
      // إيداع بنكي أسبوعي من الخزينة
      if ((dow === 4 || dow === 1) && dOff < 0) { const mb = DB.treasury.filter(x => x.acct === 'MAIN').reduce((q, x) => q + x.dir * x.amount, 0); const a = Math.max(0, Math.round((mb - 180000) / 1000) * 1000); if (a > 0) DB.treasury.push({ id: uid('t'), date: ds, acct: 'MAIN', dir: -1, amount: a, cat: 'إيداع بنكي', ref: '', note: '' }, { id: uid('t'), date: ds, acct: 'BANK', dir: 1, amount: a, cat: 'إيداع من الخزينة', ref: '', note: '' }); }
    }
    // المسار والموقع الحالي لكل مندوب اليوم
    DB.reps.forEach(rep => {
      const vs = DB.visits.filter(v => v.rep === rep.id && v.date === T).sort((a, b) => a.ts - b.ts);
      const w = DB.warehouses.find(x => x.id === rep.wh);
      const pts = [[w.lat, w.lng, +today + 8 * 3600e3]];
      vs.forEach(v => { const l = pts[pts.length - 1]; pts.push([r2x((l[0] + v.lat) / 2 + (rnd() - 0.5) * 0.002), r2x((l[1] + v.lng) / 2 + (rnd() - 0.5) * 0.002), v.ts - 5 * 60e3]); pts.push([v.lat, v.lng, v.ts]); });
      DB.track.push({ id: rep.id + '_' + T, rep: rep.id, date: T, pts });
      const last = pts[pts.length - 1]; rep.lat = last[0]; rep.lng = last[1]; rep.seen = Math.min(+NOW, last[2] + 4 * 60e3);
    });
    // المستهدفات الشهرية
    const mon = T.slice(0, 7);
    const dim = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate(), dom = today.getDate();
    const mtd = f => DB.invoices.filter(i => i.date.startsWith(mon) && f(i)).reduce((a, i) => a + (i.kind === 'S' ? i.total : -i.total), 0);
    const tgtOf = v => Math.max(50000, Math.round(v * dim / dom * (0.88 + rnd() * 0.4) / 10000) * 10000);
    DB.reps.filter(r => r.kind === 'van' || r.kind === 'presell').forEach(r => DB.targets.push({ id: uid('tg'), month: mon, kind: 'rep', rep: r.id, amount: tgtOf(mtd(i => (i.taker || i.rep) === r.id)) }));
    const lineSum = f => DB.invoices.filter(i => i.date.startsWith(mon)).reduce((a, i) => a + i.lines.filter(f).reduce((b, l) => b + (i.kind === 'S' ? 1 : -1) * l.total, 0), 0);
    DB.companies.forEach(c => DB.targets.push({ id: uid('tg'), month: mon, kind: 'company', company: c.id, amount: tgtOf(lineSum(l => DB.items.find(x => x.id === l.item).company === c.id)) }));
    ['I01', 'I09', 'I10', 'I14', 'I20', 'I05'].forEach(it => DB.targets.push({ id: uid('tg'), month: mon, kind: 'item', item: it, amount: tgtOf(lineSum(l => l.item === it)) }));
    return DB;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = buildSeed; else root.buildSeed = buildSeed;
})(this);
