/* DEEB ERP – طبقة النسخة التجريبية (بيانات وهمية تُحفظ على جهاز المستخدم فقط)
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
(function () {
  'use strict';
  var CFG = window.DEEB_DEMO || {};
  var WA = '201508666176', SITE = 'https://aldeebdata.com', MAIL = 'info@aldeebdata.com', MOB = '01066660553';
  var waMsg = 'السلام عليكم، جرّبت النسخة التجريبية من ' + (CFG.title || 'DEEB ERP') + ' وأرغب في طلب نسختي الخاصة بنشاطي.';
  var waLink = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(waMsg);
  CFG.waLink = waLink;

  /* ===== الشريط الثابت أعلى الشاشة ===== */
  var css = '#demo-bar{box-sizing:border-box;position:fixed;top:0;left:0;right:0;z-index:1900;background:linear-gradient(90deg,#7a1f1f,#b8452b);color:#fff;font:600 13px "Segoe UI",Tahoma,Arial,sans-serif;direction:rtl;display:flex;align-items:center;gap:6px;padding:5px 10px;box-shadow:0 2px 6px #0004;flex-wrap:wrap}' +
    '#demo-bar .dt{flex:1;min-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#demo-bar .dt small{font-weight:400;opacity:.9;margin-inline-start:6px}' +
    '#demo-bar a,#demo-bar button{font:600 12.5px "Segoe UI",Tahoma,Arial,sans-serif;border:0;border-radius:7px;padding:5px 10px;cursor:pointer;text-decoration:none;white-space:nowrap;display:inline-flex;align-items:center;gap:4px;line-height:1.3}' +
    '#demo-bar .wa{background:#25d366;color:#fff}#demo-bar .st{background:#fff;color:#7a1f1f}#demo-bar .rs{background:#ffd34d;color:#3a2a00}' +
    'body.demo-on{padding-top:var(--demoH,38px)!important}' +
    '@media(max-width:620px){#demo-bar{font-size:12px;padding:4px 6px;gap:4px}#demo-bar .dt small{display:none}#demo-bar a,#demo-bar button{font-size:11.5px;padding:5px 7px}#demo-bar .dt{flex:1 1 100%;min-width:0;text-align:center}}' +
    '@media print{#demo-bar{display:none!important}body.demo-on{padding-top:0!important}}' +
    (CFG.css || '');
  function addCss() { var s = document.createElement('style'); s.id = 'demo-css'; s.textContent = css; document.head.appendChild(s); }

  function bar() {
    if (document.getElementById('demo-bar')) return;
    var b = document.createElement('div'); b.id = 'demo-bar';
    b.innerHTML = '<span class="dt">🧪 نسخة تجريبية ببيانات وهمية<small>' + (CFG.short || '') + '</small></span>' +
      '<button class="rs" type="button" data-rs title="حذف كل ما أضفته أثناء التجربة وإرجاع البيانات الوهمية كما كانت">↺ إعادة البيانات التجريبية</button>' +
      '<a class="wa" href="' + waLink + '" target="_blank" rel="noopener" title="تواصل معنا على واتساب لطلب نسخة خاصة بنشاطك">💬 اطلب نسختك</a>' +
      '<a class="st" href="' + SITE + '" target="_blank" rel="noopener" title="زيارة موقع ALDEEB Data Analysis">🌐 aldeebdata.com</a>';
    document.body.insertBefore(b, document.body.firstChild);
    document.body.classList.add('demo-on');
    b.querySelector('[data-rs]').onclick = askReset;
    var fit = function () { document.documentElement.style.setProperty('--demoH', b.offsetHeight + 'px'); };
    fit(); window.addEventListener('resize', fit); setTimeout(fit, 300);
  }

  /* ===== إعادة البيانات التجريبية ===== */
  function askReset() {
    var go = function () {
      var p = (CFG.reset ? Promise.resolve(CFG.reset()) : Promise.resolve());
      p.then(function () {
        (CFG.clearKeys || []).forEach(function (k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { } });
        try { sessionStorage.setItem('demo_reset_done', '1'); } catch (e) { }
        location.reload();
      });
    };
    if (window.DEEB && DEEB.dialog) {
      var d = DEEB.dialog('إعادة البيانات التجريبية', '<p style="line-height:1.8">سيتم حذف كل ما أضفته أثناء التجربة (الفواتير والأصناف والعملاء وغيرها) وإرجاع البيانات التجريبية كما كانت في البداية.</p><div class="dk-btns"><button data-y>نعم، أعد البيانات</button><button class="s" data-n>إلغاء</button></div>');
      d.o.onEnter = function () { d.close(); go(); };
      d.el.querySelector('[data-y]').onclick = function () { d.close(); go(); };
      d.el.querySelector('[data-n]').onclick = function () { d.close(); };
    } else if (confirm('سيتم إرجاع البيانات التجريبية كما كانت في البداية. هل تريد المتابعة؟')) go();
  }
  CFG.askReset = askReset;

  /* ===== تعديلات المعيار الموحد لوضع التجربة ===== */
  function patchDeeb() {
    var D = window.DEEB; if (!D || D._demo) return; D._demo = true;
    /* الدخول دون رقم سري في النسخة التجريبية */
    D.gate = function (id, proceed) { proceed(); };
    D.managerApprove = function (title, sub, done, o) {
      o = o || {}; var A0 = D._A; var mg = A0 ? A0.users().filter(function (u) { return A0.isManager(u); })[0] : null;
      if (!o.needReason) return done(mg || { id: '', name: 'المدير' }, '');
      var d = D.dialog(title, '<p class="dk-muted">' + (sub || '') + '</p><p class="dk-muted">في النسخة التجريبية تتم الموافقة دون رقم سري.</p><label>السبب</label><input data-r placeholder="سبب الإجراء"><div class="dk-err"></div><div class="dk-btns"><button data-ok>اعتماد</button><button class="s" data-c>إلغاء</button></div>');
      var ok = function () { var r = d.el.querySelector('[data-r]').value.trim(); if (!r) { d.el.querySelector('.dk-err').textContent = 'يرجى كتابة السبب.'; return; } d.close(); done(mg || { id: '', name: 'المدير' }, r); };
      d.o.onEnter = ok; d.el.querySelector('[data-ok]').onclick = ok; d.el.querySelector('[data-c]').onclick = function () { d.close(); };
    };
    /* لا قفل تلقائي ولا تنزيل ملفات نسخ احتياطية ولا إشعارات خارجية أثناء التجربة */
    D.backupDownload = function () { D.toast && D.toast('في النسخة الفعلية يُنزَّل ملف نسخة احتياطية هنا تلقائيًا.'); };
    D.notify = function () { };
    var init = D.init;
    D.init = function (A) {
      var cg = A.cfgGet;
      A.cfgGet = function () { var c = {}; try { c = Object.assign({}, cg ? cg() : {}); } catch (e) { } c.lockMin = 100000; delete c.tgToken; return c; };
      D._A = A;
      return init.apply(this, arguments);
    };
  }

  /* ===== بلوك المطوّر الموحد ===== */
  CFG.devHTML = function (compact) {
    return '<div class="demo-dev' + (compact ? ' c' : '') + '"><a href="' + SITE + '" target="_blank" rel="noopener"><img src="aldeeb.jpg" alt="ALDEEB Data Analysis"></a><div><b>Developed and provided by : Mohammad Aldeeb</b><div>ALDEEB Data Analysis</div>' +
      '<div><a href="' + SITE + '" target="_blank" rel="noopener">aldeebdata.com</a> – <a href="mailto:' + MAIL + '">' + MAIL + '</a></div>' +
      '<div>موبايل <a href="tel:+2' + MOB + '">' + MOB + '</a> – واتساب <a href="' + waLink + '" target="_blank" rel="noopener">01508666176</a></div></div></div>';
  };
  css += '.demo-dev{display:flex;gap:8px;align-items:center;justify-content:center;font:11px "Segoe UI",Tahoma,Arial,sans-serif;color:#444;line-height:1.55;direction:rtl;text-align:right}.demo-dev img{width:64px;height:40px;object-fit:cover;border-radius:5px;display:block}.demo-dev a{color:#0b5c8a;text-decoration:none;font-weight:600}.demo-dev a:hover{text-decoration:underline}';

  addCss();
  patchDeeb();
  if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
  /* رسالة تأكيد بعد إعادة البيانات */
  window.addEventListener('load', function () {
    try { if (sessionStorage.getItem('demo_reset_done')) { sessionStorage.removeItem('demo_reset_done'); setTimeout(function () { (window.DEEB && DEEB.toast ? DEEB.toast : function (m) { })('تمت إعادة البيانات التجريبية كما كانت في البداية.'); }, 600); } } catch (e) { }
  });
})();
