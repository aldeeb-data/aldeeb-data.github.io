/* DEEB TAX – لوحة التحكم ثلاثية الأبعاد (Three.js محليًّا دون إنترنت)
   Developed and provided by : Mohammad Aldeeb – ALDEEB Data Analysis */
(function () {
  'use strict';
  const ACTIVE = [];
  function webgl() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  const OK = () => !!window.THREE && webgl();
  function disposeAll() { while (ACTIVE.length) { const a = ACTIVE.pop(); try { cancelAnimationFrame(a.raf); a.ro && a.ro.disconnect(); a.renderer.dispose(); a.renderer.forceContextLoss(); a.renderer.domElement.remove(); } catch (e) { } } }
  function base(el, fov) {
    const T = THREE; const w = el.clientWidth || 400, h = el.clientHeight || 300;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h);
    renderer.toneMapping = T.NoToneMapping;
    el.appendChild(renderer.domElement);
    const scene = new T.Scene(); const camera = new T.PerspectiveCamera(fov || 40, w / h, 0.1, 100);
    scene.add(new T.HemisphereLight(0xfff3d6, 0x10131c, 0.55));
    const d1 = new T.DirectionalLight(0xffffff, 1.1); d1.position.set(4, 6, 8); scene.add(d1);
    const d2 = new T.DirectionalLight(0xe9c977, 0.8); d2.position.set(-6, 2, 4); scene.add(d2);
    const p = new T.PointLight(0xe9c977, 1.2, 30); p.position.set(0, 3, 5); scene.add(p);
    const a = { renderer, scene, camera, el, raf: 0 };
    a.ro = new ResizeObserver(() => { const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return; renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix(); if (a.fit) a.fit(); });
    a.ro.observe(el); ACTIVE.push(a); return a;
  }
  const ease = t => 1 - Math.pow(1 - t, 3);
  function textSprite(txt, opt) {
    opt = opt || {}; const T = THREE; const c = document.createElement('canvas'); const fs = opt.size || 44; const g = c.getContext('2d');
    g.font = (opt.weight || 700) + ' ' + fs + 'px Cairo, CairoL, Tahoma'; const w = Math.ceil(g.measureText(txt).width) + 24; c.width = w; c.height = fs + 22;
    g.font = (opt.weight || 700) + ' ' + fs + 'px Cairo, CairoL, Tahoma'; g.fillStyle = opt.color || '#e9e3d0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(txt, w / 2, c.height / 2);
    const tex = new T.CanvasTexture(c); tex.anisotropy = 4;
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); const k = (opt.scale || 0.006); s.scale.set(c.width * k, c.height * k, 1); return s;
  }

  /* ---------------- عداد الرصيد ---------------- */
  function gauge(el, c, bal) {
    const T = THREE; const a = base(el, 36); const { scene, camera, renderer } = a;
    camera.position.set(0, 0.5, 8.2); camera.lookAt(0, 0.8, 0);
    const max = +c.gaugeMax || 500000, crit = +c.critBal || 0, min = +c.minBal || 0;
    const ang = v => Math.PI * (1 - Math.max(0, Math.min(1, v / max)));
    const g = new T.Group(); scene.add(g); g.rotation.x = -0.18;
    /* القاعدة */
    const disc = new T.Mesh(new T.CylinderGeometry(2.95, 3.05, 0.35, 96, 1, false, 0, Math.PI), new T.MeshStandardMaterial({ color: 0x0b0e16, metalness: 0.3, roughness: 0.6 }));
    disc.rotation.x = Math.PI / 2; disc.rotation.y = Math.PI / 2; disc.position.z = -0.35; g.add(disc);
    const rim = new T.Mesh(new T.TorusGeometry(3.0, 0.07, 16, 120, Math.PI), new T.MeshStandardMaterial({ color: 0xc9a24e, metalness: 1, roughness: 0.25 })); rim.position.z = -0.15; g.add(rim);
    /* المناطق */
    const seg = (v1, v2, col, em) => { const a1 = ang(v1), a2 = ang(v2); if (a1 - a2 <= 0.001) return; const m = new T.Mesh(new T.TorusGeometry(2.3, 0.34, 32, 96, a1 - a2), new T.MeshStandardMaterial({ color: col, metalness: 0.35, roughness: 0.3, emissive: em, emissiveIntensity: 0.35 })); m.rotation.z = a2; g.add(m); };
    seg(0, crit, 0xc0392b, 0x5a0d06); seg(crit, min, 0xe08a1e, 0x5a3204); seg(min, max, 0x1e9e5a, 0x063a1f);
    /* التدريج */
    for (let i = 0; i <= 20; i++) { const t = Math.PI * (1 - i / 20); const big = i % 5 === 0; const b = new T.Mesh(new T.BoxGeometry(big ? 0.34 : 0.18, big ? 0.06 : 0.035, 0.08), new T.MeshStandardMaterial({ color: 0xe9c977, metalness: 0.9, roughness: 0.3 })); b.position.set(Math.cos(t) * 2.88, Math.sin(t) * 2.88, 0.05); b.rotation.z = t; g.add(b); }
    const l0 = textSprite('0', { size: 34, color: '#bfb7a1' }); l0.position.set(-2.55, -0.35, 0.1); g.add(l0);
    const l1 = textSprite(max.toLocaleString('en-US'), { size: 34, color: '#bfb7a1' }); l1.position.set(2.3, -0.35, 0.1); g.add(l1);
    /* الإبرة */
    const needle = new T.Group(); g.add(needle); needle.position.z = 0.42;
    const gold = new T.MeshStandardMaterial({ color: 0xe9c977, metalness: 1, roughness: 0.18 });
    const shaft = new T.Mesh(new T.ConeGeometry(0.11, 2.35, 24), gold); shaft.position.y = 1.15; needle.add(shaft);
    const tail = new T.Mesh(new T.ConeGeometry(0.11, 0.6, 24), gold); tail.position.y = -0.28; tail.rotation.z = Math.PI; needle.add(tail);
    const hub = new T.Mesh(new T.SphereGeometry(0.3, 32, 32), new T.MeshStandardMaterial({ color: 0x1d2333, metalness: 0.9, roughness: 0.2 })); hub.position.z = 0.42; g.add(hub);
    const hub2 = new T.Mesh(new T.TorusGeometry(0.3, 0.06, 16, 48), gold); hub2.position.z = 0.5; g.add(hub2);
    const target = (bal < 0 ? Math.PI : ang(bal)) - Math.PI / 2; let t0 = performance.now(); let mx = 0, my = 0;
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; });
    el.addEventListener('pointerleave', () => { mx = 0; my = 0; });
    (function loop(now) {
      const k = Math.min(1, (now - t0) / 1800); const start = Math.PI / 2; needle.rotation.z = start + (target - start) * ease(k) + (k >= 1 ? Math.sin(now / 900) * 0.008 : 0);
      g.rotation.y += ((mx * 0.5) - g.rotation.y) * 0.06; g.rotation.x += ((-0.18 + my * 0.3) - g.rotation.x) * 0.06;
      renderer.render(scene, camera); a.raf = requestAnimationFrame(loop);
    })(t0);
    return true;
  }

  /* ---------------- الرسم البياني ---------------- */
  function bars(el, periods, opt) {
    const T = THREE; const P = periods.slice(-12); if (!P.length) return false;
    const a = base(el, 38); const { scene, camera, renderer } = a;
    const n = P.length, gap = 1.35, W = (n - 1) * gap; const H = 4.4;
    const mx = Math.max(1, ...P.map(p => Math.max(p.out, p.inp))); const bmx = Math.max(1, ...P.map(p => Math.abs(p.bal)));
    const g = new T.Group(); scene.add(g);
    a.fit = () => { const z0 = W * 0.46 + 4.2, t = Math.tan(T.MathUtils.degToRad(19)), hw = W / 2 + 1.2; const z = Math.max(z0, hw / (t * camera.aspect) + 1.0); const k = z / z0; camera.position.set(0, 3.6 * Math.min(k, 1.6), z); camera.lookAt(0, 1.6, 0); };
    a.fit();
    /* الأرضية والشبكة */
    const floor = new T.Mesh(new T.BoxGeometry(W + 2.4, 0.12, 3.2), new T.MeshStandardMaterial({ color: 0x151a27, metalness: 0.5, roughness: 0.5 })); floor.position.y = -0.06; g.add(floor);
    const edge = new T.Mesh(new T.BoxGeometry(W + 2.5, 0.04, 3.3), new T.MeshStandardMaterial({ color: 0xc9a24e, metalness: 1, roughness: 0.3 })); edge.position.y = -0.13; g.add(edge);
    const grid = new T.GridHelper(W + 2.4, n * 2, 0x3a4152, 0x262c3b); grid.position.y = 0.005; grid.scale.z = 3.2 / (W + 2.4); g.add(grid);
    const back = new T.Group(); g.add(back);
    for (let i = 1; i <= 4; i++) { const y = H * i / 4; const ln = new T.Mesh(new T.BoxGeometry(W + 2.4, 0.012, 0.012), new T.MeshBasicMaterial({ color: 0x3a4152 })); ln.position.set(0, y, -1.55); back.add(ln); const lb = textSprite(Math.round(mx * i / 4).toLocaleString('en-US'), { size: 30, color: '#a9a495', scale: 0.011 }); lb.position.set(-W / 2 - 1.75, y, -1.55); back.add(lb); }
    const mOut = new T.MeshStandardMaterial({ color: 0xd2483a, metalness: 0.25, roughness: 0.35, emissive: 0x3a0904, emissiveIntensity: 0.4 });
    const mIn = new T.MeshStandardMaterial({ color: 0x23b26a, metalness: 0.25, roughness: 0.35, emissive: 0x052a15, emissiveIntensity: 0.4 });
    const items = []; const pts = [];
    P.forEach((p, i) => {
      const x = -W / 2 + i * gap;
      const h1 = Math.max(0.02, H * p.out / mx), h2 = Math.max(0.02, H * p.inp / mx);
      const b1 = new T.Mesh(new T.BoxGeometry(0.42, 1, 0.9), mOut.clone()); b1.position.set(x - 0.25, 0, 0.2); b1.userData = { h: h1, label: p.label, kind: 'ضريبة المخرجات', v: p.out }; g.add(b1); items.push(b1);
      const b2 = new T.Mesh(new T.BoxGeometry(0.42, 1, 0.9), mIn.clone()); b2.position.set(x + 0.25, 0, 0.2); b2.userData = { h: h2, label: p.label, kind: 'ضريبة المدخلات', v: p.inp }; g.add(b2); items.push(b2);
      const lab = textSprite(opt.short(p), { size: 30, color: '#e6e0d1', scale: 0.009 }); lab.position.set(x, -0.45, 1.25); g.add(lab);
      pts.push(new T.Vector3(x, 0.25 + H * Math.max(0, p.bal) / bmx, -0.6));
    });
    /* خط الرصيد */
    if (pts.length > 1) {
      const curve = new T.CatmullRomCurve3(pts); const tube = new T.Mesh(new T.TubeGeometry(curve, 160, 0.05, 12, false), new T.MeshStandardMaterial({ color: 0xe9c977, metalness: 1, roughness: 0.2, emissive: 0x5a4210, emissiveIntensity: 0.5 })); g.add(tube); tube.userData.grow = true; tube.geometry.setDrawRange(0, 0); a.tube = tube;
    }
    pts.forEach((v, i) => { const s = new T.Mesh(new T.SphereGeometry(0.11, 20, 20), new T.MeshStandardMaterial({ color: 0xffe3a0, metalness: 1, roughness: 0.15 })); s.position.copy(v); s.userData = { label: P[i].label, kind: 'الرصيد التراكمي', v: P[i].bal, dot: true }; g.add(s); items.push(s); });
    /* التفاعل: سحب للدوران + تلميح */
    const tip = document.createElement('div'); tip.className = 'tip3d'; tip.hidden = true; el.appendChild(tip);
    let rotY = -0.18, rotX = 0, drag = null, auto = true; const ray = new T.Raycaster(), mv = new T.Vector2();
    el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ry: rotY, rx: rotX }; auto = false; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointerup', () => { drag = null; });
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      if (drag) { rotY = drag.ry + (e.clientX - drag.x) / r.width * 2.2; rotX = Math.max(-0.35, Math.min(0.5, drag.rx + (e.clientY - drag.y) / r.height * 1.2)); tip.hidden = true; return; }
      mv.x = (e.clientX - r.left) / r.width * 2 - 1; mv.y = -(e.clientY - r.top) / r.height * 2 + 1; ray.setFromCamera(mv, camera);
      const hit = ray.intersectObjects(items)[0];
      items.forEach(o => { if (!o.userData.dot) o.material.emissiveIntensity = 0.4; });
      if (hit) { const u = hit.object.userData; if (!u.dot) hit.object.material.emissiveIntensity = 1.1; tip.hidden = false; tip.innerHTML = '<b>' + u.label + '</b><br>' + u.kind + ': <span class="num">' + (+u.v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</span>'; tip.style.left = (e.clientX - r.left + 14) + 'px'; tip.style.top = (e.clientY - r.top + 10) + 'px'; } else tip.hidden = true;
    });
    el.addEventListener('pointerleave', () => { tip.hidden = true; });
    const t0 = performance.now();
    (function loop(now) {
      const k = Math.min(1, (now - t0) / 1600);
      items.forEach((o, idx) => { if (o.userData.dot) { o.scale.setScalar(ease(Math.max(0, (k - 0.6) / 0.4)) || 0.0001); return; } const kk = ease(Math.max(0, Math.min(1, k * 1.4 - idx * 0.02))); const hh = o.userData.h * kk + 0.0001; o.scale.y = hh; o.position.y = hh / 2; });
      if (a.tube) { const cnt = a.tube.geometry.index.count; a.tube.geometry.setDrawRange(0, Math.floor(cnt * ease(Math.max(0, (k - 0.3) / 0.7)))); }
      if (auto) rotY = -0.18 + Math.sin(now / 4000) * 0.16;
      g.rotation.y += (rotY - g.rotation.y) * 0.08; g.rotation.x += (rotX - g.rotation.x) * 0.08;
      renderer.render(scene, camera); a.raf = requestAnimationFrame(loop);
    })(t0);
    return true;
  }
  /* ميل الكروت مع الماوس */
  function tilt(root) {
    root.querySelectorAll('.tilt').forEach(c => {
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = 'perspective(700px) rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 10) + 'deg) translateZ(6px)'; c.style.setProperty('--gx', (x + 0.5) * 100 + '%'); c.style.setProperty('--gy', (y + 0.5) * 100 + '%'); });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }
  window.Dash3D = { ok: OK, disposeAll, gauge, bars, tilt };
})();
