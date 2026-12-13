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
