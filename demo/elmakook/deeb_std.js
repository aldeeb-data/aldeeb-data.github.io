/* DEEB ERP – الوحدة الموحدة لتطبيق «المعيار الموحد لأنظمة DEEB ERP»
   الاختصارات وشريطها، القفل التلقائي والأرقام السرية، فتح الدرج، إشعارات تيليجرام، النسخ الاحتياطي التلقائي،
   واستعادة لوحة المفاتيح بعد الطباعة.
   لا تحتوي هذه الوحدة على أي كلمة مرور أو رمز؛ رمز البوت ومعرّف الدردشة يدخلهما المالك من الإعدادات.
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
(function () {
  'use strict';
  const D = window.DEEB = { ver: '1.0' };
  let A = null;
  const $e = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  D.esc = esc;

  /* ===== SHA-256 (يعمل على file:// وعلى روابط الشبكة الداخلية دون HTTPS) ===== */
  function sha256(str) {
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const b = unescape(encodeURIComponent(str)); const l = b.length; const w = [];
    for (let i = 0; i < l; i++) w[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
    w[l >> 2] |= 0x80 << (24 - (l % 4) * 8); w[(((l + 8) >> 6) << 4) + 15] = l * 8;
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let j = 0; j < w.length; j += 16) {
      const W = []; let [a, bb, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        W[i] = i < 16 ? (w[j + i] | 0) : (((r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10)) + W[i - 7] + (r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3)) + W[i - 16]) | 0);
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H = H.map((x, i) => (x + [a, bb, c, d, e, f, g, h][i]) | 0);
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  D.hashPin = (pin, salt) => sha256((salt || '') + '|DEEB|' + String(pin));
  const makePin = pin => { const s = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); return { s, h: D.hashPin(pin, s), at: new Date().toISOString() }; };
  const checkPin = (rec, pin) => !!(rec && rec.h && rec.h === D.hashPin(pin, rec.s));

  /* ===== التنسيقات ===== */
  const CSS = `#dk-bar{position:fixed;bottom:0;left:0;right:0;z-index:2500;background:#14212b;color:#e9eef2;font:12px "Segoe UI",Tahoma,Arial;display:flex;gap:4px;align-items:center;padding:3px 8px;direction:rtl;overflow-x:auto;white-space:nowrap;box-shadow:0 -1px 4px #0003}
#dk-bar span{display:inline-flex;gap:4px;align-items:center;padding:2px 7px;border-radius:5px;background:#ffffff12;cursor:pointer}#dk-bar span:hover{background:#ffffff26}
#dk-bar kbd,.dk-k{font:600 10.5px Consolas,monospace;background:#f5c542;color:#222;border-radius:4px;padding:0 4px}.dk-k{margin-inline-start:5px;background:#ffe9a8;opacity:.95;font-size:10px;vertical-align:middle}
body.dk-has-bar{padding-bottom:26px!important}
.dk-ov{position:fixed;inset:0;background:#0b1720cc;z-index:9000;display:flex;align-items:center;justify-content:center;direction:rtl;font-family:"Segoe UI",Tahoma,Arial}
.dk-box{background:#fff;color:#1b2733;border-radius:14px;padding:18px 20px;width:min(460px,94vw);max-height:90vh;overflow:auto;box-shadow:0 12px 40px #0006}.dk-box.w{width:min(820px,96vw)}
.dk-box h3{margin:0 0 10px;font-size:17px;color:#0e4d64;display:flex;justify-content:space-between;gap:8px}.dk-box label{display:block;font-size:12px;color:#5a6b7a;margin:8px 0 3px}
.dk-box input,.dk-box select,.dk-box textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:8px 10px;border:1px solid #c5d0d9;border-radius:8px}
.dk-box input.pin{font-size:26px;letter-spacing:8px;text-align:center}
.dk-btns{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}.dk-btns button,.dk-box button{font:inherit;cursor:pointer;border:0;border-radius:8px;padding:8px 14px;background:#0e4d64;color:#fff}.dk-box button.s{background:#e3e9ee;color:#1b2733}.dk-box button.r{background:#c0392b}
.dk-err{color:#c0392b;font-size:13px;min-height:18px;margin-top:6px}.dk-box table{width:100%;border-collapse:collapse;font-size:13px}.dk-box td,.dk-box th{border-bottom:1px solid #e6ecf0;padding:6px;text-align:right}.dk-box th{background:#f3f6f8}
.dk-lock{background:radial-gradient(circle at 30% 20%,#174d63,#071a24)}.dk-lock .dk-box{text-align:center}.dk-muted{color:#6b7a89;font-size:12.5px}
.dk-panel .card,.dk-panel{min-width:0}.dk-panel h4{margin:14px 0 6px;color:#0e4d64}.dk-panel .row{display:flex;gap:8px;flex-wrap:wrap;align-items:end}.dk-panel .row>div{flex:1;min-width:180px}.dk-panel label{font-size:12px;color:#5a6b7a;display:block;margin-bottom:3px}
.dk-panel input,.dk-panel select{width:100%;box-sizing:border-box;padding:7px 9px;border:1px solid #c5d0d9;border-radius:8px;font:inherit}.dk-panel button{font:inherit;cursor:pointer;border:0;border-radius:8px;padding:7px 12px;background:#0e4d64;color:#fff;margin:2px}.dk-panel button.s{background:#e3e9ee;color:#1b2733}
.dk-panel table{width:100%;border-collapse:collapse;font-size:13px}.dk-panel td,.dk-panel th{border-bottom:1px solid #e6ecf0;padding:5px;text-align:right}
@media print{#dk-bar,.dk-ov{display:none!important}}`;

  /* ===== نافذة عامة ===== */
  const STACK = [];
  D.dialog = function (title, html, o) {
    o = o || {};
    const ov = $e('div', 'dk-ov' + (o.cls ? ' ' + o.cls : '')); const bx = $e('div', 'dk-box' + (o.wide ? ' w' : ''));
    bx.innerHTML = `<h3><span>${esc(title)}</span>${o.noClose ? '' : '<button class="s" data-x>✕ (Esc)</button>'}</h3>${html}`;
    ov.appendChild(bx); document.body.appendChild(ov);
    const close = () => { ov.remove(); const i = STACK.indexOf(api); if (i >= 0) STACK.splice(i, 1); D.refocus(); };
    const api = { el: bx, close, o };
    STACK.push(api);
    const x = bx.querySelector('[data-x]'); if (x) x.onclick = () => { close(); o.onCancel && o.onCancel(); };
    setTimeout(() => { const f = bx.querySelector('input,select,textarea'); if (f) f.focus(); }, 40);
    return api;
  };
  const topDialog = () => STACK[STACK.length - 1];

  /* ===== الأرقام السرية والدخول والقفل ===== */
  const PINRE = /^\d{4,8}$/;
  function setPinDialog(user, done, o) {
    o = o || {};
    const d = D.dialog(o.title || ('تعيين الرقم السري – ' + user.name), `<p class="dk-muted">${o.note || 'لا يُسمح باستخدام البرنامج دون رقم سري. اختر رقمًا من 4 إلى 8 أرقام ولا تُطلع عليه أحدًا.'}</p>
      <label>الرقم السري الجديد</label><input class="pin" type="password" inputmode="numeric" autocomplete="new-password" data-a>
      <label>تأكيد الرقم السري</label><input class="pin" type="password" inputmode="numeric" autocomplete="new-password" data-b>
      <div class="dk-err"></div><div class="dk-btns"><button data-ok>حفظ الرقم السري (Enter)</button>${o.noCancel ? '' : '<button class="s" data-c>إلغاء (Esc)</button>'}</div>`, { noClose: o.noCancel, onCancel: o.onCancel });
    const err = d.el.querySelector('.dk-err');
    const ok = () => { const a = d.el.querySelector('[data-a]').value.trim(), b = d.el.querySelector('[data-b]').value.trim(); if (!PINRE.test(a)) return err.textContent = 'الرقم السري يجب أن يتكون من 4 إلى 8 أرقام.'; if (a !== b) return err.textContent = 'الرقمان غير متطابقين.'; A.setUserPin(user.id, makePin(a)); d.close(); done && done(); };
    d.o.onEnter = ok; d.el.querySelector('[data-ok]').onclick = ok; const c = d.el.querySelector('[data-c]'); if (c) c.onclick = () => { d.close(); o.onCancel && o.onCancel(); };
  }
  function askPinDialog(title, sub, verify, done, o) {
    o = o || {};
    const d = D.dialog(title, `${sub ? `<p class="dk-muted">${sub}</p>` : ''}${o.extra || ''}<label>الرقم السري</label><input class="pin" type="password" inputmode="numeric" autocomplete="off" data-p><div class="dk-err"></div>
      <div class="dk-btns"><button data-ok>${o.okText || 'دخول'} (Enter)</button>${o.noCancel ? '' : '<button class="s" data-c>إلغاء (Esc)</button>'}${o.btns || ''}</div>`, { noClose: o.noCancel, cls: o.cls, onCancel: o.onCancel });
    const err = d.el.querySelector('.dk-err'); let tries = 0;
    const ok = () => { const p = d.el.querySelector('[data-p]').value.trim(); const r = verify(p, d); if (d._msg) { d._msg = false; return; } if (r) { d.close(); done && done(r, d); } else { tries++; err.textContent = 'الرقم السري غير صحيح.' + (tries >= 3 ? ' (محاولات خاطئة: ' + tries + ')' : ''); d.el.querySelector('[data-p]').select(); } };
    d.o.onEnter = ok; d.el.querySelector('[data-ok]').onclick = ok; const c = d.el.querySelector('[data-c]'); if (c) c.onclick = () => { d.close(); o.onCancel && o.onCancel(); };
    if (o.bind) o.bind(d); return d;
  }
  const userById = id => A.users().find(u => u.id === id);
  /* بوابة الدخول: لا يدخل أي مستخدم دون رقم سري */
  D.gate = function (userId, proceed, onCancel) {
    const u = userById(userId); if (!u) return;
    const rec = A.getUserPin(u.id);
    if (!rec) return setPinDialog(u, () => { D.toast('تم حفظ الرقم السري.'); proceed(); }, { title: 'أول دخول – ' + u.name, onCancel });
    askPinDialog('دخول – ' + u.name, '', p => checkPin(A.getUserPin(u.id), p), () => proceed(), { onCancel });
  };
  /* موافقة المدير برقمه السري: تُرجع المستخدم المدير */
  D.managerApprove = function (title, sub, done, o) {
    o = o || {};
    const mgrs = A.users().filter(u => A.isManager(u));
    if (!mgrs.some(u => A.getUserPin(u.id))) return D.toast('لا يوجد مدير له رقم سري. يرجى تعيين الرقم السري للمدير من الإعدادات أولًا.', 1);
    askPinDialog(title, sub || 'يلزم الرقم السري لأحد المديرين.', (p, d) => { if (o.needReason) { const r = (d.el.querySelector('[data-r]') || {}).value; if (!r || !r.trim()) { d.el.querySelector('.dk-err').textContent = 'يرجى كتابة السبب.'; d._msg = true; d.el.querySelector('[data-r]').focus(); return null; } } return mgrs.find(u => checkPin(A.getUserPin(u.id), p)); },
      (m, d) => done(m, o.needReason ? d.el.querySelector('[data-r]').value.trim() : ''), { okText: 'اعتماد', extra: o.needReason ? '<label>السبب</label><input data-r placeholder="سبب الإجراء">' : '' });
  };
  let idleT = null, LOCKED = false, lastAct = Date.now();
  const lockMin = () => { const v = +(A.cfgGet().lockMin); return v > 0 ? v : 5; };
  function lockNow() {
    const cur = A.currentUserId && A.currentUserId(); if (!cur || LOCKED) return;
    LOCKED = true; STACK.slice().forEach(s => s.o.lockHide && s.close());
    const u = userById(cur) || { name: '' };
    askPinDialog('الشاشة مقفلة', `تم قفل الشاشة تلقائيًا بعد ${lockMin()} دقائق دون استخدام.<br>المستخدم الحالي: <b>${esc(u.name)}</b> – أدخل رقمك السري أو رقم أحد المديرين.`,
      p => checkPin(A.getUserPin(cur), p) || A.users().some(x => A.isManager(x) && checkPin(A.getUserPin(x.id), p)),
      () => { LOCKED = false; lastAct = Date.now(); },
      { noCancel: true, cls: 'dk-lock', okText: 'فتح القفل', btns: A.logout ? '<button class="s" data-sw>تبديل المستخدم</button>' : '', bind: d => { const b = d.el.querySelector('[data-sw]'); if (b) b.onclick = () => { LOCKED = false; d.close(); A.logout(); }; } });
  }
  D.lockNow = lockNow; D.isLocked = () => LOCKED;
  function idleLoop() { clearInterval(idleT); idleT = setInterval(() => { if (!LOCKED && Date.now() - lastAct > lockMin() * 60000) lockNow(); }, 5000); }
  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel'].forEach(ev => document.addEventListener(ev, () => { if (!LOCKED) lastAct = Date.now(); }, { passive: true, capture: true }));

  /* ===== الاختصارات ===== */
  function comboOf(e) {
    if (e.altKey && !e.ctrlKey && /^Digit\d$/.test(e.code)) return 'Alt+' + e.code.slice(5);
    if (e.altKey && !e.ctrlKey && /^Numpad\d$/.test(e.code)) return 'Alt+' + e.code.slice(6);
    if (/^F([1-9]|1[0-2])$/.test(e.key)) return e.key;
    if (e.key === 'Escape') return 'Esc';
    if (e.key === 'Enter') return 'Enter';
    return null;
  }
  const allDefs = () => (A && A.keys ? A.keys() : []).filter(Boolean);
  D.showKeys = function () {
    const ks = allDefs().filter(k => k.k !== 'Enter' && k.k !== 'Esc');
    D.dialog('اختصارات لوحة المفاتيح – ' + (A.title || ''), `<table><tr><th style="width:90px">المفتاح</th><th>الوظيفة</th></tr>${ks.map(k => `<tr><td><kbd class="dk-k" style="font-size:12px">${k.k}</kbd></td><td>${esc(k.t)}${k.off ? ' <span class="dk-muted">(غير متاح في هذه الشاشة)</span>' : ''}</td></tr>`).join('')}<tr><td><kbd class="dk-k">Enter</kbd></td><td>حفظ / تأكيد النافذة المفتوحة</td></tr><tr><td><kbd class="dk-k">Esc</kbd></td><td>رجوع / إغلاق النافذة</td></tr></table><p class="dk-muted">الاختصارات مكتوبة أيضًا على الأزرار وفي الشريط أسفل الشاشة.</p>`, { wide: true });
  };
  document.addEventListener('keydown', e => {
    if (!A) return;
    const c = comboOf(e); if (!c) return;
    const top = topDialog();
    if (top) {
      if (c === 'Esc' && !top.o.noClose) { e.preventDefault(); e.stopPropagation(); top.close(); top.o.onCancel && top.o.onCancel(); return; }
      if (c === 'Enter' && top.o.onEnter && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') { e.preventDefault(); e.stopPropagation(); top.o.onEnter(); return; }
      if (/^F|^Alt/.test(c)) { e.preventDefault(); e.stopPropagation(); }
      return;
    }
    if (LOCKED) { e.preventDefault(); return; }
    if (c === 'Enter' || c === 'Esc') { if (A.onKey && A.onKey(c, e)) { e.preventDefault(); e.stopPropagation(); } return; }
    if (/^F\d+$/.test(c)) e.preventDefault();
    if (c === 'F1') { e.stopPropagation(); return D.showKeys(); }
    const k = allDefs().find(x => x.k === c && !x.off);
    if (k) { e.preventDefault(); e.stopPropagation(); try { k.fn(); } catch (err) { console.error(err); D.toast(err.message || String(err), 1); } }
    else if (/^F\d+$/.test(c) || /^Alt/.test(c)) { e.stopPropagation(); const k2 = allDefs().find(x => x.k === c); D.toast(k2 ? k2.t + ': غير متاح في هذه الشاشة.' : 'هذا الاختصار غير مستخدم في هذه الشاشة. اضغط F1 لعرض الاختصارات.', 1); }
  }, true);
  let barSig = '';
  function refreshBar() {
    if (!A) return; let bar = document.getElementById('dk-bar');
    const show = !A.barVisible || A.barVisible();
    if (!show) { if (bar) { bar.remove(); document.body.classList.remove('dk-has-bar'); } barSig = ''; return; }
    if (!bar) { bar = $e('div'); bar.id = 'dk-bar'; document.body.appendChild(bar); document.body.classList.add('dk-has-bar'); barSig = ''; }
    const ks = [{ k: 'F1', t: 'الاختصارات' }].concat(allDefs().filter(k => !k.off && k.bar !== false)).concat(topDialog() || anyModal() ? [{ k: 'Enter', t: 'حفظ' }, { k: 'Esc', t: 'رجوع' }] : [{ k: 'Esc', t: 'رجوع' }]);
    const sig = ks.map(k => k.k + k.t).join('|'); if (sig === barSig) return; barSig = sig;
    bar.innerHTML = ks.map((k, i) => `<span data-i="${i}" title="${esc(k.t)} (${k.k})"><kbd>${k.k}</kbd>${esc(k.short || k.t)}</span>`).join('');
    bar.querySelectorAll('span').forEach(s => s.onclick = () => { const k = ks[+s.dataset.i]; if (k.k === 'F1') return D.showKeys(); if (k.fn) k.fn(); });
    decorate();
  }
  const anyModal = () => A.modalOpen && A.modalOpen();
  /* كتابة المفتاح على الزر نفسه */
  function decorate() {
    allDefs().forEach(k => { if (!k.sel) return; document.querySelectorAll(k.sel).forEach(b => { if (b.querySelector('.dk-k') || b.querySelector('kbd')) return; b.insertAdjacentHTML('beforeend', `<span class="dk-k">${k.k}</span>`); b.title = k.t + ' (' + k.k + ')'; }); });
  }
  D.refreshBar = refreshBar;

  /* ===== استعادة لوحة المفاتيح بعد أي طباعة ===== */
  D.refocus = function () { try { window.focus(); } catch (e) { } setTimeout(() => { if (A && A.refocus && !topDialog() && !LOCKED) try { A.refocus(); } catch (e) { } }, 60); };
  D.watchPrint = function (w, autoClose) {
    if (!w) return;
    const back = () => { try { if (autoClose && !w.closed) w.close(); } catch (e) { } D.refocus(); };
    try { w.addEventListener('afterprint', () => setTimeout(back, 150)); } catch (e) { }
    const t = setInterval(() => { if (w.closed) { clearInterval(t); D.refocus(); } }, 400);
  };
  window.addEventListener('focus', () => D.refocus());
  window.addEventListener('afterprint', () => D.refocus());

  /* ===== إشعارات تيليجرام ===== */
  const QK = () => 'DEEB_TGQ_' + (A ? A.app : '');
  function tgSend(text, cfg) {
    return fetch('https://api.telegram.org/bot' + encodeURIComponent(cfg.tgToken).replace(/%3A/gi, ':') + '/sendMessage', { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ chat_id: cfg.tgChat, text }) });
  }
  D.notify = function (text) {
    if (!A) return; const cfg = A.cfgGet(); if (!cfg.tgToken || !cfg.tgChat) return;
    const head = (A.company ? A.company() : A.title || '') + '\n'; const who = A.currentUserId && userById(A.currentUserId());
    const msg = head + text + (who ? '\nالمستخدم: ' + who.name : '') + '\n' + new Date().toLocaleString('ar-EG');
    tgSend(msg, cfg).catch(() => { try { const q = JSON.parse(localStorage.getItem(QK()) || '[]'); q.push(msg); localStorage.setItem(QK(), JSON.stringify(q.slice(-200))); } catch (e) { } });
  };
  function tgRetry() {
    if (!A) return; const cfg = A.cfgGet(); if (!cfg.tgToken || !cfg.tgChat) return;
    let q; try { q = JSON.parse(localStorage.getItem(QK()) || '[]'); } catch (e) { q = []; } if (!q.length) return;
    const m = q[0]; tgSend(m, cfg).then(() => { q.shift(); localStorage.setItem(QK(), JSON.stringify(q)); if (q.length) setTimeout(tgRetry, 1500); }).catch(() => { });
  }
  window.addEventListener('online', tgRetry); setInterval(tgRetry, 60000);

  /* ===== الدرج ===== */
  /* الفتح دون بيع: برقم المدير السري وسبب، ويُسجَّل ويُرسل إشعار */
  D.drawerManual = function (ctx) {
    if (!A.logDrawer) return D.toast('فتح الدرج غير متاح في هذا الإصدار.', 1);
    D.managerApprove('فتح الدرج دون بيع', 'يلزم الرقم السري للمدير وكتابة السبب. تُسجَّل العملية في سجل فتح الدرج وتظهر في تقرير الوردية.', (m, reason) => {
      const rec = { id: 'DR' + Date.now().toString(36), ts: Date.now(), date: today(), kind: 'manual', by: m.id, byName: m.name, user: A.currentUserId && A.currentUserId(), reason, ctx: ctx || (A.drawerCtx ? A.drawerCtx() : null) };
      A.logDrawer(rec); D.kick();
      D.notify('⚠️ فتح الدرج دون بيع\nبموافقة: ' + m.name + '\nالسبب: ' + reason + (rec.ctx && rec.ctx.label ? '\n' + rec.ctx.label : ''));
      D.toast('تم فتح الدرج وتسجيل العملية.');
    }, { needReason: true });
  };
  /* فتح الدرج آليًا مع البيع النقدي: يتم عبر طابعة الإيصالات (خيار «فتح الدرج بعد الطباعة» في تعريف الطابعة) */
  D.kick = function () { if (A && A.kick) try { A.kick(); } catch (e) { } };

  /* ===== النسخ الاحتياطي ===== */
  function idb() { return new Promise(res => { try { const r = indexedDB.open('DEEB_BACKUPS', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }); }
  D.backupDaily = async function (force) {
    if (!A || !A.snapshot) return; const db = await idb(); if (!db) return;
    const key = A.app + '|' + today();
    const has = await new Promise(r => { const q = db.transaction('b').objectStore('b').get(key); q.onsuccess = () => r(!!q.result); q.onerror = () => r(false); });
    if (has && !force) return;
    const data = JSON.stringify(A.snapshot());
    await new Promise(r => { const t = db.transaction('b', 'readwrite'); t.objectStore('b').put({ ts: Date.now(), size: data.length, data }, key); t.oncomplete = r; t.onerror = r; });
    const keys = await new Promise(r => { const q = db.transaction('b').objectStore('b').getAllKeys(); q.onsuccess = () => r(q.result); q.onerror = () => r([]); });
    const mine = keys.filter(k => String(k).startsWith(A.app + '|')).sort();
    if (mine.length > 14) { const t = db.transaction('b', 'readwrite'); mine.slice(0, mine.length - 14).forEach(k => t.objectStore('b').delete(k)); }
    try { localStorage.setItem('DEEB_LASTBK_' + A.app, new Date().toISOString()); } catch (e) { }
  };
  D.backupList = async function () { const db = await idb(); if (!db) return []; const keys = await new Promise(r => { const q = db.transaction('b').objectStore('b').getAllKeys(); q.onsuccess = () => r(q.result); q.onerror = () => r([]); }); return keys.filter(k => String(k).startsWith(A.app + '|')).sort().reverse(); };
  D.backupGet = async function (key) { const db = await idb(); return new Promise(r => { const q = db.transaction('b').objectStore('b').get(key); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); };
  function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  D.backupDownload = function (label) { if (!A || !A.snapshot) return; const t = new Date(); const stamp = today() + '_' + String(t.getHours()).padStart(2, '0') + String(t.getMinutes()).padStart(2, '0'); download(A.app + '_backup_' + stamp + (label ? '_' + label : '') + '.json', JSON.stringify(A.snapshot())); };
  D.backupDownloadKey = async function (key) { const b = await D.backupGet(key); if (b) download(A.app + '_backup_' + String(key).split('|')[1] + '.json', b.data); };

  /* ===== لوحة الإعدادات الموحدة ===== */
  D.panelHTML = function () {
    const cfg = A.cfgGet(); const cur = A.currentUserId && userById(A.currentUserId()); const mgr = !cur || A.isManager(cur);
    const last = localStorage.getItem('DEEB_LASTBK_' + A.app);
    const users = A.users();
    setTimeout(async () => { const el = document.getElementById('dk-bklist'); if (!el) return; const l = await D.backupList(); el.innerHTML = l.length ? l.map(k => `<button class="s" onclick="DEEB.backupDownloadKey('${k}')">⬇ ${String(k).split('|')[1]}</button>`).join('') : '<span class="dk-muted">لا توجد نسخ بعد.</span>'; }, 30);
    return `<div class="dk-panel">
    <h4>🔒 القفل التلقائي والأرقام السرية</h4>
    <div class="row"><div><label>قفل الشاشة تلقائيًا بعد (دقائق دون استخدام)</label><input id="dk-lockmin" type="number" min="1" max="120" value="${lockMin()}"></div><div style="flex:0"><button onclick="DEEB.saveLock()">حفظ</button></div></div>
    ${mgr ? `<table style="margin-top:8px"><tr><th>المستخدم</th><th>الدور</th><th>الرقم السري</th><th></th></tr>${users.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.roleName || u.role || '')}</td><td>${A.getUserPin(u.id) ? '✅ محدد' : '<b style="color:#c0392b">غير محدد – سيُطلب عند أول دخول</b>'}</td><td><button class="s" onclick="DEEB.mgrSetPin('${u.id}')">تعيين</button>${A.getUserPin(u.id) ? `<button class="s" onclick="DEEB.mgrClearPin('${u.id}')">مسح</button>` : ''}</td></tr>`).join('')}</table>` : '<p class="dk-muted">إدارة الأرقام السرية للمديرين فقط.</p>'}
    <h4>🕑 يوم العمل</h4>
    <div class="row"><div><label>يُقفل يوم العمل الساعة (صباحًا) – الحركات قبلها تُحسب على اليوم السابق</label><input id="dk-daycut" type="number" min="0" max="6" value="${D.dayCut()}"></div><div style="flex:0"><button onclick="DEEB.saveDayCut()">حفظ</button></div></div>
    <h4>📨 إشعارات تيليجرام</h4>
    <p class="dk-muted">تصل الإشعارات مع: كل فاتورة أو طلب، والمصروف، وسداد المورد، وفتح الدرج، وقفل الوردية. يكتب المالك رمز البوت ومعرّف الدردشة بنفسه، ولا يظهر الرمز بعد حفظه.</p>
    <div class="row"><div><label>رمز البوت (Bot Token)</label><input id="dk-tgt" type="password" autocomplete="off" placeholder="${cfg.tgToken ? '•••••••• (محفوظ – اتركه فارغًا للإبقاء عليه)' : 'يُكتب يدويًا'}"></div><div><label>معرّف الدردشة (Chat ID)</label><input id="dk-tgc" value="${esc(cfg.tgChat || '')}"></div></div>
    <div><button onclick="DEEB.saveTg()">حفظ إعدادات تيليجرام</button><button class="s" onclick="DEEB.testTg()">إرسال رسالة تجريبية</button>${cfg.tgToken ? '<button class="s" onclick="DEEB.clearTg()">مسح الرمز</button>' : ''}</div>
    <h4>💾 النسخ الاحتياطي التلقائي</h4>
    <p class="dk-muted">نسخة يومية تلقائية داخل هذا الجهاز (آخر 14 يومًا)${A.backupNote ? '، ' + A.backupNote : ''}. آخر نسخة: <b>${last ? new Date(last).toLocaleString('ar-EG') : 'لم تُؤخذ بعد'}</b></p>
    <div><button onclick="DEEB.backupDownload('يدوي')">⬇ تنزيل نسخة الآن</button><button class="s" onclick="DEEB.backupDaily(true).then(()=>DEEB.toast('تم أخذ نسخة داخل الجهاز.'))">أخذ نسخة داخل الجهاز الآن</button></div>
    <div id="dk-bklist" style="margin-top:6px"></div>
    <h4>🐞 سجل الأخطاء</h4>
    <p class="dk-muted">يُسجَّل أي خطأ في البرنامج تلقائيًّا على هذا الجهاز (آخر 200 خطأ)، ويُرسل إشعار به عند تفعيل تيليجرام. عدد الأخطاء المسجلة: <b>${D.errors().length}</b></p>
    <div><button class="s" onclick="DEEB.errorsDownload()">⬇ تنزيل سجل الأخطاء لإرساله للمطوّر</button>${D.errors().length ? '<button class="s" onclick="DEEB.errorsClear()">مسح السجل</button>' : ''}</div>
    ${A.drawerRows ? `<h4>🗄️ سجل فتح الدرج دون بيع</h4>${drawerTable(A.drawerRows())}` : ''}
    </div>`;
  };
  function drawerTable(rows) { return rows.length ? `<table><tr><th>الوقت</th><th>بموافقة</th><th>المستخدم</th><th>السبب</th><th>المكان</th></tr>${rows.slice(0, 100).map(r => `<tr><td>${new Date(r.ts).toLocaleString('ar-EG')}</td><td>${esc(r.byName || '')}</td><td>${esc((userById(r.user) || {}).name || '')}</td><td>${esc(r.reason)}</td><td>${esc(r.ctx && r.ctx.label || '')}</td></tr>`).join('')}</table>` : '<p class="dk-muted">لا توجد عمليات.</p>'; }
  D.drawerTable = drawerTable;
  D.saveLock = () => { const v = +document.getElementById('dk-lockmin').value; if (!(v >= 1 && v <= 120)) return D.toast('أدخل عدد دقائق من 1 إلى 120.', 1); A.cfgSet(Object.assign({}, A.cfgGet(), { lockMin: v })); D.toast('تم حفظ مدة القفل التلقائي: ' + v + ' دقائق.'); };
  D.saveTg = () => { const t = document.getElementById('dk-tgt').value.trim(), c = document.getElementById('dk-tgc').value.trim(); const cfg = Object.assign({}, A.cfgGet()); if (t) { if (!/^\d+:[\w-]{20,}$/.test(t)) return D.toast('صيغة رمز البوت غير صحيحة.', 1); cfg.tgToken = t; } if (!c) return D.toast('يرجى كتابة معرّف الدردشة.', 1); if (!cfg.tgToken) return D.toast('يرجى كتابة رمز البوت.', 1); cfg.tgChat = c; A.cfgSet(cfg); document.getElementById('dk-tgt').value = ''; D.toast('تم حفظ إعدادات تيليجرام.'); };
  D.clearTg = () => { const cfg = Object.assign({}, A.cfgGet()); delete cfg.tgToken; A.cfgSet(cfg); D.toast('تم مسح رمز البوت.'); A.rerender && A.rerender(); };
  D.testTg = () => { const cfg = A.cfgGet(); if (!cfg.tgToken || !cfg.tgChat) return D.toast('احفظ رمز البوت ومعرّف الدردشة أولًا.', 1); D.notify('✅ رسالة تجريبية من ' + (A.title || 'DEEB ERP')); D.toast('تم إرسال رسالة تجريبية. تحقق من وصولها في تيليجرام.'); };
  D.mgrSetPin = id => { const u = userById(id); const cur = A.currentUserId && userById(A.currentUserId()); if (cur && !A.isManager(cur)) return D.toast('للمديرين فقط.', 1); setPinDialog(u, () => { D.toast('تم تعيين الرقم السري للمستخدم ' + u.name + '.'); A.rerender && A.rerender(); }, { note: 'يحدد المدير الرقم السري للمستخدم ويسلمه له.' }); };
  D.mgrClearPin = id => { const u = userById(id); if (!confirm('مسح الرقم السري للمستخدم ' + u.name + '؟ سيُطلب منه تعيين رقم جديد عند أول دخول.')) return; A.setUserPin(id, null); A.rerender && A.rerender(); D.toast('تم مسح الرقم السري.'); };

  /* ===== يوم العمل: يُقفل الساعة 2 صباحًا افتراضيًّا (قابل للضبط) ===== */
  D.dayCut = function () { try { const v = A && A.cfgGet ? A.cfgGet().dayCut : null; return v == null || v === '' || isNaN(+v) ? 2 : +v; } catch (e) { return 2; } };
  D.bizDay = function (ts) { const d = new Date((ts == null ? Date.now() : +new Date(ts)) - D.dayCut() * 3600000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  D.saveDayCut = () => { const v = +document.getElementById('dk-daycut').value; if (!(v >= 0 && v <= 6)) return D.toast('اختر ساعة من 0 إلى 6 صباحًا.', 1); A.cfgSet(Object.assign({}, A.cfgGet(), { dayCut: v })); D.toast('يوم العمل يُقفل الآن الساعة ' + v + ' صباحًا.'); };

  /* ===== سجل الأخطاء ===== */
  const EK = () => 'DEEB_ERRLOG_' + (A ? A.app : 'X'); let lastErrNotify = 0;
  function logError(msg, stack) {
    try {
      msg = String(msg || '').slice(0, 400); if (!msg || /ResizeObserver|Script error\.?$/.test(msg)) return;
      const l = JSON.parse(localStorage.getItem(EK()) || '[]'); const who = A && A.currentUserId ? A.currentUserId() : null;
      l.push({ ts: Date.now(), msg, stack: String(stack || '').slice(0, 1200), page: location.pathname.split('/').pop(), user: who, ver: D.ver }); localStorage.setItem(EK(), JSON.stringify(l.slice(-200)));
      if (A && Date.now() - lastErrNotify > 600000) { lastErrNotify = Date.now(); D.notify('⚠️ خطأ في البرنامج (' + (A.title || A.app) + ')\n' + msg); }
    } catch (e) { }
  }
  window.addEventListener('error', e => logError(e.message || (e.error && e.error.message), e.error && e.error.stack));
  window.addEventListener('unhandledrejection', e => logError('Promise: ' + ((e.reason && e.reason.message) || e.reason), e.reason && e.reason.stack));
  const _ce = console.error.bind(console); console.error = function () { try { const a = arguments[0]; logError(a && a.message ? a.message : String(a), a && a.stack); } catch (e) { } _ce.apply(console, arguments); };
  D.errors = () => { try { return JSON.parse(localStorage.getItem(EK()) || '[]'); } catch (e) { return []; } };
  D.errorsDownload = () => { const l = D.errors(); download(A.app + '_errors_' + D.bizDay() + '.json', JSON.stringify({ app: A.app, title: A.title, exported: new Date().toISOString(), errors: l }, null, 1)); };
  D.errorsClear = () => { if (!confirm('مسح سجل الأخطاء؟')) return; localStorage.removeItem(EK()); D.toast('تم مسح سجل الأخطاء.'); A.rerender && A.rerender(); };

  /* ===== رسائل ===== */
  D.toast = function (m, bad) { if (A && A.toast) return A.toast(m, bad); let t = document.getElementById('dk-toast'); if (!t) { t = $e('div'); t.id = 'dk-toast'; t.style.cssText = 'position:fixed;bottom:40px;left:50%;transform:translateX(-50%);padding:10px 18px;border-radius:10px;color:#fff;z-index:9999;font:14px Tahoma'; document.body.appendChild(t); } t.style.background = bad ? '#c0392b' : '#1e9e5a'; t.textContent = m; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 2800); };

  /* ===== التهيئة ===== */
  D.init = function (adapter) {
    A = adapter;
    if (!document.getElementById('dk-css')) { const s = $e('style'); s.id = 'dk-css'; s.textContent = CSS; document.head.appendChild(s); }
    idleLoop(); setInterval(refreshBar, 700); refreshBar();
    setTimeout(() => D.backupDaily(), 4000); setInterval(() => D.backupDaily(), 3600000);
  };
})();

/* ===== DEEB FIT – ثبات الشريط العلوي عند تكبير الشاشة (Ctrl +) – إصدار 2026-12-12 =====
   عند التكبير 125% أو 150% كان الشريط العلوي بارتفاع ثابت فتتزاحم الأزرار وتنكسر نصوصها.
   الحل: الشريط يلتف تلقائيًا إلى سطرين، وكل زر يبقى نصه وأيقونته في سطر واحد،
   ومساحة العمل أسفله تُحسب من ارتفاع الشريط الفعلي.
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis – aldeebdata.com */
(function () {
  if (window.__DEEB_FIT__) return; window.__DEEB_FIT__ = 1;
  var css = [
    '.top{height:auto!important;min-height:58px;flex-wrap:wrap;row-gap:6px}',
    '.top button,.top .chip,.top .pill,.top a,header button,header .pill,header .chip{white-space:nowrap}',
    '.top button,header button{display:inline-flex;align-items:center;justify-content:center;gap:4px;line-height:1.2}',
    '.top .bn{min-width:0}',
    'header h1{flex:1 1 260px!important;min-width:0}',
    'header{flex-wrap:wrap;row-gap:6px}',
    '@media(min-width:981px){body.deeb-fit-top #main{height:calc(100vh - var(--deebTopH,58px) - 34px)!important}}'
  ].join('\n');
  function addStyle() {
    if (document.getElementById('deeb-fit-css')) return;
    var s = document.createElement('style'); s.id = 'deeb-fit-css'; s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  function watchTop() {
    var t = document.querySelector('.top'), m = document.getElementById('main');
    if (!t || !m) return;
    document.body.classList.add('deeb-fit-top');
    var set = function () { document.documentElement.style.setProperty('--deebTopH', t.offsetHeight + 'px'); };
    set();
    if (window.ResizeObserver) new ResizeObserver(set).observe(t); else window.addEventListener('resize', set);
  }
  addStyle();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchTop); else watchTop();
})();
