/* ELMAKOOK ERP SYSTEM – شاشة الكاشير (POS): بيع قطاعي بالموديل والمقاس واللون، وبيع جملة بسعر شريحة العميل
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
let P = { br: null, cashier: null, reg: null, shift: null }; let CART = { lines: [], cust: null, coupon: null, cdisc: 0, idisc: 0, approvedBy: null }; let SEL = -1; let DEPT = 'D01'; let LAST = null;
const ck = () => 'TAW_POS_CART_' + P.reg;
function saveCart() { try { sessionStorage.setItem(ck(), JSON.stringify(CART)); } catch (e) { } }
function resetCart() { CART = { lines: [], cust: null, coupon: null, cdisc: 0, idisc: 0, approvedBy: null }; SEL = -1; saveCart(); }
function modal(title, html, wide) { $('#mbox').className = 'box' + (wide ? ' wide' : ''); $('#mbox').innerHTML = `<h2><span>${esc(title)}</span><button class="sec" onclick="closeM()">✕</button></h2>${html}`; $('#modal').classList.add('show'); const f = $('#mbox input'); if (f) setTimeout(() => f.focus(), 50); }
function closeM() { $('#modal').classList.remove('show'); $('#mbox').innerHTML = ''; focusCode(); }
const isM = () => $('#modal').classList.contains('show');
function focusCode() { if (!isM() && $('#login').hidden) setTimeout(() => $('#code').focus(), 30); }
const opts = (list, sel) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');

/* ===== الدخول وفتح الوردية ===== */
function loginStep(step) {
  const B = $('#lbox'); const head = `<img class="l" src="logo.svg"><h2>${esc(S().company.name)}</h2><div class="muted">ELMAKOOK ERP SYSTEM – شاشة الكاشير (قطاعي وشباك الجملة)</div>`;
  const foot = `<div class="devfoot">${devHTMLf(1)}</div>`;
  if (!step || step === 'br') B.innerHTML = head + `<p class="muted" style="margin:14px 0 4px">اختر الفرع</p><div class="list">${DB.branches.map(b => `<button onclick="P.br='${b.id}';loginStep('user')"><span>${esc(b.name)}</span><small>${esc(b.addr)}</small></button>`).join('')}</div><a href="admin.html" style="color:var(--pri);display:block;margin-top:8px">الدخول إلى لوحة الإدارة ←</a>` + foot;
  else if (step === 'user') B.innerHTML = head + `<p class="muted" style="margin:14px 0 4px">${esc(nameOf('branches', P.br))} – اختر الكاشير</p><div class="list">${DB.users.filter(u => u.br === P.br && u.role === 'cashier').map(u => { const o = DB.shifts.find(s => s.cashier === u.id && s.status === 'open'); return `<button onclick="DEEB.gate('${u.id}',()=>{P.cashier='${u.id}';loginStep('reg')})"><span>${esc(u.name)}</span><small>${o ? 'وردية مفتوحة على ' + esc(nameOf('registers', o.reg)) : 'لا توجد وردية مفتوحة'}</small></button>`; }).join('')}</div><button class="sec" onclick="loginStep('br')">رجوع</button>` + foot;
  else if (step === 'reg') {
    const mine = DB.shifts.find(s => s.cashier === P.cashier && s.status === 'open');
    if (mine) { P.reg = mine.reg; return enter(); }
    B.innerHTML = head + `<p class="muted" style="margin:14px 0 4px">${esc(nameOf('users', P.cashier))} – اختر نقطة البيع</p><div class="list">${DB.registers.filter(r => r.br === P.br && r.kind !== 'rep').map(r => { const o = openShiftOf(r.id); return `<button ${o ? 'disabled' : ''} onclick="P.reg='${r.id}';openShiftUI()"><span>${esc(r.name)}</span><small>${o ? 'مشغولة: ' + esc(nameOf('users', o.cashier)) : 'متاحة'}</small></button>`; }).join('')}</div><button class="sec" onclick="loginStep('user')">رجوع</button>` + foot;
  }
}
function openShiftUI() {
  $('#lbox').innerHTML = `<img class="l" src="logo.svg"><h2>فتح وردية جديدة</h2><div class="muted">${esc(nameOf('users', P.cashier))} – ${esc(nameOf('registers', P.reg))}</div>
  <div style="text-align:right;margin-top:14px"><label class="muted">الرصيد الافتتاحي للدرج (فكة) – ${CUR}</label><input id="opening" type="number" value="500" style="font-size:22px;text-align:center"></div>
  <div class="mbtns" style="justify-content:center"><button class="ok" onclick="doOpen()">فتح الوردية والبدء في البيع</button><button class="sec" onclick="loginStep('reg')">رجوع</button></div>`;
}
function doOpen() { try { openShift({ br: P.br, reg: P.reg, cashier: P.cashier, opening: +$('#opening').value || 0 }); enter(); toast('تم فتح الوردية بنجاح.'); } catch (e) { toast(e.message, 1); } }
function enter() {
  P.shift = openShiftOf(P.reg); if (!P.shift) return openShiftUI();
  sessionStorage.setItem('TAW_POS', JSON.stringify({ br: P.br, cashier: P.cashier, reg: P.reg }));
  try { CART = JSON.parse(sessionStorage.getItem(ck())) || CART; } catch (e) { }
  $('#login').hidden = true; renderAll(); focusCode();
}
function logout() { if (CART.lines.length && !confirm('توجد فاتورة مفتوحة لم تُدفع. هل تريد الخروج؟ (يمكن تعليقها أولًا)')) return; sessionStorage.removeItem('TAW_POS'); P = { br: null, cashier: null, reg: null, shift: null }; $('#login').hidden = false; loginStep('br'); }

