/* DEEB GAMES — زرار الخروج الموحّد من اللعبة
   الاستخدام: <script src="/deeb-exit.js" defer></script>
   data-pos (اختياري): tl | tr | bl | br  — مكان الزرار (افتراضي tl = فوق شمال)
   data-y / data-x (اختياري): إزاحة بالبكسل من الحافة
   data-to (اختياري): الصفحة اللي يروح لها لو المتصفح مقفلش النافذة (افتراضي /bye.html)
   Developed and provided by : Mohammad Aldeeb — aldeebdata.com */
(function () {
  'use strict';
  if (window.DeebExit) return;
  var S = document.currentScript || {};
  var D = S.dataset || {};
  var POS = D.pos || 'tl', Y = (D.y || 8) + 'px', X = (D.x || 8) + 'px';
  var TO = D.to || ('/bye.html?g=' + encodeURIComponent(document.title.split(/[—|–-]/)[0].trim()) + '&u=' + encodeURIComponent(location.pathname));
  var side = (POS.charAt(0) === 'b' ? 'bottom:' : 'top:') + Y + ';' + (POS.charAt(1) === 'r' ? 'right:' : 'left:') + X + ';';

  var css = '' +
    '#dex-btn{position:fixed;' + side + 'z-index:2147483600;width:38px;height:38px;border-radius:50%;border:2px solid rgba(255,255,255,.55);' +
    'background:rgba(20,16,12,.55);color:#fff;font:700 20px/1 Tahoma,Arial,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;' +
    'padding:0;opacity:.7;-webkit-tap-highlight-color:transparent;backdrop-filter:blur(3px)}' +
    '#dex-btn:hover{opacity:1;background:rgba(190,30,30,.85)}' +
    '#dex-ov{position:fixed;inset:0;z-index:2147483601;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;direction:rtl}' +
    '#dex-ov.on{display:flex}' +
    '#dex-box{background:#16120d;border:2px solid #e7b23c;border-radius:18px;padding:22px 26px;min-width:260px;text-align:center;' +
    'font:700 18px Cairo,Tahoma,sans-serif;color:#fff;box-shadow:0 12px 40px rgba(0,0,0,.6)}' +
    '#dex-box p{margin:0 0 16px}' +
    '#dex-box button{font:700 17px Cairo,Tahoma,sans-serif;border:0;border-radius:12px;padding:10px 22px;margin:0 6px;cursor:pointer}' +
    '#dex-yes{background:#d23a2a;color:#fff}#dex-no{background:#e7b23c;color:#2a1a05}';

  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; return e; }

  function leave() {
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    try { document.querySelectorAll('audio,video').forEach(function (m) { m.pause(); }); } catch (e) {}
    try { window.close(); } catch (e) {}
    /* لو المتصفح ما سمحش يقفل النافذة (كروم بيمنع ده للتابات العادية):
       نرجع للصفحة اللي جيت منها لو موجودة، وإلا صفحة «خرجت من اللعبة» خفيفة توقف اللعبة تمامًا */
    setTimeout(function () {
      var ref = document.referrer, here = location.href.split('#')[0];
      if (ref && ref.split('#')[0] !== here && history.length > 1) { history.back(); setTimeout(function () { location.replace(TO); }, 700); }
      else location.replace(TO);
    }, 200);
  }

  function init() {
    var st = el('style', {}); st.textContent = css; document.head.appendChild(st);
    var btn = el('button', { id: 'dex-btn', type: 'button', title: 'خروج من اللعبة', 'aria-label': 'خروج من اللعبة' }, '✕');
    var ov = el('div', { id: 'dex-ov' }, '<div id="dex-box"><p>تخرج من اللعبة؟</p><button id="dex-yes" type="button">أيوه، اخرج</button><button id="dex-no" type="button">لأ، كمّل</button></div>');
    document.body.appendChild(btn); document.body.appendChild(ov);
    var stop = function (e) { e.stopPropagation(); };
    ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'click'].forEach(function (t) { btn.addEventListener(t, stop); ov.addEventListener(t, stop); });
    btn.addEventListener('click', function () {
      try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
      ov.classList.add('on');
    });
    ov.querySelector('#dex-yes').addEventListener('click', leave);
    ov.querySelector('#dex-no').addEventListener('click', function () { ov.classList.remove('on'); });
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.classList.remove('on'); });
  }
  window.DeebExit = { open: function () { var o = document.getElementById('dex-ov'); if (o) o.classList.add('on'); }, leave: leave };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
