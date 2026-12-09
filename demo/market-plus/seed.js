/* MARKET PLUS ERP SYSTEM – بيانات العرض التجريبية (زاد ماركت – الإسكندرية)
   البيانات تُولَّد بصورة حتمية من تاريخ التهيئة، فتظهر متطابقة على كل الأجهزة.
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
function buildSeed(baseTs) {
  const base = new Date(baseTs); base.setHours(0, 0, 0, 0);
  let s = Math.floor(base.getTime() / 864e5) * 7919 + 17;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[Math.floor(rnd() * a.length)];
  const r2 = x => Math.round(x * 100) / 100;
  const pad = (n, l) => String(n).padStart(l, '0');
  const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
  const dayStr = n => { const d = new Date(base); d.setDate(d.getDate() + n); return dstr(d); };
  const tsOf = (n, h, m) => { const d = new Date(base); d.setDate(d.getDate() + n); d.setHours(h, m, ri(0, 59), 0); return d.getTime(); };
  const ean = p => { let t = 0; for (let i = 0; i < 12; i++) t += +p[i] * (i % 2 ? 3 : 1); return p + ((10 - t % 10) % 10); };
  const DB = {};

  DB.settings = [{
    id: 'S', seedTs: base.getTime(),
    company: { name: 'زاد ماركت', en: 'ZAD MARKET', slogan: 'كل ما يحتاجه بيتك… أقرب إليك', address: 'الإدارة العامة: 45 شارع فوزي معاذ – سموحة – الإسكندرية', phone: '03-0000000', hotline: '00000', taxNo: '000-000-000', cr: 'سجل تجاري 00000 الإسكندرية' },
    loyalty: { earnPer: 10, pointValue: 0.1, minRedeem: 100 },
    scale: { prefix: '21', mode: 'weight' },
    packages: {
      basic: { name: 'Basic', list: 24999, launch: 19999, branches: 2, pos: 4 },
      pro: { name: 'Pro', list: 44999, launch: 34999, branches: 6, pos: 'غير محدود' },
      extraBranch: 4999, maintFirst10: 15, maintNormal: 20, offerEnd: '2026-12-31'
    }
  }];

  DB.branches = [
    { id: 'B1', name: 'فرع سموحة', addr: '45 شارع فوزي معاذ – سموحة', phone: '03-0000011', w: 1.3, regs: 3, lat: 31.2140, lng: 29.9480 },
    { id: 'B2', name: 'فرع ميامي', addr: '112 شارع خالد بن الوليد – ميامي', phone: '03-0000022', w: 1.1, regs: 3, lat: 31.2700, lng: 30.0040 },
    { id: 'B3', name: 'فرع سيدي بشر', addr: '18 شارع جمال عبد الناصر – سيدي بشر', phone: '03-0000033', w: 1.0, regs: 3, lat: 31.2590, lng: 29.9870 },
    { id: 'B4', name: 'فرع العجمي', addr: 'شارع البيطاش الرئيسي – العجمي', phone: '03-0000044', w: 0.8, regs: 2, lat: 31.1050, lng: 29.7800 }];
  DB.locations = [{ id: 'MW', name: 'المستودع الرئيسي – العامرية', kind: 'main', br: null }, { id: 'SW', name: 'المستودع الفرعي – السيوف', kind: 'sub', br: null }];
  DB.branches.forEach(b => {
    DB.locations.push({ id: b.id + 'S', name: 'مخزن العرض (الرفوف) – ' + b.name, kind: 'shelf', br: b.id });
    DB.locations.push({ id: b.id + 'B', name: 'المخزن الخلفي – ' + b.name, kind: 'back', br: b.id });
  });

  /* ===== المستخدمون ===== */
  const FN = ['أحمد', 'محمد', 'محمود', 'مصطفى', 'عمرو', 'كريم', 'إسلام', 'شريف', 'طارق', 'وليد', 'هاني', 'ياسر', 'سامح', 'حسن', 'خالد', 'أيمن', 'رامي', 'تامر', 'إبراهيم', 'علي'];
  const FF = ['منى', 'سارة', 'ياسمين', 'نهى', 'هبة', 'دينا', 'مروة', 'رحاب', 'إيمان', 'آية', 'شيماء', 'نورهان', 'رانيا', 'أسماء', 'سلمى', 'ندى'];
  const LN = ['عبد الحميد', 'السيد', 'الشافعي', 'فتحي', 'عبد العزيز', 'الجمال', 'منصور', 'سليمان', 'عبد الرحمن', 'حجازي', 'زكي', 'رمضان', 'البنا', 'عثمان', 'شعبان', 'النجار', 'صبري', 'الحسيني', 'فوزي', 'عطية', 'قاسم', 'بدوي'];
  let ni = 0; const nm = f => (f ? FF[(ni * 5) % FF.length] : FN[(ni * 7) % FN.length]) + ' ' + LN[(ni++ * 3) % LN.length];
  DB.users = [
    { id: 'U01', name: 'م/ حسام الشافعي', role: 'gm', br: null },
    { id: 'U02', name: 'أ/ منى عبد العزيز', role: 'accountant', br: null, title: 'رئيس الحسابات' }];
  let uc = 3;
  DB.branches.forEach(b => {
    const add = (role, f) => DB.users.push({ id: 'U' + pad(uc++, 2), name: nm(f), role, br: b.id });
    add('manager'); add('accountant', 1); add('treasurer'); add('store'); add('store'); add('supervisor');
    for (let i = 0; i < b.regs + 1; i++) add('cashier', i % 2);
  });

  /* ===== الأقسام والأصناف ===== */
  DB.depts = [
    { id: 'D01', name: 'البقالة الجافة' }, { id: 'D02', name: 'الألبان والأجبان' }, { id: 'D03', name: 'اللحوم والدواجن' }, { id: 'D04', name: 'الخضروات والفاكهة' },
    { id: 'D05', name: 'المشروبات والعصائر' }, { id: 'D06', name: 'المنظفات والورقيات' }, { id: 'D07', name: 'العناية الشخصية' }, { id: 'D08', name: 'المخبوزات' },
    { id: 'D09', name: 'المجمدات' }, { id: 'D10', name: 'الحلويات والتسالي' }];
  // [القسم، المجموعة، الاسم، الوحدة، عدد القطع بالكرتونة، التكلفة، سعر البيع، الشعبية، الصلاحية بالأيام، الضريبة، موزون]
  const RAW = [
    ['D01', 'أرز ومكرونة', 'أرز السنابل مصري 1 كجم', 'كيس', 10, 30, 36, 9, 365, 0], ['D01', 'أرز ومكرونة', 'أرز الياسمين بسمتي 1 كجم', 'كيس', 10, 78, 92, 3, 540, 0],
    ['D01', 'أرز ومكرونة', 'مكرونة الذهبية إسباجتي 400 جم', 'كيس', 20, 13, 16, 8, 540, 0], ['D01', 'أرز ومكرونة', 'مكرونة الذهبية قلم 1 كجم', 'كيس', 10, 30, 36, 6, 540, 0],
    ['D01', 'زيوت وسمن', 'زيت زهرة عباد الشمس 1.6 لتر', 'زجاجة', 6, 118, 135, 7, 365, 0], ['D01', 'زيوت وسمن', 'زيت نقاء ذرة 800 مل', 'زجاجة', 12, 62, 72, 5, 365, 0],
    ['D01', 'زيوت وسمن', 'سمن الواحة 700 جم', 'علبة', 12, 74, 85, 4, 365, 14], ['D01', 'سكر ودقيق', 'سكر البيت 1 كجم', 'كيس', 10, 32, 37, 9, 720, 0],
    ['D01', 'سكر ودقيق', 'دقيق السنابل فاخر 1 كجم', 'كيس', 10, 24, 29, 5, 270, 0], ['D01', 'بقوليات', 'عدس أصفر مجروش 500 جم', 'كيس', 20, 26, 31, 4, 365, 0],
    ['D01', 'بقوليات', 'فول مدمس الحقول 400 جم', 'علبة', 24, 13, 16, 7, 720, 14], ['D01', 'معلبات', 'تونة بحري قطع 160 جم', 'علبة', 48, 42, 52, 7, 900, 14],
    ['D01', 'معلبات', 'صلصة طماطيمو 360 جم', 'علبة', 24, 19, 24, 6, 540, 14], ['D01', 'شاي وقهوة', 'شاي الأصيل ناعم 250 جم', 'علبة', 24, 49, 58, 8, 720, 14],
    ['D01', 'شاي وقهوة', 'شاي الربيع 100 فتلة', 'علبة', 12, 96, 112, 6, 720, 14], ['D01', 'شاي وقهوة', 'كافيا كلاسيك 50 جم', 'برطمان', 12, 82, 98, 4, 540, 14],
    ['D01', 'شاي وقهوة', 'بن البُنّي تركي 200 جم', 'كيس', 12, 88, 105, 3, 180, 14], ['D01', 'توابل', 'ملح بحيرة 700 جم', 'كيس', 24, 7, 9, 3, 900, 0],
    ['D01', 'توابل', 'كمون مطحون 100 جم', 'كيس', 24, 18, 23, 1, 365, 14], ['D01', 'إفطار', 'كورن فليكس صباحو 375 جم', 'علبة', 12, 88, 104, 2, 300, 14],
    ['D01', 'إفطار', 'عسل النحلة أبيض 450 جم', 'برطمان', 12, 34, 42, 3, 540, 14], ['D01', 'إفطار', 'مربى التوت فراولة 450 جم', 'برطمان', 12, 31, 38, 3, 540, 14],
    ['D02', 'ألبان', 'لبن الوادي كامل الدسم 1 لتر', 'علبة', 12, 38, 44, 10, 9, 0], ['D02', 'ألبان', 'لبن المروج خالي الدسم 1 لتر', 'علبة', 12, 40, 47, 5, 9, 0],
    ['D02', 'ألبان', 'زبادي الوادي 105 جم', 'علبة', 24, 6, 7.5, 9, 18, 0], ['D02', 'ألبان', 'رايب نسمة 220 مل', 'علبة', 24, 9, 11, 5, 14, 0],
    ['D02', 'أجبان معبأة', 'جبنة الضيعة فيتا 500 جم', 'علبة', 12, 36, 43, 7, 90, 14], ['D02', 'أجبان معبأة', 'جبنة كريمي 8 مثلثات', 'علبة', 24, 44, 52, 5, 180, 14],
    ['D02', 'أجبان معبأة', 'جبنة فيوري شرائح 200 جم', 'كيس', 20, 68, 80, 3, 120, 14], ['D02', 'زبد وقشطة', 'زبدة نوردا 200 جم', 'قطعة', 20, 118, 138, 2, 120, 14],
    ['D02', 'زبد وقشطة', 'قشطة دهبية 155 جم', 'علبة', 24, 21, 26, 4, 60, 14], ['D02', 'بيض', 'بيض أبيض طبق 30 بيضة', 'طبق', 12, 165, 189, 6, 25, 0],
    ['D02', 'أجبان سائبة', 'جبنة رومي قديمة', 'كجم', 0, 330, 395, 5, 120, 0, 1], ['D02', 'أجبان سائبة', 'جبنة بيضاء اسطنبولي', 'كجم', 0, 115, 140, 5, 40, 0, 1],
    ['D02', 'أجبان سائبة', 'جبنة شيدر سائبة', 'كجم', 0, 290, 350, 2, 90, 0, 1], ['D02', 'أجبان سائبة', 'لانشون حلواني سائب', 'كجم', 0, 210, 260, 4, 45, 0, 1],
    ['D03', 'لحوم طازجة', 'لحم بقري كندوز', 'كجم', 0, 410, 470, 6, 4, 0, 1], ['D03', 'لحوم طازجة', 'لحم مفروم بلدي', 'كجم', 0, 400, 460, 6, 3, 0, 1],
    ['D03', 'لحوم طازجة', 'كبدة بقري', 'كجم', 0, 350, 410, 3, 3, 0, 1], ['D03', 'دواجن', 'فراخ بيضاء كاملة', 'كجم', 0, 98, 115, 9, 4, 0, 1],
    ['D03', 'دواجن', 'صدور فراخ فيليه', 'كجم', 0, 210, 245, 7, 4, 0, 1], ['D03', 'دواجن', 'أوراك فراخ', 'كجم', 0, 120, 140, 5, 4, 0, 1],
    ['D03', 'أسماك', 'بلطي طازج', 'كجم', 0, 78, 95, 4, 2, 0, 1], ['D03', 'أسماك', 'جمبري وسط', 'كجم', 0, 420, 490, 2, 2, 0, 1],
    ['D04', 'خضروات', 'طماطم', 'كجم', 0, 9, 13, 10, 6, 0, 1], ['D04', 'خضروات', 'بطاطس', 'كجم', 0, 11, 15, 9, 20, 0, 1], ['D04', 'خضروات', 'بصل أحمر', 'كجم', 0, 10, 14, 8, 30, 0, 1],
    ['D04', 'خضروات', 'خيار', 'كجم', 0, 12, 17, 7, 6, 0, 1], ['D04', 'خضروات', 'فلفل رومي', 'كجم', 0, 18, 25, 5, 7, 0, 1], ['D04', 'خضروات', 'كوسة', 'كجم', 0, 14, 20, 4, 6, 0, 1],
    ['D04', 'خضروات', 'جزر', 'كجم', 0, 10, 14, 4, 14, 0, 1], ['D04', 'خضروات', 'ثوم بلدي', 'كجم', 0, 60, 80, 3, 60, 0, 1], ['D04', 'خضروات', 'ليمون بلدي', 'كجم', 0, 28, 38, 5, 14, 0, 1],
    ['D04', 'فاكهة', 'موز بلدي', 'كجم', 0, 20, 28, 8, 5, 0, 1], ['D04', 'فاكهة', 'برتقال بلدي', 'كجم', 0, 16, 22, 7, 20, 0, 1], ['D04', 'فاكهة', 'تفاح أحمر مستورد', 'كجم', 0, 75, 95, 5, 30, 0, 1],
    ['D04', 'فاكهة', 'جوافة', 'كجم', 0, 22, 30, 4, 7, 0, 1], ['D04', 'فاكهة', 'عنب بناتي', 'كجم', 0, 40, 55, 3, 6, 0, 1], ['D04', 'فاكهة', 'مانجو عويس', 'كجم', 0, 70, 90, 2, 6, 0, 1],
    ['D05', 'مياه', 'مياه ينبوع 1.5 لتر', 'زجاجة', 6, 6.5, 8, 10, 365, 14], ['D05', 'مياه', 'مياه قطرة 600 مل', 'زجاجة', 24, 3.6, 5, 7, 365, 14],
    ['D05', 'مياه غازية', 'فوار 1 لتر', 'زجاجة', 12, 15, 19, 8, 180, 14], ['D05', 'مياه غازية', 'كولا ستار كانز 330 مل', 'علبة', 24, 10, 13, 8, 270, 14],
    ['D05', 'مياه غازية', 'ليمونة 1 لتر', 'زجاجة', 12, 15, 19, 5, 180, 14], ['D05', 'عصائر', 'عصير الوادي مانجو 1 لتر', 'علبة', 12, 31, 38, 6, 180, 14],
    ['D05', 'عصائر', 'عصير فرحة جوافة 235 مل', 'علبة', 24, 7, 9, 7, 180, 14], ['D05', 'عصائر', 'عصير بستان برتقال 1 لتر', 'علبة', 12, 42, 52, 3, 30, 14],
    ['D05', 'مشروبات طاقة', 'طاقة ماكس 250 مل', 'علبة', 24, 34, 42, 3, 365, 14], ['D05', 'مشروبات', 'شاي مثلج الربيع 320 مل', 'علبة', 24, 12, 16, 2, 270, 14],
    ['D06', 'منظفات غسيل', 'مسحوق نصاعة أوتوماتيك 2.5 كجم', 'كيس', 4, 205, 240, 5, 900, 14], ['D06', 'منظفات غسيل', 'لمعة جل 2 لتر', 'زجاجة', 6, 215, 255, 4, 900, 14],
    ['D06', 'منظفات غسيل', 'نعومة منعم أقمشة 1 لتر', 'زجاجة', 12, 82, 99, 3, 900, 14], ['D06', 'تنظيف منزلي', 'بريق سائل أطباق 650 مل', 'زجاجة', 12, 44, 54, 6, 900, 14],
    ['D06', 'تنظيف منزلي', 'بياض 1 لتر', 'زجاجة', 12, 24, 30, 5, 540, 14], ['D06', 'تنظيف منزلي', 'حماية مطهر 500 مل', 'زجاجة', 12, 85, 102, 3, 900, 14],
    ['D06', 'ورقيات', 'مناديل رقيقة 10 علب', 'عبوة', 4, 118, 140, 5, 1000, 14], ['D06', 'ورقيات', 'ورق تواليت نسيم 12 لفة', 'عبوة', 4, 96, 115, 5, 1000, 14],
    ['D06', 'ورقيات', 'أكياس قمامة كبيرة', 'رول', 24, 22, 28, 3, 1000, 14], ['D06', 'مبيدات', 'صياد مبيد حشرات 300 مل', 'عبوة', 12, 92, 110, 1, 900, 14],
    ['D07', 'العناية بالشعر', 'شامبو كلين هير 400 مل', 'زجاجة', 12, 128, 152, 4, 900, 14], ['D07', 'العناية بالشعر', 'شامبو حرير 350 مل', 'زجاجة', 12, 88, 105, 3, 900, 14],
    ['D07', 'العناية بالجسم', 'صابون وردة 6 قطع', 'عبوة', 12, 72, 86, 4, 1000, 14], ['D07', 'العناية بالفم', 'معجون ابتسامة 100 مل', 'أنبوبة', 24, 42, 52, 5, 720, 14],
    ['D07', 'العناية بالفم', 'فرشاة أسنان سمايل', 'قطعة', 24, 36, 45, 2, 1500, 14], ['D07', 'الحلاقة', 'شفرات حادّ بلو 3 (6 قطع)', 'عبوة', 12, 98, 118, 2, 1500, 14],
    ['D07', 'الأطفال', 'حفاضات بيبي كير مقاس 4 (44)', 'عبوة', 3, 385, 449, 4, 1000, 14], ['D07', 'مزيلات العرق', 'مزيل عرق انتعاش 150 مل', 'عبوة', 12, 92, 112, 2, 900, 14],
    ['D08', 'خبز', 'عيش فينو 5 قطع', 'كيس', 20, 8, 10, 9, 3, 0], ['D08', 'خبز', 'خبز توست أبيض', 'كيس', 12, 22, 27, 7, 5, 0], ['D08', 'خبز', 'عيش شامي كبير 5 أرغفة', 'كيس', 20, 12, 15, 6, 3, 0],
    ['D08', 'معجنات', 'كرواسون كرواسوني شوكولاتة', 'قطعة', 24, 8, 10, 6, 60, 14], ['D08', 'حلويات المخبز', 'بسبوسة بالمكسرات', 'كجم', 0, 120, 160, 2, 4, 0, 1], ['D08', 'حلويات المخبز', 'بسكويت النشادر', 'كجم', 0, 110, 150, 2, 20, 0, 1],
    ['D09', 'خضار مجمد', 'بسلة وجزر مجمدة 400 جم', 'كيس', 20, 26, 32, 4, 365, 0], ['D09', 'خضار مجمد', 'ملوخية مجمدة 400 جم', 'كيس', 20, 18, 23, 5, 365, 0],
    ['D09', 'لحوم مصنعة', 'برجر الفرسان 8 قطع', 'علبة', 12, 108, 128, 3, 270, 14], ['D09', 'لحوم مصنعة', 'سجق دجاجتي 400 جم', 'علبة', 12, 82, 98, 3, 270, 14],
    ['D09', 'دواجن مجمدة', 'ناجتس دجاجتي 400 جم', 'كيس', 12, 92, 110, 4, 270, 14], ['D09', 'آيس كريم', 'آيس كريم ينبوع 1 لتر', 'علبة', 6, 68, 82, 2, 270, 14],
    ['D10', 'شوكولاتة', 'كاكاو سادة 36 جم', 'قطعة', 24, 18, 22, 6, 270, 14], ['D10', 'شوكولاتة', 'ويفرو 4 أصابع', 'قطعة', 24, 19, 24, 5, 270, 14],
    ['D10', 'رقائق بطاطس', 'رقائق مقرمش عائلي جبنة 100 جم', 'كيس', 24, 13, 15, 8, 150, 14], ['D10', 'رقائق بطاطس', 'تورتي 80 جم', 'كيس', 24, 13, 15, 5, 150, 14],
    ['D10', 'بسكويت', 'بسكويت كوكيز 6 قطع', 'كيس', 24, 8, 10, 6, 270, 14], ['D10', 'بسكويت', 'كيك كيكة فانيليا', 'قطعة', 24, 6, 7.5, 6, 120, 14],
    ['D10', 'مكسرات', 'لب سوري محمص', 'كجم', 0, 140, 180, 3, 120, 14, 1], ['D10', 'مكسرات', 'فول سوداني محمص', 'كجم', 0, 85, 110, 3, 120, 14, 1],
    ['D10', 'حلويات', 'علبة حلاوة طحينية الشيخ 500 جم', 'علبة', 12, 62, 75, 3, 365, 14], ['D10', 'حلويات', 'شوكونا 350 جم', 'برطمان', 12, 145, 172, 2, 365, 14],
    ['D01', 'مستورد', 'زيت زيتون إسباني 500 مل', 'زجاجة', 12, 210, 255, 0, 540, 14], ['D07', 'العطور', 'مسك شعر فاخر 100 مل', 'عبوة', 12, 240, 295, 0, 1000, 14],
    ['D06', 'أدوات منزلية', 'إسفنج مطبخ 5 قطع', 'عبوة', 24, 14, 19, 0, 1500, 14], ['D10', 'مستورد', 'شوكولاتة ألبينا 100 جم', 'قطعة', 12, 160, 199, 0, 365, 14]];
  const BRANDS = /(الوادي|المروج|نسمة|الضيعة|كريمي|فيوري|نوردا|دهبية|ينبوع|قطرة|فوار|كولا ستار|ليمونة|فرحة|بستان|الربيع|الأصيل|كافيا|البُنّي|طماطيمو|الحقول|بحري|السنابل|الذهبية|زهرة|نقاء|الواحة|البيت|بحيرة|صباحو|النحلة|التوت|نصاعة|لمعة|نعومة|بريق|بياض|حماية|رقيقة|نسيم|صياد|كلين هير|حرير|وردة|ابتسامة|سمايل|حادّ|بيبي كير|انتعاش|كرواسوني|الفرسان|دجاجتي|كاكاو|ويفرو|مقرمش|تورتي|كوكيز|كيكة|الشيخ|شوكونا|ألبينا|طاقة ماكس|الياسمين)/;
  let plu = 101;
  DB.items = RAW.map((r, i) => {
    const id = 'I' + pad(i + 1, 3); const w = !!r[10];
    const it = { id, dept: r[0], grp: r[1], name: r[2], unit: r[3], cpc: r[4], cost: r[5], price: r[6], pop: r[7], shelf: r[8], vat: r[9], w: w ? 1 : 0, brand: (r[2].match(BRANDS) || [])[1] || (w ? 'سائب' : 'متنوع'), active: 1 };
    if (w) { it.plu = pad(plu++, 5); it.bc = []; it.min = 15; it.max = 60; }
    else {
      it.bc = [ean('622' + pad(1100 + i * 37, 5) + pad(i * 13 % 10000, 4))];
      if (i % 4 === 0) it.bc.push(ean('629' + pad(2200 + i * 53, 5) + pad(i * 29 % 10000, 4)));
      it.cbc = ean('622' + pad(9000 + i, 5) + '0000');
      it.min = Math.max(6, Math.round(it.pop * 4)); it.max = it.min * 4;
    }
    return it;
  });
  const IT = DB.items; const itemById = {}; IT.forEach(i => itemById[i.id] = i);

  DB.suppliers = [
    { id: 'SP1', name: 'شركة الوادي الأخضر للأغذية', phone: '03-0000001', terms: 30, depts: ['D02', 'D05'] },
    { id: 'SP2', name: 'النور للتجارة والتوزيع (بقالة جافة)', phone: '03-0000002', terms: 45, depts: ['D01'] },
    { id: 'SP3', name: 'مجازر الخير للحوم والدواجن', phone: '03-0000003', terms: 7, depts: ['D03'] },
    { id: 'SP4', name: 'سوق الجملة – مورد الخضار والفاكهة (الحاج سعيد)', phone: '03-0000004', terms: 0, depts: ['D04'] },
    { id: 'SP5', name: 'الشرق للمنظفات (موزع معتمد)', phone: '03-0000005', terms: 60, depts: ['D06', 'D07'] },
    { id: 'SP6', name: 'المخابز الحديثة للأغذية', phone: '03-0000006', terms: 30, depts: ['D08', 'D10'] },
    { id: 'SP7', name: 'الشركة العربية للمجمدات', phone: '03-0000007', terms: 30, depts: ['D09'] },
    { id: 'SP8', name: 'الدلتا للمشروبات والمياه', phone: '03-0000008', terms: 30, depts: ['D05'] }];
  const supOf = it => (DB.suppliers.find(s => s.depts.includes(it.dept)) || DB.suppliers[1]).id;
  IT.forEach(it => it.sup = it.id === 'I063' || it.id === 'I064' || it.id === 'I065' ? 'SP8' : supOf(it));

  /* أسعار خاصة بالفروع */
  DB.bprices = [];
  ['I013', 'I030', 'I064', 'I071', 'I085'].forEach((id, k) => DB.bprices.push({ id: 'BP' + k, br: 'B4', item: id, price: r2(itemById[id].price * 0.97) }));
  ['I016', 'I029', 'I104'].forEach((id, k) => DB.bprices.push({ id: 'BQ' + k, br: 'B1', item: id, price: r2(itemById[id].price * 1.04) }));
  DB.pricelog = [
    { id: 'PL1', ts: tsOf(-12, 9, 10), user: 'U01', reason: 'تحريك أسعار الزيوت من المورد', scope: 'كل الفروع', changes: [['I005', 129, 135], ['I006', 69, 72], ['I007', 82, 85]] },
    { id: 'PL2', ts: tsOf(-6, 8, 40), user: 'U01', reason: 'تخفيض أسعار الخضار الموسمية', scope: 'كل الفروع', changes: [['I045', 15, 13], ['I046', 16, 15]] }];

  /* ===== العروض والكوبونات ===== */
  DB.promos = [
    { id: 'PR1', name: 'خصم 10% على الألبان', kind: 'pct', target: 'dept', ref: 'D02', val: 10, from: dayStr(-10), to: dayStr(10), active: 1, br: '' },
    { id: 'PR2', name: 'اشتري 2 تونة وخد الثالثة مجانًا', kind: 'bxgy', target: 'item', ref: 'I012', buy: 2, get: 1, from: dayStr(-20), to: dayStr(15), active: 1, br: '' },
    { id: 'PR3', name: 'خصم 5 جنيه على شاي الأصيل', kind: 'amt', target: 'item', ref: 'I014', val: 5, from: dayStr(-5), to: dayStr(20), active: 1, br: '' },
    { id: 'PR4', name: 'الساعة السعيدة: 15% على الخضار والفاكهة من 9 إلى 11 مساءً', kind: 'happy', target: 'dept', ref: 'D04', val: 15, h1: 21, h2: 23, from: dayStr(-30), to: dayStr(30), active: 1, br: '' },
    { id: 'PR5', name: 'اشتري 1 فوار لتر وخد 1 مجانًا – فرع العجمي', kind: 'bxgy', target: 'item', ref: 'I063', buy: 1, get: 1, from: dayStr(-3), to: dayStr(4), active: 1, br: 'B4' },
    { id: 'PR6', name: 'خصم 8% على المنظفات', kind: 'pct', target: 'dept', ref: 'D06', val: 8, from: dayStr(-40), to: dayStr(-15), active: 0, br: '' }];
  DB.coupons = [
    { id: 'CP1', code: 'ZAD50', name: 'خصم 50 جنيه على مشتريات 500 جنيه', kind: 'amt', val: 50, min: 500, to: dayStr(25), uses: 0, max: 500, active: 1 },
    { id: 'CP2', code: 'WELCOME10', name: 'خصم 10% لعملاء التطبيق الجدد (حتى 100 جنيه)', kind: 'pct', val: 10, cap: 100, min: 200, to: dayStr(40), uses: 0, max: 1000, active: 1 },
    { id: 'CP3', code: 'FRIDAY', name: 'كوبون الجمعة البيضاء 15%', kind: 'pct', val: 15, cap: 150, min: 300, to: dayStr(3), uses: 0, max: 300, active: 1 }];

  /* ===== العملاء ===== */
  DB.customers = [];
  for (let i = 1; i <= 140; i++) {
    const f = rnd() < 0.55; ni = i * 3;
    DB.customers.push({ id: 'C' + pad(i, 4), name: (f ? FF[i % FF.length] : FN[i % FN.length]) + ' ' + LN[(i * 7) % LN.length], phone: '01' + pick(['0', '1', '2', '5']) + '0000' + pad(ri(1000, 9999), 4), kind: 'loyal', br: DB.branches[i % 4].id, points: 0, tier: '', since: dayStr(-ri(40, 700)) });
  }
  const CRD = [['مطعم بيت الكرم', 30000], ['كافيه ريفيرا سموحة', 15000], ['شركة النيل للمقاولات – مطعم العمال', 50000], ['فندق النورس – المطبخ', 60000], ['مطعم أسماك البحر', 25000], ['حضانة براعم المستقبل', 10000]];
  CRD.forEach((c, k) => DB.customers.push({ id: 'K' + pad(k + 1, 3), name: c[0], phone: '03-000' + ri(1000, 9999), kind: 'credit', limit: c[1], br: DB.branches[k % 4].id, terms: 30, points: 0, opening: k === 2 ? 12500 : 0, openingDate: dayStr(-31) }));

  /* ===== الحسابات ===== */
  DB.accounts = [{ id: 'BNK1', name: 'البنك الأهلي المصري – الحساب الجاري', kind: 'bank' }, { id: 'BNK2', name: 'بنك مصر – حساب التحصيلات الإلكترونية (فيزا/إنستاباي)', kind: 'bank' }, { id: 'WAL1', name: 'محفظة فودافون كاش للشركة', kind: 'wallet' }, { id: 'HQ', name: 'الخزينة الرئيسية – الإدارة العامة', kind: 'box' }];
  DB.branches.forEach(b => DB.accounts.push({ id: 'BX' + b.id, name: 'خزينة ' + b.name, kind: 'box', br: b.id }));
  DB.registers = []; DB.branches.forEach(b => { for (let k = 1; k <= b.regs; k++) DB.registers.push({ id: b.id + '-P' + k, name: 'كاشير ' + k + ' – ' + b.name, br: b.id }); });

  /* ===== حركة البيع لمدة 30 يومًا ===== */
  const popW = IT.map(i => i.pop); const popT = popW.reduce((a, b) => a + b, 0);
  const pickItem = () => { let x = rnd() * popT; for (let k = 0; k < IT.length; k++) { x -= popW[k]; if (x <= 0) return IT[k]; } return IT[0]; };
  const HOURS = [[8, 2], [9, 3], [10, 5], [11, 6], [12, 8], [13, 9], [14, 7], [15, 5], [16, 5], [17, 6], [18, 8], [19, 10], [20, 11], [21, 10], [22, 7], [23, 3]];
  const hT = HOURS.reduce((a, h) => a + h[1], 0);
  const pickHour = () => { let x = rnd() * hT; for (const h of HOURS) { x -= h[1]; if (x <= 0) return h[0]; } return 20; };
  const priceIn = (it, br) => { const b = DB.bprices.find(p => p.br === br && p.item === it.id); return b ? b.price : it.price; };
  DB.sales = []; DB.shifts = []; DB.moves = []; DB.treasury = []; DB.held = []; DB.approvals = [];
  const sold = {}; const now = new Date(baseTs);
  const cashiersOf = br => DB.users.filter(u => u.br === br && u.role === 'cashier');
  const regsOf = br => DB.registers.filter(r => r.br === br);
  const treasurerOf = br => DB.users.find(u => u.br === br && u.role === 'treasurer');
  const supOfBr = br => DB.users.find(u => u.br === br && u.role === 'supervisor');
  let rno = {};
  for (let d = -30; d <= 0; d++) {
    const date = dayStr(d); const dow = new Date(date + 'T00:00:00').getDay();
    const dayF = (dow === 4 || dow === 5 ? 1.3 : dow === 6 ? 1.1 : 1) * (0.88 + rnd() * 0.24);
    DB.branches.forEach(b => {
      const cs = cashiersOf(b.id), regs = regsOf(b.id);
      const shifts = {};
      // ورديتان: صباحية 8–16 ومسائية 16–24 لكل نقطة بيع
      regs.forEach((rg, k) => {
        [['M', 8, 16], ['E', 16, 24]].forEach(([sh, h1, h2], j) => {
          const cas = cs[(k + j * 2 + (d & 1)) % cs.length];
          const openTs = tsOf(d, h1, ri(0, 5));
          if (d === 0 && openTs > baseTs) return;
          shifts[rg.id + sh] = { id: 'SH' + b.id + rg.id.slice(-2) + date.replace(/-/g, '') + sh, no: '', br: b.id, reg: rg.id, cashier: cas.id, date, openTs, opening: 500, closeTs: null, status: 'open', h1, h2, cash: 0 };
        });
      });
      const n = Math.round(110 * b.w * dayF);
      const list = [];
      for (let k = 0; k < n; k++) { const h = pickHour(); const ts = tsOf(d, h, ri(0, 59)); if (ts > baseTs) continue; list.push(ts); }
      list.sort((a, b2) => a - b2);
      list.forEach(ts => {
        const h = new Date(ts).getHours(); const rg = regs[Math.floor(rnd() * regs.length)]; const sh = shifts[rg.id + (h < 16 ? 'M' : 'E')]; if (!sh) return;
        const nl = ri(1, 3) + ri(0, 3) + (rnd() < 0.25 ? ri(2, 5) : 0); const lines = []; const seen = {};
        for (let q = 0; q < nl; q++) {
          const it = pickItem(); if (seen[it.id]) continue; seen[it.id] = 1;
          const qty = it.w ? r2((it.price > 200 ? 0.25 + rnd() * 1.1 : 0.5 + rnd() * 2.5)) : (rnd() < 0.7 ? 1 : ri(2, 4));
          const pr = priceIn(it, b.id); let disc = 0;
          if (it.dept === 'D02' && d >= -10) disc = r2(pr * qty * 0.10);
          if (it.id === 'I014' && d >= -5) disc = r2(5 * qty);
          if (it.dept === 'D04' && h >= 21) disc = r2(pr * qty * 0.15);
          lines.push([it.id, qty, pr, disc]);
          const key = b.id + '|' + it.id; sold[key] = (sold[key] || 0) + qty;
        }
        if (!lines.length) return;
        const sub = r2(lines.reduce((a, l) => a + l[1] * l[2], 0)); const ld = r2(lines.reduce((a, l) => a + l[3], 0));
        const total = r2(sub - ld);
        let cust = null; if (rnd() < 0.38) cust = DB.customers[Math.floor(Math.pow(rnd(), 1.6) * 140)].id;
        const x = rnd(); const pays = {};
        if (x < 0.60) pays.cash = total; else if (x < 0.80) pays.visa = total; else if (x < 0.88) pays.insta = total; else if (x < 0.94) pays.voda = total;
        else { const c = r2(Math.round(total * 0.4)); pays.cash = c; pays.visa = r2(total - c); }
        let kind = 'S';
        if (rnd() < 0.006 && d > -29) { const cc = DB.customers.filter(c => c.kind === 'credit'); const c = cc[ri(0, cc.length - 1)]; cust = c.id; delete pays.cash; delete pays.visa; delete pays.insta; delete pays.voda; pays.credit = total; }
        rno[b.id] = (rno[b.id] || 0) + 1;
        const sale = { id: 'S' + b.id + rno[b.id], no: b.id + '-' + pad(rno[b.id], 6), kind, br: b.id, reg: rg.id, cashier: sh.cashier, shift: sh.id, ts, date, lines, sub, ldisc: ld, idisc: 0, total, pays, cust, earn: cust && cust[0] === 'C' ? Math.floor(total / 10) : 0, redeem: 0, src: 'pos' };
        if (cust && cust[0] === 'C') itemById; // للتوضيح فقط
        DB.sales.push(sale); sh.cash = r2(sh.cash + (pays.cash || 0));
        // مرتجعات قليلة
        if (rnd() < 0.012 && lines.length) {
          const l = lines[0]; const q = IT.find(i => i.id === l[0]).w ? l[1] : 1; const amt = r2(q * l[2] - (l[3] / l[1]) * q);
          rno[b.id]++;
          DB.sales.push({ id: 'S' + b.id + rno[b.id], no: b.id + '-' + pad(rno[b.id], 6), kind: 'R', ref: sale.id, br: b.id, reg: rg.id, cashier: sh.cashier, shift: sh.id, ts: ts + ri(10, 60) * 60000, date, lines: [[l[0], q, l[2], r2((l[3] / l[1]) * q)]], sub: r2(q * l[2]), ldisc: r2((l[3] / l[1]) * q), idisc: 0, total: amt, pays: { cash: amt }, cust, earn: 0, redeem: 0, approvedBy: supOfBr(b.id).id, reason: pick(['الصنف به عيب', 'تغيير رأي العميل', 'خطأ في الكمية']) });
          sold[b.id + '|' + l[0]] -= q; sh.cash = r2(sh.cash - amt);
        }
      });
      // إغلاق الورديات
      Object.values(shifts).forEach(sh => {
        const closeTs = tsOf(d, sh.h2 === 24 ? 23 : sh.h2, sh.h2 === 24 ? 58 : 2);
        if (d === 0 && closeTs > baseTs) return; // الوردية الحالية تظل مفتوحة
        const expected = r2(sh.opening + sh.cash);
        const r = rnd(); const diff = r < 0.78 ? 0 : r < 0.9 ? -ri(5, 60) : r < 0.97 ? ri(5, 30) : -ri(80, 200);
        Object.assign(sh, { closeTs, status: 'closed', expected, counted: r2(expected + diff), diff, handed: r2(expected + diff - sh.opening), handTo: treasurerOf(sh.br).id, handTs: closeTs + 600000 });
        DB.treasury.push({ id: 'TH' + sh.id, date: sh.date, ts: closeTs + 600000, acct: 'BX' + sh.br, dir: 1, amount: sh.handed, cat: 'تسليم نقدية وردية', ref: sh.id, note: 'استلام من الكاشير ' + (DB.users.find(u => u.id === sh.cashier) || {}).name });
      });
      Object.values(shifts).forEach(sh => { delete sh.h1; delete sh.h2; delete sh.cash; DB.shifts.push(sh); });
    });
  }
  DB.shifts.forEach((s, k) => s.no = 'و-' + pad(k + 1, 5));

  /* تحصيلات بالكروت والمحافظ تُورد للبنك يوميًا، والنقدية من خزائن الفروع للبنك */
  const dailyBy = {};
  DB.sales.forEach(x => { const k = x.date + '|' + x.br; const o = dailyBy[k] || (dailyBy[k] = { visa: 0, insta: 0, voda: 0 }); const sg = x.kind === 'S' ? 1 : -1; o.visa += sg * (x.pays.visa || 0); o.insta += sg * (x.pays.insta || 0); o.voda += sg * (x.pays.voda || 0); });
  Object.entries(dailyBy).forEach(([k, o], j) => {
    const [date, br] = k.split('|'); const bn = DB.branches.find(b => b.id === br).name;
    if (o.visa > 0) DB.treasury.push({ id: 'TV' + j, date, ts: new Date(date + 'T23:59:00').getTime(), acct: 'BNK2', dir: 1, amount: r2(o.visa * 0.985), cat: 'تحصيلات فيزا (بعد عمولة 1.5%)', ref: br, note: bn });
    if (o.insta > 0) DB.treasury.push({ id: 'TI' + j, date, ts: new Date(date + 'T23:59:00').getTime(), acct: 'BNK2', dir: 1, amount: r2(o.insta), cat: 'تحصيلات إنستاباي', ref: br, note: bn });
    if (o.voda > 0) DB.treasury.push({ id: 'TW' + j, date, ts: new Date(date + 'T23:59:00').getTime(), acct: 'WAL1', dir: 1, amount: r2(o.voda), cat: 'تحصيلات فودافون كاش', ref: br, note: bn });
  });
  for (let d = -30; d < 0; d++) DB.branches.forEach((b, j) => {
    const inBox = DB.treasury.filter(t => t.acct === 'BX' + b.id && t.date === dayStr(d)).reduce((a, t) => a + t.amount, 0);
    if (inBox > 0) { const dep = Math.floor(inBox * 0.9 / 100) * 100; DB.treasury.push({ id: 'TD' + d + b.id, date: dayStr(d + 1), ts: tsOf(d + 1, 11, 0), acct: 'BX' + b.id, dir: -1, amount: dep, cat: 'إيداع بنكي', ref: 'BNK1', note: 'إيداع نقدية الفرع' }, { id: 'TE' + d + b.id, date: dayStr(d + 1), ts: tsOf(d + 1, 11, 5), acct: 'BNK1', dir: 1, amount: dep, cat: 'إيداع من خزينة ' + b.name, ref: 'BX' + b.id, note: '' }); }
  });

  /* ===== المصروفات ===== */
  DB.expenses = []; let ex = 1;
  DB.branches.forEach(b => {
    const add = (d, cat, amt, note) => { const e = { id: 'E' + ex++, no: 'مص-' + pad(ex, 4), date: dayStr(d), br: b.id, cat, amount: r2(amt), acct: 'BX' + b.id, note, user: treasurerOf(b.id).id }; DB.expenses.push(e); DB.treasury.push({ id: 'TX' + e.id, date: e.date, ts: tsOf(d, 14, 0), acct: e.acct, dir: -1, amount: e.amount, cat: 'مصروف: ' + cat, ref: e.id, note }); };
    add(-28, 'إيجار', 45000 * b.w, 'إيجار الفرع الشهري'); add(-25, 'كهرباء', 16500 * b.w, 'فاتورة كهرباء الثلاجات والتكييف'); add(-24, 'مياه', 1200 * b.w, '');
    add(-3, 'رواتب', 98000 * b.w, 'رواتب العاملين بالفرع'); add(-20, 'صيانة', ri(1500, 6000), 'صيانة ثلاجات العرض'); add(-15, 'أكياس وتغليف', ri(2500, 4500), 'أكياس بلاستيك بشعار السلسلة');
    for (let d = -30; d <= 0; d += 3) add(d, 'نثريات', ri(150, 700), pick(['بوفيه', 'أدوات نظافة', 'نقل', 'مستلزمات مكتبية']));
    add(-10, 'ورق إيصالات حرارية', ri(800, 1500), 'رولات 80 مم');
  });

  /* ===== المخزون: أرصدة افتتاحية بالتشغيلات، ومشتريات واستلامات وتحويلات ===== */
  DB.batches = []; let bn = 1;
  const mkBatch = (it, expDays, recvDay) => { const b = { id: 'BT' + pad(bn++, 5), item: it.id, no: 'L' + (240000 + bn * 7), exp: dayStr(expDays), recv: dayStr(recvDay) }; DB.batches.push(b); return b; };
  let mv = 1; const move = (date, from, to, item, batch, qty, doc, kind) => DB.moves.push({ id: 'M' + mv++, date, from, to, item, batch, qty: r2(qty), doc, kind });
  const near = new Set(['I023', 'I025', 'I026', 'I027', 'I031', 'I087', 'I088', 'I091', 'I096', 'I033', 'I012']);
  const low = new Set(['I005', 'I014', 'I032', 'I062', 'I083', 'I063']);
  IT.forEach(it => {
    DB.branches.forEach(b => {
      const s = sold[b.id + '|' + it.id] || 0;
      const target = low.has(it.id) && b.id !== 'B3' ? it.min * 0.4 : it.w ? ri(8, 40) : ri(Math.round(it.min * 0.9), it.max);
      const backQ = it.w ? 0 : (low.has(it.id) ? 0 : ri(1, 4) * (it.cpc || 6));
      const bOld = mkBatch(it, near.has(it.id) && b.id !== 'B4' ? ri(1, 6) : Math.min(it.shelf, 9000) > 40 ? Math.round(it.shelf * 0.6) : it.shelf, -31);
      move(dayStr(-31), null, b.id + 'S', it.id, bOld.id, r2(s * 0.55 + target * 0.5), 'رصيد افتتاحي', 'open');
      const bNew = mkBatch(it, Math.max(it.shelf, 3) + ri(0, 10), -8);
      move(dayStr(-31), null, b.id + 'S', it.id, bNew.id, r2(s * 0.45 + target * 0.5 + (it.w ? 0 : 0)), 'رصيد افتتاحي', 'open');
      if (backQ) move(dayStr(-31), null, b.id + 'B', it.id, bNew.id, backQ, 'رصيد افتتاحي', 'open');
    });
    if (!it.w) { const b = mkBatch(it, Math.max(it.shelf, 20) + ri(10, 60), -5); move(dayStr(-31), null, 'MW', it.id, b.id, (it.cpc || 6) * ri(8, 30), 'رصيد افتتاحي', 'open'); if (it.pop >= 3 && it.dept !== 'D02' && it.dept !== 'D08') move(dayStr(-31), null, 'SW', it.id, b.id, (it.cpc || 6) * ri(3, 10), 'رصيد افتتاحي', 'open'); }
  });
  // أصناف راكدة: رصيد بدون مبيعات
  ['I111', 'I112', 'I113', 'I114'].forEach(id => { const it = itemById[id]; if (!it) return; DB.branches.forEach(b => { const bt = mkBatch(it, 300, -60); move(dayStr(-31), null, b.id + 'S', id, bt.id, ri(14, 30), 'رصيد افتتاحي', 'open'); }); });

  /* المشتريات */
  DB.pos = []; DB.grns = []; DB.preturns = []; DB.supPays = [];
  let pn = 1;
  for (let k = 0; k < 26; k++) {
    const d = -28 + k; const sp = DB.suppliers[k % DB.suppliers.length]; const its = IT.filter(i => i.sup === sp.id && !i.w);
    if (!its.length) continue; const lines = [];
    for (let q = 0; q < Math.min(its.length, ri(3, 6)); q++) { const it = its[(k + q * 3) % its.length]; if (lines.find(l => l.item === it.id)) continue; lines.push({ item: it.id, qty: (it.cpc || 6) * ri(5, 20), cost: it.cost }); }
    const total = r2(lines.reduce((a, l) => a + l.qty * l.cost, 0));
    const to = k % 3 === 0 ? 'B' + (1 + k % 4) + 'B' : k % 5 === 2 ? 'SW' : 'MW';
    const po = { id: 'PO' + pn, no: 'أش-' + pad(pn, 5), date: dayStr(d), sup: sp.id, to, lines, total, status: k > 22 ? 'open' : 'received', user: 'U02', auto: k % 5 === 0 };
    DB.pos.push(po);
    if (po.status === 'received') {
      const gl = lines.map((l, j) => { const it = itemById[l.item]; const bt = mkBatch(it, Math.max(it.shelf, 20) + ri(20, 90), d + 1); const rq = j === 0 && k % 4 === 1 ? l.qty - (it.cpc || 6) : l.qty; move(dayStr(d + 1), null, to, l.item, bt.id, rq, 'استلام ' + po.no, 'grn'); return { item: l.item, ordered: l.qty, qty: rq, cost: l.cost, batch: bt.id }; });
      const gt = r2(gl.reduce((a, l) => a + l.qty * l.cost, 0));
      DB.grns.push({ id: 'GR' + pn, no: 'است-' + pad(pn, 5), po: po.id, date: dayStr(d + 1), sup: sp.id, to, lines: gl, total: gt, supInv: 'INV-' + ri(10000, 99999), user: DB.users.find(u => u.role === 'store').id, match: gl.every(l => l.qty === l.ordered) ? 'مطابق' : 'فرق في الكمية' });
      if (sp.terms <= 30 && k % 2 === 0) { const amt = r2(gt * (sp.terms === 0 ? 1 : 0.6)); DB.supPays.push({ id: 'SPY' + pn, no: 'سد-' + pad(pn, 4), date: dayStr(d + 3), sup: sp.id, amount: amt, acct: 'BNK1', note: 'سداد دفعة من فاتورة ' + po.no }); DB.treasury.push({ id: 'TSP' + pn, date: dayStr(d + 3), ts: tsOf(d + 3, 12, 0), acct: 'BNK1', dir: -1, amount: amt, cat: 'سداد مورد', ref: sp.id, note: sp.name }); }
    }
    pn++;
  }
  DB.suppliers.forEach((s, k) => s.opening = [85000, 142000, 18000, 0, 96000, 41000, 37000, 29000][k]);
  DB.preturns.push({ id: 'PRT1', no: 'مرش-00001', date: dayStr(-9), sup: 'SP1', from: 'B2B', lines: [{ item: 'I024', qty: 24, cost: 40, batch: null }], total: 960, reason: 'تلف بالعبوات عند الاستلام' });

  /* التحويلات */
  DB.transfers = []; let tn = 1;
  const tr = (d, from, to, its, status) => {
    const lines = its.map(id => { const it = itemById[id]; return { item: id, qty: (it.cpc || 6) * ri(1, 3) }; });
    const t = { id: 'TR' + tn, no: 'تح-' + pad(tn, 5), date: dayStr(d), from, to, lines, status, reqBy: DB.users.find(u => u.br === to.slice(0, 2) && u.role === 'store') ? DB.users.find(u => u.br === to.slice(0, 2) && u.role === 'store').id : 'U01', note: '' };
    if (status !== 'requested') { t.issuedBy = 'U01'; t.issueTs = tsOf(d, 10, 0); lines.forEach(l => { const bt = DB.batches.filter(b => b.item === l.item).sort((a, b) => a.exp < b.exp ? 1 : -1)[0]; l.batch = bt.id; }); }
    if (status === 'received') { t.recvBy = t.reqBy; t.recvTs = tsOf(d, 15, 0); lines.forEach(l => { move(t.date, from, to, l.item, l.batch, l.qty, t.no, 'transfer'); }); }
    else if (status === 'issued') lines.forEach(l => move(t.date, from, 'TRANSIT', l.item, l.batch, l.qty, t.no, 'transfer'));
    DB.transfers.push(t); tn++;
  };
  tr(-20, 'MW', 'B1B', ['I001', 'I005', 'I014', 'I064'], 'received'); tr(-14, 'MW', 'B2B', ['I072', 'I080', 'I004'], 'received'); tr(-9, 'MW', 'B4B', ['I061', 'I063', 'I097'], 'received');
  tr(-6, 'B1B', 'B1S', ['I001', 'I014'], 'received'); tr(-3, 'B3B', 'B4B', ['I071'], 'received'); tr(-11, 'MW', 'SW', ['I001', 'I008', 'I071'], 'received'); tr(-2, 'SW', 'B2B', ['I008', 'I071'], 'received'); tr(-1, 'MW', 'B3B', ['I005', 'I012', 'I016'], 'issued'); tr(0, 'MW', 'B2B', ['I062', 'I083'], 'requested');

  /* الجرد والهالك */
  DB.counts = []; DB.waste = [];
  DB.counts.push({ id: 'CN1', no: 'جرد-00001', date: dayStr(-15), loc: 'B1S', kind: 'periodic', dept: 'D02', status: 'posted', by: DB.users.find(u => u.br === 'B1' && u.role === 'store').id, lines: [['I027', 0, -2], ['I028', 0, 1], ['I031', 0, -1]] });
  DB.counts.push({ id: 'CN2', no: 'جرد-00002', date: dayStr(-4), loc: 'B3S', kind: 'spot', dept: 'D10', status: 'posted', by: DB.users.find(u => u.br === 'B3' && u.role === 'store').id, lines: [['I101', 0, -3], ['I103', 0, -2]] });
  DB.counts.forEach(c => c.lines.forEach(l => { const bt = DB.batches.find(b => b.item === l[0]); move(c.date, l[2] < 0 ? c.loc : null, l[2] < 0 ? null : c.loc, l[0], bt.id, Math.abs(l[2]), c.no, 'count'); }));
  const W = [[-22, 'B1S', 'I045', 3.5, 'تالف (خضار)'], [-18, 'B2S', 'I023', 6, 'منتهي الصلاحية'], [-12, 'B3S', 'I041', 1.8, 'هالك تجهيز'], [-7, 'B4S', 'I057', 2.2, 'تالف (فاكهة)'], [-2, 'B1S', 'I088', 4, 'منتهي الصلاحية'], [-1, 'B2S', 'I046', 5, 'تالف (خضار)']];
  W.forEach((w, k) => { const bt = DB.batches.find(b => b.item === w[2]); const it = itemById[w[2]]; DB.waste.push({ id: 'WS' + (k + 1), no: 'هلك-' + pad(k + 1, 4), date: dayStr(w[0]), loc: w[1], item: w[2], qty: w[3], cost: r2(w[3] * it.cost), reason: w[4], by: DB.users.find(u => u.br === w[1].slice(0, 2) && u.role === 'store').id, approvedBy: DB.users.find(u => u.br === w[1].slice(0, 2) && u.role === 'manager').id }); move(dayStr(w[0]), w[1], null, w[2], bt.id, w[3], 'هلك-' + pad(k + 1, 4), 'waste'); });

  /* نقاط الولاء */
  const ptsBy = {}; DB.sales.forEach(x => { if (x.cust && x.earn) ptsBy[x.cust] = (ptsBy[x.cust] || 0) + x.earn; });
  DB.customers.forEach(c => { if (c.kind === 'loyal') { c.points = Math.round((ptsBy[c.id] || 0) * 0.12) + ri(0, 120); c.tier = c.points > 450 ? 'ذهبي' : c.points > 200 ? 'فضي' : 'برونزي'; } });
  DB.custPays = [{ id: 'CPY1', no: 'تحص-0001', date: dayStr(-10), cust: 'K003', amount: 10000, acct: 'BNK1', note: 'شيك رقم 554120' }, { id: 'CPY2', no: 'تحص-0002', date: dayStr(-4), cust: 'K001', amount: 3000, acct: 'BXB2', note: 'نقدي' }];
  DB.treasury.push({ id: 'TCP1', date: dayStr(-10), ts: tsOf(-10, 12, 0), acct: 'BNK1', dir: 1, amount: 10000, cat: 'تحصيل عميل آجل', ref: 'K003', note: 'شيك' }, { id: 'TCP2', date: dayStr(-4), ts: tsOf(-4, 13, 0), acct: 'BXB2', dir: 1, amount: 3000, cat: 'تحصيل عميل آجل', ref: 'K001', note: '' });
  DB.accounts.forEach(a => { if (a.kind === 'bank') DB.treasury.push({ id: 'TO' + a.id, date: dayStr(-31), ts: tsOf(-31, 8, 0), acct: a.id, dir: 1, amount: a.id === 'BNK1' ? 1250000 : 180000, cat: 'رصيد افتتاحي', ref: '', note: '' }); if (a.kind === 'box') DB.treasury.push({ id: 'TO' + a.id, date: dayStr(-31), ts: tsOf(-31, 8, 0), acct: a.id, dir: 1, amount: a.id === 'HQ' ? 150000 : 20000, cat: 'رصيد افتتاحي', ref: '', note: '' }); });
  DB.log = [];
  return DB;
}
if (typeof module !== 'undefined') module.exports = buildSeed;