/* ===== العرض ===== */
function renderAll() { renderTop(); renderCart(); renderTiles(); }
function renderTop() {
  if (!P.reg) return; P.shift = openShiftOf(P.reg);
  $('#where').textContent = nameOf('branches', P.br) + ' – ' + nameOf('registers', P.reg).split(' – ')[0];
  $('#who').textContent = '👤 ' + nameOf('users', P.cashier);
  $('#shiftChip').textContent = P.shift ? 'وردية ' + P.shift.no + ' منذ ' + tm(P.shift.openTs) : 'لا توجد وردية';
  const n = $('#net'); const q = QUEUE.length;
  if (MODE === 'local') { n.className = 'pill loc'; n.textContent = 'وضع العرض المحلي'; }
  else if (ONLINE) { n.className = 'pill'; n.textContent = q ? 'متصل – جاري المزامنة (' + q + ')' : 'متصل بالسيرفر'; }
  else { n.className = 'pill off'; n.textContent = 'غير متصل – يعمل أوفلاين' + (q ? ' (' + q + ' عملية بانتظار المزامنة)' : ''); }
}
function calc() { const pc = priceCart(CART.lines, P.br, null, CART.cust); let idisc = r2(CART.cdisc + CART.idisc); idisc = Math.min(idisc, pc.net); pc.idisc = idisc; pc.total = r2(pc.net - idisc); return pc; }
function renderCart() {
  const pc = calc();
  const cu = CART.cust ? byId('customers', CART.cust) : null;
  $('#custBar').innerHTML = cu ? `<span>${cu.kind === 'loyal' ? '⭐' : '🏬'}</span><div class="cn"><b>${esc(cu.name)}</b> – ${esc(cu.phone)}<br><small class="muted">${cu.kind === 'loyal' ? 'رصيد النقاط: <b>' + num(cu.points) + '</b> نقطة (تعادل ' + money(cu.points * S().loyalty.pointValue) + ' ' + CUR + ') – يكتسب ' + Math.floor(pc.total / S().loyalty.earnPer) + ' نقطة من هذه الفاتورة' : '<b style="color:#0f4c5c">عميل جملة – شريحة ' + esc(TIERS[cu.cls] || '') + '</b> – الرصيد ' + money(custBal(cu.id)) + ' من حد ' + money(cu.limit) + ' – الأسعار بسعر الشريحة'}</small></div>${cu.tier ? `<span class="tier">${esc(cu.tier)}</span>` : ''}<button class="sec" onclick="setCust(null)">إزالة</button>`
    : `<span>👥</span><div class="cn muted">بيع قطاعي نقدي – لعميل الولاء أو عميل الجملة اضغط Alt+6 أو اكتب رقم موبايل العميل في خانة الباركود</div>`;
  $('#cart').innerHTML = pc.lines.length ? `<table class="c"><thead><tr><th>م</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الخصم</th><th>الإجمالي</th><th></th></tr></thead><tbody>${pc.lines.map((l, i) => { const it = byId('items', l.item); return `<tr class="${i === SEL ? 'sel' : ''}" onclick="SEL=${i};renderCart()"><td>${i + 1}</td><td class="nm">${varLabel(it)}${l.ctn ? ` <i>(كرتونة × ${it.cpc})</i>` : ''}${l.promo ? `<small>🎁 ${esc(l.promo)}</small>` : ''}${l.mdisc ? `<small>خصم يدوي معتمد</small>` : ''}</td>
    <td><div class="qty">${it.w ? `<span>${num(l.qty)}</span><small>كجم</small>` : `<button onclick="event.stopPropagation();chg(${i},-1)">−</button><span>${num(l.qty)}</span><button onclick="event.stopPropagation();chg(${i},1)">+</button>`}</div></td>
    <td>${money(l.price)}</td><td>${l.disc ? '<b style="color:var(--bad)">-' + money(l.disc) + '</b>' : '-'}</td><td><b>${money(l.net)}</b></td><td><button class="sec" title="حذف السطر" onclick="event.stopPropagation();rmLine(${i})">🗑</button></td></tr>`; }).join('')}</tbody></table>`
    : `<div class="empty"><b>👕</b>امسح باركود القطعة (لكل مقاس ولون باركود خاص)، أو اختر الموديل من القائمة ثم المقاس واللون<br><small>لعميل الجملة: اختر العميل أولًا فتتحول الأسعار تلقائيًا إلى سعر شريحته (مكاتب الجملة – التجار – المحلات)</small></div>`;
  const items = pc.lines.reduce((a, l) => a + (byId('items', l.item).w ? 1 : l.qty), 0);
  $('#tot').innerHTML = `<div class="r"><span>عدد الأصناف / القطع</span><span>${pc.lines.length} / ${num(items)}</span></div><div class="r"><span>الإجمالي قبل الخصم</span><span>${money(pc.sub)}</span></div><div class="r"><span>خصومات العروض والأصناف</span><span>-${money(pc.ldisc)}</span></div>${pc.idisc ? `<div class="r"><span>خصم الفاتورة${CART.coupon ? ' (كوبون ' + esc(CART.coupon) + ')' : ''}</span><span>-${money(pc.idisc)}</span></div>` : ''}<div class="big"><span>المطلوب</span><span>${money(pc.total)} <small>${CUR}</small></span></div>`;
  renderTop();
}
function renderTiles() {
  $('#dtabs').innerHTML = DB.depts.map(d => `<button class="${d.id === DEPT ? 'on' : ''}" onclick="DEPT='${d.id}';renderTiles()">${esc(d.name)}</button>`).join('');
  const loc = P.br + 'S';
  $('#tiles').innerHTML = (DB.models || []).filter(m => m.dept === DEPT).map(m => { const its = modelItems(m.id).filter(i => i.active); if (!its.length) return ''; const q = its.reduce((a, i) => a + Math.max(0, stockAt(loc, i.id)), 0); return `<div class="tile" title="${esc(m.name)} – اضغط لاختيار المقاس واللون" onclick="pickVariant('${m.id}')"><b>${esc(m.name)}</b><span>${money(priceOf(its[0], P.br, CART.cust))} <small class="muted">– متاح ${num(q)}</small></span><small class="muted">${esc(m.colors.join(' / '))}</small></div>`; }).join('');
}

/* ===== إضافة الأصناف ===== */
function addItem(it, qty, o) {
  o = o || {}; if (!it.active) return toast('الصنف موقوف عن البيع.', 1);
  const price = priceOf(it, P.br, CART.cust);
  if (!(price > 0)) return toast('لم يُحدَّد سعر بيع لهذا الصنف (' + it.name + '). يحدد المدير السعر من شاشة الأصناف أو صفحة التكاليف والتسعير قبل البيع.', 1);
  if (!it.w && !o.ctn) { const ex = CART.lines.findIndex(l => l.item === it.id && !l.ctn && !l.mdisc); if (ex >= 0) { CART.lines[ex].qty = r3(CART.lines[ex].qty + qty); SEL = ex; return after(it); } }
  CART.lines.push({ item: it.id, qty: r3(qty), price, ctn: o.ctn ? 1 : 0 }); SEL = CART.lines.length - 1; after(it);
}
function after(it) { saveCart(); renderCart(); const av = stockAt(P.br + 'S', it.id); if (av <= 0) toast('تنبيه: رصيد ' + it.name + ' على الرفوف نفد في النظام – أبلغ أمين المخزن.', 1); }
function tileAdd(id) { const it = byId('items', id); if (it.w) return weighUI(it); addItem(it, 1); focusCode(); }
/* شبكة اختيار المقاس واللون: صف لكل لون وعمود لكل مقاس، مع الرصيد المتاح في كل خانة */
function pickVariant(mid) {
  const m = byId('models', mid); const its = modelItems(mid).filter(i => i.active); const loc = P.br + 'S';
  const sizes = [...new Set(its.map(i => i.size))], colors = [...new Set(its.map(i => i.color))];
  const cell = (c, z) => { const it = its.find(i => i.color === c && i.size === z); if (!it) return '<td></td>'; const q = stockAt(loc, it.id); return `<td><input type="number" min="0" step="1" class="vq" data-id="${esc(it.id)}" placeholder="0" style="width:62px;text-align:center" title="الرصيد المتاح: ${num(q)}"><small style="display:block;color:${q > 0 ? 'var(--mut)' : 'var(--bad)'}">متاح ${num(q)}</small></td>`; };
  modal(m.name + ' – اختيار المقاس واللون', `<div class="muted">السعر: <b>${money(priceOf(its[0], P.br, CART.cust))} ${CUR}</b>${tierOf(CART.cust) ? ' (سعر شريحة ' + esc(TIERS[tierOf(CART.cust)]) + ')' : ''} – اكتب الكمية في خانة المقاس واللون المطلوب. ${tierOf(CART.cust) ? 'زر «سيري» يضيف قطعة من كل مقاس للون.' : ''}</div>
  <div class="tw" style="overflow:auto;margin-top:8px"><table class="t"><tr><th>اللون \ المقاس</th>${sizes.map(z => `<th style="text-align:center">${esc(z)}</th>`).join('')}<th></th></tr>${colors.map(c => `<tr><td><b>${esc(c)}</b></td>${sizes.map(z => cell(c, z)).join('')}<td><button class="sec" title="قطعة من كل مقاس لهذا اللون" onclick="$$('.vq').forEach(e=>{if(byId('items',e.dataset.id).color==='${esc(c)}')e.value=(+e.value||0)+1})">سيري</button></td></tr>`).join('')}</table></div>
  <div class="mbtns"><button class="ok" id="vOk">إضافة للفاتورة (Enter)</button><button class="sec" onclick="closeM()">إلغاء (Esc)</button></div>`, true);
  const ok = () => { let n = 0; $$('.vq').forEach(e => { const q = Math.floor(+e.value || 0); if (q > 0) { addItem(byId('items', e.dataset.id), q); n += q; } }); if (!n) return toast('يرجى كتابة الكمية في خانة المقاس واللون.', 1); closeM(); toast('تمت إضافة ' + n + ' قطعة.'); };
  $('#vOk').onclick = ok; $$('.vq').forEach(e => e.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } });
  if (!tierOf(CART.cust)) { const f = its.find(i => stockAt(loc, i.id) > 0); if (f) setTimeout(() => { const e = $$('.vq').find(x => x.dataset.id === f.id); if (e) e.focus(); }, 60); }
}
/* اختيار العميل: عند اختيار عميل جملة تتحول أسعار السطور لسعر شريحته، وعند إزالته تعود لسعر القطاعي */
function setCust(id) { CART.cust = id; CART.lines.forEach(l => { if (!l.mdisc) l.price = priceOf(byId('items', l.item), P.br, id); }); saveCart(); renderCart(); renderTiles(); }
function weighUI(it) {
  modal('وزن الصنف: ' + it.name, `<div class="muted">ضع الصنف على الميزان المتصل بالكاشير، أو أدخل الوزن يدويًا. سعر الكيلو ${money(priceOf(it, P.br))} ${CUR}</div><div style="display:flex;gap:8px;margin-top:10px"><input id="wkg" type="number" step="0.005" value="${(0.5 + Math.random() * 1.5).toFixed(3)}" style="font-size:24px;text-align:center"><span style="align-self:center">كجم</span></div>
  <div class="mbtns"><button class="ok" onclick="const q=+$('#wkg').value;if(q>0){closeM();addItem(byId('items','${it.id}'),q)}">إضافة</button><button class="sec" onclick="closeM()">إلغاء</button></div>`);
  $('#wkg').onkeydown = e => { if (e.key === 'Enter') $('#mbox .ok').click(); };
}
function scaleSim() {
  const ws = DB.items.filter(i => i.w); const it = ws[Math.floor(Math.random() * ws.length)];
  const code = makeScaleCode(it.plu, r3(0.35 + Math.random() * 1.8)); $('#code').value = code; scan(); toast('محاكاة ميزان: ' + code);
}
function chg(i, d) { const l = CART.lines[i]; const it = byId('items', l.item); l.qty = r3(l.qty + d * (l.ctn ? it.cpc : 1)); if (l.qty <= 0) return rmLine(i); saveCart(); renderCart(); }
function rmLine(i) {
  const l = CART.lines[i]; const it = byId('items', l.item);
  approve('حذف صنف من الفاتورة: ' + it.name, by => { put('log', { id: uid('L'), ts: Date.now(), kind: 'void', shift: P.shift.id, br: P.br, user: P.cashier, by, ref: l.item, amount: r2(l.qty * l.price), note: 'حذف سطر قبل الدفع' }); CART.lines.splice(i, 1); SEL = -1; saveCart(); renderCart(); }, true);
}
function scan() {
  const v = $('#code').value.trim(); $('#sugg').style.display = 'none'; if (!v) return;
  if (/^01\d{9}$/.test(v)) { const c = DB.customers.find(x => x.phone === v); $('#code').value = ''; if (c) { setCust(c.id); toast('تم اختيار العميل: ' + c.name); } else newCust(v); return; }
  let qty = 1, code = v; const m = v.match(/^(\d+(?:\.\d+)?)\*(.+)$/); if (m) { qty = +m[1]; code = m[2]; }
  const r = parseCode(code);
  if (r) { $('#code').value = ''; if (r.it.w && !r.scale) return weighUI(r.it); addItem(r.it, r.scale ? r.qty : (r.unit === 'ctn' ? r.it.cpc * qty : qty), { ctn: r.unit === 'ctn' }); if (r.unit === 'ctn') toast('تمت إضافة كرتونة كاملة (' + r.it.cpc + ' ' + r.it.unit + ')'); return; }
  const hits = searchItems(v); if (hits.length === 1) { $('#code').value = ''; return tileAdd(hits[0].id); }
  if (hits.length) return showSugg(hits);
  toast('الباركود غير معرف بالنظام: ' + v, 1); $('#code').select();
}
function searchItems(q) { q = q.trim(); if (q.length < 2) return []; const w = q.split(/\s+/); return DB.items.filter(i => i.active && w.every(x => i.name.includes(x) || i.brand.includes(x) || i.id.includes(x.toUpperCase()) || (i.bc || []).some(b => b.includes(x)))).slice(0, 14); }
let SG = [], SGI = 0;
function showSugg(list) { SG = list; SGI = 0; const b = $('#sugg'); if (!list.length) { b.style.display = 'none'; return; } b.innerHTML = list.map((i, k) => `<div class="${k === SGI ? 'on' : ''}" onmousedown="event.preventDefault();pickSugg(${k})"><span>${esc(i.name)} <small class="muted">متاح ${num(stockAt(P.br + 'S', i.id))}</small></span><b>${money(priceOf(i, P.br, CART.cust))}</b></div>`).join(''); b.style.display = 'block'; }
function pickSugg(k) { const it = SG[k]; $('#code').value = ''; $('#sugg').style.display = 'none'; tileAdd(it.id); }

