/* Shorts engine — shared runtime for every episode.
 *
 * An episode is one HTML page that calls Shorts.run({...}). Everything on screen
 * (3D scene, captions, labels, chapter chips) is a pure function of the time t,
 * so the renderer can step frame by frame and get identical output every time.
 *
 * Loaded as a classic <script> (not a module) so episodes still open by
 * double-clicking the HTML file. THREE is passed in by the episode.
 *
 * Preview keys: Space play/pause · ←/→ ±1 s (Shift: ±1 frame) · PageUp/PageDown or [ ] scene
 *               · R restart · L language · G safe-zone guides
 * URL options:  ?lang=ta  ·  ?t=12.5 (open paused at 12.5 s)
 *               ?record   (no controls, waits 1 s, plays once start→end: for screen recording)
 *               ?render   (used by tools/render.mjs: frame-by-frame, no clock)
 */
(function () {
  'use strict';

  const W = 1080, H = 1920, FPS = 30;
  const qs = new URLSearchParams(location.search);
  const RENDER = qs.has('render');
  const RECORD = !RENDER && qs.has('record');
  const BRAND = Object.assign({ handle: '@YourChannel', defaultLang: 'en', accent: '#ffb020', outro: { en: 'Follow for more' } }, window.SHORTS_BRAND || {});
  let lang = qs.get('lang') || BRAND.defaultLang;

  // ---------- math & timing helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = {
    linear: (p) => p,
    in: (p) => p * p * p,
    out: (p) => 1 - Math.pow(1 - p, 3),
    inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    sine: (p) => -(Math.cos(Math.PI * p) - 1) / 2,
    outBack: (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
  };
  /** eased 0→1 progress of t through [a, b] */
  const prog = (t, a, b, e = ease.inOut) => e(clamp((t - a) / (b - a)));
  /** 0→1→0 visibility window: fades in after a, out before b */
  const win = (t, a, b, f = 0.3) => Math.min(prog(t, a, a + f, ease.out), 1 - prog(t, b - f, b, ease.in));
  const mix = (a, b, p) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], p)) : lerp(a, b, p));
  /** keyframes: keys(t, [[t0, v0], [t1, v1], ...]) — v may be a number or an array */
  function keys(t, kf, e = ease.inOut) {
    if (t <= kf[0][0]) return kf[0][1];
    for (let i = 0; i < kf.length - 1; i++) {
      const [t0, v0] = kf[i], [t1, v1] = kf[i + 1];
      if (t < t1) return mix(v0, v1, e((t - t0) / (t1 - t0)));
    }
    return kf[kf.length - 1][1];
  }
  /** seeded PRNG so particles look random but render identically every time */
  function rand(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** "*word*" → highlighted; "<br>" is kept as a line break */
  const md = (s) => esc(s).replace(/&lt;br&gt;/g, '<br>').replace(/\*(.+?)\*/g, '<em>$1</em>');
  function T(x, t) {
    if (x == null) return '';
    if (typeof x === 'function') return x(t, lang);
    if (typeof x === 'object') return x[lang] != null ? x[lang] : x.en;
    return x;
  }

  function el(tag, cls, parent, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------- run ----------
  function run(ep) {
    const THREE = ep.THREE;
    if (!THREE) throw new Error('Shorts.run: pass THREE in the episode config');
    const duration = ep.duration;
    const outroLen = ep.outroLength != null ? ep.outroLength : 2.6;
    const outroAt = duration - outroLen;
    const hookUntil = ep.hookUntil != null ? ep.hookUntil : 3;

    document.documentElement.style.setProperty('--accent', BRAND.accent);

    // DOM
    const viewport = el('div', RENDER || RECORD ? '' : 'preview', document.body);
    viewport.id = 'viewport';
    const stage = el('div', '', viewport);
    stage.id = 'stage';
    stage.setAttribute('lang', lang);
    const canvas = el('canvas', 'gl', stage);
    canvas.width = W; canvas.height = H;
    el('div', 'vignette', stage);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'leaders');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    stage.appendChild(svg);
    const labelLayer = el('div', 'labels', stage);
    const dim = el('div', '', stage);
    Object.assign(dim.style, { position: 'absolute', inset: '0', background: '#05070b', opacity: 0, pointerEvents: 'none' });
    const brandEl = el('div', 'brand', stage, esc(BRAND.handle));
    const hookEl = el('div', 'hook', stage);
    const chaptersEl = el('div', 'chapters', stage);
    const captionEl = el('div', 'caption', stage);
    const outroEl = el('div', 'outro', stage);
    const guides = el('div', 'guides', stage);
    el('div', '', guides, 'YouTube title / channel').setAttribute('style', 'left:0;right:0;bottom:0;height:420px');
    el('div', '', guides, 'buttons').setAttribute('style', 'right:0;width:150px;top:880px;bottom:420px');
    el('div', '', guides, 'top bar').setAttribute('style', 'left:0;right:0;top:0;height:120px');

    // three.js
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = ep.exposure || 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(ep.fov || 40, W / H, 0.05, 500);
    if (ep.RoomEnvironment) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new ep.RoomEnvironment(), 0.04).texture;
    }
    const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x1a140f, 0.7);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(6, 12, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -8;
    key.shadow.camera.right = key.shadow.camera.top = 8;
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 60;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0x8fc8ff, 1.2);
    rim.position.set(-8, 5, -10);
    scene.add(rim);

    const _look = new THREE.Vector3();
    const mat = {
      steel: () => new THREE.MeshStandardMaterial({ color: 0xc3cad4, metalness: 0.92, roughness: 0.26 }),
      darkSteel: () => new THREE.MeshStandardMaterial({ color: 0x5a616b, metalness: 0.85, roughness: 0.42 }),
      paint: (color, roughness = 0.45) => new THREE.MeshStandardMaterial({ color, metalness: 0.15, roughness }),
      concrete: () => new THREE.MeshStandardMaterial({ color: 0x55585e, metalness: 0, roughness: 0.92 }),
      glow: (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    };

    const ctx = {
      THREE, scene, camera, renderer, key, rim, hemi, W, H, FPS, duration, stage,
      t: 0, get lang() { return lang; }, mat,
      /** place the camera: position, look-at target, optional vertical fov */
      cam(pos, look, fov) {
        camera.position.set(pos[0], pos[1], pos[2]);
        if (fov && Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
        camera.lookAt(_look.set(look[0], look[1], look[2]));
        camera.updateMatrixWorld();
      },
      /** world position → stage pixel coordinates {x, y, visible} */
      project(v) {
        const p = v.clone().project(camera);
        return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, visible: p.z < 1 && p.z > -1 };
      },
    };

    ep.setup && ep.setup(ctx);

    // ---- hook, chapters, outro ----
    const chapters = ep.chapters || [];
    const chipEls = chapters.map(() => el('div', 'chip', chaptersEl));
    function refreshText() {
      stage.setAttribute('lang', lang);
      hookEl.innerHTML = md(T(ep.hook));
      chapters.forEach((c, i) => { chipEls[i].textContent = T(c); });
      outroEl.innerHTML = `${md(T(ep.outro || BRAND.outro))}${ep.outroSub ? `<div class="sub">${md(T(ep.outroSub))}</div>` : ''}<br><span class="handle">${esc(BRAND.handle)}</span>`;
      captionCache = null;
      labelState.forEach((s) => { s.html = null; });
      layoutHeader();
    }
    const HOOK_TOP = 236, HOOK_BIG = 112, HOOK_SMALL = 0.5;
    function layoutHeader() {
      hookEl.style.top = HOOK_TOP + 'px';
      hookEl.style.fontSize = HOOK_BIG + 'px';
      const h = hookEl.offsetHeight || 2 * HOOK_BIG;
      chaptersEl.style.top = HOOK_TOP + h * HOOK_SMALL + 26 + 'px';
    }

    // ---- captions ----
    const captions = (ep.captions || []).slice().sort((a, b) => a.at - b.at);
    let captionCache = null;
    function drawCaption(t) {
      let c = null;
      for (const cap of captions) if (t >= cap.at && t < cap.to) c = cap;
      if (!c || t >= outroAt) { captionEl.style.opacity = 0; return; }
      const html = md(T(c, t));
      if (captionCache !== html) { captionEl.innerHTML = `<span>${html}</span>`; captionCache = html; }
      const vis = win(t, c.at, c.to, 0.16);
      const pop = 0.9 + 0.1 * ease.outBack(clamp((t - c.at) / 0.28));
      captionEl.style.opacity = vis;
      captionEl.style.transform = `scale(${pop})`;
    }

    // ---- labels anchored to 3D points ----
    const labels = ep.labels || [];
    const labelState = labels.map((L) => {
      const node = el('div', 'label' + (L.big ? ' big' : '') + (L.bare ? ' bare' : '') + (L.cls ? ' ' + L.cls : ''), labelLayer);
      if (L.tone) node.style.setProperty('--tone', { warn: 'var(--warn)', ok: 'var(--ok)', cool: 'var(--cool)', accent: 'var(--accent)' }[L.tone] || L.tone);
      if (L.bare && L.tone) node.style.color = node.style.getPropertyValue('--tone');
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      const toneColor = { warn: '#ff4d4d', ok: '#3ddc84', cool: '#38c8ff' }[L.tone] || (L.tone && L.tone[0] === '#' ? L.tone : BRAND.accent);
      line.setAttribute('stroke', toneColor); line.setAttribute('stroke-width', '4'); line.setAttribute('stroke-linecap', 'round');
      dot.setAttribute('fill', toneColor); dot.setAttribute('r', '9');
      svg.append(line, dot);
      return { node, line, dot, html: null };
    });
    const _v = new THREE.Vector3();
    function anchorOf(L) {
      const a = typeof L.anchor === 'function' ? L.anchor(ctx) : L.anchor;
      if (!a) return null;
      if (a.isObject3D) return a.getWorldPosition(_v);
      if (a.isVector3) return _v.copy(a);
      return _v.set(a[0], a[1], a[2]);
    }
    function drawLabels(t) {
      labels.forEach((L, i) => {
        const s = labelState[i];
        const vis = t >= outroAt ? 0 : win(t, L.at, L.to, 0.25);
        let px, py, ax = null, ay = null;
        if (vis > 0 && L.screen) { [px, py] = L.screen; }
        else if (vis > 0) {
          const a = anchorOf(L);
          const p = a && ctx.project(a);
          if (p && p.visible) { ax = p.x; ay = p.y; const off = L.offset || [80, -80]; px = ax + off[0]; py = ay + off[1]; }
        }
        if (!(vis > 0) || px == null) {
          s.node.style.display = 'none'; s.line.setAttribute('opacity', 0); s.dot.setAttribute('opacity', 0); return;
        }
        const text = T(L.text, t), sub = T(L.sub, t);
        const html = L.raw ? text : md(text) + (sub ? `<small>${md(sub)}</small>` : '');
        if (s.html !== html) { s.node.innerHTML = html; s.html = html; }
        s.node.style.display = 'block';
        const w = s.node.offsetWidth, h = s.node.offsetHeight;
        const leftward = L.screen ? false : (L.offset || [80])[0] < 0;
        const centered = L.center || (L.screen && L.center !== false);
        // keep labels on screen and clear of the YouTube UI at the bottom
        const x = clamp(centered ? px - w / 2 : leftward ? px - w : px, 36, W - 36 - w);
        py = clamp(py, 450 + h / 2, H - 440 - h / 2); // below the title block, above the YouTube UI
        const sc = 0.85 + 0.15 * ease.outBack(clamp(vis));
        s.node.style.transformOrigin = centered ? '50% 50%' : leftward ? '100% 50%' : '0 50%';
        s.node.style.transform = `translate(${x}px, ${py - h / 2}px) scale(${sc})`;
        s.node.style.left = '0px'; s.node.style.top = '0px';
        s.node.style.opacity = vis;
        if (ax != null && !L.noLine) {
          s.line.setAttribute('x1', ax); s.line.setAttribute('y1', ay);
          s.line.setAttribute('x2', px); s.line.setAttribute('y2', py);
          s.line.setAttribute('opacity', vis); s.dot.setAttribute('cx', ax); s.dot.setAttribute('cy', ay); s.dot.setAttribute('opacity', vis);
        } else { s.line.setAttribute('opacity', 0); s.dot.setAttribute('opacity', 0); }
      });
    }

    function drawHeader(t) {
      const small = prog(t, hookUntil - 0.35, hookUntil + 0.15);
      const outro = prog(t, outroAt, outroAt + 0.5);
      const intro = ease.outBack(clamp(t / 0.35));
      const scale = lerp(1, HOOK_SMALL, small) * (0.85 + 0.15 * intro);
      hookEl.style.transform = `scale(${scale})`;
      hookEl.style.opacity = clamp(t / 0.2) * (1 - outro);
      let active = -1;
      chapters.forEach((c, i) => { if (t >= c.at) active = i; });
      chipEls.forEach((e, i) => {
        e.className = 'chip' + (i === active ? ' on' : i < active ? ' done' : '');
        if (ep.chapterMode === 'current') e.style.display = i === Math.max(active, 0) ? '' : 'none';
      });
      const firstAt = chapters.length ? chapters[0].at : Infinity;
      chaptersEl.style.opacity = prog(t, firstAt - 0.4, firstAt) * (1 - outro);
      captionEl.style.visibility = 'visible';
      outroEl.style.opacity = outro;
      outroEl.style.transform = `translateY(${(1 - outro) * 40}px)`;
      dim.style.opacity = (ep.outroDim != null ? ep.outroDim : 0.62) * outro;
      brandEl.style.opacity = 1 - outro;
    }

    // ---- frame ----
    function seek(t) {
      t = clamp(t, 0, duration);
      ctx.t = t;
      ep.update && ep.update(t, ctx);
      scene.updateMatrixWorld();
      renderer.render(scene, camera);
      drawHeader(t);
      drawCaption(t);
      drawLabels(t);
      return t;
    }

    // ---- fonts: load every glyph we will show before frame 0 ----
    async function loadFonts() {
      if (!document.fonts) return;
      const texts = [];
      const both = (x) => { if (x && typeof x === 'object' && !Array.isArray(x)) texts.push(...Object.values(x).filter((v) => typeof v === 'string')); else if (typeof x === 'string') texts.push(x); };
      both(ep.hook); both(BRAND.outro); texts.push(BRAND.handle);
      chapters.forEach(both); captions.forEach((c) => both({ en: c.en, ta: c.ta }));
      labels.forEach((L) => { both(L.text); both(L.sub); });
      const all = texts.join(' ').replace(/[*]/g, '') + ' 0123456789.,:%×→✓✗⚠';
      const faces = ['600 40px Inter', '800 40px Inter', '900 40px Inter', '600 40px "Noto Sans Tamil"', '800 40px "Noto Sans Tamil"', '900 40px "Noto Sans Tamil"', '500 40px "JetBrains Mono"', '700 40px "JetBrains Mono"'];
      try { await Promise.all(faces.map((f) => document.fonts.load(f, all))); } catch (e) { /* offline preview: fall back to system fonts */ }
      await document.fonts.ready;
    }

    let current = 0;
    const ready = (async () => {
      await loadFonts();
      refreshText();
      const startT = qs.has('t') ? parseFloat(qs.get('t')) : 0;
      current = seek(startT);
      return { duration, fps: FPS };
    })();

    window.__shorts = { ready, duration, fps: FPS, seek, get lang() { return lang; } };

    // ---- record mode: full-window, no UI, plays exactly once from 0 ----
    if (RECORD) {
      document.body.style.cursor = 'none';
      const fit = () => { stage.style.transform = `scale(${Math.min(viewport.clientWidth / W, viewport.clientHeight / H)})`; };
      addEventListener('resize', fit); fit();
      ready.then(() => {
        seek(0);
        let t0 = null;
        const start = () => {
          t0 = null;
          const loop = (now) => {
            if (t0 == null) t0 = now;
            const t = (now - t0) / 1000;
            seek(Math.min(t, duration));
            if (t < duration) requestAnimationFrame(loop);
          };
          requestAnimationFrame(loop);
        };
        setTimeout(start, 1000); // 1 s on frame 0 so the recorder can settle
        addEventListener('keydown', (e) => { if (e.key === 'r' || e.key === 'R') { seek(0); setTimeout(start, 1000); } });
      });
    }

    // ---- preview mode: fit to window, play, scrub ----
    if (!RENDER && !RECORD) {
      const fit = () => {
        const s = Math.min(viewport.clientWidth / W, viewport.clientHeight / H);
        stage.style.transform = `scale(${s})`;
      };
      addEventListener('resize', fit); fit();
      const bar = el('div', '', document.body);
      bar.id = 'controls';
      const scenes = ep.scenes || chapters.map((c) => ({ at: c.at, name: c }));
      const restartBtn = el('button', '', bar, '⟲ Restart');
      const prevBtn = el('button', '', bar, '⏮');
      const playBtn = el('button', '', bar, '❚❚ Pause');
      const nextBtn = el('button', '', bar, '⏭');
      const sceneSel = el('select', '', bar);
      const sceneList = scenes.length && scenes[0].at <= 0 ? scenes : [{ at: 0, name: 'Start' }, ...scenes];
      sceneList.forEach((sc, i) => { const op = el('option', '', sceneSel, esc(`${sceneList === scenes ? i + 1 + '. ' : i ? i + '. ' : ''}${T(sc.name)}`)); op.value = sc.at; });
      const recBtn = el('button', '', null, '⏺ Record mode');
      const range = el('input', '', bar);
      Object.assign(range, { type: 'range', min: 0, max: duration, step: 1 / FPS, value: 0 });
      const time = el('span', 'time', bar);
      const langBtn = el('button', '', bar, 'Lang: ' + lang.toUpperCase());
      const guideBtn = el('button', '', bar, 'Guides');
      bar.appendChild(recBtn);
      el('span', 'hint', bar, 'Space · ←/→ · [ ] · R · L · G');
      let playing = !qs.has('t'), last = performance.now();
      const setPlaying = (p) => { playing = p; playBtn.textContent = p ? '❚❚ Pause' : '▶ Play'; last = performance.now(); };
      const go = (t) => {
        current = seek(((t % duration) + duration) % duration); range.value = current; time.textContent = `${current.toFixed(2)} / ${duration.toFixed(1)}s`;
        let si = 0; sceneList.forEach((sc, i) => { if (current + 0.01 >= sc.at) si = i; });
        if (sceneSel.selectedIndex !== si) sceneSel.selectedIndex = si;
      };
      const toggleLang = () => { lang = lang === 'en' ? 'ta' : 'en'; langBtn.textContent = 'Lang: ' + lang.toUpperCase(); refreshText(); go(current); };
      const toggleGuides = () => guides.classList.toggle('on');
      const sceneTimes = sceneList.map((sc) => sc.at);
      const jump = (dir) => {
        let i = sceneTimes.length - 1;
        while (i > 0 && sceneTimes[i] > current + 0.05) i--;
        const target = dir < 0 ? (current - sceneTimes[i] > 0.6 ? sceneTimes[i] : sceneTimes[Math.max(0, i - 1)]) : sceneTimes[Math.min(sceneTimes.length - 1, i + 1)];
        go(target);
      };
      restartBtn.onclick = () => { go(0); setPlaying(true); };
      prevBtn.onclick = () => jump(-1);
      nextBtn.onclick = () => jump(1);
      sceneSel.onchange = () => { go(parseFloat(sceneSel.value)); setPlaying(true); };
      recBtn.onclick = () => { const u = new URL(location.href); u.searchParams.delete('t'); u.searchParams.set('record', ''); u.searchParams.set('lang', lang); location.href = u.toString(); };
      playBtn.onclick = () => setPlaying(!playing);
      range.oninput = () => { setPlaying(false); go(parseFloat(range.value)); };
      langBtn.onclick = toggleLang;
      guideBtn.onclick = toggleGuides;
      addEventListener('keydown', (e) => {
        if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
        else if (e.code === 'ArrowRight') { setPlaying(false); go(current + (e.shiftKey ? 1 / FPS : 1)); }
        else if (e.code === 'ArrowLeft') { setPlaying(false); go(current - (e.shiftKey ? 1 / FPS : 1)); }
        else if (e.code === 'PageDown' || e.key === ']') jump(1);
        else if (e.code === 'PageUp' || e.key === '[') jump(-1);
        else if (e.key === 'r' || e.key === 'R') { go(0); setPlaying(true); }
        else if (e.key === 'l' || e.key === 'L') toggleLang();
        else if (e.key === 'g' || e.key === 'G') toggleGuides();
      });
      ready.then(() => {
        go(current);
        const loop = (now) => {
          if (playing) { const dt = Math.min(0.1, (now - last) / 1000); go(current + dt); }
          last = now;
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      });
    }
    return ctx;
  }

  window.Shorts = { run, ease, clamp, lerp, prog, win, keys, rand, W, H, FPS };
})();
