/* DEEB GAMES — زرار المشاركة الموحّد (واتساب · ماسنجر · فيسبوك · تليجرام · نسخ اللينك)
   الاستخدام: <script src="/deeb-share.js" defer data-game="اسم اللعبة" data-show="#menu"></script>
   data-show (اختياري): الزرار العائم يظهر بس وهو العنصر ده ظاهر (شاشة القايمة).
   data-float="0" (اختياري): من غير زرار عائم، وافتح اللوحة بـ DeebShare.open()
   Developed and provided by : Mohammad Aldeeb — aldeebdata.com */
(function () {
  'use strict';
  if (window.DeebShare) return;
  var S = document.currentScript || {};
  var D = S.dataset || {};
  var GAME = D.game || document.title;
  /* روابط مشاركة خفيفة للصفحات الكبيرة عشان معاينة الواتساب تظهر */
  var SHORT = { 'https://aldeebdata.com/fady-ya-osta/v2/': 'https://aldeebdata.com/fady2/' };
  var URL0 = D.url || (location.origin + location.pathname);
  URL0 = SHORT[URL0] || URL0;
  var MSG0 = D.msg || ('جرّب لعبة «' + GAME + '» من DEEB GAMES، مصرية وببلاش 👇');
  var E = encodeURIComponent;
  var MOB = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  var css = '' +
    '#dsh-fab{position:fixed;left:14px;bottom:14px;z-index:2147483000;display:none;align-items:center;gap:8px;' +
    'font:700 16px Cairo,Tahoma,sans-serif;color:#2a0f4f;background:#ffc83d;border:0;border-radius:40px;padding:10px 18px;' +
    'box-shadow:0 5px 0 #b9831b,0 8px 20px rgba(0,0,0,.35);cursor:pointer;direction:rtl}' +
    '#dsh-fab svg{width:20px;height:20px}#dsh-fab:focus-visible{outline:3px solid #fff;outline-offset:3px}' +
    '#dsh{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;' +
    'background:rgba(10,4,25,.72);padding:16px;direction:rtl;font:16px/1.5 Cairo,Tahoma,sans-serif;color:#fff}' +
    '#dsh.on{display:flex}' +
    '#dsh .p{background:#1d1040;border:2px solid rgba(255,255,255,.18);border-radius:24px;padding:22px;max-width:520px;width:100%;text-align:center}' +
    '#dsh h3{margin:0;font-size:26px}#dsh .h{opacity:.8;font-size:14px;margin-top:4px}' +
    '#dsh .g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px}' +
    '#dsh .g a,#dsh .g button{display:flex;align-items:center;justify-content:center;min-height:50px;border:0;border-radius:14px;' +
    'font:700 17px Cairo,Tahoma,sans-serif;color:#fff;text-decoration:none;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.3)}' +
    '#dsh .wa{background:#1fa855}#dsh .ms{background:linear-gradient(135deg,#0a7cff,#a033ff,#ff5280)}#dsh .fb{background:#1877f2}' +
    '#dsh .tg{background:#2aa3de}#dsh .cp{background:rgba(255,255,255,.16)}#dsh .nt{background:#ffc83d;color:#2a0f4f!important}' +
    '#dsh .l{direction:ltr;margin-top:12px;font-size:14px;background:rgba(0,0,0,.3);border-radius:10px;padding:8px;word-break:break-all;user-select:all}' +
    '#dsh .x{margin-top:14px;background:transparent;border:2px solid rgba(255,255,255,.3);color:#fff;border-radius:12px;padding:8px 22px;font:700 15px Cairo,Tahoma,sans-serif;cursor:pointer}' +
    '@media(max-width:420px){#dsh .g{grid-template-columns:1fr}}';

  function el(t, a, h) { var e = document.createElement(t); for (var k in a) e.setAttribute(k, a[k]); if (h != null) e.textContent = h; return e; }

  var st = el('style'); st.textContent = css;
  var box = el('div', { id: 'dsh', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'شارك اللعبة' });
  var p = el('div', { 'class': 'p' });
  var h3 = el('h3', {}, 'ابعت «' + GAME + '» لصحابك');
  var hint = el('div', { 'class': 'h' }, 'اختار هتبعتها منين');
  var g = el('div', { 'class': 'g' });
  var aWa = el('a', { 'class': 'wa', target: '_blank', rel: 'noopener' }, 'واتساب');
  var aMs = el('a', { 'class': 'ms', target: '_blank', rel: 'noopener' }, 'ماسنجر');
  var aFb = el('a', { 'class': 'fb', target: '_blank', rel: 'noopener' }, 'فيسبوك');
  var aTg = el('a', { 'class': 'tg', target: '_blank', rel: 'noopener' }, 'تليجرام');
  var bCp = el('button', { 'class': 'cp', type: 'button' }, 'انسخ اللينك');
  var bNt = el('button', { 'class': 'nt', type: 'button' }, 'تطبيقات تانية');
  var lnk = el('div', { 'class': 'l' });
  var bX = el('button', { 'class': 'x', type: 'button' }, 'رجوع');
  [aWa, aMs, aFb, aTg, bCp, bNt].forEach(function (b) { g.appendChild(b); });
  [h3, hint, g, lnk, bX].forEach(function (b) { p.appendChild(b); });
  box.appendChild(p);

  var fab = el('button', { id: 'dsh-fab', type: 'button', 'aria-label': 'شارك اللعبة' });
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  fab.appendChild(document.createTextNode('ابعتها لصحابك'));

  var cur = { msg: MSG0, url: URL0 };
  function fill() {
    var full = cur.msg.indexOf(cur.url) >= 0 ? cur.msg : cur.msg + '\n' + cur.url;
    aWa.href = 'https://wa.me/?text=' + E(full);
    aMs.href = MOB ? 'fb-messenger://share/?link=' + E(cur.url) : 'https://www.facebook.com/sharer/sharer.php?u=' + E(cur.url);
    aFb.href = 'https://www.facebook.com/sharer/sharer.php?u=' + E(cur.url);
    aTg.href = 'https://t.me/share/url?url=' + E(cur.url) + '&text=' + E(cur.msg.replace(cur.url, '').trim());
    lnk.textContent = cur.url;
    bNt.style.display = navigator.share ? '' : 'none';
    cur.full = full;
  }
  function open(o) {
    o = o || {};
    var m = o.msg || MSG0;
    for (var k in SHORT) m = m.split(k).join(SHORT[k]);
    cur = { msg: m, url: SHORT[o.url] || o.url || URL0 };
    fill(); box.classList.add('on');
    try { if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    setTimeout(function () { try { aWa.focus(); } catch (e) {} }, 30);
  }
  function close() { box.classList.remove('on'); }
  var isOpen = function () { return box.classList.contains('on'); };

  bX.onclick = close;
  box.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === box) close(); });
  ['pointerdown', 'mousedown', 'touchstart', 'touchend', 'mouseup'].forEach(function (t) {
    box.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
  });
  ['keydown', 'keyup', 'keypress'].forEach(function (t) {
    window.addEventListener(t, function (e) {
      if (!isOpen()) return;
      if (t === 'keydown' && e.key === 'Escape') close();
      e.stopImmediatePropagation();
    }, true);
  });
  bNt.onclick = function () { navigator.share({ title: GAME + ' — DEEB GAMES', text: cur.msg, url: cur.url }).catch(function () {}); };
  bCp.onclick = function () {
    var done = function () { bCp.textContent = 'اتنسخ ✓'; setTimeout(function () { bCp.textContent = 'انسخ اللينك'; }, 1600); };
    var fb = function () { var t = el('textarea'); t.value = cur.full; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); };
    try { navigator.clipboard.writeText(cur.full).then(done, fb); } catch (e) { fb(); }
  };
  fab.addEventListener('click', function (e) { e.stopPropagation(); open(); });
  ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) { fab.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });

  function mount() {
    document.head.appendChild(st);
    document.body.appendChild(box);
    if (D.float !== '0') {
      document.body.appendChild(fab);
      var sel = D.show;
      var tick = function () {
        var vis = true;
        if (sel) {
          var t = document.querySelector(sel);
          vis = !!t && t.getClientRects().length > 0 && getComputedStyle(t).visibility !== 'hidden' && getComputedStyle(t).opacity !== '0';
        }
        fab.style.display = vis && !isOpen() ? 'flex' : 'none';
      };
      tick(); setInterval(tick, 400);
    }
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  window.DeebShare = { open: open, close: close };
})();
