/* ELMAKOOK ERP SYSTEM – إضافات وحدة التصنيع (الإصدار 1.1 – 14 ديسمبر 2026)
   1) إضافة موديل جديد مباشرة من داخل أمر التشغيل.
   2) صفحة تكاليف وتسعير الموديل: كل بنود التكلفة (مبلغ أو نسبة) + هامش الربح لكل شريحة + البيع بالضريبة أو بدونها.
   3 و6) تشغيل العامل على أمر التشغيل بالوقت: الماكينة والموديل وتاريخ البدء والتسليم، وصفحة لكل عامل.
   4) تسجيل الهالك الفعلي بالمتر (أو بوحدة الخامة) عند انتهاء الأمر.
   5) الخامة بكود داخلي وأكثر من مورد، ولكل مورد اسمه وكوده للخامة وآخر سعر.
   7) ساعات العمل اليومية والبريك في الإعدادات، وأجر ساعة الإضافي لكل عامل، والإضافي المقترح آليًّا.
   8) كود داخلي للموديل والقطعة، وتحليل «التكلفة جاءت من أين» (المخطط مقابل الفعلي).
   9) الموديل مصنّع في الورشة أو مشترى جاهز من شاشة الموديل نفسها.
   10) التكلفة والأسعار اختيارية عند تسجيل الموديل، مع منع البيع بسعر صفري.
   11) صورة لكل موديل (تظهر في الموديل وأمر التشغيل والكارتة وتحليل التكلفة).
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';

/* ===== إعدادات وتجميعات جديدة ===== */
(function () { const b = modal; modal = function () { const x = $('#mbox'); if (x) x.style.maxWidth = ''; return b.apply(this, arguments); }; })();
COLS_MFG.push('machines', 'wjobs', 'mimgs');
const MFX = () => { const m = MF(); if (m.workH == null) m.workH = 9; if (m.dayStart == null) m.dayStart = 8; if (m.breakM == null) m.breakM = 60; if (m.vatPct == null) m.vatPct = 14; return m; };
const netDayMin = () => Math.max(60, MFX().workH * 60 - MFX().breakM);
const hourRate = w => w && w.wage ? r2(w.wage / (netDayMin() / 60)) : 0;
const arN = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + ' ' + few : n + ' ' + many;
const fmtH = mins => { mins = Math.round(mins || 0); const h = Math.floor(mins / 60), m = mins % 60; const hs = arN(h, 'ساعة', 'ساعتان', 'ساعات', 'ساعة'), ms = arN(m, 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'); return h ? hs + (m ? ' و' + ms : '') : m ? ms : 'صفر'; };
const dtLocal = ts => { const d = new Date(ts); return dstr(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const tsFromLocal = v => v ? new Date(v).getTime() : Date.now();
const dtShow = ts => ts ? dstr(new Date(ts)) + ' ' + String(new Date(ts).getHours()).padStart(2, '0') + ':' + String(new Date(ts).getMinutes()).padStart(2, '0') : '';
PAGES.forEach(p => { if (p[0] === 'bom') { p[1] = '💰'; p[2] = 'تكاليف وتسعير الموديلات'; } });

/* ===== 11) صور الموديلات ===== */
const mImgSrc = mid => { const x = (DB.mimgs || []).find(i => i.id === mid); return x ? x.d : ''; };
const mImg = (mid, sz) => { const s = mImgSrc(mid); return s ? `<img src="${s}" style="width:${sz || 44}px;height:${sz || 44}px;object-fit:cover;border-radius:8px;border:1px solid #d6e2e5;vertical-align:middle;cursor:zoom-in" onclick="event.stopPropagation();mImgShow('${mid}')">` : `<span style="display:inline-flex;width:${sz || 44}px;height:${sz || 44}px;border-radius:8px;border:1px dashed #b8c8cc;align-items:center;justify-content:center;color:#8aa0a6;font-size:${Math.round((sz || 44) / 2.4)}px;vertical-align:middle">👕</span>`; };
function mImgShow(mid) { const s = mImgSrc(mid); if (!s) return; const w = window.open('', '_blank'); if (w) w.document.write(`<title>${esc(nameOf('models', mid))}</title><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;height:100vh"><img src="${s}" style="max-width:100%;max-height:100%"></body>`); }
/* يقرأ الصورة من الجهاز أو كاميرا الموبايل ويصغّرها (أقصى ضلع 640 بكسل) قبل الحفظ حتى لا تبطئ المزامنة */
function imgPick(cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 640 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.72)); }; im.onerror = () => toast('تعذّرت قراءة الصورة. اختر صورة بصيغة JPG أو PNG.', 1); im.src = rd.result; }; rd.readAsDataURL(f); };
  inp.click();
}
let _newImg = null;
const imgBox = (mid, cur) => `<div style="display:flex;align-items:center;gap:10px;grid-column:1/-1;background:#f4f8f9;border:1px dashed #b8c8cc;border-radius:10px;padding:8px"><div id="imgPrev">${cur ? `<img src="${cur}" style="width:84px;height:84px;object-fit:cover;border-radius:8px">` : mImg('', 84)}</div><div style="flex:1"><b>صورة الموديل</b><div class="muted">تظهر في بيانات الموديل وأمر التشغيل وكارتة التشغيل المطبوعة وتحليل التكلفة. يمكن التصوير بالموبايل مباشرة.</div></div><button type="button" class="sm" onclick="imgPick(d=>{_newImg=d;$('#imgPrev').innerHTML='<img src=&quot;'+d+'&quot; style=&quot;width:84px;height:84px;object-fit:cover;border-radius:8px&quot;>'})">📷 ${cur ? 'تغيير الصورة' : 'إضافة صورة'}</button>${cur ? `<button type="button" class="sm sec" onclick="_newImg='';$('#imgPrev').innerHTML=mImg('',84)">حذف</button>` : ''}</div>`;
function imgOps(mid) { if (_newImg === null) return []; const d = _newImg; _newImg = null; if (d === '') { const ex = (DB.mimgs || []).find(i => i.id === mid); if (ex) { commit([{ op: 'del', col: 'mimgs', id: mid }]); } return []; } return [['mimgs', { id: mid, d, upd: TODAY() }]]; }

