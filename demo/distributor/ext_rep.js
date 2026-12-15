/* DISTRIBUTOR ERP SYSTEM – تطبيق المندوب: الحضور والانصراف بصورة لايف وموقع
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
'use strict';
let CAM = null;
const myEmp = () => DB.employees.find(e => e.rep === REP.id && e.st !== 'left');
const myAtt = () => { const e = myEmp(); return e ? byId('attend', e.id + '_' + TODAY()) : null; };
function attStop() { if (!CAM) return; try { if (CAM.stream) CAM.stream.getTracks().forEach(t => t.stop()); } catch (e) { } if (CAM.w != null) navigator.geolocation.clearWatch(CAM.w); clearInterval(CAM.iv); const g = CAM.gps; CAM = null; if (g && REP && GPSW == null) startGPS(); }
function attCard(full) {
  const e = myEmp(); if (!e) return ''; const a = myAtt() || {}; if (!full && a.in) return '';
  const th = s => s ? `<img src="${esc(s)}" style="width:46px;height:60px;object-fit:cover;border-radius:8px;vertical-align:middle;margin-inline-start:6px">` : '';
  if (!full) return `<div class="card" style="border:2px solid var(--acc)"><h3>📸 لم تسجّل حضورك اليوم</h3><button class="ok" style="width:100%" onclick="attStart('in')">تسجيل الحضور بالصورة</button></div>`;
  const c = comCalc(REP.id, TODAY().slice(0, 7)), h = handover(REP.id), need = +hrCfg().hand; const li = (ok, t) => `<div class="row"><span>${t}</span><b style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">${ok ? '✅ تم' : '⏳ لم يتم'}</b></div>`;
  return `<div class="card"><h3>📸 حضوري وانصرافي</h3><div class="row"><span>الحضور</span><span><b>${a.in || '—'}</b>${th(a.inP)}</span></div><div class="row"><span>الانصراف</span><span><b>${a.out || '—'}</b>${th(a.outP)}</span></div>
  ${a.in && !a.out && need ? `<div style="font-size:12.5px;color:var(--mut);margin-top:8px">قبل الانصراف يعتمد المخزن والخزينة تسليم آخر اليوم:</div>${li(h.cash, '💰 تسليم العهدة النقدية')}${h.need ? li(h.van, '🚚 تفريغ رصيد السيارة بالمخزن') : ''}${!h.ok && window.DEEB_DEMO ? `<button class="sec" style="width:100%;margin-top:6px" onclick="demoHand()">🧪 للتجربة: اعتماد التسليم نيابة عن أمين المخزن</button>` : ''}` : ''}
  <div class="btns" style="margin-top:8px">${!a.in ? `<button class="ok" onclick="attStart('in')">📸 تسجيل الحضور</button>` : !a.out ? `<button class="acc" onclick="attStart('out')">📸 تسجيل الانصراف</button>` : '<span class="badge g">اكتمل تسجيل اليوم</span>'}</div></div>
  <div class="card"><h3>💵 عمولتي هذا الشهر</h3>${comCfg().basis === 'collect' ? `<div class="row"><span>المحصّل فعليًا</span><b>${money(c.coll)}</b></div><div class="row"><span>نسبة العمولة</span><b>${num(c.rate)}%</b></div>` : `<div class="row"><span>صافي المبيعات</span><b>${money(c.ach)}</b></div>`}${c.sh ? `<div class="row"><span>خصم عجز النقدية</span><b>${money(c.sh)}</b></div>` : ''}<div class="row"><b>المستحق حتى الآن</b><span class="tot">${money(c.net)}</span></div></div>`;
}
function demoHand() { settleNow(REP.id, 'U3'); toast('تم اعتماد تسليم العهدة وتفريغ السيارة في المخزن.'); go('more'); }
async function attStart(k) {
  const e = myEmp(), a = myAtt() || {}; if (!e) return; attStop();
  if (k === 'in' && a.in) return toast('تم تسجيل حضورك من قبل.', 1); if (k === 'out' && !a.in) return toast('سجّل الحضور أولًا.', 1); if (k === 'out' && a.out) return toast('تم تسجيل انصرافك من قبل.', 1);
  if (k === 'out' && +hrCfg().hand) { const h = handover(REP.id); if (!h.ok) { go('more'); return toast(!h.cash ? 'لا يمكن الانصراف قبل تسليم العهدة النقدية واعتمادها.' : 'لا يمكن الانصراف قبل تفريغ رصيد السيارة في المخزن.', 1); } }
  CAM = { k, pos: null, shot: null }; const me = CAM;
  $('#main').innerHTML = `<div class="card"><h3>📸 ${k === 'in' ? 'تسجيل الحضور' : 'تسجيل الانصراف'}</h3><div style="position:relative;background:#111;border-radius:14px;overflow:hidden;aspect-ratio:3/4"><video id="av" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1)"></video><img id="ai" hidden style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></div><div id="ast" style="margin:10px 0;font-size:13.5px;line-height:1.8"></div><div class="btns" id="abt"></div></div>`;
  me.iv = setInterval(() => { if (!document.getElementById('av')) attStop(); }, 700); attDraw();
  /* يتوقف تتبع خط السير مؤقتًا حتى تأخذ شاشة الحضور قراءة GPS جديدة */
  if (GPSW != null) { navigator.geolocation.clearWatch(GPSW); GPSW = null; me.gps = true; }
  if (!navigator.geolocation) me.gerr = 'الجهاز لا يدعم تحديد الموقع.';
  else me.w = navigator.geolocation.watchPosition(p => { if (CAM !== me) return; me.gerr = ''; me.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy), ts: Date.now() }; attDraw(); }, x => { if (CAM !== me) return; me.gerr = x.code === 1 ? 'يرجى السماح بالموقع من إعدادات المتصفح.' : 'تعذر تحديد الموقع. افتح الـ GPS وقف في مكان مكشوف.'; attDraw(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 });
  if (!window.isSecureContext) { me.cerr = 'الكاميرا والموقع يعملان من الرابط الآمن (https) فقط. افتح التطبيق من رابط الشركة الآمن.'; return attDraw(); }
  try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 } }, audio: false }); if (CAM !== me) return s.getTracks().forEach(t => t.stop()); me.stream = s; $('#av').srcObject = s; }
  catch (x) { if (CAM !== me) return; me.cerr = 'تعذر فتح الكاميرا. اسمح بالكاميرا، وافتح الرابط من Chrome أو Safari وليس من داخل تطبيق آخر.'; }
  attDraw();
}
function attGeo() { const w = workPlace(myEmp()), c = hrCfg(), p = CAM.pos; if (!p) return { w }; const d = Math.round(haversine([p.lat, p.lng], [w.lat, w.lng]) * 1000); return { w, d, inR: d <= +c.radius, good: p.acc <= +c.acc }; }
function attDraw() {
  if (!CAM || !$('#ast')) return; const g = attGeo(), c = hrCfg(), p = CAM.pos; const ok = !!(p && g.inR && g.good && CAM.stream); const col = t => `<div style="color:${t[0] ? 'var(--ok)' : 'var(--bad)'};font-weight:600">${t[1]}</div>`;
  $('#ast').innerHTML = (CAM.cerr ? col([0, '📷 ' + CAM.cerr]) : CAM.stream ? col([1, '📷 الكاميرا تعمل']) : '<div>📷 جارٍ فتح الكاميرا...</div>') +
    (CAM.gerr && !p ? col([0, '📍 ' + CAM.gerr]) : !p ? '<div>📍 جارٍ تحديد موقعك...</div>' : col([g.inR, `📍 تبعد ${num(g.d)} متر عن ${esc(g.w.name)} (المسموح ${num(c.radius)} متر)`]) + (g.good ? '' : col([0, `إشارة الموقع ضعيفة (±${p.acc} متر). انتظر أو تحرك إلى مكان مكشوف.`])));
  const demo = p && !g.inR && window.DEEB_DEMO ? `<button class="sec" style="flex:1 1 100%" onclick="demoPlace()">🧪 للتجربة: اعتبر مكاني الحالي هو مكان العمل</button>` : '';
  $('#abt').innerHTML = CAM.shot ? `<button class="ok" onclick="attSave()">✅ تأكيد</button><button class="sec" onclick="attRetake()">إعادة التصوير</button>` : `<button class="ok" ${ok ? '' : 'disabled style="opacity:.45"'} onclick="attShot()">📸 التقط الصورة</button>${demo}<button class="sec" onclick="go('more')">إلغاء</button>`;
}
function demoPlace() { if (!CAM || !CAM.pos) return; const w = workPlace(myEmp()); put('warehouses', Object.assign({}, w, { lat: CAM.pos.lat, lng: CAM.pos.lng })); toast('تم ضبط مكان العمل على موقعك الحالي للتجربة.'); attDraw(); }
function attShot() {
  const v = $('#av'), g = attGeo(); if (!CAM.stream || !v.videoWidth) return toast('انتظر حتى تظهر الصورة.', 1); if (!CAM.pos || !g.inR || !g.good) return toast('يجب أن تكون داخل نطاق مكان العمل.', 1);
  const W = 300, H = 400, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); const s = Math.max(W / v.videoWidth, H / v.videoHeight), dw = v.videoWidth * s, dh = v.videoHeight * s; x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh); x.restore();
  const d = new Date(); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, H - 44, W, 44); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 14px Tahoma'; x.fillText(REP.name + ' – ' + (CAM.k === 'in' ? 'حضور' : 'انصراف'), W / 2, H - 26); x.font = '12px Tahoma'; x.fillText(dstr(d) + '  ' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + '  –  ' + g.d + ' متر', W / 2, H - 8);
  CAM.shot = { img: c.toDataURL('image/jpeg', .55), t: pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2), ts: +d, day: TODAY(), d: g.d, acc: CAM.pos.acc, lat: CAM.pos.lat, lng: CAM.pos.lng }; $('#ai').src = CAM.shot.img; $('#ai').hidden = false; attDraw();
}
function attRetake() { CAM.shot = null; $('#ai').hidden = true; attDraw(); }
function attSave() {
  const s = CAM.shot, k = CAM.k, e = myEmp(); if (!s) return; if (s.day !== TODAY() || Date.now() - s.ts > 120000) { attRetake(); return toast('مرّ وقت طويل على الصورة. التقطها مرة أخرى.', 1); }
  if (k === 'out' && +hrCfg().hand && !handover(REP.id).ok) { go('more'); return toast('لا يمكن الانصراف قبل تسليم العهدة.', 1); }
  const id = e.id + '_' + s.day; const a = Object.assign({ id, emp: e.id, date: s.day, in: '', out: '' }, byId('attend', id) || {}, { st: 'P', src: 'photo' }); a[k] = s.t; a[k + 'P'] = s.img; a[k + 'G'] = { d: s.d, acc: s.acc, lat: s.lat, lng: s.lng };
  put('attend', a); toast(k === 'in' ? 'تم تسجيل حضورك ' + s.t : 'تم تسجيل انصرافك ' + s.t); go('more');
}
