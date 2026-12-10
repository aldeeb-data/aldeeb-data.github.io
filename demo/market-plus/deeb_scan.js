/* DEEB ERP – وحدة الماسح الموحدة (الإسكانر اليدوي والبورتابل والكاميرا)
   - تقرأ أي ماسح باركود أو QR يعمل كلوحة مفاتيح (USB أو لاسلكي أو بلوتوث) من أي مكان في الشاشة، حتى لو المؤشر في خانة أخرى.
   - تعمل صح حتى لو لغة لوحة المفاتيح عربي (تعتمد على الزر الفعلي وليس الحرف)، فلا يتحول الكود إلى حروف عربية.
   - تفهم أكواد QR: الرابط والنص وJSON وباركود EAN/UPC والكود الداخلي، وتستخرج منها الكود المناسب.
   - المسح بكاميرا الموبايل أو التابلت (BarcodeDetector) لمن لا يملك ماسحًا.
   - صوت تأكيد عند القراءة وصوت مختلف عند عدم التعرف على الكود.
   الاستخدام: DEEB_SCAN.init({ onScan: (code, candidates, raw) => true/false, enabled: () => true, accept: el => false })
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
(function () {
  'use strict';
  const S = window.DEEB_SCAN = { ver: '1.0', last: null };
  let CFG = { onScan: null, enabled: () => true, accept: () => false, minLen: 4, gap: 45 };
  const CODE_MAP = { Minus: ['-', '_'], Equal: ['=', '+'], Slash: ['/', '?'], Period: ['.', '>'], Comma: [',', '<'], Semicolon: [';', ':'], Quote: ["'", '"'], BracketLeft: ['[', '{'], BracketRight: [']', '}'], Backslash: ['\\', '|'], Backquote: ['`', '~'], Space: [' ', ' '], NumpadDecimal: ['.', '.'], NumpadSubtract: ['-', '-'], NumpadAdd: ['+', '+'], NumpadMultiply: ['*', '*'], NumpadDivide: ['/', '/'] };
  const SHIFT_DIG = { Digit1: '!', Digit2: '@', Digit3: '#', Digit4: '$', Digit5: '%', Digit6: '^', Digit7: '&', Digit8: '*', Digit9: '(', Digit0: ')' };
  /* الحرف من الزر الفعلي (مستقل عن لغة لوحة المفاتيح) */
  function charOf(e) {
    const c = e.code || '';
    if (/^Key[A-Z]$/.test(c)) { const ch = c.slice(3); return e.shiftKey ? ch : ch.toLowerCase(); }
    if (/^Digit\d$/.test(c)) return e.shiftKey ? SHIFT_DIG[c] : c.slice(5);
    if (/^Numpad\d$/.test(c)) return c.slice(6);
    if (CODE_MAP[c]) return CODE_MAP[c][e.shiftKey ? 1 : 0];
    if (e.key && e.key.length === 1) return e.key;
    return '';
  }
  /* تحويل احتياطي لو جاء الحرف عربي بدون code (بعض الماسحات اللاسلكية) */
  const AR2EN = { 'ض': 'q', 'ص': 'w', 'ث': 'e', 'ق': 'r', 'ف': 't', 'غ': 'y', 'ع': 'u', 'ه': 'i', 'خ': 'o', 'ح': 'p', 'ج': '[', 'د': ']', 'ش': 'a', 'س': 's', 'ي': 'd', 'ب': 'f', 'ل': 'g', 'ا': 'h', 'ت': 'j', 'ن': 'k', 'م': 'l', 'ك': ';', 'ط': "'", 'ئ': 'z', 'ء': 'x', 'ؤ': 'c', 'ر': 'v', 'ى': 'n', 'ة': 'm', 'و': ',', 'ز': '.', 'ظ': '/', '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
  S.fixLayout = s => String(s || '').replace(/[؀-ۿ٠-٩]/g, ch => AR2EN[ch] || ch);

  /* استخراج الأكواد المحتملة من قراءة الماسح (باركود أو QR) */
  S.candidates = function (raw) {
    const out = []; const add = v => { v = String(v == null ? '' : v).trim(); if (v && !out.includes(v)) out.push(v); };
    raw = String(raw || '').replace(/[\r\n\t]+/g, ' ').trim(); add(raw);
    try { const j = JSON.parse(raw); if (j && typeof j === 'object') ['code', 'sku', 'barcode', 'id', 'item', 'no', 'serial'].forEach(k => j[k] != null && add(j[k])); } catch (e) { }
    if (/^https?:\/\//i.test(raw)) {
      try { const u = new URL(raw); ['code', 'sku', 'barcode', 'id', 'item', 'p', 'no', 'serial', 'q'].forEach(k => u.searchParams.get(k) && add(u.searchParams.get(k))); const seg = u.pathname.split('/').filter(Boolean); if (seg.length) add(decodeURIComponent(seg[seg.length - 1])); if (u.hash.length > 1) add(u.hash.slice(1)); } catch (e) { }
    }
    const fx = S.fixLayout(raw); add(fx); add(fx.toUpperCase());
    const m = raw.match(/\b\d{8,14}\b/); if (m) add(m[0]);
    if (/^0\d{12}$/.test(raw)) add(raw.slice(1));           /* UPC-A مقروء كـ EAN-13 */
    if (/^\d{12}$/.test(raw)) add('0' + raw);
    const kv = raw.match(/(?:code|sku|barcode|كود)\s*[:=]\s*([^\s;|,]+)/i); if (kv) add(kv[1]);
    raw.split(/[;|]/).forEach(p => p.trim() !== raw && add(p));
    return out;
  };

  /* ===== الأصوات ===== */
  function tone(ok) { try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.type = 'square'; o.frequency.value = ok ? 1600 : 220; g.gain.value = 0.05; o.start(); setTimeout(() => { o.stop(); a.close(); }, ok ? 90 : 320); } catch (e) { } }
  S.beep = tone;

  /* ===== التقاط الماسح من لوحة المفاتيح ===== */
  let buf = '', times = [], startEl = null, startVal = null, startSel = null, timer = null;
  const isField = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  function reset() { buf = ''; times = []; startEl = null; startVal = null; clearTimeout(timer); }
  function isBurst() { if (times.length < CFG.minLen) return false; let fast = 0; for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] <= CFG.gap) fast++; return fast >= times.length - 2; }
  function finish(viaEnter, e) {
    const code = buf, burst = isBurst(), el = startEl, val0 = startVal; reset();
    if (!burst || code.length < CFG.minLen) return false;
    if (el && CFG.accept(el)) return false;                 /* خانة مخصصة لاستقبال الكود كما هو (مثل خانة الباركود في تعريف الصنف) */
    if (isField(el) && val0 != null) { try { if (el.isContentEditable) el.textContent = val0; else { el.value = val0; el.dispatchEvent(new Event('input', { bubbles: true })); } } catch (x) { } }
    if (e) { e.preventDefault(); e.stopPropagation(); }
    dispatch(code);
    return true;
  }
  function dispatch(raw) {
    const cands = S.candidates(raw); S.last = { raw, cands, ts: Date.now() };
    let ok = false; try { ok = CFG.onScan ? CFG.onScan(cands[0], cands, raw) !== false : false; } catch (e) { console.error(e); }
    tone(ok); flash(ok, raw);
  }
  S.feed = dispatch; /* لتمرير كود من الكاميرا أو للاختبار */
  document.addEventListener('keydown', e => {
    if (!CFG.onScan || (CFG.enabled && !CFG.enabled())) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const now = performance.now();
    if (e.key === 'Enter' || e.key === 'Tab') { if (buf.length && times.length && now - times[times.length - 1] < 120) finish(true, e); else reset(); return; }
    const ch = charOf(e); if (!ch) return;
    if (times.length && now - times[times.length - 1] > 120) reset();
    if (!buf) { startEl = document.activeElement; startVal = isField(startEl) ? (startEl.isContentEditable ? startEl.textContent : startEl.value) : null; }
    buf += ch; times.push(now);
    /* لو الحروف وصلت بسرعة الماسح ولغة لوحة المفاتيح عربي، نمنع الحرف العربي ونستخدم الحرف الصحيح */
    if (times.length >= 3 && isBurst() && e.key !== ch) { e.preventDefault(); }
    clearTimeout(timer); timer = setTimeout(() => { if (buf.length >= 8) finish(false); else reset(); }, 150); /* ماسح مضبوط بدون Enter */
  }, true);

  /* ===== مؤشر بسيط على الشاشة ===== */
  let pill = null;
  function flash(ok, raw) { if (!pill) return; pill.textContent = (ok ? '✅ ' : '⚠️ ') + String(raw).slice(0, 28); pill.style.background = ok ? '#1e9e5a' : '#d64545'; clearTimeout(pill._t); pill._t = setTimeout(() => { pill.textContent = '🔫 الماسح جاهز'; pill.style.background = '#2b3d4f'; }, 2200); }
  S.pill = function (parent) { pill = document.createElement('span'); pill.id = 'scanPill'; pill.title = 'امسح الباركود أو QR بالإسكانر من أي مكان في الشاشة، أو اضغط هنا للمسح بالكاميرا'; pill.textContent = '🔫 الماسح جاهز'; pill.style.cssText = 'background:#2b3d4f;color:#fff;border-radius:20px;padding:4px 10px;font-size:12px;cursor:pointer;white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis'; pill.onclick = () => S.camera(); (parent || document.body).appendChild(pill); return pill; };

  /* ===== المسح بالكاميرا ===== */
  S.cameraSupported = () => 'BarcodeDetector' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  S.camera = async function (onCode) {
    if (!S.cameraSupported()) { alert('المسح بالكاميرا غير مدعوم على هذا المتصفح. استخدم Chrome على الموبايل، أو ماسح الباركود (الإسكانر).'); return; }
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;background:#000d;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:10px';
    box.innerHTML = '<div style="color:#fff;font:600 15px Tahoma">وجّه الكاميرا على الباركود أو QR</div><video playsinline style="width:min(520px,96vw);max-height:62vh;border-radius:12px;border:3px solid #f0a500;background:#000"></video><button style="font:600 15px Tahoma;padding:10px 22px;border:0;border-radius:10px;background:#d64545;color:#fff;cursor:pointer">إغلاق</button>';
    document.body.appendChild(box);
    const video = box.querySelector('video'); let stream = null, live = true;
    const close = () => { live = false; try { stream && stream.getTracks().forEach(t => t.stop()); } catch (e) { } box.remove(); };
    box.querySelector('button').onclick = close;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); video.srcObject = stream; await video.play();
      const det = new BarcodeDetector({ formats: ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'code_93', 'itf', 'codabar', 'data_matrix'] });
      const loop = async () => { if (!live) return; try { const r = await det.detect(video); if (r && r.length) { const v = r[0].rawValue; close(); if (onCode) onCode(v); else dispatch(v); return; } } catch (e) { } setTimeout(loop, 180); };
      loop();
    } catch (e) { close(); alert('تعذر تشغيل الكاميرا: ' + (e.message || e) + '\nتأكد من السماح للمتصفح باستخدام الكاميرا.'); }
  };

  S.init = function (o) { CFG = Object.assign({}, CFG, o || {}); return S; };
})();