/* ===== 9 و10 و8 و11) شاشة الموديل الجديد ===== */
function modelNextId() { let n = (DB.models || []).length + 101; let id; do { id = 'M' + pad(n++, 3); } while (byId('models', id)); return id; }
function modelFormHTML(m, opt) {
  m = m || {}; opt = opt || {}; const mfg = opt.forceMfg ? 1 : m.mfg ? 1 : 0;
  const bc = m.id && mfg ? bomCost(bomOf(m.id)).total : 0;
  return `<div class="frm">
  <div style="grid-column:1/-1;display:flex;gap:16px;align-items:center;background:#eef6f8;border-radius:10px;padding:8px 10px"><b>نوع الموديل:</b>
    <label style="display:flex;gap:6px;align-items:center;margin:0;cursor:pointer"><input type="radio" name="mKind" value="1" style="width:auto" ${mfg ? 'checked' : ''} ${opt.forceMfg ? 'disabled' : ''} onchange="mKindUI()"> 🏭 مصنّع في الورشة</label>
    <label style="display:flex;gap:6px;align-items:center;margin:0;cursor:pointer"><input type="radio" name="mKind" value="0" style="width:auto" ${!mfg ? 'checked' : ''} ${opt.forceMfg ? 'disabled' : ''} onchange="mKindUI()"> 🛒 مشترى جاهز (للبيع والتوزيع فقط)</label></div>
  <div style="grid-column:span 2"><label>اسم الموديل *</label><input id="f_name" value="${esc(m.name || '')}"></div>
  <div><label>الكود الداخلي للمصنع *</label><input id="f_code" value="${esc(m.code || '')}" placeholder="مثال: NR-QM-24"></div>
  <div style="grid-column:1/-1"><label>الوصف *</label><input id="f_desc" value="${esc(m.desc || '')}" placeholder="الخامة والقصّة وأي تفاصيل تميّز الموديل"></div>
  ${opt.edit ? '' : `<div><label>المقاسات (افصل بفاصلة) *</label><input id="f_sizes" value="S,M,L,XL"></div><div><label>الألوان (افصل بفاصلة) *</label><input id="f_colors" value="أسود,كحلي"></div>`}
  <div><label>القسم</label><select id="f_dept">${opts(LS('depts'), m.dept)}</select></div><div><label>المجموعة</label><input id="f_grp" value="${esc(m.grp || '')}"></div>
  <div><label>الماركة</label><input id="f_brand" value="${esc(m.brand || '')}"></div><div><label>الموسم</label><input id="f_season" value="${esc(m.season || 'دائم')}"></div>
  <div id="supBox"><label>المورد (للموديل المشترى جاهزًا)</label><select id="f_sup">${opts(LS('suppliers'), m.sup, '—')}</select></div>
  ${imgBox(m.id, m.id ? mImgSrc(m.id) : '')}
  <div style="grid-column:1/-1;border-top:1px solid #e3ecee;padding-top:8px"><b>التكلفة والأسعار</b> <span class="muted">(اختيارية – يمكن حفظ الموديل بدونها واستكمالها لاحقًا)</span></div>
  <div><label>التكلفة للقطعة</label><input id="f_cost" type="number" step="any" value="${mfg ? (bc || '') : (m.cost || '')}" oninput="mPriceCalc()"><small id="costHint" class="muted"></small></div>
  <div><label>هامش القطاعي % (على التكلفة)</label><input id="mgR" type="number" step="any" placeholder="مثال 60" oninput="mPriceCalc()"></div>
  <div><label>هامش الجملة % (على التكلفة)</label><input id="mgW" type="number" step="any" placeholder="مثال 15" oninput="mPriceCalc()"></div>
  <div><label>سعر القطاعي</label><input id="f_price" type="number" step="any" value="${m.price || ''}"></div><div><label>سعر محلات الملابس</label><input id="f_sp" type="number" step="any" value="${m.sp || ''}"></div>
  <div><label>سعر التجار</label><input id="f_tp" type="number" step="any" value="${m.tp || ''}"></div><div><label>سعر مكاتب الجملة</label><input id="f_wp" type="number" step="any" value="${m.wp || ''}"></div>
  ${opt.edit ? `<div style="grid-column:1/-1"><label>سبب تغيير الأسعار (إن تغيرت)</label><input id="f_why"></div>` : ''}</div>`;
}
function mKindUI() {
  const r = document.querySelector('input[name=mKind]:checked'); const mfg = !r || r.value === '1'; const c = $('#f_cost'); if (!c) return;
  c.readOnly = mfg; c.style.background = mfg ? '#eef2f3' : '';
  $('#costHint').innerHTML = mfg ? 'تُحسب آليًّا من صفحة «تكاليف وتسعير الموديلات» (الخامات والهالك والأجور وبنود التكلفة).' : 'اكتب سعر شراء القطعة جاهزة من المورد.';
  $('#supBox').style.opacity = mfg ? .45 : 1; ['#mgR', '#mgW'].forEach(k => { const e = $(k); if (e) e.parentNode.style.display = mfg ? 'none' : ''; });
}
function mPriceCalc() {
  const c = +$('#f_cost').value || 0; if (!c) return; const r = +$('#mgR').value, w = +$('#mgW').value; const rd = x => Math.round(x);
  if (r > 0) $('#f_price').value = rd(c * (1 + r / 100));
  if (w > 0) { $('#f_wp').value = rd(c * (1 + w / 100)); const p = +$('#f_price').value || 0, wp = +$('#f_wp').value; if (p > wp) { $('#f_tp').value = rd(wp + (p - wp) * 0.25); $('#f_sp').value = rd(wp + (p - wp) * 0.45); } }
}
function modelRead(edit) {
  const g = k => ($('#f_' + k) ? $('#f_' + k).value.trim() : '');
  const kind = document.querySelector('input[name=mKind]:checked');
  const o = { name: g('name'), code: g('code'), desc: g('desc'), dept: g('dept'), grp: g('grp'), brand: g('brand'), season: g('season'), sup: g('sup'), mfg: kind ? (kind.value === '1' ? 1 : 0) : 1 };
  if (!o.name) throw new Error('يرجى إدخال: اسم الموديل'); if (!o.code) throw new Error('يرجى إدخال: الكود الداخلي للمصنع'); if (!o.desc) throw new Error('يرجى إدخال: الوصف');
  const dup = (DB.models || []).find(x => (x.code || '').toLowerCase() === o.code.toLowerCase() && x.id !== edit); if (dup) throw new Error('الكود ' + o.code + ' مستخدم للموديل: ' + dup.name);
  ['cost', 'price', 'sp', 'tp', 'wp'].forEach(k => { const v = g(k); o[k] = v === '' ? 0 : +v; if (isNaN(o[k]) || o[k] < 0) throw new Error('قيمة غير صحيحة في الأسعار.'); });
  const ps = [o.wp, o.tp, o.sp, o.price].filter(x => x > 0); for (let i = 1; i < ps.length; i++) if (ps[i] < ps[i - 1]) throw new Error('ترتيب الأسعار غير منطقي: مكاتب الجملة ≤ التجار ≤ المحلات ≤ القطاعي.');
  if (!edit) { o.sizes = g('sizes').split(/[,،]+/).map(x => x.trim()).filter(Boolean); o.colors = g('colors').split(/[,،]+/).map(x => x.trim()).filter(Boolean); if (!o.sizes.length) throw new Error('يرجى إدخال: المقاسات'); if (!o.colors.length) throw new Error('يرجى إدخال: الألوان'); }
  if (o.mfg && edit) o.cost = bomCost(bomOf(edit)).total || (byId('models', edit) || {}).cost || 0;
  return o;
}
function modelCreate(o) {
  const id = modelNextId(); const m = { id, name: o.name, code: o.code, desc: o.desc, dept: o.dept, grp: o.grp, sizes: 'custom', colors: o.colors, brand: o.brand, season: o.season, cost: o.cost, price: o.price, wp: o.wp, tp: o.tp, sp: o.sp, sup: o.mfg ? '' : o.sup, mfg: o.mfg, created: TODAY() };
  const ops = [['models', m]]; let k = 0; const used = barcodeIdx();
  o.colors.forEach((c, ci) => o.sizes.forEach(z => { let bc; do { const p = '622' + pad(5000 + (DB.models || []).length, 4) + pad(++k, 5); let s2 = 0; for (let i = 0; i < 12; i++) s2 += +p[i] * (i % 2 ? 3 : 1); bc = p + ((10 - s2 % 10) % 10); } while (used.get(bc));
    ops.push(['items', { id: id + '-C' + (ci + 1) + '-' + z.replace(/\s/g, ''), code: o.code + '-' + (ci + 1) + '-' + z.replace(/\s/g, ''), model: id, base: o.name, size: z, color: c, name: o.name + ' – ' + c + ' – ' + z, dept: o.dept, grp: o.grp, unit: 'قطعة', cpc: 12, cost: o.cost, price: o.price, wp: o.wp, tp: o.tp, sp: o.sp, pop: 3, shelf: 9999, vat: MFX().vatPct, w: 0, brand: o.brand, season: o.season, active: 1, bc: [bc], min: 3, max: 12, sup: m.sup }]); }));
  putMany(ops.concat(imgOps(id))); return m;
}
modelNew = function (o) {
  o = o || {}; _newImg = null;
  modal(o.fromPO ? 'صنف (موديل) جديد من داخل أمر التشغيل' : 'موديل جديد', modelFormHTML({}, { forceMfg: o.fromPO }) + `<div class="muted" style="margin-top:6px">يُنشأ لكل لون × مقاس قطعة مستقلة بباركود EAN-13 وكود داخلي (كود الموديل – رقم اللون – المقاس).</div><div class="mbtns"><button class="ok" onclick="modelSave(${o.fromPO ? 1 : 0})">${o.fromPO ? 'حفظ والرجوع لأمر التشغيل' : 'حفظ الموديل'}</button><button class="sec" onclick="${o.fromPO ? 'poNew()' : 'closeM()'}">إلغاء</button></div>`, true);
  mKindUI();
};
modelSave = function (fromPO) {
  try {
    const o = modelRead(); if (fromPO) o.mfg = 1; const m = modelCreate(o);
    toast('تم إنشاء الموديل ' + m.code + ' – ' + m.name + ' بعدد ' + (o.colors.length * o.sizes.length) + ' قطعة.' + (!m.price ? ' لم تُحدَّد أسعار البيع بعد.' : ''));
    if (fromPO === 1) { poNew(); setTimeout(() => { if ($('#pM')) { $('#pM').value = m.id; poGrid(); } }, 30); } else { closeM(); render(); }
  } catch (e) { toast(e.message, 1); }
};
modelEdit = function (mid) {
  const m = byId('models', mid); _newImg = null;
  modal('تعديل الموديل ' + (m.code || mid) + ' – ' + m.name, modelFormHTML(m, { edit: 1 }) + `<div class="muted">تُطبَّق البيانات والأسعار على كل مقاسات وألوان الموديل، ويُسجَّل أي تغيير في الأسعار في سجل الأسعار.</div><div class="mbtns"><button class="ok" onclick="modelEditSave('${mid}')">حفظ</button>${m.mfg ? `<button class="sec" onclick="bomEdit('${mid}')">💰 التكاليف والتسعير</button>` : ''}<button class="sec" onclick="costAnalysis('${mid}')">🔍 التكلفة جاءت من أين؟</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
  mKindUI();
};
modelEditSave = function (mid) {
  try {
    const o = modelRead(mid); const why = $('#f_why') ? $('#f_why').value.trim() : ''; const m = byId('models', mid);
    const nm = Object.assign({}, m, o, { sup: o.mfg ? '' : o.sup }); const ch = []; const ops = [['models', nm]];
    modelItems(mid).forEach(it => { if (it.price !== o.price) ch.push([it.id, it.price, o.price]); ops.push(['items', Object.assign({}, it, { base: o.name, name: o.name + ' – ' + it.color + ' – ' + it.size, code: o.code + '-' + (m.colors.indexOf(it.color) + 1) + '-' + String(it.size).replace(/\s/g, ''), grp: o.grp, brand: o.brand, season: o.season, dept: o.dept || it.dept, price: o.price, sp: o.sp, tp: o.tp, wp: o.wp, cost: o.mfg ? it.cost : o.cost })]); });
    if (ch.length && m.price) { if (!why) throw new Error('يرجى كتابة سبب تغيير الأسعار.'); ops.push(['pricelog', { id: uid('PL'), ts: Date.now(), user: USER.id, reason: why, scope: 'الموديل ' + (o.code || mid), changes: ch }]); }
    putMany(ops.concat(imgOps(mid))); closeM(); toast('تم تحديث الموديل وكل مقاساته.'); render();
  } catch (e) { toast(e.message, 1); }
};
/* عرض الموديلات: الصورة والكود الداخلي ونوع الموديل وتحليل التكلفة */
(function () {
  const base = R.items;
  R.items = () => {
    const mv = PSTATE.iview || 'models'; if (mv !== 'models') return base();
    const html = base(); const d = PSTATE.idept || ''; const br = BRS();
    const tabs = html.slice(0, html.indexOf('<div class="card">'));
    const rows = (DB.models || []).filter(m => !d || m.dept === d).map(m => { const its = modelItems(m.id); const q = its.reduce((a, i) => a + br.reduce((x, b) => x + branchStock(b, i.id), 0), 0); const cost = m.mfg ? (bomCost(bomOf(m.id)).total || m.cost) : m.cost; return { id: m.id, code: m.code || '—', name: m.name, desc: m.desc || '', kind: m.mfg ? 1 : 0, dept: nameOf('depts', m.dept), sizes: [...new Set(its.map(i => i.size))].join(' / '), colors: (m.colors || []).join(' / '), n: its.length, cost, price: m.price, sp: m.sp, tp: m.tp, wp: m.wp, margin: m.price && cost ? r2(100 * (m.price - cost) / m.price) : '', stock: q }; });
    const btns = `<button class="sm" onclick="modelNew()" title="إضافة موديل جديد بكل مقاساته وألوانه دفعة واحدة">+ موديل جديد</button><button class="sm sec" onclick="printLabels()">🏷️ ملصقات باركود</button>`;
    return tabs + dtable('models', 'الموديلات – الصورة والكود الداخلي ونوع الموديل والتكلفة والأسعار', [{ t: 'الصورة', f: r => mImg(r.id, 40) }, { t: 'الكود الداخلي', k: 'code', f: r => `<b>${esc(r.code)}</b>` }, { t: 'الاسم', k: 'name', f: r => `${esc(r.name)}${r.desc ? `<br><small class="muted">${esc(r.desc)}</small>` : ''}` }, { t: 'النوع', k: 'kind', f: r => r.kind ? badge('مصنّع في الورشة', 'g') : badge('مشترى جاهز', 'b') }, { t: 'القسم', k: 'dept' }, { t: 'المقاسات', k: 'sizes' }, { t: 'الألوان', k: 'colors' }, { t: 'القطع', k: 'n', n: 1 }, { t: 'التكلفة', k: 'cost', f: r => r.cost ? money(r.cost) : '<span class="muted">لم تُحدد</span>' }, { t: 'القطاعي', k: 'price', f: r => r.price ? money(r.price) : '<b style="color:#c62828">بدون سعر</b>' }, { t: 'المحلات', k: 'sp', m: 1 }, { t: 'التجار', k: 'tp', m: 1 }, { t: 'مكاتب الجملة', k: 'wp', m: 1 }, { t: 'هامش القطاعي %', k: 'margin', n: 1 }, { t: 'الرصيد', k: 'stock', n: 1 }, { t: '', f: r => `<button class="sm sec" onclick="modelEdit('${r.id}')">تعديل</button> <button class="sm sec" onclick="costAnalysis('${r.id}')" title="تفصيل تكلفة الموديل: الخامات والهالك والأجور والتشغيل">🔍 التكلفة</button> <button class="sm sec" onclick="modelMatrix('${r.id}')">المصفوفة</button>` }], rows, { btns });
  };
})();

/* ===== 2) تكاليف وتسعير الموديل ===== */
const EXTRA_DEF = [['buttonholes', 'العراوي والزراير (تشغيل)'], ['print', 'الطباعة أو التطريز'], ['iron', 'الكي'], ['carton', 'الكرتون'], ['pack', 'التعبئة والتغليف'], ['transport', 'النقل'], ['storage', 'التخزين'], ['tips', 'الإكراميات'], ['fees', 'الرسوم'], ['tax', 'ضرائب عامة (غير ضريبة القيمة المضافة)'], ['oh', 'مصاريف غير مباشرة (كهرباء – إيجار – صيانة)']];
const MK_TIERS = [['price', 'القطاعي'], ['sp', 'محلات الملابس'], ['tp', 'التجار'], ['wp', 'مكاتب الجملة']];
bomCost = function (b) {
  if (!b) return { mat: 0, labor: 0, oh: 0, ext: 0, extList: [], total: 0 };
  const w = 1 + (+b.waste || 0) / 100;
  const mat = r2(b.lines.reduce((a, [m, q]) => a + q * w * ((byId('materials', m) || {}).cost || 0), 0));
  const labor = r2(Object.values(b.labor || {}).reduce((a, v) => a + (+v || 0), 0));
  const direct = mat + labor; const extList = (b.extras || []).map(([k, l, mode, v]) => [l, mode, +v || 0, r2(mode === 'pct' ? direct * (+v || 0) / 100 : +v || 0)]);
  const ext = r2(extList.reduce((a, x) => a + x[3], 0)); const oh = r2(+b.oh || 0);
  return { mat, labor, oh, ext, extList, direct: r2(direct), total: r2(mat + labor + oh + ext) };
};
bomEdit = function (mid) {
  mfgEnsure(); const m = byId('models', mid);
  const b = bomOf(mid) || { id: mid, model: mid, lines: [], labor: {}, oh: 0, waste: 3, extras: [], margins: {}, vat: { on: 1, pct: MFX().vatPct } };
  const ex = {}; (b.extras || []).forEach(x => ex[x[0]] = x); if (+b.oh && !ex.oh) ex.oh = ['oh', 'مصاريف غير مباشرة (كهرباء – إيجار – صيانة)', 'amt', +b.oh];
  const custom = (b.extras || []).filter(x => !EXTRA_DEF.some(d => d[0] === x[0]));
  const mg = b.margins || {}; const vat = b.vat || { on: 1, pct: MFX().vatPct };
  const exRow = (k, l, mode, v, cust) => `<tr class="exr" data-k="${esc(k)}"><td>${cust ? `<input class="exl" value="${esc(l)}">` : `<span class="exl" data-l="${esc(l)}">${esc(l)}</span>`}</td><td><select class="exm" onchange="bomCalc()">${opts([['amt', 'مبلغ للقطعة'], ['pct', 'نسبة % من التكلفة المباشرة']], mode || 'amt')}</select></td><td><input class="exv" type="number" step="any" value="${v || 0}" style="width:100px" oninput="bomCalc()"></td><td class="exc"></td><td>${cust ? '<button class="sm bad" onclick="this.closest(\'tr\').remove();bomCalc()">✕</button>' : ''}</td></tr>`;
  modal('تكاليف وتسعير الموديل: ' + (m.code ? m.code + ' – ' : '') + m.name, `<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px">${mImg(mid, 64)}<div style="flex:1"><b>${esc(m.name)}</b><div class="muted">${esc(m.desc || '')}</div></div><div class="frm" style="flex:0 0 360px"><div><label>نوع الموديل</label><select id="bMfg">${opts([['1', 'مصنّع في الورشة'], ['0', 'مشترى جاهز']], m.mfg ? '1' : '0')}</select></div><div><label>الهالك المخطط % (للتقدير)</label><input id="bWaste" type="number" step="any" value="${b.waste || 0}" oninput="bomCalc()"></div></div></div>
  <div class="grid" style="grid-template-columns:1.25fr 1fr;gap:12px"><div>
  <h4 style="margin:6px 0 4px">① القماش والخامات والإكسسوار والمستلزمات (للقطعة الواحدة)</h4><table class="t" id="bml"><tr><th>الخامة</th><th>الكمية للقطعة</th><th>سعر الوحدة</th><th>التكلفة</th><th></th></tr></table><button class="sm sec" onclick="bomLine();bomCalc()">+ خامة / إكسسوار</button>
  <h4 style="margin:12px 0 4px">② أجر العامل في كل مرحلة (للقطعة)</h4><div class="frm">${STAGES().map(([k, l]) => `<div><label>${esc(l)}</label><input class="bl" data-st="${k}" type="number" step="any" value="${(b.labor || {})[k] || 0}" oninput="bomCalc()"></div>`).join('')}</div>
  <h4 style="margin:12px 0 4px">③ بنود التكلفة الأخرى (مبلغ للقطعة أو نسبة)</h4><table class="t" id="bex"><tr><th>البند</th><th>طريقة الحساب</th><th>القيمة</th><th>التكلفة</th><th></th></tr>${EXTRA_DEF.map(([k, l]) => { const x = ex[k]; return exRow(k, l, x ? x[2] : 'amt', x ? x[3] : 0); }).join('')}${custom.map(x => exRow(x[0], x[1], x[2], x[3], 1)).join('')}</table><button class="sm sec" onclick="bomExAdd()">+ بند آخر</button>
  </div><div>
  <div class="card" style="position:sticky;top:0"><h4 style="margin:0 0 6px">ملخص تكلفة القطعة</h4><div id="bSum"></div>
  <h4 style="margin:12px 0 6px">④ هامش الربح لكل شريحة (% على التكلفة)</h4><table class="t" id="bmg"><tr><th>الشريحة</th><th>الهامش %</th><th>السعر قبل الضريبة</th><th>السعر النهائي</th><th>الحالي</th></tr>${MK_TIERS.map(([k, l]) => `<tr data-t="${k}"><td>${esc(l)}</td><td><input class="mgp" type="number" step="any" value="${mg[k] != null ? mg[k] : ''}" style="width:70px" oninput="bomCalc()"></td><td class="mgb"></td><td class="mgf"></td><td>${m[k] ? money(m[k]) : '<span class="muted">—</span>'}</td></tr>`).join('')}</table>
  <div class="frm" style="margin-top:8px"><div><label>البيع بضريبة القيمة المضافة؟</label><select id="bVat" onchange="bomCalc()">${opts([['1', 'نعم – السعر النهائي شامل الضريبة'], ['0', 'لا – البيع بدون ضريبة']], vat.on ? '1' : '0')}</select></div><div><label>نسبة الضريبة %</label><input id="bVatP" type="number" step="any" value="${vat.pct != null ? vat.pct : 14}" oninput="bomCalc()"></div></div>
  <label style="display:flex;gap:6px;align-items:center;margin-top:8px;cursor:pointer"><input type="checkbox" id="bApply" style="width:auto"> تطبيق الأسعار النهائية على الموديل وكل مقاساته وألوانه</label></div></div></div>
  <div class="mbtns"><button class="ok" onclick="bomSave('${mid}')">حفظ التكاليف والتسعير</button><button class="sec" onclick="costAnalysis('${mid}')">🔍 التكلفة جاءت من أين؟</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
  $('#mbox').classList.add('wide'); $('#mbox').style.maxWidth = '1200px';
  b.lines.forEach(([mt, q]) => bomLine(mt, q)); if (!b.lines.length) bomLine(); bomCalc();
};
bomLine = function (mt, q) { const tr = document.createElement('tr'); tr.innerHTML = `<td><select class="bm" onchange="bomCalc()">${opts(DB.materials.filter(x => x.active !== 0).map(x => [x.id, (x.code ? x.code + ' – ' : '') + x.name + ' (' + x.unit + ')']), mt)}</select></td><td><input class="bq" type="number" step="any" value="${q || 1}" style="width:90px" oninput="bomCalc()"></td><td class="bp"></td><td class="bc"></td><td><button class="sm bad" onclick="this.closest('tr').remove();bomCalc()">✕</button></td>`; $('#bml').appendChild(tr); };
function bomExAdd() { const tr = document.createElement('tr'); tr.className = 'exr'; tr.dataset.k = 'c' + Date.now().toString(36); tr.innerHTML = `<td><input class="exl" placeholder="اسم البند"></td><td><select class="exm" onchange="bomCalc()">${opts([['amt', 'مبلغ للقطعة'], ['pct', 'نسبة % من التكلفة المباشرة']], 'amt')}</select></td><td><input class="exv" type="number" step="any" value="0" style="width:100px" oninput="bomCalc()"></td><td class="exc"></td><td><button class="sm bad" onclick="this.closest('tr').remove();bomCalc()">✕</button></td>`; $('#bex').appendChild(tr); }
function bomRead() {
  const lines = $$('#bml tr').slice(1).map(tr => [$('.bm', tr).value, +$('.bq', tr).value]).filter(l => l[0] && l[1] > 0);
  const labor = {}; $$('.bl').forEach(i => labor[i.dataset.st] = +i.value || 0);
  const extras = $$('#bex tr.exr').map(tr => { const le = $('.exl', tr); const l = le.tagName === 'INPUT' ? le.value.trim() : le.dataset.l; return [tr.dataset.k, l, $('.exm', tr).value, +$('.exv', tr).value || 0]; }).filter(x => x[1] && x[3]);
  const margins = {}; $$('#bmg tr[data-t]').forEach(tr => { const v = $('.mgp', tr).value; if (v !== '') margins[tr.dataset.t] = +v; });
  return { lines, labor, extras, margins, waste: +$('#bWaste').value || 0, oh: 0, vat: { on: $('#bVat').value === '1' ? 1 : 0, pct: +$('#bVatP').value || 0 } };
}
function bomCalc() {
  const b = bomRead(); const w = 1 + b.waste / 100;
  $$('#bml tr').slice(1).forEach(tr => { const md = byId('materials', $('.bm', tr).value) || {}; $('.bp', tr).textContent = money(md.cost || 0); $('.bc', tr).textContent = money(r2((+$('.bq', tr).value || 0) * w * (md.cost || 0))); });
  const c = bomCost(Object.assign({}, b, { extras: $$('#bex tr.exr').map(tr => [tr.dataset.k, 'x', $('.exm', tr).value, +$('.exv', tr).value || 0]) }));
  $$('#bex tr.exr').forEach(tr => { const v = +$('.exv', tr).value || 0; $('.exc', tr).textContent = money($('.exm', tr).value === 'pct' ? r2(c.direct * v / 100) : v); });
  const vf = b.vat.on ? 1 + b.vat.pct / 100 : 1;
  $('#bSum').innerHTML = tableHTML([{ t: 'البند', k: 'a' }, { t: 'للقطعة', k: 'b', m: 1 }], [{ a: 'القماش والخامات والإكسسوار (شامل الهالك المخطط ' + num(b.waste) + '%)', b: c.mat }, { a: 'أجر العامل في المراحل', b: c.labor }, { a: 'بنود التكلفة الأخرى', b: c.ext }], { a: 'تكلفة القطعة', b: c.total });
  $$('#bmg tr[data-t]').forEach(tr => { const p = $('.mgp', tr).value; if (p === '' || !c.total) { $('.mgb', tr).textContent = '—'; $('.mgf', tr).textContent = '—'; return; } const bp = Math.round(c.total * (1 + +p / 100)); $('.mgb', tr).textContent = money(bp); $('.mgf', tr).innerHTML = '<b>' + money(Math.round(bp * vf)) + '</b>'; });
}
bomSave = function (mid) {
  try {
    const r = bomRead(); const b = Object.assign({ id: mid, model: mid, upd: TODAY() }, r); const c = bomCost(b); const m = byId('models', mid); const isMfg = $('#bMfg').value === '1' ? 1 : 0;
    const nm = Object.assign({}, m, { mfg: isMfg }); if (isMfg && c.total) nm.cost = c.total; const ops = [['boms', b]];
    if ($('#bApply').checked) {
      const vf = r.vat.on ? 1 + r.vat.pct / 100 : 1; const np = {}; MK_TIERS.forEach(([k]) => { if (r.margins[k] != null && c.total) np[k] = Math.round(Math.round(c.total * (1 + r.margins[k] / 100)) * vf); });
      if (!Object.keys(np).length) throw new Error('اكتب هامش ربح لشريحة واحدة على الأقل لتطبيق الأسعار.');
      const fin = Object.assign({ price: m.price, sp: m.sp, tp: m.tp, wp: m.wp }, np); const ps = [fin.wp, fin.tp, fin.sp, fin.price].filter(x => x > 0); for (let i = 1; i < ps.length; i++) if (ps[i] < ps[i - 1]) throw new Error('الأسعار الناتجة غير مرتبة (مكاتب الجملة ≤ التجار ≤ المحلات ≤ القطاعي). راجع نسب الهامش.');
      Object.assign(nm, np, { vatOn: r.vat.on }); const ch = [];
      modelItems(mid).forEach(it => { if (np.price && it.price !== np.price) ch.push([it.id, it.price, np.price]); ops.push(['items', Object.assign({}, it, np, { vat: r.vat.on ? r.vat.pct : 0 })]); });
      if (ch.length) ops.push(['pricelog', { id: uid('PL'), ts: Date.now(), user: USER.id, reason: 'تسعير من صفحة التكاليف بهامش الربح', scope: 'الموديل ' + (m.code || mid), changes: ch }]);
    }
    ops.push(['models', nm]); putMany(ops); closeM(); toast('تم حفظ التكاليف – تكلفة القطعة ' + money(c.total) + ' ' + CUR + ($('#bApply') && $('#bApply').checked ? ' وتم تطبيق الأسعار.' : '.')); render();
  } catch (e) { toast(e.message, 1); }
};
(function () {
  R.bom = () => {
    mfgEnsure(); const showAll = PSTATE.bomAll;
    const rows = DB.models.filter(m => showAll || m.mfg).map(m => { const b = bomOf(m.id); const c = bomCost(b); const cost = m.mfg ? c.total : m.cost || 0; return { id: m.id, code: m.code || m.id, name: m.name, mfg: m.mfg, has: !!b, ...c, cost, wp: m.wp, price: m.price, mg: cost && m.wp ? Math.round(100 * (m.wp - cost) / cost) : '', mr: cost && m.price ? Math.round(100 * (m.price - cost) / cost) : '' }; });
    return `<div class="card muted" style="margin-bottom:10px">صفحة واحدة لكل موديل يسجّل فيها المدير كل بنود التكلفة: القماش والخامات والإكسسوار بكمياتها، وأجر العامل في كل مرحلة، والعراوي والطباعة أو التطريز والكي والكرتون والتعبئة والنقل والتخزين والإكراميات والرسوم والضرائب (كل بند مبلغًا أو نسبة)، ثم يحدد هامش الربح لكل شريحة والبيع بالضريبة أو بدونها، فيحسب النظام الأسعار. ومنها يصرف النظام الخامات لأوامر التشغيل.</div>
    <div class="tabs"><button class="${!showAll ? 'on' : ''}" onclick="PSTATE.bomAll=0;render()">الموديلات المصنّعة في الورشة</button><button class="${showAll ? 'on' : ''}" onclick="PSTATE.bomAll=1;render()">كل الموديلات</button></div>`
      + dtable('bom', 'تكاليف وتسعير الموديلات', [{ t: 'الصورة', f: r => mImg(r.id, 36) }, { t: 'الكود', k: 'code' }, { t: 'الموديل', k: 'name' }, { t: 'النوع', k: 'mfg', f: r => r.mfg ? badge('مصنّع', 'g') : badge('مشترى جاهز', 'b') }, { t: 'الخامات', k: 'mat', m: 1 }, { t: 'الأجور', k: 'labor', m: 1 }, { t: 'بنود أخرى', k: 'ext', f: r => money(r.ext + r.oh) }, { t: 'تكلفة القطعة', k: 'cost', m: 1 }, { t: 'مكاتب الجملة', k: 'wp', m: 1 }, { t: 'القطاعي', k: 'price', m: 1 }, { t: 'ربح الجملة % على التكلفة', k: 'mg', f: r => r.mg === '' ? '' : `<b style="color:${r.mg < 10 ? '#c62828' : '#2e7d32'}">${r.mg}%</b>` }, { t: 'ربح القطاعي %', k: 'mr', f: r => r.mr === '' ? '' : r.mr + '%' }, { t: '', f: r => r.mfg ? `<button class="sm" onclick="bomEdit('${r.id}')">${r.has ? 'التكاليف والتسعير' : 'إنشاء التكاليف'}</button> <button class="sm sec" onclick="costAnalysis('${r.id}')">🔍</button>` : `<button class="sm sec" onclick="modelEdit('${r.id}')">التكلفة والأسعار</button> <button class="sm sec" onclick="bomEdit('${r.id}')">تحويل لمصنّع</button>` }], rows);
  };
})();

/* ===== 1) صنف جديد من داخل أمر التشغيل ===== */
(function () {
  const base = poNew;
  poNew = function () {
    mfgEnsure(); if (!DB.models.some(m => m.mfg)) { toast('لا توجد موديلات مصنّعة بعد – سجّل الموديل الأول من هنا.'); return modelNew({ fromPO: 1 }); }
    base();
    const lab = $('#pM') && $('#pM').previousElementSibling; if (lab) lab.innerHTML = 'الموديل * <button type="button" class="sm" style="margin-inline-start:6px;padding:2px 8px" onclick="modelNew({fromPO:1})" title="تسجيل موديل جديد بمقاساته وألوانه دون مغادرة أمر التشغيل">+ صنف جديد</button>';
    const sel = $('#pM'); if (sel) sel.innerHTML = opts(DB.models.filter(m => m.mfg).map(m => [m.id, (m.code ? m.code + ' – ' : '') + m.name]), sel.value);
  };
})();

/* ===== 4) الهالك الفعلي بالمتر ===== */
function poMatSummary(o) {
  const iss = {}, ret = {}; DB.matmoves.filter(m => m.ref === o.id).forEach(m => { if (m.kind === 'issue') iss[m.mat] = (iss[m.mat] || 0) - m.qty; else if (m.kind === 'ret') ret[m.mat] = (ret[m.mat] || 0) + m.qty; });
  return Object.keys(iss).map(mt => { const md = byId('materials', mt) || {}; const i = r3(iss[mt]), r = r3(ret[mt] || 0), w = r3((o.waste || {})[mt] || 0); const used = r3(i - r); const pc = DB.matmoves.filter(x => x.ref === o.id && x.mat === mt && x.kind === 'issue')[0]; const cost = pc ? pc.cost : md.cost || 0; return { mat: mt, name: md.name || mt, unit: md.unit || '', cat: md.cat, iss: i, ret: r, waste: w, used, pct: used ? r2(100 * w / used) : 0, wcost: r2(w * cost), cost }; });
}
poMatRet = function (id) {
  const o = byId('porders', id); const rows = poMatSummary(o).filter(r => r.iss > 0);
  modal('رد الخامات الزائدة وتسجيل الهالك – ' + o.no, `<div class="muted" style="margin-bottom:6px">مثال: صُرف للأمر 60 مترًا، وأُنتجت 40 قطعة، وتبقى 3 أمتار سليمة تُرد للمخزن، و2 متر قصاقيص لا تصلح لقطعة جديدة تُسجَّل هالكًا فعليًّا. تكلفة الهالك محمّلة بالفعل على تكلفة القطعة في هذا الأمر، ويظهر منها نسبة الهالك الفعلية لمقارنتها بالمخطط.</div>
  <table class="t" id="mret"><tr><th>الخامة</th><th>المصروف للأمر</th><th>مرتجع سابق</th><th>مرتجع سليم الآن (للمخزن)</th><th>الهالك الفعلي (إجمالي الأمر)</th><th>الوحدة</th></tr>${rows.map(r => `<tr data-m="${r.mat}"><td>${esc(r.name)}</td><td>${num(r.iss)}</td><td>${num(r.ret)}</td><td><input class="rq" type="number" step="any" style="width:90px" value="0"></td><td><input class="wq" type="number" step="any" style="width:90px" value="${r.waste || 0}"></td><td>${esc(r.unit)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">لم تُصرف خامات لهذا الأمر بعد.</td></tr>'}</table>
  <div class="mbtns"><button class="ok" onclick="poMatRetSave('${id}')">حفظ</button><button class="sec" onclick="poView('${id}')">رجوع</button></div>`, true);
};
poMatRetSave = function (id) {
  const o = byId('porders', id); const ts = Date.now(); const ops = []; const waste = Object.assign({}, o.waste || {}); let ch = 0;
  $$('#mret tr[data-m]').forEach(tr => { const m = tr.dataset.m; const q = +$('.rq', tr).value || 0; const w = +$('.wq', tr).value || 0;
    if (q > 0) { const last = DB.matmoves.filter(x => x.ref === id && x.mat === m && x.kind === 'issue').pop(); ops.push(['matmoves', { id: uid('MM'), date: TODAY(), ts, mat: m, qty: q, kind: 'ret', ref: id, cost: last ? last.cost : 0, note: 'رد خامات زائدة سليمة من ' + o.no }]); ch++; }
    if (r3(w) !== r3(waste[m] || 0)) { waste[m] = r3(w); ch++; } });
  if (!ch) return toast('لم تُكتب كميات.', 1);
  ops.push(['porders', Object.assign({}, o, { waste, wasteTs: ts })]); putMany(ops); toast('تم حفظ المرتجع والهالك الفعلي للأمر ' + o.no + '.'); poView(id);
};
(function () { const base = poCloseO; poCloseO = function (id) { const o = byId('porders', id); if (!o.wasteTs && o.issued && !confirm('لم يُسجَّل الهالك الفعلي لهذا الأمر بعد. هل تريد إقفال الأمر بدون تسجيل الهالك؟\n(اضغط «إلغاء» ثم «رد الخامات الزائدة وتسجيل الهالك»)')) return; base(id); }; })();

/* ===== 3 و6 و7) تشغيل العامل بالوقت والماكينات ===== */
/* دقائق العمل الفعلية: داخل نافذة يوم العمل (من بداية اليوم لعدد ساعاته) بعد خصم البريك، ولا يُحسب الليل للأمر المفتوح.
   ما بعد نهاية اليوم يُحسب إضافيًّا فقط في يوم التسليم الفعلي (العامل سلّم بعد مواعيده) */
function jobDaySplit(j, day) {
  const s = j.start, e = j.end || Date.now(); const d0 = new Date(day + 'T00:00:00').getTime(); const ws = d0 + MFX().dayStart * 3600000, we = ws + MFX().workH * 3600000;
  const a = Math.max(s, ws), b = Math.min(e, we); let inn = b > a ? (b - a) / 60000 : 0; if (inn > 300) inn -= MFX().breakM; inn = Math.max(0, Math.min(inn, netDayMin()));
  let ot = 0; if (j.end && dstr(new Date(j.end)) === day && j.end > we) ot = (j.end - Math.max(we, s)) / 60000; if (j.end && s < ws && dstr(new Date(s)) === day) ot += (Math.min(ws, j.end) - s) / 60000;
  return { inn, ot: Math.max(0, ot) };
}
function jobMins(j, raw) {
  if (j.mins != null && !raw) return j.mins; const s = j.start, e = j.end || Date.now(); if (!s || e <= s) return 0;
  let tot = 0; for (let d = dstr(new Date(s)); d <= dstr(new Date(e)); d = addD(d, 1)) { const x = jobDaySplit(j, d); tot += x.inn + x.ot; }
  return Math.round(tot);
}
const jobCost = j => { const w = byId('workers', j.worker); return w && w.kind === 'in' && w.pay !== 'piece' ? r2(jobMins(j) / 60 * hourRate(w)) : 0; };
const jobOpen = j => !j.end;
function jobDayMins(wid, day) { return (DB.wjobs || []).filter(j => j.worker === wid && j.start < new Date(day + 'T00:00:00').getTime() + 864e5 && (j.end || Date.now()) > new Date(day + 'T00:00:00').getTime()).reduce((a, j) => { const x = jobDaySplit(j, day); return { inn: a.inn + x.inn, ot: a.ot + x.ot }; }, { inn: 0, ot: 0 }); }
const otSuggest = (wid, day) => { const x = jobDayMins(wid, day); const extra = x.ot + Math.max(0, x.inn - netDayMin()); return extra > 0 ? Math.round(extra / 30) / 2 : 0; };
function jobStart(poid) {
  const o = byId('porders', poid); const ws = DB.workers.filter(w => w.active !== 0 && w.kind === 'in' && w.pay !== 'piece');
  if (!ws.length) return toast('لا يوجد عمال يومية مسجلون. أضف العامل من شاشة العمال أولًا.', 1);
  const busy = new Set((DB.wjobs || []).filter(jobOpen).map(j => j.worker));
  modal('بدء تشغيل عامل على الأمر ' + o.no, `<div class="muted">لعمال اليومية الأساسيين في المكان: يُسجَّل وقت البدء والتسليم، ومنه يُحسب الوقت الفعلي وتكلفة العامل على الموديل والإضافي. العامل الخارجي (المساعدة وقت ضغط الشغل) يُسجَّل له الإنتاج بالقطعة.</div><div class="frm"><div><label>العامل *</label><select id="jW">${opts(ws.map(w => [w.id, w.name + ' – ' + w.job + (busy.has(w.id) ? ' (يعمل حاليًا على أمر آخر)' : '')]))}</select></div><div><label>رقم الماكينة</label><select id="jM">${opts((DB.machines || []).filter(m => m.active !== 0).map(m => [m.id, m.no + ' – ' + m.name]), '', '— بدون ماكينة —')}</select></div><div><label>المرحلة</label><select id="jS">${opts(STAGES(), o.stage === 'planned' ? 'cut' : (STAGES().some(s => s[0] === o.stage) ? o.stage : 'cut'))}</select></div><div><label>الموديل</label><input value="${esc(((byId('models', o.model) || {}).code || '') + ' – ' + nameOf('models', o.model))}" disabled></div><div><label>تاريخ ووقت البدء</label><input id="jT" type="datetime-local" value="${dtLocal(Date.now())}"></div></div><div class="mbtns"><button class="ok" onclick="jobStartSave('${poid}')">▶ بدء</button><button class="sec" onclick="machNew('${poid}')">+ ماكينة جديدة</button><button class="sec" onclick="poView('${poid}')">رجوع</button></div>`);
}
function jobStartSave(poid) { const o = byId('porders', poid); const j = { id: uid('WJ'), porder: poid, model: o.model, worker: $('#jW').value, machine: $('#jM').value, stage: $('#jS').value, start: tsFromLocal($('#jT').value), end: null, qty: 0, by: USER.id }; put('wjobs', j); toast('بدأ ' + nameOf('workers', j.worker) + ' العمل على ' + o.no + (j.machine ? ' على الماكينة ' + (byId('machines', j.machine) || {}).no : '') + '.'); poView(poid); }
function jobEnd(jid, back) {
  const j = byId('wjobs', jid); const o = byId('porders', j.porder); const est = jobMins(Object.assign({}, j, { end: Date.now(), mins: null }));
  modal('تسليم شغل العامل – ' + nameOf('workers', j.worker), `<div class="meta">الأمر <b>${esc(o.no)}</b> – ${esc(nameOf('models', o.model))} – المرحلة ${esc(stName(j.stage))} – بدأ ${esc(dtShow(j.start))}</div><div class="frm"><div><label>تاريخ ووقت التسليم</label><input id="jE" type="datetime-local" value="${dtLocal(Date.now())}" onchange="jobEndCalc('${jid}')"></div><div><label>عدد القطع المسلَّمة</label><input id="jQ" type="number" value="${Math.max(0, poQty(o) - poRecv(o))}"></div><div><label>وقت العمل الفعلي (بالدقائق)</label><input id="jMin" type="number" value="${est}"><small class="muted" id="jMinH">${fmtH(est)} بعد خصم البريك – يمكن تعديله</small></div><div><label>ملاحظات</label><input id="jN"></div></div><div class="mbtns"><button class="ok" onclick="jobEndSave('${jid}','${back || ''}')">⏹ تسليم وحفظ</button><button class="sec" onclick="${back === 'wk' ? `wkPage('${j.worker}')` : `poView('${j.porder}')`}">رجوع</button></div>`);
}
function jobEndCalc(jid) { const j = byId('wjobs', jid); const m = jobMins(Object.assign({}, j, { end: tsFromLocal($('#jE').value), mins: null })); $('#jMin').value = m; $('#jMinH').textContent = fmtH(m) + ' بعد خصم البريك – يمكن تعديله'; }
function jobEndSave(jid, back) { const j = byId('wjobs', jid); const end = tsFromLocal($('#jE').value); if (end <= j.start) return toast('وقت التسليم يجب أن يكون بعد وقت البدء.', 1); const auto = jobMins(Object.assign({}, j, { end, mins: null })); const mins = Math.max(0, Math.round(+$('#jMin').value || 0)); const nj = Object.assign({}, j, { end, qty: Math.round(+$('#jQ').value || 0), mins, manual: mins !== auto ? 1 : 0, note: $('#jN').value.trim() }); put('wjobs', nj); toast('تم تسليم الشغل: ' + fmtH(mins) + ' – تكلفة العامل على الأمر ' + money(jobCost(nj)) + ' ' + CUR); if (back === 'wk') wkPage(j.worker); else poView(j.porder); }
function machNew(back) { modal('ماكينة جديدة', formHTML([{ k: 'no', t: 'رقم الماكينة', req: 1 }, { k: 'name', t: 'النوع / الوصف', req: 1, def: 'ماكينة سنجر' }, { k: 'place', t: 'المكان', def: 'صالة الخياطة' }]) + `<div class="mbtns"><button class="ok" onclick="machSave('${back || ''}')">حفظ</button><button class="sec" onclick="${back ? `jobStart('${back}')` : 'closeM()'}">إلغاء</button></div>`); }
function machSave(back) { try { const o = readForm([{ k: 'no', req: 1, t: 'رقم الماكينة' }, { k: 'name', req: 1, t: 'النوع' }, { k: 'place' }]); if ((DB.machines || []).some(m => String(m.no) === String(o.no))) throw new Error('رقم الماكينة مستخدم من قبل.'); put('machines', Object.assign({ id: uid('MC'), active: 1 }, o)); toast('تمت إضافة الماكينة ' + o.no); if (back) jobStart(back); else { closeM(); render(); } } catch (e) { toast(e.message, 1); } }
/* تكلفة أمر التشغيل: الخامات (شاملة الهالك الفعلي) + أجور القطعة + وقت عمال اليومية + أجر المراحل التي لم تُسجَّل + غير المباشرة وبنود التكلفة */
poCost = function (o) {
  const mat = r2(-DB.matmoves.filter(m => m.ref === o.id).reduce((a, m) => a + m.qty * m.cost, 0));
  const logs = DB.wlog.filter(l => l.porder === o.id); const labor = r2(logs.filter(l => (byId('workers', l.worker) || {}).kind !== 'ext').reduce((a, l) => a + l.amount, 0));
  const extW = r2(logs.filter(l => (byId('workers', l.worker) || {}).kind === 'ext').reduce((a, l) => a + l.amount, 0));
  const jobs = (DB.wjobs || []).filter(j => j.porder === o.id); const timeLabor = r2(jobs.reduce((a, j) => a + jobCost(j), 0));
  const b = bomOf(o.model); const got = poRecv(o); const n = got || poQty(o);
  const seq = STAGES().map(x => x[0]); const cur = o.stage === 'done' || o.stage === 'closed' ? seq.length - 1 : seq.indexOf(o.stage);
  const dayLabor = r2(seq.filter((st, i) => i <= cur && !logs.some(l => l.stage === st) && !jobs.some(j => j.stage === st)).reduce((a, st) => a + (+((b || {}).labor || {})[st] || 0), 0) * n);
  const bc = bomCost(b); const oh = r2((bc.oh + bc.ext) * n);
  const wasteCost = r2(poMatSummary(o).reduce((a, r) => a + r.wcost, 0));
  const total = r2(mat + labor + extW + timeLabor + dayLabor + oh);
  return { mat, labor: r2(labor + extW), pieceIn: labor, extW, timeLabor, dayLabor, oh, wasteCost, total, unit: n ? r2(total / n) : 0 };
};
(function () {
  const base = poView;
  poView = function (id) {
    base(id); const o = byId('porders', id); if (!o) return; const box = $('#mbox'); const btns = box.querySelector('.mbtns'); if (!btns) return;
    const open = o.stage !== 'done' && o.stage !== 'closed'; const c = poCost(o);
    const h2 = box.querySelector('h2 span'); if (h2) h2.innerHTML = esc('أمر التشغيل ' + o.no) + ' ' + mImg(o.model, 34);
    const jobs = (DB.wjobs || []).filter(j => j.porder === id).sort((a, b) => a.start - b.start); const ws = summaryW(o);
    const ms = poMatSummary(o); const wt = ms.filter(r => r.waste > 0);
    const sec = document.createElement('div');
    sec.innerHTML = `<div class="kpis">${kpi('وقت عمال اليومية على الأمر', fmtH(jobs.reduce((a, j) => a + jobMins(j), 0)), 'تكلفتهم ' + money(c.timeLabor))}${kpi('ورش التشغيل الخارجي', money(c.extW))}${kpi('الهالك الفعلي', wt.length ? wt.map(r => num(r.waste) + ' ' + r.unit).join(' + ') : 'لم يُسجَّل', wt.length ? 'تكلفته ' + money(c.wasteCost) + ' – ' + wt.map(r => esc(r.name) + ' ' + r.pct + '%').join('، ') : 'يُسجَّل عند رد الخامات الزائدة', wt.length ? '' : 'r')}</div>
    <h4 style="margin:10px 0 4px">👷 تشغيل العمال على الأمر (الماكينة ووقت البدء والتسليم)</h4>${tableHTML([{ t: 'العامل', k: 'w' }, { t: 'الماكينة', k: 'm' }, { t: 'المرحلة', k: 's' }, { t: 'البدء', k: 'a' }, { t: 'التسليم', k: 'b' }, { t: 'الوقت', k: 't' }, { t: 'القطع', k: 'q' }, { t: 'التكلفة', k: 'c' }, { t: '', k: 'x' }], jobs.map(j => ({ w: nameOf('workers', j.worker), m: j.machine ? (byId('machines', j.machine) || {}).no || '' : '—', s: stName(j.stage), a: dtShow(j.start), b: j.end ? dtShow(j.end) : '⏳ يعمل الآن', t: fmtH(jobMins(j)), q: j.end ? num(j.qty) : '', c: money(jobCost(j)), x: '' })))}
    ${jobs.some(jobOpen) ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0">${jobs.filter(jobOpen).map(j => `<button class="sm" onclick="jobEnd('${j.id}')">⏹ تسليم شغل ${esc(nameOf('workers', j.worker))}</button>`).join('')}</div>` : ''}
    ${ws.length ? `<h4 style="margin:10px 0 4px">ملخص أجر كل عامل وورشة على هذا الأمر</h4>${tableHTML([{ t: 'العامل / الورشة', k: 'n' }, { t: 'نظام الأجر', k: 'k' }, { t: 'الوقت / القطع', k: 'q' }, { t: 'التكلفة على الأمر', k: 'v', m: 1 }], ws, { n: 'الإجمالي', v: r2(ws.reduce((a, x) => a + x.v, 0)) })}` : ''}`;
    btns.parentNode.insertBefore(sec, btns);
    btns.innerHTML = btns.innerHTML.replace('↩ رد خامات زائدة', '↩ رد الخامات الزائدة وتسجيل الهالك');
    if (open) btns.insertAdjacentHTML('afterbegin', `<button onclick="jobStart('${id}')">▶ بدء تشغيل عامل (بالوقت)</button>`);
    btns.insertAdjacentHTML('beforeend', `<button class="sec" onclick="costAnalysis('${o.model}')">🔍 تكلفة الموديل</button>`);
  };
})();
function summaryW(o) {
  const m = {}; const add = (w, k, q, v) => { const x = m[w] || (m[w] = { n: nameOf('workers', w), k, t: 0, pcs: 0, v: 0 }); x.t += q.t || 0; x.pcs += q.p || 0; x.v = r2(x.v + v); };
  (DB.wjobs || []).filter(j => j.porder === o.id).forEach(j => add(j.worker, 'يومية + وقت', { t: jobMins(j), p: j.qty }, jobCost(j)));
  DB.wlog.filter(l => l.porder === o.id).forEach(l => { const w = byId('workers', l.worker) || {}; add(l.worker, w.kind === 'ext' ? 'ورشة خارجية بالقطعة' : 'بالقطعة', { p: l.qty }, l.amount); });
  return Object.values(m).map(x => ({ n: x.n, k: x.k, q: (x.t ? fmtH(x.t) + ' – ' : '') + num(x.pcs) + ' قطعة', v: x.v }));
}
/* الإنتاج بالقطعة: الماكينة وتاريخ البدء والتسليم */
(function () {
  const base = poLabor;
  poLabor = function (id) {
    base(id); const f = $('#mbox .frm'); if (!f) return;
    f.insertAdjacentHTML('beforeend', `<div><label>رقم الماكينة</label><select id="lM">${opts((DB.machines || []).filter(m => m.active !== 0).map(m => [m.id, m.no + ' – ' + m.name]), '', '— بدون / ورشة خارجية —')}</select></div><div><label>تاريخ البدء</label><input id="lS" type="date" value="${(byId('porders', id) || {}).date || TODAY()}"></div>`);
    const d = $('#lD'); if (d && d.previousElementSibling) d.previousElementSibling.textContent = 'تاريخ التسليم / الاستلام من العامل';
    const mu = $('#mbox .muted'); if (mu) mu.textContent = 'للعامل الخارجي (المساعدة وقت ضغط الشغل) والورش الخارجية: يُحاسب بالقطعة. عمال اليومية الأساسيون يُسجَّل لهم «بدء تشغيل عامل (بالوقت)» من أمر التشغيل.';
  };
  poLaborSave = function (id) { const o = byId('porders', id); const q = Math.round(+$('#lQ').value || 0), rate = +$('#lR').value || 0; if (q <= 0) return toast('اكتب عدد القطع.', 1); const l = { id: uid('WL'), date: $('#lD').value || TODAY(), ts: Date.now(), worker: $('#lW').value, porder: id, model: o.model, stage: $('#lSt').value, qty: q, rate, amount: r2(q * rate), machine: $('#lM') ? $('#lM').value : '', start: $('#lS') ? $('#lS').value : '' }; put('wlog', l); toast('تم تسجيل ' + num(q) + ' قطعة لـ ' + nameOf('workers', l.worker) + ' = ' + money(l.amount) + ' ' + CUR); poView(id); };
})();
/* الحضور: الإضافي المقترح من وقت التشغيل */
attHTML = function () {
  const d = PSTATE.attD || TODAY(); const ws = DB.workers.filter(w => w.kind === 'in' && w.pay !== 'piece' && w.active !== 0);
  const rows = ws.map(w => { const a = DB.watt.find(x => x.date === d && x.worker === w.id) || {}; const sg = otSuggest(w.id, d); return `<tr data-w="${w.id}"><td>${esc(w.name)}<br><small class="muted">${esc(w.job)} – يومية ${money(w.wage)} – ساعة الإضافي ${money(w.otRate || 0)}</small></td><td><select class="as">${opts([['p', 'حاضر'], ['h', 'نصف يوم'], ['a', 'غائب']], a.st || 'p')}</select></td><td><input class="ao" type="number" step="any" value="${a.id ? a.ot || 0 : sg}" style="width:70px">${sg ? `<br><small style="color:#8a5a00">مقترح من وقت التشغيل: ${num(sg)} س</small>` : ''}</td><td><select class="ah">${opts([['0', 'لا'], ['1', 'نعم']], String(a.sahra || 0))}</select></td><td>${a.id ? money(a.amount) : '<span class="muted">لم يُسجَّل</span>'}</td></tr>`; }).join('');
  return `<div class="card"><div class="tbar"><b>الحضور والانصراف والإضافي والسهرات</b><input type="date" value="${d}" onchange="PSTATE.attD=this.value;render()" style="max-width:170px"><button class="sm ok" onclick="attSave('${d}')">حفظ حضور اليوم</button></div><table class="t" id="att"><tr><th>العامل</th><th>الحضور</th><th>ساعات إضافي</th><th>سهرة</th><th>مستحق اليوم</th></tr>${rows}</table><div class="muted" style="margin-top:6px">يوم العمل ${num(MFX().workH)} ساعات منها ${num(MFX().breakM)} دقيقة بريك = ${fmtH(netDayMin())} عمل فعلي. الإضافي المقترح = وقت التشغيل المسجل على أوامر التشغيل بعد ساعات اليوم. مستحق اليوم = اليومية (أو نصفها) + ساعات الإضافي × أجر ساعة الإضافي للعامل + أجر السهرة.</div></div>`;
};
function hoursCard() { const m = MFX(); return `<div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><b>⏱️ ساعات العمل اليومية:</b><span>${num(m.workH)} ساعات تبدأ ${num(m.dayStart)}:00، منها ${num(m.breakM)} دقيقة بريك = <b>${fmtH(netDayMin())}</b> عمل فعلي</span><span class="muted">أجر ساعة اليومية = اليومية ÷ ${num(netDayMin() / 60)}</span><button class="sm" onclick="hoursEdit()">تعديل ساعات العمل</button></div>`; }
function hoursEdit() { const m = MFX(); modal('ساعات العمل اليومية', `<div class="frm"><div><label>عدد ساعات يوم العمل (شامل البريك)</label><select id="hW">${opts([8, 9, 10, 11, 12].map(x => [x, x + ' ساعات']), m.workH)}</select></div><div><label>أو اكتب عددًا آخر</label><input id="hW2" type="number" step="0.5" placeholder="مثال 9.5"></div><div><label>مدة البريك (بالدقائق)</label><input id="hB" type="number" value="${m.breakM}"></div><div><label>بداية يوم العمل (الساعة)</label><select id="hS">${opts([6, 7, 8, 9, 10, 11, 12].map(x => [x, (x > 12 ? x - 12 : x) + ':00 ' + (x < 12 ? 'صباحًا' : 'ظهرًا')]), m.dayStart)}</select></div><div><label>أجر ساعة الإضافي الافتراضي للعامل الجديد</label><input id="hO" type="number" step="any" value="${m.otRate}"></div></div><div class="muted">مثال: يوم 9 ساعات منها ساعة بريك = 8 ساعات عمل فعلي. أجر ساعة الإضافي يحدده المدير لكل عامل من بيانات العامل.</div><div class="mbtns"><button class="ok" onclick="hoursSave()">حفظ</button><button class="sec" onclick="closeM()">إلغاء</button></div>`); }
function hoursSave() { const w = +$('#hW2').value || +$('#hW').value; const b = Math.max(0, +$('#hB').value || 0); if (!(w > 0 && w <= 16)) return toast('عدد ساعات غير صحيح.', 1); if (b >= w * 60) return toast('مدة البريك أكبر من يوم العمل.', 1); const mf = Object.assign({}, MF(), { workH: w, breakM: b, dayStart: +$('#hS').value || 8, otRate: +$('#hO').value || MF().otRate }); put('settings', Object.assign({}, S(), { mfg: mf })); closeM(); toast('تم حفظ ساعات العمل: ' + w + ' ساعات منها ' + b + ' دقيقة بريك.'); render(); }
(function () { const base = R.settings; R.settings = () => base().replace('<div class="grid g2">', hoursCard() + '<div class="grid g2">'); })();
/* شاشة العمال: صفحة العامل والماكينات وساعات العمل */
(function () {
  const base = R.workers;
  R.workers = () => {
    const tab = PSTATE.wtab || 'list'; let html;
    if (tab === 'mach') { PSTATE.wtab = 'list'; html = base(); PSTATE.wtab = 'mach'; const t = html.slice(0, html.indexOf('</div>') + 6); html = t + machinesHTML(); }
    else html = base();
    html = html.replace('<div class="tabs">', `<div class="tabs">`).replace(/(<div class="tabs">[\s\S]*?)(<\/div>)/, (a, x, y) => x + `<button class="${tab === 'mach' ? 'on' : ''}" onclick="PSTATE.wtab='mach';render()">الماكينات</button>` + y);
    if (tab === 'mach') html = html.replace(/class="on"(?=[^>]*PSTATE\.wtab='list')/, 'class=""');
    html = html.replace(/<button class="sm sec" onclick="wkStmt\('([^']+)'\)">كشف<\/button>/g, `<button class="sm" onclick="wkPage('$1')" title="أوامر التشغيل المنتهية والمفتوحة والوقت وأجر الفترة">صفحة العامل</button> <button class="sm sec" onclick="wkStmt('$1')">كشف</button>`);
    return hoursCard() + html;
  };
})();
function machinesHTML() {
  const rows = (DB.machines || []).map(m => { const cur = (DB.wjobs || []).find(j => j.machine === m.id && jobOpen(j)); const mins = (DB.wjobs || []).filter(j => j.machine === m.id && j.start >= Date.now() - 30 * 864e5).reduce((a, j) => a + jobMins(j), 0); return { ...m, st: cur ? nameOf('workers', cur.worker) + ' – ' + ((byId('porders', cur.porder) || {}).no || '') : '', u: fmtH(mins) }; });
  return dtable('mach', 'الماكينات', [{ t: 'رقم الماكينة', k: 'no' }, { t: 'النوع / الوصف', k: 'name' }, { t: 'المكان', k: 'place' }, { t: 'تعمل الآن', k: 'st', f: r => r.st ? badge(r.st, 'y') : '<span class="muted">متوقفة</span>' }, { t: 'تشغيل آخر 30 يومًا', k: 'u' }, { t: 'الحالة', k: 'active', f: r => r.active !== 0 ? 'في الخدمة' : 'خارج الخدمة' }, { t: '', f: r => `<button class="sm sec" onclick="put('machines',Object.assign({},byId('machines','${r.id}'),{active:${r.active !== 0 ? 0 : 1}}));render()">${r.active !== 0 ? 'إيقاف' : 'تشغيل'}</button>` }], rows, { btns: `<button class="sm" onclick="machNew()">+ ماكينة</button>` });
}
/* صفحة العامل */
function wkPage(wid, from, to) {
  const w = byId('workers', wid); if (!w) return; const td = TODAY(); from = from || PSTATE.wkF || td.slice(0, 8) + '01'; to = to || PSTATE.wkT || td; PSTATE.wkF = from; PSTATE.wkT = to;
  const inP = d => d >= from && d <= to; const dOf = ts => dstr(new Date(ts));
  const jobs = (DB.wjobs || []).filter(j => j.worker === wid); const openJ = jobs.filter(jobOpen); const doneJ = jobs.filter(j => j.end && inP(dOf(j.end)));
  const logs = DB.wlog.filter(l => l.worker === wid && inP(l.date)); const att = DB.watt.filter(a => a.worker === wid && inP(a.date));
  const pays = DB.wpays.filter(p => p.worker === wid && inP(p.date));
  const mins = doneJ.reduce((a, j) => a + jobMins(j), 0) + openJ.reduce((a, j) => a + jobMins(j), 0);
  const days = att.filter(a => a.st !== 'a').reduce((a, x) => a + (x.st === 'h' ? 0.5 : 1), 0); const ot = att.reduce((a, x) => a + (+x.ot || 0), 0);
  const earnAtt = r2(att.reduce((a, x) => a + x.amount, 0)), earnPc = r2(logs.reduce((a, x) => a + x.amount, 0)), paid = r2(pays.reduce((a, x) => a + x.amount, 0));
  const ordersDone = new Set(doneJ.map(j => j.porder).concat(logs.map(l => l.porder))).size;
  const pay = { day: 'يومية + وقت', piece: 'بالقطعة', both: 'يومية + قطعة' }[w.pay] || w.pay;
  const jrow = j => { const o = byId('porders', j.porder) || {}; const m = byId('models', o.model) || {}; return { o: o.no || '', md: (m.code ? m.code + ' – ' : '') + (m.name || ''), mc: j.machine ? (byId('machines', j.machine) || {}).no || '' : '—', s: stName(j.stage), a: dtShow(j.start), b: j.end ? dtShow(j.end) : '⏳ يعمل الآن', t: fmtH(jobMins(j)), q: j.end ? num(j.qty) : '', c: money(jobCost(j)), id: j.id }; };
  const cols = [{ t: 'أمر التشغيل', k: 'o' }, { t: 'الموديل', k: 'md' }, { t: 'الماكينة', k: 'mc' }, { t: 'المرحلة', k: 's' }, { t: 'البدء', k: 'a' }, { t: 'التسليم', k: 'b' }, { t: 'الوقت', k: 't' }, { t: 'القطع', k: 'q' }, { t: 'تكلفة الوقت', k: 'c' }];
  const body = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><div style="flex:1"><b style="font-size:16px">${esc(w.name)}</b> <span class="muted">– ${esc(w.job)} – ${w.kind === 'ext' ? 'ورشة / عامل خارجي' : 'عامل أساسي بالمكان'} – نظام الأجر: ${esc(pay)}</span><div class="muted">اليومية ${money(w.wage)} – أجر الساعة ${money(hourRate(w))} – ساعة الإضافي ${money(w.otRate || 0)} – السهرة ${money(w.sahraRate || 0)}</div></div><label style="margin:0">من</label><input type="date" id="wkF" value="${from}" style="max-width:150px"><label style="margin:0">إلى</label><input type="date" id="wkT" value="${to}" style="max-width:150px"><button class="sm" onclick="wkPage('${wid}',$('#wkF').value,$('#wkT').value)">عرض الفترة</button></div>
  <div class="kpis">${kpi('أوامر تحت التنفيذ الآن', num(new Set(openJ.map(j => j.porder)).size))}${kpi('أوامر نفّذها في الفترة', num(ordersDone))}${kpi('وقت التشغيل في الفترة', fmtH(mins))}${kpi('أيام الحضور', num(days), 'إضافي ' + num(ot) + ' ساعة')}${kpi('أجره عن الفترة', money(r2(earnAtt + earnPc)), 'يومية وإضافي ' + money(earnAtt) + (earnPc ? ' + قطعة ' + money(earnPc) : ''))}${kpi('المصروف له في الفترة', money(paid), 'الرصيد المستحق الآن ' + money(workerBal(wid)), workerBal(wid) > 0 ? 'r' : '')}</div>
  <h4 style="margin:10px 0 4px">⏳ أوامر التشغيل اللي بينفذها حاليًا</h4>${tableHTML(cols, openJ.map(jrow))}${openJ.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0">${openJ.map(j => `<button class="sm" onclick="jobEnd('${j.id}','wk')">⏹ تسليم ${esc((byId('porders', j.porder) || {}).no || '')}</button>`).join('')}</div>` : ''}
  <h4 style="margin:10px 0 4px">✅ أوامر التشغيل اللي نفّذها في الفترة (بالوقت)</h4>${tableHTML(cols, doneJ.map(jrow), { o: 'الإجمالي', t: fmtH(doneJ.reduce((a, j) => a + jobMins(j), 0)), c: money(r2(doneJ.reduce((a, j) => a + jobCost(j), 0))) })}
  ${logs.length ? `<h4 style="margin:10px 0 4px">🧵 الإنتاج بالقطعة في الفترة</h4>${tableHTML([{ t: 'التاريخ', k: 'date' }, { t: 'أمر التشغيل', k: 'o' }, { t: 'الموديل', k: 'md' }, { t: 'الماكينة', k: 'mc' }, { t: 'المرحلة', k: 's' }, { t: 'البدء', k: 'start' }, { t: 'القطع', k: 'qty', n: 1 }, { t: 'أجر القطعة', k: 'rate', m: 1 }, { t: 'المستحق', k: 'amount', m: 1 }], logs.map(l => { const o = byId('porders', l.porder) || {}; const m = byId('models', o.model) || {}; return { ...l, o: o.no || '', md: (m.code ? m.code + ' – ' : '') + (m.name || ''), mc: l.machine ? (byId('machines', l.machine) || {}).no || '' : '—', s: stName(l.stage) }; }), { date: 'الإجمالي', qty: logs.reduce((a, l) => a + l.qty, 0), amount: earnPc })}` : ''}
  <div class="mbtns"><button onclick="openPrint('صفحة العامل ${esc(w.name)}',companyBlock()+'<h2>صفحة العامل: ${esc(w.name)} – من ${from} إلى ${to}</h2>'+$('#mbox').innerHTML.replace(/<h2[\\s\\S]*?<\\/h2>/,'').replace(/<div class=&quot;mbtns&quot;[\\s\\S]*$/,''))">🖨 طباعة</button><button onclick="wkPay('${wid}')">سداد أجر / سلفة</button><button class="sec" onclick="wkStmt('${wid}')">كشف الحساب</button><button class="sec" onclick="closeM()">إغلاق</button></div>`;
  modal('صفحة العامل: ' + w.name, body, true);
}
/* بيانات العامل: توضيح نظام الأجر */
const WK_F2 = () => WK_F().map(f => f.k === 'pay' ? Object.assign({}, f, { t: 'نظام الأجر', opts: [['day', 'يومية + وقت (عامل أساسي بالمكان)'], ['piece', 'بالقطعة (عامل خارجي / مساعدة)'], ['both', 'يومية + قطعة']] }) : f.k === 'otRate' ? Object.assign({}, f, { t: 'أجر ساعة الإضافي لهذا العامل (يحدده المدير)' }) : f);
wkNew = function (id) { mfgEnsure(); const d = id ? byId('workers', id) : null; crudModal('workers', d ? 'تعديل بيانات' : 'عامل / ورشة جديدة', WK_F2(), d || { id: nextNo('workers', 'W', 2), active: 1, start: TODAY() }); };

/* ===== 5) الخامات: كود داخلي وأكثر من مورد ===== */
const UNITS = [['متر', 'متر'], ['كجم', 'كيلوجرام (وزن)'], ['جرام', 'جرام (وزن)'], ['قطعة', 'قطعة'], ['بكرة', 'بكرة'], ['ياردة', 'ياردة']];
matNew = function (id) {
  mfgEnsure(); const d = id ? byId('materials', id) : null; const m = d || { id: nextMatId(), active: 1, unit: 'متر', cat: 'fabric', sups: [] };
  const sups = (m.sups && m.sups.length) ? m.sups : (m.sup ? [{ sup: m.sup, sname: m.name, scode: '', last: m.cost }] : []);
  modal(d ? 'تعديل خامة: ' + m.name : 'خامة جديدة', `<div class="frm"><div style="grid-column:span 2"><label>اسم الخامة (عندنا) *</label><input id="mN" value="${esc(m.name || '')}"></div><div><label>الكود الداخلي *</label><input id="mC" value="${esc(m.code || '')}" placeholder="مثال: QM-KR-01"></div>
  <div><label>النوع</label><select id="mK">${opts([['fabric', 'أقمشة وخيوط'], ['acc', 'إكسسوارات ومستلزمات']], m.cat)}</select></div><div><label>وحدة القياس وحساب التكلفة</label><select id="mU">${opts(UNITS, m.unit)}</select></div><div><label>حد الطلب</label><input id="mMin" type="number" step="any" value="${m.min || 0}"></div><div><label>متوسط التكلفة الحالي للوحدة</label><input id="mCost" type="number" step="any" value="${m.cost || 0}" ${d ? 'disabled' : ''}></div></div>
  <h4 style="margin:12px 0 4px">الموردون لهذه الخامة – كل مورد باسمه وكوده</h4><table class="t" id="mSups"><tr><th>المورد</th><th>اسم الخامة عند المورد</th><th>كود المورد</th><th>آخر سعر</th><th></th></tr></table><button class="sm sec" onclick="matSupLine()">+ مورد</button>
  <div class="muted" style="margin-top:6px">في فاتورة شراء الخامات تبحث عن الخامة باسم المورد أو بكوده هو، ويربطها النظام بخامتك الداخلية فيبقى الرصيد ومتوسط التكلفة واحدًا مهما اختلف المورد.</div>
  <div class="mbtns"><button class="ok" onclick="matSave('${m.id}',${d ? 1 : 0})">حفظ</button><button class="sec" onclick="closeM()">إلغاء</button></div>`, true);
  sups.forEach(s => matSupLine(s)); if (!sups.length) matSupLine();
};
function nextMatId() { let n = (DB.materials || []).length + 1; let id; do { id = 'MX' + pad(n++, 3); } while (byId('materials', id)); return id; }
function matSupLine(s) { s = s || {}; const tr = document.createElement('tr'); tr.innerHTML = `<td><select class="ss">${opts(LS('suppliers'), s.sup, '— اختر —')}</select></td><td><input class="sn" value="${esc(s.sname || '')}"></td><td><input class="sc" value="${esc(s.scode || '')}" style="width:110px"></td><td><input class="sl" type="number" step="any" value="${s.last || ''}" style="width:90px"></td><td><button class="sm bad" onclick="this.closest('tr').remove()">✕</button></td>`; $('#mSups').appendChild(tr); }
function matSave(id, isEdit) {
  try {
    const name = $('#mN').value.trim(), code = $('#mC').value.trim(); if (!name) throw new Error('يرجى إدخال: اسم الخامة'); if (!code) throw new Error('يرجى إدخال: الكود الداخلي');
    const dup = DB.materials.find(x => (x.code || '').toLowerCase() === code.toLowerCase() && x.id !== id); if (dup) throw new Error('الكود ' + code + ' مستخدم للخامة: ' + dup.name);
    const sups = $$('#mSups tr').slice(1).map(tr => ({ sup: $('.ss', tr).value, sname: $('.sn', tr).value.trim(), scode: $('.sc', tr).value.trim(), last: +$('.sl', tr).value || 0 })).filter(s => s.sup);
    const old = byId('materials', id) || { id, active: 1 };
    const m = Object.assign({}, old, { name, code, cat: $('#mK').value, unit: $('#mU').value, min: +$('#mMin').value || 0, sups, sup: sups[0] ? sups[0].sup : '' }); if (!isEdit) m.cost = +$('#mCost').value || (sups[0] ? sups[0].last : 0);
    put('materials', m); closeM(); toast('تم حفظ الخامة ' + code + ' – ' + name + ' (' + sups.length + ' مورد).'); render();
  } catch (e) { toast(e.message, 1); }
}
(function () {
  const base = R.materials;
  R.materials = () => {
    const tab = PSTATE.mtab || 'bal'; const html = base(); if (tab !== 'bal') return html; const ms = matStocks();
    const head = html.slice(0, html.indexOf('<div class="kpis">'));
    const rows = DB.materials.map(m => ({ ...m, catn: m.cat === 'fabric' ? 'أقمشة وخيوط' : 'إكسسوارات', q: ms[m.id] || 0, val: r2((ms[m.id] || 0) * m.cost), sn: (m.sups || []).length ? m.sups.map(s => nameOf('suppliers', s.sup) + (s.scode ? ' [' + s.scode + ']' : '')).join('، ') : nameOf('suppliers', m.sup) }));
    const btns = `<button class="sm" onclick="matNew()">+ خامة جديدة</button> <button class="sm" onclick="mgNew()">+ فاتورة شراء خامات</button> <button class="sm sec" onclick="matAdj()">تسوية جرد</button>`;
    return head + `<div class="kpis">${kpi('عدد الخامات', num(rows.length))}${kpi('قيمة رصيد الخامات', money(r2(rows.reduce((a, r) => a + r.val, 0))))}${kpi('تحت حد الطلب', num(rows.filter(r => r.q < r.min).length), '', rows.some(r => r.q < r.min) ? 'r' : '')}</div>`
      + dtable('mats', 'أرصدة الخامات والإكسسوارات', [{ t: 'الكود الداخلي', k: 'code', f: r => `<b>${esc(r.code || r.id)}</b>` }, { t: 'الخامة', k: 'name' }, { t: 'النوع', k: 'catn' }, { t: 'الوحدة', k: 'unit' }, { t: 'الرصيد', k: 'q', f: r => `<b style="color:${r.q < r.min ? '#c62828' : 'inherit'}">${num(r.q)}</b>` }, { t: 'حد الطلب', k: 'min', n: 1 }, { t: 'متوسط التكلفة', k: 'cost', m: 1 }, { t: 'القيمة', k: 'val', m: 1 }, { t: 'الموردون [كود المورد]', k: 'sn' }, { t: '', f: r => `<button class="sm sec" onclick="matNew('${r.id}')">تعديل</button>` }], rows, { btns, foot: { val: r2(rows.reduce((a, r) => a + r.val, 0)) } });
  };
})();
/* فاتورة شراء الخامات: البحث باسم المورد أو كوده */
function matOptsFor(sup, q) {
  q = (q || '').trim().toLowerCase(); const list = DB.materials.filter(m => m.active !== 0).map(m => { const s = (m.sups || []).find(x => x.sup === sup); const lbl = s ? (s.scode ? '[' + s.scode + '] ' : '') + (s.sname || m.name) + ' ← ' + (m.code || m.id) + ' ' + m.name : (m.code ? m.code + ' – ' : '') + m.name; return [m.id, lbl, s ? 0 : 1, s ? s.last : 0]; });
  return list.filter(x => !q || x[1].toLowerCase().includes(q)).sort((a, b) => a[2] - b[2]);
}
(function () {
  const base = mgNew;
  mgNew = function () {
    base(); const s = $('#mgSup'); if (!s) return; s.setAttribute('onchange', 'mgRelabel()');
    $('#mgl').insertAdjacentHTML('beforebegin', `<div style="margin-top:8px"><input id="mgQ" placeholder="🔍 ابحث عن الخامة باسم المورد أو بكود المورد أو بكودنا الداخلي" oninput="mgRelabel()"></div>`); mgRelabel();
  };
  mgLine = function () { const sup = $('#mgSup') ? $('#mgSup').value : ''; const L = matOptsFor(sup, $('#mgQ') ? $('#mgQ').value : ''); const tr = document.createElement('tr'); tr.innerHTML = `<td><select class="lm" onchange="mgPrice(this)">${opts(L.map(x => [x[0], x[1]]))}</select></td><td><input class="lq" type="number" value="1" style="width:90px" oninput="mgTot()"></td><td><input class="lp" type="number" step="any" style="width:90px" oninput="mgTot()"></td><td class="lt"></td><td><button class="sm bad" onclick="this.closest('tr').remove();mgTot()">✕</button></td>`; $('#mgl').appendChild(tr); mgPrice($('.lm', tr)); };
  const baseSave = mgSave;
  mgSave = function () {
    const sup = $('#mgSup').value; const lines = $$('#mgl tr').slice(1).map(tr => [$('.lm', tr).value, +$('.lq', tr).value, +$('.lp', tr).value]).filter(l => l[0] && l[1] > 0);
    const n0 = DB.mgrns.length; baseSave(); if (DB.mgrns.length === n0) return;
    const ops = []; lines.forEach(([m, , p]) => { const md = byId('materials', m); if (!md) return; const sups = (md.sups || (md.sup ? [{ sup: md.sup, sname: md.name, scode: '', last: md.cost }] : [])).map(x => Object.assign({}, x)); const s = sups.find(x => x.sup === sup); if (s) s.last = p; else sups.push({ sup, sname: md.name, scode: '', last: p }); ops.push(['materials', Object.assign({}, md, { sups })]); });
    if (ops.length) putMany(ops);
  };
})();
function mgPrice(sel) { const tr = sel.closest('tr'); const md = byId('materials', sel.value) || {}; const s = (md.sups || []).find(x => x.sup === $('#mgSup').value); $('.lp', tr).value = s && s.last ? s.last : md.cost || 0; mgTot(); }
function mgRelabel() { const sup = $('#mgSup').value; const supCh = window._mgSup !== sup; window._mgSup = sup; const L = matOptsFor(sup, $('#mgQ') ? $('#mgQ').value : ''); $$('#mgl .lm').forEach(sel => { const v = sel.value; sel.innerHTML = opts(L.map(x => [x[0], x[1]]), v); if (!L.some(x => x[0] === v) && L[0]) { sel.value = L[0][0]; mgPrice(sel); } else if (supCh) mgPrice(sel); }); }

/* ===== 8) تحليل التكلفة: جاءت من أين؟ ===== */
function costAnalysis(mid) {
  const m = byId('models', mid); if (!m) return; const b = bomOf(mid); const c = bomCost(b);
  const orders = DB.porders.filter(o => o.model === mid && o.issued);
  const tot = { n: 0, mat: 0, waste: 0, pc: 0, ext: 0, time: 0, day: 0, oh: 0, total: 0 };
  const ord = orders.map(o => { const k = poCost(o); const n = poRecv(o) || poQty(o); tot.n += n; tot.mat += k.mat; tot.waste += k.wasteCost; tot.pc += k.pieceIn; tot.ext += k.extW; tot.time += k.timeLabor; tot.day += k.dayLabor; tot.oh += k.oh; tot.total += k.total; return { no: o.no, d: o.date, st: stName(o.stage), n, mat: k.mat, w: k.wasteCost, lab: r2(k.pieceIn + k.timeLabor + k.dayLabor), ext: k.extW, oh: k.oh, total: k.total, unit: k.unit }; });
  Object.keys(tot).forEach(k => tot[k] = r2(tot[k])); const act = tot.n ? r2(tot.total / tot.n) : 0;
  const matAgg = {}; orders.forEach(o => poMatSummary(o).forEach(r => { const x = matAgg[r.mat] || (matAgg[r.mat] = { n: r.name, u: r.unit, iss: 0, ret: 0, w: 0, v: 0 }); x.iss += r.iss; x.ret += r.ret; x.w += r.waste; x.v += r2((r.iss - r.ret) * r.cost); }));
  const wk = {}; orders.forEach(o => summaryW(o).forEach(x => { const y = wk[x.n] || (wk[x.n] = { n: x.n, k: x.k, v: 0, o: 0 }); y.v = r2(y.v + x.v); y.o++; }));
  const planRows = b ? [].concat(b.lines.map(([mt, q]) => { const md = byId('materials', mt) || {}; return { a: '🧵 ' + (md.name || mt), b: num(q) + ' ' + (md.unit || '') + ' × ' + money(md.cost || 0) + ' + هالك ' + num(b.waste) + '%', c: r2(q * (1 + (+b.waste || 0) / 100) * (md.cost || 0)) }; }), STAGES().filter(([k]) => +(b.labor || {})[k]).map(([k, l]) => ({ a: '👷 أجر ' + l, b: 'للقطعة', c: +b.labor[k] })), c.extList.map(x => ({ a: '➕ ' + x[0], b: x[1] === 'pct' ? num(x[2]) + '% من التكلفة المباشرة' : 'مبلغ للقطعة', c: x[3] })), +b.oh ? [{ a: '➕ مصاريف غير مباشرة', b: 'للقطعة', c: +b.oh }] : []) : [];
  const body = `<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px">${mImg(mid, 76)}<div style="flex:1"><b style="font-size:16px">${esc((m.code ? m.code + ' – ' : '') + m.name)}</b> ${m.mfg ? badge('مصنّع في الورشة', 'g') : badge('مشترى جاهز', 'b')}<div class="muted">${esc(m.desc || '')}</div></div></div>`
    + (m.mfg ? `<div class="kpis">${kpi('التكلفة المخططة للقطعة', money(c.total), 'من صفحة التكاليف')}${kpi('التكلفة الفعلية للقطعة', act ? money(act) : '—', tot.n ? 'من ' + num(orders.length) + ' أمر تشغيل – ' + num(tot.n) + ' قطعة' : 'لا توجد أوامر تشغيل منفّذة بعد', act > c.total * 1.05 ? 'r' : '')}${kpi('الفرق للقطعة', act ? money(r2(act - c.total)) : '—', act ? (act > c.total ? 'أعلى من المخطط' : 'أقل من أو يساوي المخطط') : '')}${kpi('سعر مكاتب الجملة / القطاعي', money(m.wp) + ' / ' + money(m.price), act && m.wp ? 'ربح الجملة الفعلي ' + Math.round(100 * (m.wp - act) / act) + '%' : '')}</div>
    <h4 style="margin:10px 0 4px">① التكلفة المخططة للقطعة (صفحة التكاليف)</h4>${b ? tableHTML([{ t: 'البند', k: 'a' }, { t: 'الأساس', k: 'b' }, { t: 'للقطعة', k: 'c', m: 1 }], planRows, { a: 'الإجمالي', c: c.total }) : '<div class="muted">لم تُسجَّل تكاليف هذا الموديل بعد.</div>'}
    <h4 style="margin:10px 0 4px">② التكلفة الفعلية من أوامر التشغيل</h4>${tableHTML([{ t: 'أمر التشغيل', k: 'no' }, { t: 'التاريخ', k: 'd' }, { t: 'الحالة', k: 'st' }, { t: 'القطع', k: 'n', n: 1 }, { t: 'الخامات (شامل الهالك)', k: 'mat', m: 1 }, { t: 'منها الهالك', k: 'w', m: 1 }, { t: 'أجور الورشة', k: 'lab', m: 1 }, { t: 'تشغيل لدى الغير', k: 'ext', m: 1 }, { t: 'بنود أخرى', k: 'oh', m: 1 }, { t: 'الإجمالي', k: 'total', m: 1 }, { t: 'تكلفة القطعة', k: 'unit', m: 1 }], ord, { no: 'الإجمالي', n: tot.n, mat: tot.mat, w: tot.waste, lab: r2(tot.pc + tot.time + tot.day), ext: tot.ext, oh: tot.oh, total: tot.total, unit: act })}
    <div class="grid" style="grid-template-columns:1fr 1fr;gap:12px"><div><h4 style="margin:10px 0 4px">③ الخامات: المصروف والمرتجع والهالك</h4>${tableHTML([{ t: 'الخامة', k: 'n' }, { t: 'المصروف', k: 'i' }, { t: 'المرتجع', k: 'r' }, { t: 'الهالك الفعلي', k: 'w' }, { t: 'التكلفة', k: 'v', m: 1 }], Object.values(matAgg).map(x => ({ n: x.n, i: num(r3(x.iss)) + ' ' + x.u, r: num(r3(x.ret)), w: x.w ? num(r3(x.w)) + ' ' + x.u + ' (' + r2(100 * x.w / Math.max(1e-9, x.iss - x.ret)) + '%)' : '—', v: x.v })))}</div>
    <div><h4 style="margin:10px 0 4px">④ كل عامل وورشة اشتغل على الموديل</h4>${tableHTML([{ t: 'العامل / الورشة', k: 'n' }, { t: 'نظام الأجر', k: 'k' }, { t: 'عدد الأوامر', k: 'o', n: 1 }, { t: 'تكلفته على الموديل', k: 'v', m: 1 }], Object.values(wk), { n: 'الإجمالي', v: r2(Object.values(wk).reduce((a, x) => a + x.v, 0)) })}${tot.day ? `<div class="muted">أجور مراحل لم يُسجَّل لها وقت أو قطعة محمّلة من صفحة التكاليف: ${money(tot.day)}</div>` : ''}</div></div>`
      : `<div class="kpis">${kpi('تكلفة الشراء للقطعة', m.cost ? money(m.cost) : 'لم تُحدد')}${kpi('المورد', esc(nameOf('suppliers', m.sup) || '—'))}${kpi('سعر مكاتب الجملة', money(m.wp), m.cost && m.wp ? 'ربح ' + Math.round(100 * (m.wp - m.cost) / m.cost) + '%' : '')}${kpi('سعر القطاعي', money(m.price), m.cost && m.price ? 'ربح ' + Math.round(100 * (m.price - m.cost) / m.cost) + '%' : '')}</div><div class="muted">موديل مشترى جاهزًا: التكلفة هي سعر الشراء من المورد، ومتوسط تكلفة كل قطعة يتحدث آليًّا مع كل فاتورة شراء.</div>`);
  modal('التكلفة جاءت من أين؟ – ' + m.name, body + `<div class="mbtns"><button onclick="openPrint('تحليل تكلفة ${esc(m.name)}',companyBlock()+'<h2>تحليل تكلفة الموديل ${esc((m.code || '') + ' ' + m.name)}</h2>'+$('#mbox').innerHTML.replace(/<h2[\\s\\S]*?<\\/h2>/,'').replace(/<div class=&quot;mbtns&quot;[\\s\\S]*$/,''))">🖨 طباعة</button>${m.mfg ? `<button class="sec" onclick="bomEdit('${mid}')">💰 التكاليف والتسعير</button>` : `<button class="sec" onclick="modelEdit('${mid}')">تعديل التكلفة والأسعار</button>`}<button class="sec" onclick="closeM()">إغلاق</button></div>`, true);
}

/* ===== 11) الصورة في كارتة التشغيل المطبوعة ===== */
(function () { const base = poPrint; poPrint = function (id) { const o = byId('porders', id); const src = mImgSrc(o.model); if (!src) return base(id); const op = openPrint; openPrint = (t, body, x) => { openPrint = op; const m = byId('models', o.model) || {}; return op(t, body.replace(/(<div class="meta">)/, `<div style="display:flex;gap:12px;align-items:center"><img src="${src}" style="width:120px;height:120px;object-fit:cover;border-radius:8px;border:1px solid #ccc"><div style="flex:1">$1`).replace(/(<\/div>)(<table)/, `$1<div>كود الموديل: <b>${esc(m.code || o.model)}</b>${m.desc ? ' – ' + esc(m.desc) : ''}</div></div></div>$2`), x); }; try { base(id); } finally { openPrint = op; } }; })();

/* ===== المساعد الذكي: أسئلة الإضافات الجديدة ===== */
(window.DEEB_EXTRA_TASKS || (window.DEEB_EXTRA_TASKS = [])).push(
  { title: 'إضافة موديل جديد من داخل أمر التشغيل', q: ['صنف جديد', 'موديل جديد من امر التشغيل', 'اضيف صنف', 'اضافه موديل'], pages: ['porders'], steps: ['افتح شاشة «{page}» واضغط «+ أمر تشغيل جديد».', 'اضغط زر «+ صنف جديد» بجوار خانة الموديل.', 'اكتب الاسم والكود الداخلي والوصف والمقاسات والألوان وأضف الصورة، ثم اضغط «حفظ والرجوع لأمر التشغيل».'] },
  { title: 'تسجيل تكاليف الموديل وهامش الربح', q: ['تكاليف الموديل', 'بنود التكلفه', 'هامش الربح', 'تسعير', 'ضريبه القيمه المضافه', 'طباعه وتطريز'], pages: ['bom'], steps: ['افتح شاشة «{page}» واضغط «التكاليف والتسعير» للموديل.', 'سجّل الخامات وأجر كل مرحلة وبنود التكلفة الأخرى (مبلغًا أو نسبة).', 'اكتب هامش الربح لكل شريحة واختر البيع بالضريبة أو بدونها، وعلّم «تطبيق الأسعار» ثم احفظ.'] },
  { title: 'تشغيل عامل على أمر بالوقت والماكينة', q: ['بدء عامل', 'وقت العامل', 'رقم الماكينه', 'تسليم شغل', 'العامل اخد وقت قد ايه'], pages: ['porders'], steps: ['افتح أمر التشغيل من شاشة «{page}».', 'اضغط «بدء تشغيل عامل (بالوقت)» واختر العامل والماكينة والمرحلة.', 'عند انتهاء الشغل اضغط «تسليم شغل العامل» واكتب عدد القطع؛ يُحسب الوقت بعد خصم البريك وتكلفته.'] },
  { title: 'صفحة العامل وأجره عن فترة', q: ['صفحه العامل', 'اوامر العامل', 'اجر العامل عن فتره', 'العامل نفذ ايه'], pages: ['workers'], steps: ['افتح شاشة «{page}».', 'اضغط «صفحة العامل» أمام العامل.', 'اختر الفترة (من – إلى) لتظهر الأوامر المفتوحة والمنتهية والوقت والأجر.'] },
  { title: 'تسجيل الهالك الفعلي بالمتر', q: ['هالك', 'قصاقيص', 'الهالك بالمتر', 'رد خامات'], pages: ['porders'], steps: ['افتح أمر التشغيل من شاشة «{page}».', 'اضغط «رد الخامات الزائدة وتسجيل الهالك».', 'اكتب المرتجع السليم والهالك الفعلي لكل خامة واحفظ.'] },
  { title: 'خامة لها أكثر من مورد', q: ['كود المورد', 'خامه من اكتر من مورد', 'اسم الخامه عند المورد'], pages: ['materials'], steps: ['افتح شاشة «{page}» واضغط «تعديل» أمام الخامة.', 'أضف الموردين، ولكل مورد اسمه للخامة وكوده وآخر سعر.', 'في فاتورة الشراء ابحث بكود المورد فتُربط بالخامة الداخلية.'] },
  { title: 'ساعات العمل والبريك والإضافي', q: ['ساعات العمل', 'البريك', 'ساعه الاضافي', 'كام ساعه'], pages: ['workers'], steps: ['افتح شاشة «{page}».', 'اضغط «تعديل ساعات العمل» واختر 8 أو 9 أو 10 ساعات ومدة البريك.', 'أجر ساعة الإضافي يُحدَّد لكل عامل من «تعديل» بيانات العامل.'] });
