/* DEEB AI — المساعد الذكي الموحد لبرامج DEEB ERP v1.0 (2026-12-10)
 * Developed and provided by : Mohammad Aldeeb — ALDEEB Data Analysis — aldeebdata.com */
/*!
 * DEEB AI Assistant — مربع البحث الذكي لبرامج DEEB ERP
 * Developed and provided by : Mohammad Aldeeb — ALDEEB Data Analysis — aldeebdata.com
 *
 * وحدة مستقلة تُركَّب في أي إصدار من DEEB ERP:
 *   DeebAI.mount({ input, panel, kb, resolvers, navigate, edition })
 * - الوضع الداخلي: يعمل بدون إنترنت وبدون تكلفة، يفهم الفصحى والعامية المصرية والأخطاء الإملائية.
 * - الوضع المختلط: إذا ضُبط «رابط خادم الذكاء الاصطناعي» في الإعدادات وكان الإنترنت متاحًا،
 *   يُرسل السؤال إلى خادم العميل (الذي يحتفظ بمفتاح Gemini) ولا يوجد أي مفتاح داخل البرنامج.
 */
(function (global) {
  'use strict';

  var STOP = ('عايز عاوز عايزه عاوزه محتاج محتاجه نفسي اريد اود ابغي ابغى عاوزين عايزين ازاي ازاى ازيك كيف كيفيه طريقه طريقة ' +
    'ممكن لو سمحت من فضلك انا احنا هو هي اعمل نعمل يعمل اسوي اعرف اشوف اطلع ادور بدور بدي ' +
    'على علي في فى من عن الى الي إلى مع ده دي دا دى اللي الذي التي هذا هذه ايه إيه ما ماذا هل يا و او أو ' +
    'بتاع بتاعه بتاعت عشان علشان لان لأن كده كدا برده بردو بس اول بعد قبل جوه داخل البرنامج السيستم النظام').split(/\s+/);
  var STOPSET = {};
  STOP.forEach(function (w) { STOPSET[norm(w)] = 1; });

  // مرادفات: كل كلمة تُردّ إلى جذر موحّد
  var SYN = {
    'ارتجاع': 'مرتجع', 'رجوع': 'مرتجع', 'رجع': 'مرتجع', 'ترجيع': 'مرتجع', 'مرتجعات': 'مرتجع', 'استرجاع': 'مرتجع', 'استرداد': 'مرتجع',
    'فسخ': 'الغاء', 'كنسل': 'الغاء', 'الغي': 'الغاء', 'الغى': 'الغاء', 'الغاء': 'الغاء', 'ابطال': 'الغاء',
    'تحصيل': 'تحصيل', 'احصل': 'تحصيل', 'حصل': 'تحصيل', 'قبض': 'تحصيل', 'استلام': 'تحصيل', 'استلم': 'تحصيل', 'اقبض': 'تحصيل', 'دفعه': 'تحصيل', 'تسديد': 'سداد',
    'سداد': 'سداد', 'اسدد': 'سداد', 'سدد': 'سداد', 'ادفع': 'سداد', 'دفع': 'سداد', 'صرف': 'سداد', 'اصرف': 'سداد',
    'خزنه': 'خزينه', 'خزينه': 'خزينه', 'الخزنه': 'خزينه', 'درج': 'خزينه', 'كاش': 'نقدي', 'نقدي': 'نقدي', 'نقدا': 'نقدي',
    'مورد': 'مورد', 'موردين': 'مورد', 'موردون': 'مورد', 'مقاول': 'مقاول', 'مقاولين': 'مقاول', 'مقاولون': 'مقاول',
    'قسط': 'قسط', 'اقساط': 'قسط', 'الاقساط': 'قسط', 'تقسيط': 'قسط', 'دفعات': 'قسط',
    'عقد': 'عقد', 'عقود': 'عقد', 'تعاقد': 'عقد', 'اتعاقد': 'عقد', 'بيع': 'بيع', 'ابيع': 'بيع', 'مبيعات': 'بيع',
    'حجز': 'حجز', 'احجز': 'حجز', 'محجوز': 'حجز', 'محجوزه': 'حجز',
    'وحده': 'وحده', 'وحدات': 'وحده', 'شقه': 'وحده', 'شقق': 'وحده', 'فيلا': 'وحده', 'فلل': 'وحده', 'دوبلكس': 'وحده', 'محل': 'وحده', 'محلات': 'وحده', 'مكتب': 'وحده', 'عقار': 'وحده',
    'متاح': 'متاح', 'متاحه': 'متاح', 'فاضي': 'متاح', 'فاضيه': 'متاح', 'متبقي': 'متاح',
    'شيك': 'شيك', 'شيكات': 'شيك', 'مرتد': 'مرتد', 'ارتد': 'مرتد', 'راجع': 'مرتد',
    'عميل': 'عميل', 'عملاء': 'عميل', 'زبون': 'عميل', 'زباين': 'عميل', 'حاجز': 'عميل', 'مشتري': 'عميل',
    'متاخر': 'متاخر', 'متاخرات': 'متاخر', 'متأخرات': 'متاخر', 'مديونيه': 'متاخر', 'عليه': 'متاخر', 'مستحق': 'متاخر', 'مستحقات': 'متاخر', 'فات': 'متاخر',
    'كشف': 'كشف', 'كشوف': 'كشف', 'حساب': 'كشف', 'رصيد': 'رصيد', 'ارصده': 'رصيد',
    'مصروف': 'مصروف', 'مصاريف': 'مصروف', 'مصروفات': 'مصروف',
    'مستخلص': 'مستخلص', 'مستخلصات': 'مستخلص', 'فاتوره': 'فاتوره', 'فواتير': 'فاتوره',
    'توريد': 'توريد', 'توريدات': 'توريد', 'خامات': 'توريد', 'مواد': 'توريد',
    'صيانه': 'صيانه', 'عطل': 'صيانه', 'شكوى': 'صيانه', 'شكوي': 'صيانه', 'تصليح': 'صيانه',
    'وديعه': 'وديعه', 'ايجار': 'ايجار', 'ايجارات': 'ايجار', 'مستاجر': 'ايجار',
    'وسيط': 'وسيط', 'سمسار': 'وسيط', 'بروكر': 'وسيط', 'وسطاء': 'وسيط', 'عموله': 'عموله', 'عمولات': 'عموله',
    'تقرير': 'تقرير', 'تقارير': 'تقرير', 'طباعه': 'طباعه', 'اطبع': 'طباعه', 'pdf': 'طباعه',
    'تسليم': 'تسليم', 'استلام_وحده': 'تسليم', 'سلم': 'تسليم',
    'مشروع': 'مشروع', 'مشاريع': 'مشروع', 'مشروعات': 'مشروع', 'كمبوند': 'مشروع', 'برج': 'مشروع',
    'تكلفه': 'تكلفه', 'تكاليف': 'تكلفه', 'ميزانيه': 'تكلفه', 'ربح': 'ربح', 'ارباح': 'ربح',
    'اختصار': 'اختصار', 'اختصارات': 'اختصار', 'كيبورد': 'اختصار', 'زرار': 'اختصار',
    'جديد': 'جديد', 'اضافه': 'جديد', 'اضيف': 'جديد', 'ضيف': 'جديد', 'تسجيل': 'جديد', 'سجل': 'جديد',
    'قديم': 'قديم', 'قديمه': 'قديم', 'سابق': 'قديم', 'سابقه': 'قديم'
  };

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[ً-ْٰـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[^؀-ۿa-z0-9\s\/\-]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function stem(w) {
    if (SYN[w]) return SYN[w];
    var x = w;
    if (x.length > 4 && /^(وال|بال|فال|كال|لل)/.test(x)) x = x.slice(3);
    else if (x.length > 3 && /^ال/.test(x)) x = x.slice(2);
    else if (x.length > 3 && /^[وفب]/.test(x) && SYN[x.slice(1)]) x = x.slice(1);
    if (SYN[x]) return SYN[x];
    if (x.length > 4 && /(ات|ين|ون|يه)$/.test(x)) { var y = x.slice(0, -2); if (SYN[y]) return SYN[y]; }
    if (x.length > 3 && /ه$/.test(x) && SYN[x.slice(0, -1)]) return SYN[x.slice(0, -1)];
    return x;
  }
  function tokens(s) {
    return norm(s).split(' ').filter(function (w) { return w && !STOPSET[w] && w.length > 1; }).map(stem);
  }
  function trigrams(s) {
    var t = ' ' + norm(s).replace(/\s+/g, ' ') + ' ', out = {};
    for (var i = 0; i < t.length - 2; i++) out[t.substr(i, 3)] = 1;
    return out;
  }
  function triSim(a, b) {
    var A = trigrams(a), B = trigrams(b), inter = 0, na = 0, nb = 0, k;
    for (k in A) { na++; if (B[k]) inter++; }
    for (k in B) nb++;
    return na && nb ? (2 * inter) / (na + nb) : 0;
  }

  function prepare(kb) {
    return kb.map(function (e) {
      var text = [e.title].concat(e.q || []).join(' ');
      var tk = {}; tokens(text).forEach(function (t) { tk[t] = (tk[t] || 0) + 1; });
      return { e: e, tk: tk, text: text };
    });
  }

  function search(prepared, q) {
    var qt = tokens(q);
    if (!qt.length) return [];
    var res = prepared.map(function (p) {
      var s = 0, hit = 0;
      qt.forEach(function (t) {
        if (p.tk[t]) { s += 3; hit++; }
        else {
          for (var k in p.tk) {
            if (k.length > 3 && t.length > 3 && (k.indexOf(t) === 0 || t.indexOf(k) === 0)) { s += 1.5; hit++; break; }
          }
        }
      });
      s += triSim(q, p.text) * 4;
      if (hit && hit === qt.length) s += 2;
      (p.e.q || []).forEach(function (phrase) { if (norm(q).indexOf(norm(phrase)) >= 0) s += 4; });
      return { e: p.e, s: s };
    }).filter(function (r) { return r.s > 2.2; });
    res.sort(function (a, b) { return b.s - a.s; });
    return res.slice(0, 4);
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function getSetting(k, d) { try { var v = localStorage.getItem('deebai_' + k); return v == null ? d : v; } catch (e) { return d; } }
  function setSetting(k, v) { try { localStorage.setItem('deebai_' + k, v); } catch (e) {} }

  var DeebAI = {
    norm: norm, tokens: tokens, getSetting: getSetting, setSetting: setSetting,
    mount: function (opt) {
      var input = opt.input, panel = opt.panel, prepared = prepare(opt.kb), self = this;
      var timer = null;
      self.opt = opt; self.prepared = prepared;

      function render(q, online) {
        if (!norm(q)) { panel.hidden = true; return; }
        var html = '';
        // 1) أسئلة عن البيانات (أرقام حية من البرنامج)
        var dataAns = null;
        (opt.resolvers || []).some(function (fn) { try { dataAns = fn(q, norm, tokens); } catch (e) { dataAns = null; } return !!dataAns; });
        if (dataAns) {
          html += '<div class="ai-card ai-data"><div class="ai-h">📊 ' + esc(dataAns.title) + '</div><div class="ai-b">' + dataAns.html + '</div>' +
            (dataAns.screen ? '<button class="ai-go" data-go="' + esc(dataAns.screen) + '" data-act="' + esc(dataAns.action || '') + '" title="فتح الشاشة المرتبطة بهذه النتيجة">فتح الشاشة ←</button>' : '') + '</div>';
        }
        // 2) طريقة التنفيذ داخل البرنامج
        var r = search(prepared, q);
        if (r.length) {
          var top = r[0].e;
          html += '<div class="ai-card"><div class="ai-h">✨ ' + esc(top.title) + '</div><ol class="ai-steps">' +
            top.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
            (top.key ? '<div class="ai-key">⌨️ الاختصار: <kbd>' + esc(top.key) + '</kbd></div>' : '') +
            (top.screen ? '<button class="ai-go" data-go="' + esc(top.screen) + '" data-act="' + esc(top.action || '') + '" title="تنفيذ هذه العملية الآن">نفّذها الآن ←</button>' : '') + '</div>';
          if (r.length > 1) {
            html += '<div class="ai-more">نتائج قريبة: ' + r.slice(1).map(function (x) {
              return '<button class="ai-chip" data-q="' + esc(x.e.title) + '" title="عرض طريقة: ' + esc(x.e.title) + '">' + esc(x.e.title) + '</button>';
            }).join('') + '</div>';
          }
        }
        if (!html) {
          html = '<div class="ai-card"><div class="ai-h">🤔 لم أجد إجابة مطابقة</div><div class="ai-b">جرّب صياغة أخرى، مثل: «تحصيل قسط متأخر» أو «سداد مقاول من خزينة الإدارة» أو «إلغاء تعاقد واسترداد».</div></div>';
        }
        if (online) html = '<div class="ai-card ai-online"><div class="ai-h">🤖 إجابة المساعد الذكي</div><div class="ai-b">' + online + '</div></div>' + html;
        panel.innerHTML = '<div class="ai-top"><span>المساعد الذكي — ' + esc(opt.edition || 'DEEB ERP') + '</span><span class="ai-mode">' + (self.mode() === 'online' ? '🌐 مختلط' : '⚡ داخلي بدون إنترنت') + '</span></div>' + html;
        panel.hidden = false;
      }

      function askOnline(q) {
        var url = getSetting('endpoint', '');
        if (!url || !navigator.onLine) return;
        var ctx = search(prepared, q).map(function (x) { return x.e.title + ': ' + x.e.steps.join(' ← '); }).join('\n');
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
        fetch(url, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl ? ctrl.signal : undefined,
          body: JSON.stringify({ edition: opt.edition, question: q, context: ctx })
        }).then(function (r) { return r.json(); }).then(function (j) {
          clearTimeout(to);
          if (j && j.answer && input.value === q) render(q, esc(j.answer).replace(/\n/g, '<br>'));
        }).catch(function () { clearTimeout(to); });
      }

      input.addEventListener('input', function () {
        clearTimeout(timer);
        var q = input.value;
        timer = setTimeout(function () { render(q); }, 180);
      });
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); render(input.value); askOnline(input.value); }
        if (ev.key === 'Escape') { panel.hidden = true; input.blur(); }
      });
      panel.addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.q) { input.value = b.dataset.q; render(b.dataset.q); return; }
        if (b.dataset.go) { panel.hidden = true; opt.navigate(b.dataset.go, b.dataset.act); }
      });
      document.addEventListener('click', function (ev) {
        if (!panel.contains(ev.target) && ev.target !== input && !ev.target.closest('.ai-wrap')) panel.hidden = true;
      });
      // إدخال صوتي (إن كان المتصفح يدعمه)
      if (opt.mic) {
        var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
        if (!SR) opt.mic.style.display = 'none';
        else opt.mic.addEventListener('click', function () {
          var rec = new SR(); rec.lang = 'ar-EG'; rec.interimResults = false;
          opt.mic.classList.add('rec');
          rec.onresult = function (e) { input.value = e.results[0][0].transcript; render(input.value); askOnline(input.value); };
          rec.onend = function () { opt.mic.classList.remove('rec'); };
          try { rec.start(); } catch (e) { opt.mic.classList.remove('rec'); }
        });
      }
      self.render = render;
    },
    mode: function () { return getSetting('endpoint', '') && navigator.onLine ? 'online' : 'offline'; }
  };
  global.DeebAI = DeebAI;
})(window);