/* ===== موافقة المشرف ===== */
function approve(title, fn, quick) {
  /* موافقة المشرف أو المدير برقمه السري (لا اختيار من قائمة) */
  DEEB.managerApprove('موافقة المشرف مطلوبة', esc(title) + '<br>يلزم الرقم السري لمشرف الصالة أو مدير الفرع، ويُسجَّل الإجراء في سجل المراجعة.', (m, why) => fn(m.id, why || 'بدون سبب مسجل'), { needReason: !quick });
}
function discUI() {
  if (!CART.lines.length) return toast('لا توجد أصناف.', 1);
  const pc = calc(); const l = SEL >= 0 ? CART.lines[SEL] : null;
  modal('خصم يدوي', `<div class="frm"><div><label>نوع الخصم</label><select id="dk"><option value="inv">على إجمالي الفاتورة</option>${l ? `<option value="line">على الصنف المحدد: ${esc(nameOf('items', l.item))}</option>` : ''}</select></div><div><label>الطريقة</label><select id="dm"><option value="pct">نسبة %</option><option value="amt">مبلغ ${CUR}</option></select></div><div><label>القيمة</label><input id="dv" type="number" value="5"></div></div>
  <div class="muted" style="margin-top:6px">الإجمالي الحالي ${money(pc.net)} ${CUR}. أي خصم يدوي يتطلب موافقة مشرف الصالة.</div><div class="mbtns"><button class="ok" id="dOk">متابعة للاعتماد</button><button class="sec" onclick="closeM()">إلغاء</button></div>`);
  $('#dOk').onclick = () => {
    const k = $('#dk').value, m = $('#dm').value, v = +$('#dv').value; if (!(v > 0)) return toast('قيمة غير صحيحة.', 1);
    const base = k === 'line' ? l.qty * l.price : pc.net; const amt = r2(m === 'pct' ? base * v / 100 : v); if (amt > base) return toast('الخصم أكبر من القيمة.', 1);
    closeM(); approve('خصم يدوي بقيمة ' + money(amt) + ' ' + CUR + (k === 'line' ? ' على ' + nameOf('items', l.item) : ' على الفاتورة'), (by, why) => { if (k === 'line') l.mdisc = amt; else CART.idisc = r2(CART.idisc + amt); CART.approvedBy = by; CART.reason = why; saveCart(); renderCart(); toast('تم اعتماد الخصم.'); });
  };
}
function couponUI() {
  modal('كوبون خصم', `<label class="muted">رمز الكوبون</label><input id="cpn" placeholder="مثال: TAW100" style="font-size:20px;text-transform:uppercase"><div class="muted" style="margin-top:6px">الكوبونات المتاحة في نسخة العرض: ${DB.coupons.filter(c => c.active).map(c => '<b>' + esc(c.code) + '</b>').join('، ')}</div><div class="mbtns"><button class="ok" id="cOk">تطبيق</button>${CART.coupon ? '<button class="bad" onclick="CART.coupon=null;CART.cdisc=0;saveCart();closeM();renderCart()">إزالة الكوبون الحالي</button>' : ''}<button class="sec" onclick="closeM()">إلغاء</button></div>`);
  $('#cOk').onclick = () => { try { const r = couponValue($('#cpn').value, calc().net); CART.coupon = r.c.code; CART.cdisc = r.v; saveCart(); closeM(); renderCart(); toast('تم تطبيق الكوبون: خصم ' + money(r.v)); } catch (e) { toast(e.message, 1); } };
  $('#cpn').onkeydown = e => { if (e.key === 'Enter') $('#cOk').click(); };
}
function custUI() {
  modal('العميل: ولاء قطاعي أو عميل جملة', `<label class="muted">ابحث برقم الموبايل أو الاسم</label><input id="cq" placeholder="01xxxxxxxxx"><div id="cres" style="margin-top:8px;max-height:300px;overflow:auto"></div><div class="mbtns"><button class="sec" onclick="newCust($('#cq').value)">تسجيل عميل جديد</button><button class="sec" onclick="closeM()">إغلاق</button></div>`, true);
  const go = () => { const q = $('#cq').value.trim(); const list = DB.customers.filter(c => !q || c.phone.includes(q) || c.name.includes(q)).slice(0, 25); $('#cres').innerHTML = `<table class="t"><tr><th>العميل</th><th>الموبايل</th><th>النوع</th><th>النقاط / الرصيد</th><th></th></tr>${list.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${c.kind === 'loyal' ? 'ولاء – ' + esc(c.tier) : 'جملة – ' + esc(TIERS[c.cls] || '')}</td><td>${c.kind === 'loyal' ? num(c.points) + ' نقطة' : money(custBal(c.id))}</td><td><button onclick="closeM();setCust('${c.id}')">اختيار</button></td></tr>`).join('')}</table>`; };
  $('#cq').oninput = go; go();
}
function newCust(phone) {
  modal('تسجيل عميل جديد في برنامج الولاء', `<div class="frm"><div><label>الاسم</label><input id="nn"></div><div><label>الموبايل</label><input id="np" value="${esc(phone || '')}"></div></div><div class="muted" style="margin-top:6px">يحصل العميل على نقطة لكل ${S().loyalty.earnPer} ${CUR}، وكل نقطة تعادل ${S().loyalty.pointValue} ${CUR} عند الاستبدال.</div><div class="mbtns"><button class="ok" id="nOk">تسجيل واختيار</button><button class="sec" onclick="closeM()">إلغاء</button></div>`);
  $('#nOk').onclick = () => { const n = $('#nn').value.trim(), p = $('#np').value.trim(); if (!n || !/^01\d{9}$/.test(p)) return toast('يرجى إدخال الاسم ورقم موبايل صحيح من 11 رقمًا.', 1); if (DB.customers.find(c => c.phone === p)) return toast('رقم الموبايل مسجل من قبل.', 1); const c = { id: uid('C'), name: n, phone: p, kind: 'loyal', br: P.br, points: 0, tier: 'برونزي', since: TODAY() }; put('customers', c); CART.cust = c.id; saveCart(); closeM(); renderCart(); toast('تم تسجيل العميل.'); };
}

/* ===== التعليق والإلغاء ===== */
function holdSale() {
  if (!CART.lines.length) return toast('لا توجد فاتورة لتعليقها.', 1);
  const pc = calc(); put('held', { id: uid('H'), br: P.br, reg: P.reg, cashier: P.cashier, ts: Date.now(), cart: CART, total: pc.total, n: pc.lines.length, cust: CART.cust });
  resetCart(); renderCart(); toast('تم تعليق الفاتورة. يمكن استرجاعها من «الفواتير المعلقة».'); focusCode();
}
function heldList() {
  const list = DB.held.filter(h => h.br === P.br).sort((a, b) => b.ts - a.ts);
  modal('الفواتير المعلقة – ' + nameOf('branches', P.br), list.length ? `<table class="t"><tr><th>الوقت</th><th>نقطة البيع</th><th>الكاشير</th><th>العميل</th><th>الأصناف</th><th>الإجمالي</th><th></th></tr>${list.map(h => `<tr><td>${tm(h.ts)}</td><td>${esc(nameOf('registers', h.reg).split(' – ')[0])}</td><td>${esc(nameOf('users', h.cashier))}</td><td>${esc(h.cust ? nameOf('customers', h.cust) : '-')}</td><td>${h.n}</td><td><b>${money(h.total)}</b></td><td><button onclick="recall('${h.id}')">استرجاع</button> <button class="bad" onclick="if(confirm('حذف الفاتورة المعلقة؟')){del('held','${h.id}');heldList()}">حذف</button></td></tr>`).join('')}</table>` : '<div class="muted">لا توجد فواتير معلقة.</div>', true);
}
function recall(id) { if (CART.lines.length) return toast('يرجى إنهاء الفاتورة الحالية أو تعليقها أولًا.', 1); const h = byId('held', id); CART = h.cart; del('held', id); saveCart(); closeM(); renderCart(); toast('تم استرجاع الفاتورة.'); }
function voidSale() {
  if (!CART.lines.length) return; const pc = calc();
  approve('إلغاء الفاتورة الحالية بالكامل (' + money(pc.total) + ' ' + CUR + ')', (by, why) => { put('log', { id: uid('L'), ts: Date.now(), kind: 'void', shift: P.shift.id, br: P.br, user: P.cashier, by, amount: pc.total, note: 'إلغاء فاتورة قبل الدفع: ' + why }); resetCart(); renderCart(); toast('تم إلغاء الفاتورة.'); });
}

/* ===== الدفع ===== */
function payUI() {
  if (!CART.lines.length) return toast('لا توجد أصناف في الفاتورة.', 1);
  const pc = calc(); const cu = CART.cust ? byId('customers', CART.cust) : null;
  const ptsMax = cu && cu.kind === 'loyal' && cu.points >= S().loyalty.minRedeem ? Math.min(r2(cu.points * S().loyalty.pointValue), pc.total) : 0;
  const ks = ['cash', 'visa', 'insta', 'voda'].concat(cu && cu.kind === 'credit' ? ['credit'] : [], ptsMax ? ['points'] : []);
  modal('الدفع – المطلوب ' + money(pc.total) + ' ' + CUR, `<div class="sumbox"><div><small>المطلوب</small><b>${money(pc.total)}</b></div><div><small>المدفوع</small><b id="pPaid">0.00</b></div><div><small id="pRemL">المتبقي</small><b id="pRem" style="color:var(--bad)">${money(pc.total)}</b></div></div>
  <div class="custbox" style="margin-top:8px;background:#f3f8f9;border-radius:10px;padding:8px">${cu ? `العميل: <b>${esc(cu.name)}</b> – ${esc(cu.phone)}` : `<b>بيع نقدي</b> – لا يلزم تسجيل العميل.`}${cu ? '' : `<label style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:13px"><input type="checkbox" id="rcWant" style="width:auto" onchange="$('#rcBox').style.display=this.checked?'grid':'none'"> العميل طلب إيصالًا باسمه</label><div id="rcBox" class="frm" style="display:none;margin-top:6px"><div><label>اسم العميل</label><input id="rcName"></div><div><label>رقم الموبايل</label><input id="rcPhone" inputmode="numeric" placeholder="01xxxxxxxxx"></div></div>`}</div>
  <div class="muted" style="margin:6px 0">كل طرق الدفع تبدأ بصفر: اختر الطريقة واكتب المبلغ، أو اضغط «= المتبقي» بجوارها. رسوم الفيزا والمحافظ تُكتب بجوار الطريقة مع تحديد من يتحملها.</div>
  <div class="pm">${ks.map(k => `<label><b>${PAYM[k]}${k === 'points' ? ' (حتى ' + money(ptsMax) + ')' : ''}</b><span style="display:flex;gap:4px"><input type="number" step="0.01" min="0" id="pay_${k}" class="pv" data-k="${k}" value="0" onfocus="this.select()"><button type="button" class="sec" style="white-space:nowrap;padding:4px 8px" onclick="payRest('${k}')">= المتبقي</button></span>${FEEK.includes(k) ? `<span style="display:flex;gap:4px;margin-top:4px"><input type="number" min="0" step="0.01" class="feeA" data-k="${k}" placeholder="الرسوم" style="width:42%" oninput="payCalc()"><select class="feeB" data-k="${k}" onchange="payCalc()"><option value="biz">يتحملها النشاط</option><option value="cust">على العميل</option></select></span>` : ''}${k === 'visa' ? '<small class="muted">رقم المرجع من ماكينة الدفع</small>' : k === 'insta' || k === 'voda' ? '<small class="muted">بعد التأكد من وصول التحويل</small>' : ''}</label>`).join('')}</div>
  <div class="quick"><span class="muted" style="align-self:center">مبالغ سريعة للنقدي:</span>${[50, 100, 200, 500, 1000].filter(v => v >= pc.total).slice(0, 4).map(v => `<button onclick="$('#pay_cash').value=${v};payCalc()">${money(v)}</button>`).join('')}<button class="sec" onclick="$$('#mbox .pm input.pv').forEach(e=>e.value=0);$$('#mbox .feeA').forEach(e=>e.value='');payCalc()">تصفير</button></div>
  <label style="display:flex;gap:6px;align-items:center;margin-top:10px;font-size:13px"><input type="checkbox" id="autoPrint" style="width:auto" ${localStorage.getItem('TAW_AUTOPRINT') !== '0' ? 'checked' : ''}> طباعة تلقائية (إيصال 80 مم للقطاعي – فاتورة A5 لعميل الجملة)</label>
  <div class="mbtns"><button class="ok" id="payOk" style="font-size:18px">تأكيد الدفع (Enter)</button><button class="sec" onclick="closeM()">رجوع (Esc)</button></div>`);
  window._pc = pc; window._ptsMax = ptsMax; $$('#mbox .pm input').forEach(e => { if (e.classList.contains('pv')) e.oninput = payCalc; e.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); doPay(); } }; }); $$('#rcBox input').forEach(e => e.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); doPay(); } }); $('#payOk').onclick = doPay; payCalc(); setTimeout(() => $('#pay_cash').focus(), 60);
}
const FEEK = ['visa', 'insta', 'voda'];
function payFees() { const f = {}; $$('#mbox .feeA').forEach(e => { const a = r2(+e.value); if (a > 0) f[e.dataset.k] = { amt: a, by: $('#mbox .feeB[data-k="' + e.dataset.k + '"]').value }; }); return f; }
function payNeed() { const f = payFees(); return r2(window._pc.total + Object.values(f).filter(x => x.by === 'cust').reduce((a, x) => a + x.amt, 0)); }
function payRest(k) { const e = $('#pay_' + k); e.value = 0; let t = 0; $$('#mbox .pm input.pv').forEach(x => t += +x.value || 0); const rem = r2(payNeed() - t); e.value = rem > 0 ? (k === 'points' ? Math.min(rem, window._ptsMax) : rem) : 0; payCalc(); e.focus(); }
function payCalc() { const need = payNeed(); let t = 0; $$('#mbox .pm input.pv').forEach(e => t += +e.value || 0); t = r2(t); $('#pPaid').textContent = money(t); const rem = r2(need - t); const sb = $('#mbox .sumbox b'); if (sb) sb.textContent = money(need); $('#pRemL').textContent = rem < 0 ? 'الباقي للعميل' : 'المتبقي'; $('#pRem').textContent = money(Math.abs(rem)); $('#pRem').style.color = rem > 0 ? 'var(--bad)' : 'var(--ok)'; }
function doPay() {
  const pc = window._pc; const pays = {}; $$('#mbox .pm input.pv').forEach(e => { if (+e.value) pays[e.dataset.k] = +e.value; });
  const fees = payFees(); const seller = P.cashier;
  if (pays.points && pays.points > window._ptsMax + 0.001) return toast('قيمة النقاط أكبر من المتاح.', 1);
  if (!Object.keys(pays).length) return toast('يرجى اختيار طريقة الدفع وكتابة المبلغ.', 1);
  if (Object.values(pays).some(v => v < 0)) return toast('لا يُقبل مبلغ سالب.', 1);
  /* البيع النقدي هو الأصل؛ بيانات العميل تُسجَّل فقط إذا طلب إيصالًا باسمه */
  if (!CART.cust && $('#rcWant') && $('#rcWant').checked) {
    const n = $('#rcName').value.trim(), ph = $('#rcPhone').value.trim();
    if (!n || !/^01\d{9}$/.test(ph)) return toast('يرجى كتابة اسم العميل ورقم موبايل صحيح من 11 رقمًا لإصدار الإيصال باسمه.', 1);
    let c = DB.customers.find(x => x.phone === ph);
    if (!c) { c = { id: uid('C'), name: n, phone: ph, kind: 'loyal', br: P.br, points: 0, tier: 'برونزي', since: TODAY() }; put('customers', c); }
    CART.cust = c.id; saveCart();
  }
  try {
    const s = saveSale({ shift: P.shift.id, lines: pc.lines.map(l => ({ item: l.item, qty: l.qty, price: l.price, disc: l.disc })), idisc: pc.idisc, pays, fees, seller, cust: CART.cust, coupon: CART.coupon, approvedBy: CART.approvedBy, reason: CART.reason });
    const ap = $('#autoPrint').checked; localStorage.setItem('TAW_AUTOPRINT', ap ? '1' : '0');
    if (s.pays.cash > 0 || s.change > 0) DEEB.kick();
    DEEB.notify('🧾 إيصال بيع ' + s.no + '\n' + nameOf('branches', P.br) + ' – ' + nameOf('registers', P.reg) + '\nالإجمالي: ' + money(s.total) + ' ' + CUR + '\n' + PAYK.filter(k => s.pays[k]).map(k => PAYM[k] + ': ' + money(s.pays[k])).join(' – '));
    LAST = s.id; closeM(); resetCart(); renderCart();
    toast('تم إصدار الإيصال ' + s.no + (s.change ? ' – الباقي للعميل ' + money(s.change) + ' ' + CUR : ''));
    if (ap) printInvoice(s);
  } catch (e) { toast(e.message, 1); }
}
function lastReceipt() { const s = LAST ? byId('sales', LAST) : DB.sales.filter(x => x.reg === P.reg).sort((a, b) => b.ts - a.ts)[0]; if (!s) return toast('لا يوجد إيصال سابق.', 1); printInvoice(s); }

/* ===== المرتجع ===== */
function returnUI() {
  if (CART.lines.length) return toast('يرجى إنهاء الفاتورة الحالية أولًا.', 1);
  const recent = DB.sales.filter(s => s.br === P.br && s.kind === 'S').sort((a, b) => b.ts - a.ts).slice(0, 6);
  modal('مرتجع مبيعات', `<label class="muted">رقم الإيصال (أو امسح الباركود المطبوع عليه)</label><div style="display:flex;gap:8px"><input id="rno" placeholder="${esc(P.br)}-000123"><button onclick="retFind()">بحث</button></div><div class="muted" style="margin-top:6px">آخر إيصالات الفرع: ${recent.map(s => `<a href="#" onclick="$('#rno').value='${s.no}';retFind();return false">${s.no}</a>`).join(' – ')}</div><div id="rbox"></div>`, true);
  $('#rno').onkeydown = e => { if (e.key === 'Enter') retFind(); };
}
function retFind() {
  const v = $('#rno').value.trim(); const s = DB.sales.find(x => x.no === v && x.kind === 'S');
  if (!s) return $('#rbox').innerHTML = '<div class="muted" style="color:var(--bad);margin-top:8px">لم يتم العثور على إيصال بيع بهذا الرقم.</div>';
  const rd = s.tier ? ((S().returns || {}).wholesaleDays || 30) : ((S().returns || {}).days || 14); if (dayDiff(TODAY(), s.date) > rd) return $('#rbox').innerHTML = '<div style="color:var(--bad);margin-top:8px">انتهت مدة الاسترجاع (' + rd + ' يومًا) لهذه الفاتورة.</div>';
  $('#rbox').innerHTML = `<div style="margin:10px 0">إيصال ${esc(s.no)} – ${dtm(s.ts)} – ${esc(nameOf('branches', s.br))} – الإجمالي ${money(s.total)}</div><table class="t"><tr><th>الصنف</th><th>الكمية المباعة</th><th>المرتجع سابقًا</th><th>سعر الوحدة بعد الخصم</th><th>كمية الإرجاع</th></tr>${s.lines.map((l, i) => { const it = byId('items', l[0]); const done = returnedQty(s.id, l[0]); return `<tr><td>${esc(it.name)}</td><td>${num(l[1])}</td><td>${num(done)}</td><td>${money((l[1] * l[2] - l[3]) / l[1])}</td><td><input type="number" step="${it.w ? 0.005 : 1}" min="0" max="${r3(l[1] - done)}" value="0" data-i="${i}" class="rq" style="width:90px"></td></tr>`; }).join('')}</table>
  <div class="frm" style="margin-top:10px"><div><label>طريقة رد المبلغ</label><select id="rpay">${opts([['cash', 'نقدي من الدرج'], ['visa', 'رد على البطاقة'], ['insta', 'تحويل إنستاباي'], ['voda', 'فودافون كاش']].concat(s.pays.credit ? [['credit', 'تخفيض حساب العميل الآجل']] : []), s.pays.credit ? 'credit' : s.pays.visa ? 'visa' : 'cash')}</select></div></div>
  <div class="mbtns"><button class="ok" onclick="retDo('${s.id}')">متابعة للاعتماد</button></div>`;
}
function retDo(id) {
  const s = byId('sales', id); const lines = [];
  $$('.rq').forEach(e => { const q = +e.value; if (q > 0) { const l = s.lines[+e.dataset.i]; const done = returnedQty(s.id, l[0]); if (q > l[1] - done + 1e-6) return; const unitDisc = l[3] / l[1]; lines.push({ item: l[0], qty: q, price: l[2], disc: r2(unitDisc * q) }); } });
  if (!lines.length) return toast('يرجى تحديد كمية الإرجاع.', 1);
  const share = s.sub - s.ldisc > 0 ? s.total / (s.sub - s.ldisc) : 1;
  const tot = r2(lines.reduce((a, l) => a + (l.qty * l.price - l.disc), 0) * share); const idisc = r2(lines.reduce((a, l) => a + (l.qty * l.price - l.disc), 0) - tot);
  const pk = $('#rpay').value;
  approve('مرتجع من الإيصال ' + s.no + ' بقيمة ' + money(tot) + ' ' + CUR, (by, why) => {
    try { const r = saveSale({ kind: 'R', shift: P.shift.id, ref: s.id, lines, idisc, pays: { [pk]: tot }, cust: s.cust, approvedBy: by, reason: why }); LAST = r.id; toast('تم تسجيل المرتجع ' + r.no + ' – القطع دخلت «مخزن المرتجعات» لحين فحصها'); if (pk === 'cash') DEEB.kick(); DEEB.notify('↩️ مرتجع مبيعات ' + r.no + ' عن الإيصال ' + s.no + '\nالقيمة: ' + money(tot) + ' ' + CUR + ' – ' + PAYM[pk] + '\nبموافقة: ' + nameOf('users', by) + ' – السبب: ' + why); printReceipt(r); } catch (e) { toast(e.message, 1); }
  });
}

/* ===== تقارير الوردية والإقفال ===== */
function xReport() {
  P.shift = openShiftOf(P.reg); if (!P.shift) return; const sm = shiftSummary(P.shift);
  modal('تقرير X – قراءة الوردية الحالية', `<div class="sumbox"><div><small>عدد الفواتير</small><b>${sm.n}</b></div><div><small>صافي المبيعات</small><b>${money(sm.net)}</b></div><div><small>متوسط الفاتورة</small><b>${money(sm.avg)}</b></div><div><small>النقدية المتوقعة بالدرج</small><b>${money(sm.expected)}</b></div></div>
  <table class="t" style="margin-top:10px">${PAYK.map(k => `<tr><td>${PAYM[k]}</td><td><b>${money(sm.pays[k])}</b></td></tr>`).join('')}<tr><td>المرتجعات (${sm.nR})</td><td>${money(sm.ret)}</td></tr><tr><td>الخصومات</td><td>${money(sm.disc)}</td></tr><tr><td>الأسطر والفواتير الملغاة</td><td>${sm.voids}</td></tr></table>
  <div class="mbtns"><button onclick="printShift(P.shift,'X')">طباعة تقرير X</button><button class="sec" onclick="closeM()">إغلاق</button></div>`);
}
const DEN = [200, 100, 50, 20, 10, 5, 1, 0.5];
function closeShiftUI() {
  P.shift = openShiftOf(P.reg); if (!P.shift) return; if (CART.lines.length) return toast('يرجى إنهاء الفاتورة الحالية أو تعليقها قبل الإقفال.', 1);
  modal('إقفال الوردية وجرد الدرج', `<div class="muted">قم بعد النقدية الموجودة في الدرج فعليًا حسب الفئات (الجرد الأعمى: لا يظهر المبلغ المتوقع قبل الإدخال).</div><div class="denom" style="margin-top:10px">${DEN.map(d => `<label>فئة ${d} ج<input type="number" min="0" data-d="${d}" class="dn" value=""></label>`).join('')}</div>
  <div class="sumbox" style="margin-top:10px"><div><small>إجمالي الجرد</small><b id="cnt">0.00</b></div></div><div class="frm" style="margin-top:8px"><div style="grid-column:1/-1"><label>ملاحظات</label><input id="cnote"></div></div>
  <div class="mbtns"><button class="ok" onclick="doClose()">إقفال الوردية وطباعة تقرير Z</button><button class="sec" onclick="closeM()">إلغاء</button></div>`);
  $$('.dn').forEach(e => e.oninput = () => { let t = 0; $$('.dn').forEach(x => t += (+x.value || 0) * +x.dataset.d); $('#cnt').textContent = money(t); });
}
function doClose() {
  const den = {}; let t = 0; $$('.dn').forEach(x => { const n = +x.value || 0; if (n) den[x.dataset.d] = n; t += n * +x.dataset.d; });
  if (!t && !confirm('إجمالي الجرد صفر. هل تريد المتابعة؟')) return;
  try {
    const sh = closeShift(P.shift.id, r2(t), den, $('#cnote').value);
    const trs = DB.users.filter(u => u.br === P.br && u.role === 'treasurer');
    modal('نتيجة جرد الدرج', `<div class="sumbox"><div><small>المتوقع</small><b>${money(sh.expected)}</b></div><div><small>الفعلي</small><b>${money(sh.counted)}</b></div><div><small>${sh.diff < 0 ? 'عجز' : sh.diff > 0 ? 'زيادة' : 'مطابق'}</small><b style="color:${sh.diff < 0 ? 'var(--bad)' : 'var(--ok)'}">${money(sh.diff)}</b></div></div>
    <p>تسليم النقدية (${money(sh.counted - sh.opening)} ${CUR} بعد خصم الفكة الافتتاحية) إلى أمين خزينة الفرع:</p><select id="trs">${opts(trs.map(u => [u.id, u.name]))}</select>
    <div class="mbtns"><button class="ok" onclick="handOver('${sh.id}',$('#trs').value);afterClose('${sh.id}');printShift(byId('shifts','${sh.id}'),'Z');closeM();sessionStorage.removeItem('TAW_POS');P={br:null,cashier:null,reg:null,shift:null};$('#login').hidden=false;loginStep('br');toast('تم إقفال الوردية وتسليم النقدية.')">تأكيد التسليم وطباعة Z</button></div>`);
    $('#mbox h2 button').remove();
  } catch (e) { toast(e.message, 1); }
}

function afterClose(id) {
  const sh = byId('shifts', id); const sm = shiftSummary(sh);
  DEEB.notify('🔒 قفل الوردية ' + sh.no + '\n' + nameOf('branches', sh.br) + ' – ' + nameOf('registers', sh.reg) + '\nالكاشير: ' + nameOf('users', sh.cashier) + '\nصافي المبيعات: ' + money(sm.net) + ' – عدد الفواتير: ' + sm.n + '\n' + PAYK.filter(k => sm.pays[k]).map(k => PAYM[k] + ': ' + money(sm.pays[k])).join(' – ') + '\nالمصروفات من الدرج: ' + money(sm.dexp) + '\nالمتوقع: ' + money(sh.expected) + ' – الفعلي: ' + money(sh.counted) + ' – الفرق: ' + money(sh.diff) + (sm.drawers ? '\nمرات فتح الدرج دون بيع: ' + sm.drawers : ''));
  DEEB.backupDaily(true); DEEB.backupDownload('قفل_وردية_' + sh.no.replace(/[^\w؀-ۿ-]/g, ''));
}

/* ===== تقارير الاختصارات F3–F8 ===== */
function drawerBalUI() {
  P.shift = openShiftOf(P.reg); if (!P.shift) return; const sm = shiftSummary(P.shift);
  modal('رصيد الدرج الآن (F3)', `<div class="sumbox"><div><small>الرصيد الافتتاحي</small><b>${money(P.shift.opening)}</b></div><div><small>مبيعات نقدية</small><b>${money(sm.pays.cash)}</b></div><div><small>تحصيلات نقدية</small><b>${money(sm.cpay)}</b></div><div><small>مصروفات من الدرج</small><b>${money(sm.dexp)}</b></div></div><div class="sumbox" style="margin-top:8px"><div><small>النقدية المتوقعة بالدرج</small><b style="font-size:26px;color:var(--pri)">${money(sm.expected)} ${CUR}</b></div></div><div class="mbtns"><button class="sec" onclick="closeM()">إغلاق (Esc)</button></div>`);
}
function shiftInvoicesUI() {
  P.shift = openShiftOf(P.reg); if (!P.shift) return; const list = DB.sales.filter(s => s.shift === P.shift.id).sort((a, b) => b.ts - a.ts);
  modal('فواتير الوردية – العدد ' + list.filter(s => s.kind === 'S').length + ' (F4)', list.length ? `<div class="tw" style="max-height:60vh;overflow:auto"><table class="t"><tr><th>الرقم</th><th>الوقت</th><th>النوع</th><th>العميل</th><th>طريقة الدفع</th><th>الإجمالي</th><th></th></tr>${list.map(s => `<tr><td>${esc(s.no)}</td><td>${tm(s.ts)}</td><td>${s.kind === 'R' ? 'مرتجع' : 'بيع'}</td><td>${esc(s.cust ? nameOf('customers', s.cust) : '-')}</td><td>${PAYK.filter(k => s.pays[k]).map(k => PAYM[k]).join(' + ')}</td><td><b>${money(s.total)}</b></td><td><button class="sec" onclick="printInvoice(byId('sales','${s.id}'))">طباعة</button></td></tr>`).join('')}</table></div>` : '<div class="muted">لا توجد فواتير في هذه الوردية بعد.</div>', true);
}
function daySalesUI() {
  const d = TODAY(); const list = DB.sales.filter(s => s.br === P.br && s.date === d); const pays = {}; PAYK.forEach(k => pays[k] = 0); let n = 0, net = 0;
  list.forEach(s => { const g = s.kind === 'R' ? -1 : 1; if (s.kind === 'S') n++; net += g * s.total; PAYK.forEach(k => pays[k] += g * (s.pays[k] || 0)); });
  const sh = DB.shifts.filter(x => x.br === P.br && x.date === d);
  modal('مبيعات اليوم كله – كل الورديات (F6)', `<div class="sumbox"><div><small>عدد الفواتير</small><b>${n}</b></div><div><small>صافي المبيعات</small><b>${money(net)}</b></div><div><small>عدد الورديات</small><b>${sh.length}</b></div></div><table class="t" style="margin-top:10px">${PAYK.map(k => `<tr><td>${PAYM[k]}</td><td><b>${money(pays[k])}</b></td></tr>`).join('')}</table><table class="t" style="margin-top:10px"><tr><th>الوردية</th><th>نقطة البيع</th><th>الكاشير</th><th>الحالة</th><th>صافي المبيعات</th></tr>${sh.map(x => `<tr><td>${esc(x.no)}</td><td>${esc(nameOf('registers', x.reg).split(' – ')[0])}</td><td>${esc(nameOf('users', x.cashier))}</td><td>${x.status === 'open' ? 'مفتوحة' : 'مقفلة'}</td><td>${money(shiftSummary(x).net)}</td></tr>`).join('')}</table>`, true);
}
const DEXP_CATS = ['نثريات', 'أكياس وتغليف', 'نقل', 'ضيافة', 'صيانة بسيطة', 'ورق إيصالات حرارية', 'أخرى'];
function quickExpenseUI() {
  P.shift = openShiftOf(P.reg); if (!P.shift) return;
  modal('مصروف سريع من الدرج (F7)', `<div class="frm"><div><label>البند</label><select id="qxCat">${opts(DEXP_CATS.map(x => [x, x]))}</select></div><div><label>المبلغ (${CUR})</label><input id="qxAmt" type="number" min="0" step="0.01" placeholder="0.00"></div><div style="grid-column:1/-1"><label>البيان</label><input id="qxNote" placeholder="وصف المصروف"></div></div><div class="muted" style="margin-top:6px">يُخصم المبلغ من نقدية الدرج المتوقعة ويظهر في تقرير الوردية.</div><div class="mbtns"><button class="ok" id="qxOk">حفظ (Enter)</button><button class="sec" onclick="closeM()">إلغاء (Esc)</button></div>`);
  const ok = () => { const a = r2(+$('#qxAmt').value), note = $('#qxNote').value.trim(), cat = $('#qxCat').value; if ($('#qxAmt').value === '' || !(a > 0)) return toast('يرجى إدخال مبلغ أكبر من صفر.', 1); if (!note) return toast('يرجى كتابة بيان المصروف.', 1); const sm = shiftSummary(P.shift); if (a > sm.expected) return toast('المبلغ أكبر من النقدية المتوقعة بالدرج (' + money(sm.expected) + ').', 1);
    const e = { id: uid('E'), no: nextNo('expenses', 'مص-', 4), date: TODAY(), ts: Date.now(), user: P.cashier, br: P.br, cat, amount: a, acct: 'DRAWER', shift: P.shift.id, note: note + ' – من درج ' + nameOf('registers', P.reg).split(' – ')[0] };
    put('expenses', e); closeM(); toast('تم تسجيل المصروف ' + e.no); DEEB.kick(); DEEB.notify('💸 مصروف من الدرج ' + e.no + '\n' + nameOf('branches', P.br) + ' – ' + nameOf('registers', P.reg) + '\nالبند: ' + cat + '\nالمبلغ: ' + money(a) + ' ' + CUR + '\nالبيان: ' + note); };
  $('#qxOk').onclick = ok; $$('#mbox input').forEach(e => e.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } });
}
function topItemsUI() {
  const d = TODAY(); const m = {}; DB.sales.filter(s => s.br === P.br && s.date === d).forEach(s => { const g = s.kind === 'R' ? -1 : 1; s.lines.forEach(l => { const o = m[l[0]] || (m[l[0]] = { q: 0, v: 0 }); o.q += g * l[1]; o.v += g * (l[1] * l[2] - l[3]); }); });
  const rows = Object.entries(m).sort((a, b) => b[1].v - a[1].v).slice(0, 15);
  modal('الأصناف الأكثر مبيعًا اليوم – ' + nameOf('branches', P.br) + ' (F8)', rows.length ? `<table class="t"><tr><th>م</th><th>الصنف</th><th>الكمية</th><th>القيمة</th></tr>${rows.map(([id, o], i) => `<tr><td>${i + 1}</td><td>${esc(nameOf('items', id))}</td><td>${num(r3(o.q))}</td><td><b>${money(o.v)}</b></td></tr>`).join('')}</table>` : '<div class="muted">لا توجد مبيعات اليوم بعد.</div>', true);
}
function collectUI() {
  P.shift = openShiftOf(P.reg); if (!P.shift) return; const cs = DB.customers.filter(c => c.kind === 'credit' && custBal(c.id) > 0);
  if (!cs.length) return toast('لا توجد مديونيات لعملاء الآجل.', 1);
  modal('تحصيل نقدي من عميل آجل (Alt+1)', `<div class="frm"><div><label>العميل</label><select id="cpC">${opts(cs.map(c => [c.id, c.name + ' – الرصيد ' + money(custBal(c.id))]))}</select></div><div><label>المبلغ (${CUR})</label><input id="cpA" type="number" min="0" step="0.01" placeholder="0.00"></div></div><div class="mbtns"><button class="ok" id="cpOk">حفظ وطباعة الإيصال (Enter)</button><button class="sec" onclick="closeM()">إلغاء (Esc)</button></div>`);
  const ok = () => { const c = $('#cpC').value, a = r2(+$('#cpA').value); if ($('#cpA').value === '' || !(a > 0)) return toast('يرجى إدخال مبلغ أكبر من صفر.', 1); if (a > custBal(c) + 0.009) return toast('المبلغ أكبر من رصيد العميل.', 1);
    const p = { id: uid('CPY'), no: nextNo('custPays', 'تحص-', 4), date: TODAY(), ts: Date.now(), cust: c, amount: a, acct: 'DRAWER', shift: P.shift.id, br: P.br, user: P.cashier, note: 'تحصيل نقدي بالدرج – ' + nameOf('registers', P.reg).split(' – ')[0] };
    put('custPays', p); closeM(); DEEB.kick(); toast('تم تسجيل التحصيل ' + p.no); DEEB.notify('💵 تحصيل من عميل ' + p.no + '\n' + nameOf('customers', c) + '\nالمبلغ: ' + money(a) + ' ' + CUR + '\nالرصيد بعد التحصيل: ' + money(custBal(c)));
    openPrint('سند تحصيل ' + p.no, `<div class="rc"><div style="text-align:center"><b>${esc(S().company.name)}</b><div class="dl"></div><b>سند تحصيل ${esc(p.no)}</b><div>${dtm(p.ts)}</div></div><div class="dl"></div><div class="rr"><span>العميل</span><b>${esc(nameOf('customers', c))}</b></div><div class="rr big"><span>المبلغ</span><b>${money(a)} ${CUR}</b></div><div class="rr"><span>الرصيد بعد التحصيل</span><span>${money(custBal(c))}</span></div><div class="dl"></div><div style="text-align:center;font-size:9px">${DEV.line}<br>${DEV.site}</div></div>`, { raw: true, css: RECEIPT_CSS, autoClose: true }); };
  $('#cpOk').onclick = ok; $$('#mbox input').forEach(e => e.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } });
}

/* ===== لوحة المفاتيح والتشغيل ===== */
function bindCode() {
  const c = $('#code');
  c.addEventListener('keydown', e => {
    const b = $('#sugg');
    if (b.style.display === 'block' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); SGI = (SGI + (e.key === 'ArrowDown' ? 1 : -1) + SG.length) % SG.length; showSugg(SG); return; }
    if (e.key === 'Enter') { e.preventDefault(); if (b.style.display === 'block' && SG.length && !/^\d+$/.test(c.value.trim())) pickSugg(SGI); else scan(); }
  });
  c.addEventListener('input', () => { const v = c.value.trim(); if (/^\d+$/.test(v) || v.length < 2) { $('#sugg').style.display = 'none'; return; } showSugg(searchItems(v)); });
  c.addEventListener('blur', () => setTimeout(() => $('#sugg').style.display = 'none', 150));
}
setInterval(() => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }, 1000);

function posStd() {
  DEEB.init({
    app: 'ELMAKOOK', title: 'ELMAKOOK ERP – شاشة الكاشير',
    company: () => S().company.name + (P.br ? ' – ' + nameOf('branches', P.br) : ''),
    users: () => DB.users.map(u => ({ id: u.id, name: u.name, role: u.role, roleName: ROLES[u.role] })),
    isManager: u => ['gm', 'manager', 'supervisor'].includes(u.role),
    getUserPin: id => (byId('users', id) || {}).pin || null,
    setUserPin: (id, rec) => { const d = Object.assign({}, byId('users', id)); if (rec) d.pin = rec; else delete d.pin; put('users', d); },
    currentUserId: () => P.reg ? P.cashier : null,
    logout: () => { CART.lines.length ? holdSale() : 0; sessionStorage.removeItem('TAW_POS'); P = { br: null, cashier: null, reg: null, shift: null }; $('#login').hidden = false; loginStep('br'); },
    cfgGet: () => S().deeb || {}, cfgSet: o => put('settings', Object.assign({}, S(), { deeb: o })),
    logDrawer: r => put('log', Object.assign({}, r, { kind: 'drawer', shift: P.shift && P.shift.id, br: P.br, reg: P.reg, amount: 0, note: 'فتح الدرج دون بيع: ' + r.reason })),
    drawerCtx: () => ({ label: nameOf('branches', P.br) + ' – ' + nameOf('registers', P.reg).split(' – ')[0] + (P.shift ? ' – وردية ' + P.shift.no : '') }),
    drawerRows: () => DB.log.filter(l => l.kind === 'drawer').sort((a, b) => b.ts - a.ts),
    snapshot: () => DB, backupNote: 'وملف يُنزَّل تلقائيًا مع قفل كل وردية',
    refocus: focusCode, modalOpen: isM, toast,
    barVisible: () => $('#login').hidden,
    onKey: (c) => { if (c === 'Esc' && isM()) { closeM(); return true; } return false; },
    keys: () => !P.reg ? [] : [
      { k: 'F2', t: 'بحث عن صنف', short: 'بحث', fn: () => { closeM(); $('#code').select(); } },
      { k: 'F3', t: 'رصيد الدرج الآن', short: 'رصيد الدرج', fn: drawerBalUI },
      { k: 'F4', t: 'فواتير الوردية وعددها', short: 'فواتير الوردية', fn: shiftInvoicesUI },
      { k: 'F5', t: 'مبيعات الوردية حسب طريقة الدفع', short: 'مبيعات الوردية', fn: xReport },
      { k: 'F6', t: 'مبيعات اليوم كله (جميع الورديات)', short: 'مبيعات اليوم', fn: daySalesUI },
      { k: 'F7', t: 'تسجيل مصروف سريع يُخصم من الدرج', short: 'مصروف', fn: quickExpenseUI },
      { k: 'F8', t: 'الأصناف الأكثر مبيعًا اليوم', short: 'الأكثر مبيعًا', fn: topItemsUI },
      { k: 'F9', t: 'الدفع والطباعة', short: 'الدفع', fn: () => { if (!isM()) payUI(); } },
      { k: 'F10', t: 'قفل الوردية وجرد الدرج', short: 'قفل الوردية', fn: closeShiftUI },
      { k: 'Alt+0', t: 'فتح الدرج دون بيع (برقم المدير)', short: 'فتح الدرج', fn: () => DEEB.drawerManual() },
      { k: 'Alt+1', t: 'تحصيل من عميل آجل', short: 'تحصيل', fn: collectUI },
      { k: 'Alt+2', t: 'سداد مورد (من لوحة الإدارة)', off: true, bar: false },
      { k: 'Alt+3', t: 'بضاعة واردة (من لوحة الإدارة)', off: true, bar: false },
      { k: 'Alt+4', t: 'الفواتير المعلّقة', short: 'المعلّقة', fn: heldList },
      { k: 'Alt+5', t: 'مرتجع', short: 'مرتجع', fn: returnUI },
      { k: 'Alt+6', t: 'العميل وبرنامج الولاء', bar: false, fn: custUI },
      { k: 'Alt+7', t: 'كوبون خصم', bar: false, fn: couponUI },
      { k: 'Alt+8', t: 'تعليق الفاتورة الحالية', bar: false, fn: holdSale },
      { k: 'Alt+9', t: 'إعادة طباعة آخر إيصال', bar: false, fn: lastReceipt }]
  });
}
/* ===== الماسح (الإسكانر اليدوي أو البورتابل أو الكاميرا): يقرأ من أي مكان في الشاشة ===== */
function findByCands(cands) { for (const c of cands) { const r = parseCode(c); if (r) return r; } return null; }
function posScan(code, cands, raw) {
  if (!$('#login').hidden || !P.reg) return false;
  if (isM()) {
    if ($('#rno')) { const s = cands.map(c => DB.sales.find(x => x.no === c.toUpperCase() && x.kind === 'S')).find(Boolean); $('#rno').value = s ? s.no : code; retFind(); return !!s; }
    if ($('#cq')) { $('#cq').value = code; $('#cq').dispatchEvent(new Event('input')); return true; }
    const vq = $$('.vq'); if (vq.length) { const r = findByCands(cands); const e = r && vq.find(x => x.dataset.id === r.it.id); if (e) { e.value = (+e.value || 0) + 1; e.focus(); return true; } toast('القطعة دي مش من الموديل المفتوح: ' + (r ? r.it.name : raw), 1); return false; }
    toast('أغلق النافذة المفتوحة أولًا ثم امسح القطعة.', 1); return false;
  }
  const ph = cands.find(c => /^01\d{9}$/.test(c)); if (ph) { $('#code').value = ph; scan(); return true; }
  const r = findByCands(cands);
  if (!r) { toast('الكود غير معرّف في الأصناف: ' + raw, 1); return false; }
  if (r.it.w && !r.scale) { weighUI(r.it); return true; }
  addItem(r.it, r.scale ? r.qty : (r.unit === 'ctn' ? r.it.cpc : 1), { ctn: r.unit === 'ctn' }); focusCode(); return true;
}
initStore().then(() => {
  posStd();
  DEEB_SCAN.init({ onScan: posScan, accept: el => el && el.dataset && el.dataset.scan === 'raw' }); DEEB_SCAN.pill($('.top .sp').parentNode.insertBefore(document.createElement('span'), $('.top .sp')));
  bindCode();
  onData((cols, remote) => { if (!P.reg) { if (!$('#login').hidden && remote) { /* تحديث قائمة الحالة */ } return; } if (cols.includes('_net') || remote) renderTop(); if (remote && (cols.includes('items') || cols.includes('promos') || cols.includes('bprices') || cols.includes('*'))) { renderCart(); renderTiles(); } if (remote && !openShiftOf(P.reg)) { toast('تم إقفال الوردية من لوحة الإدارة.', 1); CART.lines = []; logout(); } });
  const sv = JSON.parse(sessionStorage.getItem('TAW_POS') || 'null');
  const q = new URLSearchParams(location.search);
  if (sv && openShiftOf(sv.reg)) { P = Object.assign(P, sv); enter(); }
  else if (q.get('demo')) { const sh = DB.shifts.find(s => s.status === 'open' && s.br === (q.get('br') || 'B1')); if (sh) { P = { br: sh.br, cashier: sh.cashier, reg: sh.reg }; enter(); } else { const b = q.get('br') || 'B1'; const u = DB.users.find(x => x.br === b && x.role === 'cashier' && !DB.shifts.some(s => s.cashier === x.id && s.status === 'open')); const rg = DB.registers.find(r => r.br === b && !openShiftOf(r.id)); if (u && rg) { try { openShift({ br: b, reg: rg.id, cashier: u.id, opening: 500 }); P = { br: b, cashier: u.id, reg: rg.id }; enter(); } catch (e) { loginStep('br'); } } else loginStep('br'); } }
  else loginStep('br');
}).catch(e => { document.body.innerHTML = '<h2 style="padding:30px">تعذر تشغيل شاشة الكاشير: ' + esc(e.message) + '</h2>'; });
document.addEventListener('click', e => { if (!isM() && $('#login').hidden && !e.target.closest('input,select,button,a,.tile,tr')) focusCode(); });