/* ===== DEEB AI — الواجهة الموحدة لكل إصدارات DEEB ERP =====
 * تُحمَّل بعد deeb_std.js وقبل ملف الشاشة، فتلتقط اختصارات البرنامج وشاشاته تلقائيًا.
 * Developed and provided by : Mohammad Aldeeb — ALDEEB Data Analysis — aldeebdata.com */
(function () {
  'use strict';
  var ADAPTER = null;
  if (window.DEEB && typeof window.DEEB.init === 'function' && !window.DEEB.__aiWrapped) {
    var orig = window.DEEB.init;
    window.DEEB.init = function (a) { ADAPTER = a; return orig.apply(this, arguments); };
    window.DEEB.__aiWrapped = true;
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- معرفة الإصدار ---------- */
  function edition() {
    var t = (document.title + ' ' + location.pathname).toLowerCase();
    if (/european|الأوروبية|contracting|مقاولات/.test(t) || typeof window.editMir === 'function') return { id: 'contracting', name: 'المقاولات' };
    if (/restaurant|مطعم|مطاعم/.test(t)) return { id: 'restaurant', name: 'المطاعم والكافيهات' };
    if (/rose|kids|مستحضرات التجميل الأطفال|مصنع/.test(t)) return { id: 'factory', name: 'مصانع المستحضرات التجميل' };
    if (/lamsa|garment|altawheed|التوحيد/.test(t)) return { id: 'clothes', name: 'مصانع وتجارة المستحضرات التجميل' };
    if (/market|ماركت|سوبر/.test(t)) return { id: 'market', name: 'السوبرماركت' };
    if (/distributor|توزيع|مندوب/.test(t)) return { id: 'distributor', name: 'شركات التوزيع' };
    return { id: 'generic', name: 'DEEB ERP' };
  }

  /* ---------- ما هو متاح فعلًا في هذه الشاشة ---------- */
  function pages() {
    var out = {};
    try { if (typeof PAGES !== 'undefined' && PAGES && PAGES.forEach) PAGES.forEach(function (p) { if (!p || p[0] === 'sep') return; var lb = typeof p[2] === 'string' ? p[2] : (typeof p[1] === 'string' && /[\u0600-\u06FF]{3}/.test(p[1]) ? p[1] : ''); if (lb) out[p[0]] = lb; }); } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll('[onclick*="go(\'"]'), function (el) {
      var m = (el.getAttribute('onclick') || '').match(/go\('([A-Za-z_]+)'/); var tx = (el.textContent || '').replace(/\s+/g, ' ').trim();
      tx = tx.replace(/^[^\u0600-\u06FFA-Za-z]+/, ''); if (m && tx && tx.length < 50 && /[\u0600-\u06FF]{3}/.test(tx) && !out[m[1]]) out[m[1]] = tx;
    });
    return out;
  }
  var STATIC_KEYS = {
    restaurant: [['F2', 'بحث عن صنف'], ['F3', 'رصيد الدرج الآن'], ['F4', 'طلبات الوردية'], ['F5', 'مبيعات الوردية حسب طريقة الدفع'], ['F6', 'مبيعات اليوم كله'], ['F7', 'تسجيل مصروف سريع'], ['F8', 'الأصناف الأكثر مبيعًا'], ['F9', 'الدفع والطباعة'], ['F10', 'فتح الوردية / قفلها'], ['Alt+0', 'فتح الدرج بدون بيع (برقم المدير)']],
    contracting: [['F7', 'مصروف من العهدة', 'editCustExp'], ['Alt+1', 'حركة جديدة (وارد / منصرف)', 'editTxn'], ['Alt+2', 'سداد لمورد', 'editSupPay'], ['Alt+3', 'فاتورة مشتريات (بضاعة واردة)', 'editPurchase'], ['Alt+6', 'أمر توريد MIR جديد', 'editMir']]
  };
  function keys(ed) {
    var out = {};
    try { if (ADAPTER && ADAPTER.keys) (ADAPTER.keys() || []).forEach(function (k) { if (k && k.k && !k.off) out[k.k] = { t: k.t, fn: k.fn }; else if (k && k.k && k.off) out[k.k] = { t: k.t, off: true }; }); } catch (e) {}
    (STATIC_KEYS[ed.id] || []).forEach(function (k) { if (!out[k[0]]) out[k[0]] = { t: k[1], fname: k[2] }; });
    return out;
  }
  function pressKey(k) {
    var alt = /^Alt\+/.test(k), key = alt ? k.slice(4) : k;
    var ev = new KeyboardEvent('keydown', { key: key, code: alt ? 'Digit' + key : key, altKey: alt, bubbles: true, cancelable: true });
    (document.activeElement && document.activeElement !== document.body ? document.body : document.body).dispatchEvent(ev);
  }
  function runKey(k) {
    var K = keys(edition())[k];
    if (K && K.fn) { try { K.fn(); return; } catch (e) {} }
    if (K && K.fname && typeof window[K.fname] === 'function') { try { window[K.fname](); return; } catch (e) {} }
    pressKey(k);
  }
  function goPage(p) { try { if (typeof go === 'function') { go(p); return true; } } catch (e) {} var el = document.querySelector('[onclick*="go(\'' + p + '\'"]'); if (el) { el.click(); return true; } return false; }

  /* ---------- قاعدة المعرفة المشتركة لكل الإصدارات ----------
     كل مهمة تُعرض فقط إذا وُجد في البرنامج اختصارها أو إحدى شاشاتها. */
  var TASKS = [
    { title: 'مرتجع مبيعات (فاتورة ارتجاع)', q: ['مرتجع', 'فاتورة مرتجع', 'ارتجاع', 'العميل رجع حاجه', 'استرجاع صنف', 'رد بضاعه'], key: 'Alt+5', kre: /مرتجع/, pages: ['returns', 'sales', 'orders'],
      steps: ['من شاشة الكاشير اضغط {key} أو افتح شاشة «{page}».', 'ابحث برقم الفاتورة الأصلية أو امسح باركود الإيصال.', 'حدّد الأصناف والكميات المرتجعة فقط.', 'اختر طريقة رد المبلغ (نقدي من الدرج أو خصم من حساب العميل) ثم اعتمد واطبع إيصال المرتجع.'] },
    { title: 'تحصيل من عميل على فاتورة قديمة (آجل)', q: ['تحصيل', 'تحصيل من عميل', 'عميل دفع', 'فاتوره قديمه', 'استلام فلوس من عميل', 'مديونيه عميل', 'سند قبض'], key: 'Alt+1', kre: /تحصيل/, pages: ['collect', 'customers', 'receipts', 'wholesale'],
      steps: ['اضغط {key} أو افتح شاشة «{page}».', 'اختر العميل؛ يظهر رصيده المستحق والفواتير المفتوحة.', 'اكتب المبلغ واختر طريقة التحصيل (نقدي، تحويل، شيك، محفظة).', 'احفظ واطبع سند التحصيل؛ يُخصم من أقدم فاتورة مستحقة ويُضاف للخزينة المختارة.'] },
    { title: 'سداد لمورد من خزينة الإدارة أو البنك', q: ['سداد مورد', 'دفع لمورد', 'سداد لمورد من خزنه الاداره', 'حساب المورد', 'صرف لمورد'], key: 'Alt+2', kre: /سداد|مورد/, pages: ['purchases', 'payments', 'treasury'],
      steps: ['اضغط {key} أو افتح شاشة «{page}».', 'اضغط «سداد» أمام المورد.', 'اختر الخزينة أو البنك المسدَّد منه (خزينة الإدارة أو أحد البنوك) واكتب المبلغ.', 'احفظ السداد؛ يُخصم من الخزينة المختارة فقط ويقل رصيد المورد، ويمكن طباعة كشف حسابه.'] },
    { title: 'بضاعة واردة / فاتورة مشتريات', q: ['بضاعه وارده', 'فاتورة شراء', 'مشتريات', 'استلام بضاعه', 'توريد'], key: 'Alt+3', kre: /وارد|مشتري/, pages: ['purchases'],
      steps: ['اضغط {key} أو افتح شاشة «{page}».', 'اختر المورد وأضف الأصناف والكميات والأسعار.', 'احفظ ليُضاف المخزون ويُسجل المبلغ على حساب المورد.'] },
    { title: 'تسجيل مصروف', q: ['مصروف', 'مصاريف', 'تسجيل مصروف', 'صرف من الدرج', 'نثريات', 'مصروف عهده'], key: 'F7', kre: /مصروف/, pages: ['expenses', 'treasury', 'cash'],
      steps: ['اضغط {key} من أي مكان أو افتح شاشة «{page}».', 'اختر بند المصروف والخزينة المصروف منها واكتب المبلغ والبيان.', 'احفظ؛ يُخصم فورًا من الرصيد.'] },
    { title: 'رصيد الدرج / الخزينة الآن', q: ['رصيد الدرج', 'رصيد الخزنه', 'معانا كام', 'الفلوس اللي في الدرج', 'الخزينه'], key: 'F3', kre: /رصيد/, pages: ['treasury', 'cash', 'shifts'],
      steps: ['اضغط {key} لعرض الرصيد فورًا، أو افتح شاشة «{page}» للتفاصيل والحركة.'] },
    { title: 'فاتورة بيع جديدة والدفع', q: ['فاتورة بيع', 'بيع', 'دفع', 'اطبع الفاتوره', 'فاتوره جديده'], key: 'F9', kre: /دفع|فاتورة/, pages: ['sales', 'pos', 'orders'],
      steps: ['أضف الأصناف (بالبحث F2 أو بالباركود).', 'اضغط {key} للدفع: كل طرق الدفع تبدأ بصفر، اكتب مبلغ كل طريقة.', 'احفظ واطبع.'] },
    { title: 'فتح الوردية أو قفلها وجرد الدرج', q: ['فتح ورديه', 'قفل الورديه', 'اقفال الورديه', 'جرد الدرج', 'تقرير z', 'قفل اليوميه'], key: 'F10', kre: /وردية|يومية/, pages: ['shifts', 'shift', 'cash'],
      steps: ['اضغط {key}.', 'عند القفل: اكتب المبلغ الفعلي في الدرج؛ يظهر الفرق ويُطبع تقرير Z.'] },
    { title: 'مبيعات اليوم', q: ['مبيعات النهارده', 'مبيعات اليوم', 'بعنا كام', 'اجمالي المبيعات'], key: 'F6', kre: /مبيعات/, pages: ['dash', 'sales'], steps: ['اضغط {key} لإجمالي مبيعات اليوم، أو {k2} للمبيعات حسب طريقة الدفع.'], k2: 'F5' },
    { title: 'فواتير الوردية الحالية', q: ['فواتير الورديه', 'طلبات الورديه', 'فواتير النهارده'], key: 'F4', kre: /فواتير|طلبات/, pages: ['sales', 'orders'], steps: ['اضغط {key} لعرض فواتير الوردية وعددها.'] },
    { title: 'الأصناف الأكثر مبيعًا', q: ['الاكثر مبيعا', 'اكتر صنف بيتباع', 'توب'], key: 'F8', kre: /مبيع/, pages: ['profits', 'dash'], steps: ['اضغط {key}.'] },
    { title: 'فتح الدرج بدون بيع', q: ['فتح الدرج', 'افتح الدرج'], key: 'Alt+0', kre: /درج/, pages: [], steps: ['اضغط {key}؛ يطلب رقم المدير السري ويُسجَّل السبب في السجل.'] },
    { title: 'الفواتير المعلّقة', q: ['فاتوره معلقه', 'تعليق فاتوره', 'استرجاع فاتوره معلقه'], key: 'Alt+4', kre: /معلّق|معلق/, pages: [], steps: ['اضغط {key} لعرض الفواتير المعلّقة واسترجاع أي منها.'] },
    { title: 'كشف حساب عميل', q: ['كشف حساب عميل', 'رصيد عميل', 'العميل عليه كام'], pages: ['customers', 'collect', 'receipts', 'wholesale'], steps: ['افتح شاشة «{page}».', 'اضغط «كشف حساب» أمام العميل.', 'اطبعه PDF أو صدّره Excel.'] },
    { title: 'كشف حساب مورد', q: ['كشف حساب مورد', 'رصيد مورد', 'باقي للمورد'], pages: ['purchases', 'payments'], steps: ['افتح شاشة «{page}».', 'اضغط «كشف حساب» أمام المورد.'] },
    { title: 'إضافة صنف أو منتج جديد', q: ['صنف جديد', 'اضافه صنف', 'منتج جديد', 'باركود'], pages: ['items', 'models'], steps: ['افتح شاشة «{page}».', 'اضغط «+ صنف جديد» أو «+ منتج جديد» واكتب البيانات والسعر والباركود.'] },
    { title: 'إضافة عميل جديد', q: ['عميل جديد', 'تسجيل عميل', 'اضافه عميل'], pages: ['customers'], steps: ['افتح شاشة «{page}» واضغط «عميل جديد».'] },
    { title: 'جرد المخزن والهالك', q: ['جرد', 'هالك', 'تالف', 'تسويه جرد'], pages: ['counts', 'stock'], steps: ['افتح شاشة «{page}».', 'ابدأ جردًا جديدًا وحمّل الأصناف واكتب الكميات الفعلية ثم اعتمد ليترحل الفرق.'] },
    { title: 'تحويل بين المخازن أو الفروع', q: ['تحويل مخزن', 'نقل بضاعه', 'تحويل بين الفروع'], pages: ['transfers'], steps: ['افتح شاشة «{page}» واضغط «+ طلب تحويل»، ثم «صرف» من المخزن المرسل و«استلام» في المستلم.'] },
    { title: 'تحويل بين الخزائن والبنوك', q: ['تحويل بين الخزن', 'ايداع في البنك', 'نقل فلوس للبنك'], pages: ['treasury', 'cash'], steps: ['افتح شاشة «{page}» واختر «تحويل / إيداع بين الحسابات».'] },
    { title: 'الأرباح والتقارير', q: ['تقرير', 'التقارير', 'الارباح', 'مكسب', 'مركز التقارير'], pages: ['profits', 'reports', 'analysis'], steps: ['افتح شاشة «{page}» واختر التقرير والفترة، ثم «عرض» أو «🖨 PDF» أو «⬇ إكسيل».'] },
    { title: 'العروض والكوبونات', q: ['عرض', 'خصم', 'كوبون'], key: 'Alt+7', kre: /كوبون/, pages: ['promos'], steps: ['افتح شاشة «{page}» لإضافة عرض أو كوبون؛ وفي الكاشير اضغط {key} لتطبيق كوبون.'] },
    { title: 'تتبع المندوبين على الخريطة', q: ['مكان المندوب', 'خريطه', 'تتبع', 'المناديب'], ed: ['distributor', 'clothes'], pages: ['live', 'wholesale'], steps: ['افتح شاشة «{page}»؛ يظهر موقع كل مندوب لحظيًا ومبيعاته.'] },
    { title: 'التسوية اليومية للسيارة/المندوب', q: ['تسويه', 'تسويه يوميه', 'عربيه المندوب'], ed: ['distributor'], pages: ['vans'], steps: ['افتح شاشة «{page}» واضغط «🧮 التسوية اليومية» ثم «اعتماد التسوية».'] },
    { title: 'أوامر الإنتاج والورش', q: ['امر انتاج', 'تشغيل', 'ورشه', 'انتاج'], ed: ['factory'], pages: ['orders'], steps: ['افتح شاشة «{page}» وأضف أمر إنتاج بالمنتج والكميات والمعمل.'] },
    { title: 'أمر توريد MIR جديد', q: ['mir', 'امر توريد', 'توريد للموقع'], key: 'Alt+6', kre: /MIR|توريد/, ed: ['contracting'], pages: ['mirs'], steps: ['اضغط {key} أو افتح شاشة «{page}».', 'اختر الموقع والبنود، واكتب كمية التوريد للعميل والكمية الفعلية للتكلفة.', 'احفظ؛ يُضاف لحصر توريدات الموقع.'] },
    { title: 'حركة جديدة (وارد / منصرف) للموقع', q: ['حركه جديده', 'وارد', 'منصرف', 'حركه موقع'], key: 'Alt+1', kre: /حركة/, ed: ['contracting'], pages: ['sites'], steps: ['اضغط {key} واختر الموقع ونوع الحركة والمبلغ والبيان ثم احفظ.'] },
    { title: 'المستخدمون والصلاحيات', q: ['مستخدم', 'صلاحيات', 'باسورد موظف', 'رقم سري'], pages: ['users', 'settings'], steps: ['افتح شاشة «{page}» لإضافة مستخدم وتحديد صلاحياته.'] },
    { title: 'النسخة الاحتياطية', q: ['نسخه احتياطيه', 'باك اب', 'backup'], pages: ['settings'], steps: ['افتح شاشة «{page}» ← النسخ الاحتياطي؛ وتُحفظ نسخة يومية تلقائيًا.'] },
    { title: 'بطاقة تكلفة المنتج', q: ['تكلفه المنتج', 'تكلفة القطعه', 'منتج'], ed: ['factory'], pages: ['models'], steps: ['افتح شاشة «{page}» واختر المنتج لعرض الخامات والتشغيل وتكلفة العبوة.'] },
    { title: 'أجور العاملين والعاملات', q: ['اجور', 'مرتبات', 'عمال', 'عاملات', 'قبض العمال'], ed: ['factory'], pages: ['expenses', 'cash'], steps: ['افتح شاشة «{page}» وسجّل الأجور كبند مصروف «أجور» ليظهر في التكلفة والخزينة.'] },
    { title: 'المستخلصات وحسابات المواقع', q: ['مستخلص', 'حساب موقع', 'موقع'], ed: ['contracting'], pages: ['sites'], steps: ['افتح شاشة «{page}» واختر الموقع لعرض الوارد والمنصرف والمستخلصات والتوريدات.'] },
    { title: 'اختصارات لوحة المفاتيح', q: ['اختصارات', 'زراير الكيبورد', 'f1'], key: 'F1', pages: [], steps: ['اضغط {key} لعرض كل الاختصارات.'] }
  ];

  function buildKB() {
    var ed = edition(), P = pages(), K = keys(ed), kb = [];
    TASKS.concat(window.DEEB_EXTRA_TASKS || []).forEach(function (t) {
      if (t.ed && t.ed.indexOf(ed.id) < 0) return;
      var hasKey = t.key && K[t.key] && !K[t.key].off && (!t.kre || t.kre.test(K[t.key].t || ''));
      var pg0 = (t.pages || []).filter(function (p) { return P[p]; })[0];
      if (!pg0 && t.key && K[t.key] && K[t.key].off && (!t.kre || t.kre.test(K[t.key].t || ''))) {
        kb.push({ title: t.title, q: t.q, steps: ['هذه العملية لا تتم من هذه الشاشة: ' + K[t.key].t + '.', 'افتح لوحة الإدارة بحساب له الصلاحية ثم اسأل المساعد هناك.'], screen: '' });
        return;
      }
      var pg = (t.pages || []).filter(function (p) { return P[p]; })[0];
      if (!hasKey && !pg && !(t.key === 'F1')) return;
      var steps = t.steps.map(function (s) { return s.replace('{key}', hasKey ? t.key : '').replace('{k2}', t.k2 || '').replace('{page}', pg ? P[pg] : ''); })
        .map(function (s) { return s.replace(/اضغط\s+أو افتح/, 'افتح').replace(/اضغط\s+من أي مكان أو افتح/, 'افتح').replace(/«»/g, '').replace(/\s+/g, ' ').trim(); })
        .filter(function (s) { return s && !/^اضغط[؛.]?$/.test(s); });
      kb.push({ title: t.title, q: t.q, steps: steps, key: hasKey ? t.key : '', screen: hasKey ? 'key:' + t.key : pg ? 'page:' + pg : (t.key === 'F1' ? 'key:F1' : '') });
    });
    Object.keys(P).forEach(function (p) { kb.push({ title: 'فتح شاشة ' + P[p], q: [P[p]], steps: ['اضغط «نفّذها الآن» أو اختر «' + P[p] + '» من القائمة.'], screen: 'page:' + p }); });
    Object.keys(K).forEach(function (k) { if (!K[k].off && K[k].t) kb.push({ title: K[k].t, q: [K[k].t], steps: ['اضغط ' + k + ' من لوحة المفاتيح.'], key: k, screen: 'key:' + k }); });
    return kb;
  }

  var CSS = '#dai-fab{position:fixed;bottom:44px;left:14px;z-index:9998;background:linear-gradient(135deg,#0b0b0b,#2b2410);color:#e9d9a6;border:2px solid #c9a043;border-radius:30px;padding:9px 15px;font:700 14px Cairo,Tahoma,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.3)}' +
    '#dai-box{position:fixed;bottom:92px;left:14px;width:min(460px,calc(100vw - 28px));z-index:9999;background:#fff;border:1px solid #e3dccb;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.28);direction:rtl;font-family:Cairo,Tahoma,sans-serif;color:#1d2733}' +
    '#dai-box .dh{display:flex;gap:6px;align-items:center;padding:10px;border-bottom:1px solid #eee}#dai-box .dh input{flex:1;border:2px solid #c9a043;border-radius:24px;padding:8px 12px;font:14px Cairo,Tahoma,sans-serif;outline:0}' +
    '#dai-box .dh button{border:0;background:#f1ede4;border-radius:50%;width:34px;height:34px;cursor:pointer;font-size:15px}#dai-box .dh button.rec{animation:daip 1s infinite}@keyframes daip{50%{transform:scale(1.2)}}' +
    '#dai-panel{max-height:58vh;overflow:auto;padding:10px}#dai-panel .ai-top{display:flex;justify-content:space-between;font-size:11px;color:#7a7a7a;padding:0 4px 6px}' +
    '#dai-panel .ai-card{border:1px solid #eee;border-radius:12px;padding:10px 12px;margin-bottom:8px}#dai-panel .ai-data{background:#f3f8ff}#dai-panel .ai-online{background:#fff8e6}' +
    '#dai-panel .ai-h{font-weight:800;margin-bottom:6px}#dai-panel .ai-steps{margin:0;padding-inline-start:20px;line-height:1.9;font-size:13.5px}#dai-panel .ai-key{font-size:12px;color:#777;margin-top:4px}' +
    '#dai-panel kbd{background:#eef1f5;border:1px solid #cfd6de;border-radius:5px;padding:0 6px;font-family:monospace}#dai-panel .ai-go{margin-top:8px;background:#0b0b0b;color:#e9d9a6;border:0;border-radius:20px;padding:6px 14px;cursor:pointer;font:700 13px Cairo,Tahoma,sans-serif}' +
    '#dai-panel .ai-more{font-size:12px;color:#777}#dai-panel .ai-chip{border:1px solid #e3dccb;background:#fff;border-radius:16px;padding:3px 10px;margin:3px;cursor:pointer;font:12px Cairo,Tahoma,sans-serif}' +
    '#dai-box .df{font-size:11px;color:#999;padding:6px 12px;border-top:1px solid #f0f0f0;display:flex;justify-content:space-between}#dai-box .df a{color:#9a7a2c;cursor:pointer;text-decoration:none}' +
    '@media print{#dai-fab,#dai-box{display:none!important}}@media(max-width:760px){#dai-fab{bottom:70px;padding:8px 12px}#dai-box{bottom:116px}}';

  function mountUI() {
    if (document.getElementById('dai-fab') || !window.DeebAI) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var ed = edition();
    var fab = document.createElement('button'); fab.id = 'dai-fab'; fab.type = 'button'; fab.innerHTML = '✨ المساعد الذكي'; fab.title = 'المساعد الذكي: اكتب ما تريد عمله وسيشرح لك الخطوات وينفذها (Ctrl+K)';
    var box = document.createElement('div'); box.id = 'dai-box'; box.hidden = true;
    box.innerHTML = '<div class="dh"><input id="dai-q" autocomplete="off" placeholder="اكتب ما تريد: مرتجع، تحصيل من عميل على فاتورة قديمة، سداد مورد من خزينة الإدارة…" title="اكتب سؤالك بالفصحى أو العامية"><button id="dai-mic" type="button" title="اسأل بصوتك">🎤</button><button id="dai-x" type="button" title="إغلاق (Esc)">✕</button></div>' +
      '<div id="dai-panel"><div class="ai-card"><div class="ai-h">✨ أهلًا! أنا المساعد الذكي لنظام ' + esc(ed.name) + '</div><div class="ai-steps">اكتب ما تريد عمله بأسلوبك، وسأشرح لك الطريقة داخل البرنامج وأفتح لك الشاشة أو أنفّذ الاختصار مباشرة.</div></div></div>' +
      '<div class="df"><span>' + (window.DeebAI.mode() === 'online' ? '🌐 مختلط' : '⚡ يعمل بدون إنترنت') + '</span><a id="dai-set" title="ضبط رابط خادم الذكاء الاصطناعي (اختياري)">⚙ الإعدادات</a></div>';
    document.body.appendChild(fab); document.body.appendChild(box);
    var input = $('#dai-q'), panel = $('#dai-panel');
    function open() { box.hidden = false; var kb = buildKB(); window.DeebAI.mount({ input: input, panel: panel, mic: $('#dai-mic'), kb: kb, resolvers: [], edition: ed.name, navigate: nav }); panel.hidden = false; setTimeout(function () { input.focus(); input.select(); }, 30); }
    function close() { box.hidden = true; }
    function nav(tok) {
      close();
      var p = String(tok).split(':'), kind = p[0], v = p.slice(1).join(':');
      if (kind === 'page') { if (!goPage(v)) toast('افتح هذه الشاشة من القائمة: ليست متاحة لصلاحيتك أو في هذه الشاشة'); }
      else if (kind === 'key') setTimeout(function () { runKey(v); }, 80);
    }
    function toast(m) { try { if (window.DEEB && DEEB.toast) return DEEB.toast(m); } catch (e) {} alert(m); }
    fab.addEventListener('click', function () { box.hidden ? open() : close(); });
    $('#dai-x').addEventListener('click', close);
    $('#dai-set').addEventListener('click', function () {
      var cur = window.DeebAI.getSetting('endpoint', '');
      var v = prompt('رابط خادم الذكاء الاصطناعي الخاص بالشركة (اتركه فارغًا ليعمل المساعد داخليًا بدون إنترنت).\nلا يُكتب مفتاح Gemini هنا أبدًا.', cur);
      if (v !== null) { window.DeebAI.setSetting('endpoint', v.trim()); box.querySelector('.df span').textContent = window.DeebAI.mode() === 'online' ? '🌐 مختلط' : '⚡ يعمل بدون إنترنت'; }
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } e.stopPropagation(); }, false);
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) { e.preventDefault(); box.hidden ? open() : close(); } }, true);
    var mo = new MutationObserver(function () { var lg = isLogin(), want = lg ? 'none' : ''; if (fab.style.display !== want) fab.style.display = want; if (lg && !box.hidden) close(); }); /* لا يغيّر شيئًا إلا عند الحاجة حتى لا يستدعي المراقب نفسه بلا نهاية */
    function isLogin() { var l = document.getElementById('login') || document.getElementById('auth'); return !!(l && !l.hidden && !l.classList.contains('hidden') && l.offsetParent !== null); }
    mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden', 'class', 'style'] });
    fab.style.display = isLogin() ? 'none' : '';
  }
  window.DeebAIUI = { open: function () { var f = document.getElementById('dai-fab'); if (f) f.click(); }, kb: buildKB };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI); else setTimeout(mountUI, 0);
  window.addEventListener('load', mountUI);
})();
