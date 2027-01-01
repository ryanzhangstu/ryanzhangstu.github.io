(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const save = (key, value) => {
    try {
      localStorage.setItem('rz-' + key, value);
    } catch {}
    try {
      document.cookie = `rz-${key}=${encodeURIComponent(value)}; max-age=31536000; path=/; SameSite=Lax`;
    } catch {}
  };
  const isZh = () => root.lang === 'zh-CN';
  const translate = (en, zh) => (isZh() ? zh : en);
  const colors = [...$$('.palette button')];
  const languages = $$('.language button'),
    themeButton = $('.theme');
  const state = { open: false, page: 'home', filter: 'all', activePlinth: 0 };
  let studio;
  $('#year').textContent = new Date().getFullYear();

  function label(node, text) {
    node.setAttribute('aria-label', text);
    if (node.matches('button')) node.title = text;
  }

  function updateTools() {
    const night = root.dataset.theme === 'dark';
    $('meta[name=theme-color]').content = getComputedStyle(root).backgroundColor;
    label(themeButton, night ? translate('Light mode', '浅色模式') : translate('Dark mode', '深色模式'));
    languages.forEach((button) => button.setAttribute('aria-pressed', button.lang === root.lang));
    const button = $('.separate');
    button.querySelector('use').setAttribute('href', state.open ? '#cube' : '#layers');
    button.querySelector('span').textContent = state.open
      ? translate('Assemble', '组合')
      : translate('Explode', '拆解');
    label($('#model'), translate('Turn the top layer', '旋转顶层'));
  }

  function language() {
    $$('[data-en]').forEach((el) => {
      el.textContent = translate(el.dataset.en, el.dataset.zh);
    });
    $$('[data-label]').forEach((el) => label(el, translate(...el.dataset.label.split('|'))));
    updateTools();
  }
  function applyTheme() {
    if (!root.hasAttribute('data-theme')) root.dataset.theme = dark.matches ? 'dark' : 'light';
    updateTools();
  }
  window.addEventListener('storage', (e) => {
    if (e.key === 'rz-theme' && (e.newValue === 'light' || e.newValue === 'dark')) {
      root.dataset.theme = e.newValue;
      applyTheme();
    }
  });
  function applyAccent() {
    const value = root.dataset.accent;
    colors.forEach((el) => el.setAttribute('aria-pressed', el.dataset.color === value));
    const rgb = getComputedStyle(root)
      .getPropertyValue('--' + value)
      .trim()
      .slice(1)
      .match(/../g)
      .map((pair) => parseInt(pair, 16) / 255);
    if (studio) studio.accent(rgb);
    return rgb;
  }
  languages.forEach((button) =>
    button.addEventListener('click', () => {
      if (root.lang === button.lang) return;
      const keyboard = document.activeElement === button && button.matches(':focus-visible');
      root.lang = button.lang;
      save('lang', isZh() ? 'zh' : 'en');
      language();
      showPage(false);
      if (keyboard && !button.offsetWidth) $('.language button[aria-pressed=false]').focus();
    })
  );
  // The color scheme spreads out from the switch itself. Keep a synchronous
  // path on engines without view transitions and for reduced-motion users.
  let switching = false;
  themeButton.addEventListener('click', () => {
    const change = () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      save('theme', root.dataset.theme);
      applyTheme();
    };
    if (!document.startViewTransition || reduced.matches || document.hidden || switching) {
      change();
      return;
    }
    const box = themeButton.getBoundingClientRect();
    root.style.setProperty('--theme-x', box.left + box.width / 2 + 'px');
    root.style.setProperty('--theme-y', box.top + box.height / 2 + 'px');
    switching = true;
    root.classList.add('wiping');
    document.startViewTransition(change).finished.finally(() => {
      root.classList.remove('wiping');
      switching = false;
    });
  });
  colors.forEach((el) =>
    el.addEventListener('click', () => {
      root.dataset.accent = el.dataset.color;
      save('accent', el.dataset.color);
      applyAccent();
    })
  );

  function interactiveCube(draw, color) {
    const canvas = $('#model'),
      stage = $('.stage'),
      poster = $('.poster');
    const defaults = {
      pitch: 0.49,
      yaw: -0.69,
      roll: -0.14,
      twist: 0.245,
      spread: 0.015,
      zoom: 0.36,
      lean: 0,
      tilt: 0,
    };
    const target = { ...defaults },
      current = { ...defaults };
    // A single assembly gesture on entrance. The GPU rests until the next input.
    if (!reduced.matches)
      Object.assign(current, { yaw: -1.06, pitch: 0.61, twist: -0.88, spread: 0.43, zoom: 0.264 });
    const accent = color.slice();
    const fields = Object.keys(target);
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    let raf = 0,
      lastTime = 0,
      drag = null,
      pace = 0,
      buffer = 0;
    const wake = () => {
      if (!raf && draw && !document.hidden && state.page === 'home') raf = requestAnimationFrame(paint);
    };
    const setView = () => {
      target.spread = state.open ? 0.75 : defaults.spread;
      target.zoom = state.open ? 0.232 : defaults.zoom;
      updateTools();
      wake();
    };
    function tick(f, t, k) {
      return Math.abs(t - f) < 0.00008 ? t : f + (t - f) * k;
    }
    function paint(time) {
      raf = 0;
      if (!draw || state.page !== 'home') return;
      const dt = clamp((time - lastTime) / 1000, 0.002, 0.042);
      lastTime = time;
      const snap = reduced.matches;
      const rate = snap ? 1 : 1 - Math.exp(-(drag ? 42 : 10.5) * dt);
      const size = stage.clientWidth;
      if (!size) return;
      const dim = Math.min(1600, Math.round(size * Math.min(2.4, devicePixelRatio || 1)));
      if (dim !== buffer) canvas.width = canvas.height = buffer = dim;
      if (!drag) {
        if (Math.abs(pace) > 0.01 && !snap) {
          target.yaw += pace * dt;
          pace *= Math.exp(-7.5 * dt);
        } else pace = 0;
      }
      let needsPaint = !drag && !!pace;
      for (const key of fields) {
        current[key] = tick(current[key], target[key], rate);
        if (current[key] !== target[key]) needsPaint = true;
      }
      for (let j = 0; j < 3; j++) {
        accent[j] = tick(accent[j], color[j], rate);
        if (accent[j] !== color[j]) needsPaint = true;
      }
      draw({ ...current, accent, pitch: current.pitch + current.tilt, yaw: current.yaw + current.lean });
      poster.hidden = true;
      if (needsPaint) wake();
    }
    function reset() {
      pace = 0;
      // Remove whole turns before interpolating the shortest path home.
      for (const key of ['yaw', 'twist']) {
        current[key] -= Math.round((current[key] - defaults[key]) / (Math.PI * 2)) * Math.PI * 2;
      }
      Object.assign(target, defaults);
      state.open = false;
      setView();
    }
    function twist() {
      target.twist += Math.PI / 2;
      wake();
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (drag || e.button !== 0 || !e.isPrimary) return;
      canvas.setPointerCapture(e.pointerId);
      pace = 0;
      target.lean = target.tilt = 0;
      drag = {
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
        t: e.timeStamp,
        id: e.pointerId,
        yaw: target.yaw,
        pitch: target.pitch,
        moved: false,
      };
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag && e.pointerType === 'mouse' && !reduced.matches) {
        const rect = canvas.getBoundingClientRect();
        target.lean = 0.17 * ((e.clientX - rect.left) / rect.width - 0.5);
        target.tilt = 0.12 * ((e.clientY - rect.top) / rect.height - 0.5);
        wake();
        return;
      }
      if (!drag || drag.id !== e.pointerId) return;
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(x, y) < 5) return;
      drag.moved = true;
      const factor = 4.9 / stage.clientWidth;
      target.yaw = drag.yaw + x * factor;
      target.pitch = clamp(drag.pitch + y * factor, -Math.PI / 2, Math.PI / 2);
      pace = clamp(
        (factor * (e.clientX - drag.lastX) * 1000) / Math.max(8, e.timeStamp - drag.t),
        -5.8,
        5.8
      );
      drag.t = e.timeStamp;
      drag.lastX = e.clientX;
      wake();
    });
    canvas.addEventListener('pointerleave', () => {
      if (!target.lean && !target.tilt) return;
      target.lean = target.tilt = 0;
      wake();
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (e.type === 'pointerup' && !drag.moved) twist();
      if (e.timeStamp - drag.t > 80 || e.type !== 'pointerup') pace = 0;
      drag = null;
      wake();
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) =>
      canvas.addEventListener(name, release)
    );
    // Assistive technologies can activate a button without a pointer gesture.
    canvas.addEventListener('click', (e) => {
      if (e.detail === 0) twist();
    });
    canvas.addEventListener('keydown', (e) => {
      const move = 0.3;
      if (e.key === 'ArrowLeft') target.yaw -= move;
      else if (e.key === 'ArrowRight') target.yaw += move;
      else if (e.key === 'ArrowUp') target.pitch = Math.max(-Math.PI / 2, target.pitch - move);
      else if (e.key === 'ArrowDown') target.pitch = Math.min(Math.PI / 2, target.pitch + move);
      else if (e.key === 'Home') reset();
      else if (e.key === 'Enter' || e.key === ' ') twist();
      else return;
      e.preventDefault();
      pace = 0;
      wake();
    });
    $('.separate').addEventListener('click', () => {
      state.open = !state.open;
      setView();
    });
    $('.reset').addEventListener('click', reset);
    new ResizeObserver(wake).observe(stage);
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('pageshow', wake);
    canvas.hidden = false;
    $('.controls').hidden = false;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      poster.hidden = false;
      draw = null;
      canvas.hidden = $('.controls').hidden = true;
      cancelAnimationFrame(raf);
      raf = 0;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      try {
        draw = window.buildStudio(canvas);
      } catch {
        return;
      }
      if (!draw) return;
      canvas.hidden = $('.controls').hidden = false;
      wake();
    });
    function entrance() {
      if (!reduced.matches) {
        pace = 0;
        const spreadBoost = state.open ? 0.14 : 0.28;
        Object.assign(current, {
          yaw: target.yaw - 0.38,
          pitch: target.pitch + 0.11,
          twist: target.twist - 0.72,
          spread: target.spread + spreadBoost,
          zoom: target.zoom - 0.06,
        });
      }
      wake();
    }
    wake();
    return {
      wake,
      entrance,
      accent(c) {
        color = c;
        wake();
      },
    };
  }

  // A ruled curve on the front of the profile card.
  const graph = $('.spirograph');
  for (let i = 0; i < 92; i++) {
    const t = (i / 92) * Math.PI * 2;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    line.setAttribute('rx', 105 + 12 * Math.cos(t * 3));
    line.setAttribute('ry', 37 + 7 * Math.sin(t * 3));
    line.setAttribute('cx', 47);
    line.setAttribute('transform', 'rotate(' + (i * 360) / 92 + ')');
    graph.append(line);
  }
  const card = $('.flip-card');
  card.disabled = false;
  card.addEventListener('click', () => {
    const flip = card.getAttribute('aria-pressed') !== 'true';
    card.setAttribute('aria-pressed', flip);
    $('.card-front').setAttribute('aria-hidden', flip);
    $('.card-back').setAttribute('aria-hidden', !flip);
  });
  card.addEventListener('pointermove', (e) => {
    if (reduced.matches || e.pointerType !== 'mouse') return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--ry', ((e.clientX - box.left - box.width / 2) / box.width) * 30 + 'deg');
    card.style.setProperty('--rx', ((box.top + box.height / 2 - e.clientY) / box.height) * 21 + 'deg');
  });
  card.addEventListener('pointerleave', () => {
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
  });


  // Track recent pointer velocity so interactions and transitions feel dynamically responsive.

  // Track pointer velocity for Apple-like speed-responsive dynamics.
  let pointerSpeed = 0;
  let lastPtr = null;
  window.addEventListener(
    'pointermove',
    (e) => {
      const now = e.timeStamp || performance.now();
      if (lastPtr) {
        const dt = Math.max(4, now - lastPtr.t);
        const dist = Math.hypot(e.clientX - lastPtr.x, e.clientY - lastPtr.y);
        const instant = Math.min(3400, (dist / dt) * 1000);
        pointerSpeed = pointerSpeed * 0.55 + instant * 0.45;
      }
      lastPtr = { x: e.clientX, y: e.clientY, t: now };
    },
    { passive: true }
  );

  // Dotted-Area Circular Sensing + Refined Velocity-Responsive Spring for the 3D Folder.
  const projectsSection = $('#projects');
  const folderPaper = $('.project-art .paper');
  const folderTrigger = $('.folder-trigger');
  const folderNode = $('.folder');
  const folderFront = $('.folder-front');
  const fileMain = $('.file-main');
  const fileRear = $('.file-rear');
  const slipSeal = $('.slip-seal');
  let kickFolderOpen = () => {};
  let resetFolderImmediate = () => {};

  if (projectsSection && folderPaper && folderTrigger && folderNode && folderFront && fileMain && fileRear) {
    const rest = { open: 0, rx: -11, ry: -23, rz: 9 };
    const cur = { ...rest };
    const vel = { open: 0, rx: 0, ry: 0, rz: 0 };
    const tgt = { ...rest };
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    let folderRaf = 0;
    let lastFrame = 0;
    let dynSpeed = 0;
    let prevDist = null;
    let prevTime = 0;

    if (!reduced.matches) folderTrigger.classList.add('folder-spring');

    function applyFolderPose() {
      const o = clamp(cur.open, -0.02, 1.25);
      folderNode.style.transform = `translate(-1%, -2%) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg) rotateZ(${cur.rz.toFixed(2)}deg)`;
      folderFront.style.transform = `translateZ(1.8cqw) rotateX(${(-18 - o * 18).toFixed(2)}deg)`;
      fileMain.style.transform = `translateY(${(-7 - o * 22).toFixed(2)}%) translateZ(${(0.3 + o * 0.45).toFixed(2)}cqw) rotateX(${(-4 + o * 4).toFixed(2)}deg) rotate(${(1.2 + o * 2.2).toFixed(2)}deg)`;
      fileRear.style.transform = `translateY(${(-12 - o * 11).toFixed(2)}%) translateZ(-1.05cqw) rotate(${(-4.5 - o * 4).toFixed(2)}deg)`;
      if (slipSeal) slipSeal.style.transform = `rotate(${(o * 95).toFixed(1)}deg)`;
      folderTrigger.classList.toggle('is-prox', o > 0.12);
    }

    function stepFolder(now) {
      folderRaf = 0;
      if (state.page !== 'projects') return;
      const dt = clamp((now - (lastFrame || now - 16)) / 1000, 0.002, 0.032);
      lastFrame = now;

      // Blended grounded spring: poised and solid like the original, snapping faster on rapid mouse entry.
      const k = lerp(82, 235, dynSpeed);
      const c = 2 * Math.sqrt(k) * 0.96;
      dynSpeed *= Math.exp(-6 * dt);

      let active = false;
      for (const key of ['open', 'rx', 'ry', 'rz']) {
        const diff = tgt[key] - cur[key];
        const acc = k * diff - c * vel[key];
        vel[key] += acc * dt;
        cur[key] += vel[key] * dt;
        if (Math.abs(tgt[key] - cur[key]) > 0.0015 || Math.abs(vel[key]) > 0.002) {
          active = true;
        } else {
          cur[key] = tgt[key];
          vel[key] = 0;
        }
      }
      applyFolderPose();
      if (active) folderRaf = requestAnimationFrame(stepFolder);
    }

    function wakeFolder() {
      if (reduced.matches) return;
      if (!folderRaf && state.page === 'projects') {
        lastFrame = performance.now();
        folderRaf = requestAnimationFrame(stepFolder);
      }
    }

    function resetFolderTarget() {
      Object.assign(tgt, rest);
      prevDist = null;
      wakeFolder();
    }

    resetFolderImmediate = () => {
      Object.assign(cur, rest);
      Object.assign(tgt, rest);
      vel.open = vel.rx = vel.ry = vel.rz = 0;
      prevDist = null;
      dynSpeed = 0;
      if (!reduced.matches) applyFolderPose();
    };

    kickFolderOpen = () => {
      if (reduced.matches) return;
      dynSpeed = 1;
      tgt.open = 1.2;
      tgt.rx = 1;
      tgt.ry = -6;
      tgt.rz = 1;
      vel.open += 3.2;
      wakeFolder();
    };

    function updateFromPoint(clientX, clientY, timeStamp, isTouch) {
      if (reduced.matches || state.page !== 'projects') return;
      const pBox = folderPaper.getBoundingClientRect();
      if (!pBox.width) return;
      const cx = pBox.left + pBox.width / 2;
      const cy = pBox.top + pBox.height / 2;
      // Circular sensing strictly bounded to the dotted .paper halo around the folder.
      const radius = Math.min(pBox.width, pBox.height) * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist >= radius) {
        if (tgt.open !== 0) resetFolderTarget();
        return;
      }

      const raw = clamp(1 - dist / radius, 0, 1);
      // Smooth ramp that reaches full open comfortably as you approach the folder center.
      const prox = clamp(raw * 1.45, 0, 1);
      const eased = prox * prox * (3 - 2 * prox);
      const nx = clamp(dx / radius, -1, 1);
      const ny = clamp(dy / radius, -1, 1);

      const now = timeStamp || performance.now();
      const dt = Math.max(6, now - (prevTime || now - 16));
      if (prevDist !== null) {
        const approach = ((prevDist - dist) / dt) * 1000;
        dynSpeed = Math.max(dynSpeed, clamp(pointerSpeed / 1500, 0, 1));
        if (approach > 200) vel.open += clamp(approach / 1500, 0, 0.9) * 2.4;
      } else if (isTouch) {
        dynSpeed = 0.8;
        vel.open += 2;
      }
      prevDist = dist;
      prevTime = now;

      tgt.open = eased;
      tgt.ry = lerp(rest.ry, -10, eased) + nx * 13 * eased;
      tgt.rx = lerp(rest.rx, 0, eased) - ny * 10 * eased;
      tgt.rz = lerp(rest.rz, 2.5, eased) + nx * 2.5 * eased;
      wakeFolder();
    }

    projectsSection.addEventListener(
      'pointermove',
      (e) => updateFromPoint(e.clientX, e.clientY, e.timeStamp, e.pointerType === 'touch'),
      { passive: true }
    );
    projectsSection.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') updateFromPoint(e.clientX, e.clientY, e.timeStamp, true);
      },
      { passive: true }
    );
    projectsSection.addEventListener('pointerleave', resetFolderTarget);
    window.addEventListener('blur', resetFolderTarget);
    folderTrigger.addEventListener('focus', () => {
      if (reduced.matches) return;
      dynSpeed = 0.45;
      Object.assign(tgt, { open: 1, rx: 0, ry: -10, rz: 2.5 });
      wakeFolder();
    });
    folderTrigger.addEventListener('blur', resetFolderTarget);
    folderTrigger.addEventListener('click', () => kineticNavigate('#projects/gallery', 'in'));
    if (!reduced.matches) applyFolderPose();
  }

  // Harmonious Kinetic Object Handoff (Topbar & Footer stay completely anchored)
  let handoffBusy = false;
  function kineticNavigate(targetHash, direction) {
    if (handoffBusy) return;
    if (reduced.matches || document.hidden) {
      if (location.hash !== targetHash) history.pushState(null, '', targetHash);
      showPage(false);
      return;
    }
    const leavingEl = direction === 'in' ? $('#projects') : $('#gallery');
    if (!leavingEl || leavingEl.hidden) {
      if (location.hash !== targetHash) history.pushState(null, '', targetHash);
      showPage(false);
      return;
    }
    handoffBusy = true;
    if (direction === 'in') kickFolderOpen();
    leavingEl.classList.remove('kinetic-in');
    leavingEl.classList.add('handoff-out');

    const speedBoost = Math.min(40, Math.round((pointerSpeed / 1800) * 40));
    const exitDelay = (direction === 'in' ? 165 : 145) - speedBoost;
    setTimeout(() => {
      leavingEl.classList.remove('handoff-out');
      if (location.hash !== targetHash) history.pushState(null, '', targetHash);
      showPage(false, direction === 'in');
      handoffBusy = false;
    }, Math.max(95, exitDelay));
  }

  const enterBtn = $('#enter-gallery-btn');
  if (enterBtn) enterBtn.addEventListener('click', () => kineticNavigate('#projects/gallery', 'in'));
  const backBtn = $('#pavilion-back-btn');
  if (backBtn) backBtn.addEventListener('click', () => kineticNavigate('#projects', 'out'));
  $$('a[href="#home"]').forEach((link) => {
    link.addEventListener('click', () => {
      if (state.page === 'home' && studio) studio.entrance();
    });
  });
  const projectsNavLink = $('.navigation a[href="#projects"]');
  if (projectsNavLink) {
    projectsNavLink.addEventListener('click', (e) => {
      if (state.page === 'gallery') {
        e.preventDefault();
        kineticNavigate('#projects', 'out');
      }
    });
  }

  // Unified project data helpers
  const content = window.portfolio || {};
  function copy(value) {
    if (value && typeof value === 'object') value = translate(value.en, value.zh) || value.en || value.zh;
    return typeof value === 'string' ? value.trim() : '';
  }
  function node(tag, cls = '', text = '') {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function icon(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    return svg;
  }
  function pad2(n) {
    return String(n).padStart(2, '0');
  }
  function projects() {
    const items = new Map();
    if (Array.isArray(content.projects))
      for (const item of content.projects) {
        if (
          !item ||
          !copy(item.title) ||
          typeof item.slug !== 'string' ||
          !/^[a-z0-9][a-z0-9-]*$/.test(item.slug) ||
          items.has(item.slug)
        )
          continue;
        items.set(item.slug, item);
      }
    return items;
  }
  function safeAsset(path) {
    return (
      typeof path === 'string' &&
      /^assets\/[\p{L}\p{N} _./-]+\.(webp|avif|jpe?g|png|gif|svg)$/iu.test(path) &&
      !path.includes('..')
    );
  }
  function safeEmbedSrc(src) {
    if (typeof src !== 'string') return null;
    const clean = src.trim();
    if (!clean || clean.includes('..')) return null;
    if (/^exhibits\/[\p{L}\p{N} _./-]+$/iu.test(clean)) return clean;
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === 'https:') return parsed.href;
    } catch {}
    return null;
  }
  function playableEmbed(item) {
    if (!item || !item.embed || item.embed.mode === 'coming-soon' || item.embed.mode === 'placeholder') return null;
    const src = safeEmbedSrc(item.embed.src);
    if (!src) return null;
    return {
      src,
      hint: copy(item.embed.controls),
    };
  }
  function exhibitCode(item, index) {
    return copy(item.code) || 'EX-' + pad2(index + 1);
  }
  function statusInfo(item) {
    const kind = item.status || (playableEmbed(item) ? 'live' : 'archived');
    const defaults = {
      live: translate('Live', '已上线'),
      prototype: translate('Prototype', '原型'),
      wip: translate('In progress', '开发中'),
      archived: translate('Archive', '归档'),
    };
    const ledClass =
      kind === 'live' ? 'led-live' : kind === 'prototype' || kind === 'wip' ? 'led-prototype' : 'led-standby';
    return {
      label: copy(item.statusLabel) || defaults[kind] || defaults.archived,
      ledClass,
    };
  }
  function categoryKey(item) {
    if (!item.category) return '';
    if (typeof item.category === 'string') return item.category.trim().toLowerCase();
    return (item.category.en || item.category.zh || '').trim().toLowerCase();
  }

  // Authentic 4-circuit geometries extracted directly from APEX GT (Sunset Bay, Alpine, Sakura Pass, Redrock Canyon).
  const CIRCUIT_LAYOUTS = [
    {
      "name": "Sunset Bay",
      "zh": "落日海湾",
      "path": "M149.7 179.9 L149.7 173.4 L149.7 166.9 L149.7 160.3 L149.7 153.8 L149.7 147.3 L149.7 140.8 L149.7 134.3 L149.7 127.8 L149.6 121.3 L149.5 114.8 L149.4 108.3 L149.4 101.8 L149.6 95.3 L149.8 88.8 L150 82.3 L151 75.9 L153.5 69.9 L157.1 64.5 L161.5 59.7 L166.4 55.5 L172.2 52.5 L178.5 50.9 L185 50.4 L191.5 50.6 L197.9 51.3 L204.2 53.1 L210.2 55.6 L216 58.4 L221.9 61.2 L228 63.6 L234.3 65 L240.7 64.3 L246.8 61.9 L252.4 58.6 L257.8 55 L263.1 51.2 L267.8 46.7 L272.3 42 L276.7 37.3 L281.5 32.8 L287 29.4 L293.3 28 L299.8 28.2 L306.1 29.8 L311.5 33.3 L315.2 38.6 L317.5 44.7 L318.4 51.1 L316.9 57.4 L313.6 63 L309.5 68 L304.6 72.3 L298.9 75.3 L292.9 77.8 L286.8 80.2 L281 83 L275.9 87.1 L272.1 92.4 L269.5 98.3 L269.1 104.7 L272.1 110.4 L276.7 115 L282 118.8 L287.8 121.6 L294.3 122.2 L300.7 121 L306.9 119.3 L313.2 117.6 L319.6 116.6 L326.1 117.4 L332.2 119.5 L338 122.4 L343.3 126.3 L347.3 131.3 L349.6 137.4 L350.6 143.8 L350.5 150.3 L349.1 156.6 L345.8 162.2 L341.3 166.9 L335.7 170.2 L329.4 171.6 L322.9 171.6 L316.4 170.9 L310.1 169.3 L304.2 166.5 L299.5 162.1 L295.3 157.2 L290.6 152.7 L284.9 149.5 L278.9 147 L272.7 145 L266.3 143.8 L259.8 143.6 L253.5 144.8 L247.4 147.2 L241.8 150.5 L236.9 154.8 L233.2 160.1 L230.7 166.1 L229.5 172.4 L230.6 178.8 L233.7 184.4 L238.1 189.3 L243.1 193.4 L249.1 195.8 L255.5 197.3 L261.9 198.3 L268.3 199.4 L274.6 200.9 L280.6 203.5 L285.6 207.6 L290.1 212.3 L293.5 217.8 L294.8 224.1 L293 230.3 L289.5 235.8 L285.2 240.7 L280.1 244.7 L274.4 247.8 L268.3 250 L261.9 251.4 L255.5 252 L249 251.5 L242.6 250.1 L236.5 248 L230.5 245.4 L224.8 242.2 L219.8 238.1 L215.5 233.3 L211.5 228.2 L207.2 223.2 L202.1 219.3 L196.1 216.8 L189.7 215.8 L183.3 217 L178.2 221 L173.6 225.5 L167.8 228.3 L161.5 227 L155.9 223.8 L152 218.6 L150.4 212.3 L149.5 205.9 L149.4 199.4 L149.6 192.9 L149.7 186.4 Z",
      "s1": [
        140.2,
        173.5,
        159.2,
        173.5,
        125.7,
        176.5
      ],
      "s2": [
        319.9,
        70.4,
        304.9,
        58.8,
        322.4,
        79.3
      ],
      "s3": [
        240.3,
        167.4,
        222.7,
        160.4,
        208.9,
        159.8
      ]
    },
    {
      "name": "Alpine",
      "zh": "阿尔卑斯",
      "path": "M146.8 179.4 L146.8 173.6 L146.6 167.8 L146.4 162.1 L146.2 156.3 L146.1 150.6 L146.1 144.8 L146.3 139 L146.7 133.3 L147.4 127.5 L147.9 121.8 L148.6 116.1 L149.5 110.4 L150.9 104.8 L152.8 99.4 L155.6 94.3 L159.5 90 L164.1 86.6 L169 83.7 L174.2 81.2 L179.4 78.7 L184.7 76.3 L189.8 73.6 L194.6 70.5 L199.1 66.9 L203 62.6 L206.5 58.1 L209.8 53.4 L213 48.6 L216.4 43.9 L220 39.4 L224.1 35.3 L228.8 32.1 L234.2 30.1 L239.8 28.8 L245.5 28.1 L251.3 28 L257 28.6 L262.6 30 L267.9 32.3 L272.6 35.7 L276.8 39.7 L280.5 44 L283.9 48.7 L286.9 53.6 L289.4 58.8 L291.2 64.3 L292 70 L291.8 75.7 L290.8 81.4 L289.3 87 L287.1 92.3 L284.5 97.5 L281.3 102.3 L277.6 106.6 L272.8 109.9 L267.6 112.3 L262.2 114.3 L256.7 116 L251.2 117.8 L245.7 119.6 L240.4 121.9 L235.5 124.8 L231.6 129 L228.5 133.9 L226.1 139.1 L224.4 144.6 L223.4 150.3 L223.4 156.1 L225 161.6 L228 166.5 L231.9 170.7 L236.3 174.4 L241.2 177.5 L246.5 179.8 L252.1 180.9 L257.9 180.5 L263.5 179 L268.9 177.1 L274.2 174.9 L279.5 172.6 L284.8 170.2 L290.1 168 L295.4 165.9 L301 164.2 L306.6 163.1 L312.4 163 L318 164.1 L323.5 165.7 L328.9 167.9 L334 170.5 L338.9 173.6 L343.4 177.1 L347.4 181.3 L350.5 186.1 L352.5 191.5 L353.6 197.2 L353.9 203 L353.6 208.7 L352.6 214.4 L350.9 219.9 L348.3 225 L344.9 229.7 L341 234 L336.8 237.9 L332.3 241.4 L327.4 244.6 L322.4 247.4 L317.1 249.6 L311.5 251 L305.8 251.8 L300 252 L294.3 251.8 L288.5 251.2 L282.8 250.4 L277.1 249.4 L271.5 248.2 L265.9 246.6 L260.6 244.4 L255.6 241.7 L250.6 238.8 L245.7 235.8 L240.7 232.8 L235.6 230.2 L230.2 228 L224.6 226.9 L218.9 227.3 L213.5 229.3 L208.5 232.2 L203.7 235.4 L198.9 238.7 L194 241.7 L188.7 243.9 L183 244.5 L177.3 244 L171.7 242.7 L166.2 240.8 L161.1 238.2 L156.5 234.7 L152.9 230.2 L150.5 225 L148.8 219.5 L147.6 213.8 L146.6 208.2 L146.1 202.4 L146.1 196.7 L146.4 190.9 L146.7 185.1 Z",
      "s1": [
        136.9,
        162.6,
        155.9,
        162,
        122.4,
        166
      ],
      "s2": [
        291.7,
        104,
        275.5,
        94,
        294.7,
        112.1
      ],
      "s3": [
        353.8,
        233.7,
        338.6,
        222.3,
        356.4,
        242.4
      ]
    },
    {
      "name": "Sakura Pass",
      "zh": "樱岚山道",
      "path": "M149.9 170.3 L149.7 162.6 L150.3 155 L152 147.5 L155 140.4 L159.8 134.5 L165.9 129.7 L170.9 124 L173.8 117 L171.7 109.8 L166.3 104.5 L159.9 100.3 L153.3 96.3 L147.6 91.2 L143.4 84.8 L141.8 77.3 L143.4 69.9 L147.8 63.6 L153.6 58.7 L160.4 55.2 L168 54.1 L175.4 55.8 L182.1 59.6 L188 64.4 L193.1 70.2 L197 76.8 L200.2 83.8 L204.5 90.1 L210.5 94.8 L217.9 96 L224.8 92.7 L230.3 87.3 L234 80.6 L235.1 73.1 L233.7 65.6 L231.4 58.3 L230.9 50.6 L232.8 43.2 L236.9 36.8 L242.6 31.7 L249.6 28.7 L257.3 28 L264.6 30.2 L270.8 34.6 L275.6 40.6 L281.5 45.4 L288.9 47.1 L296.4 45.5 L303.3 42.1 L310.7 40.2 L318.3 40.6 L325.1 44 L330.5 49.5 L333.2 56.6 L332.6 64.2 L328.6 70.7 L322.9 75.8 L316.5 80.1 L309.8 83.8 L303.4 88.1 L297.5 93 L292.7 98.9 L290.5 106.2 L292.9 113.4 L298.6 118.4 L305.8 121.1 L313.4 120.8 L320.6 118.2 L327.9 115.9 L335.6 115.8 L342.9 118 L349.2 122.3 L354.2 128.2 L357.2 135.2 L358.2 142.8 L356.6 150.3 L352.7 156.9 L347.4 162.4 L341.2 166.9 L334 169.6 L326.4 169.4 L319.2 166.7 L312.6 162.8 L306.7 157.9 L301.7 152.1 L296 147.1 L288.9 144.3 L281.2 144.3 L273.7 145.7 L266.1 144.6 L259.4 141.1 L254.1 135.5 L248 130.9 L240.7 128.8 L233.1 129.7 L226.3 133.1 L221.3 138.9 L218.8 146.1 L219 153.7 L222.3 160.6 L227.6 166.1 L233.9 170.5 L239.8 175.4 L245.3 180.7 L250.4 186.5 L255 192.6 L261.2 197.1 L268.5 199.3 L276.2 199.1 L283.8 198.1 L291.4 199.1 L298.4 202 L304.6 206.6 L309.3 212.6 L311.7 219.8 L311 227.4 L307.9 234.4 L303.3 240.5 L297.4 245.5 L290.9 249.5 L283.6 251.9 L276 252 L268.7 249.7 L262.3 245.6 L255.3 242.4 L247.7 241.7 L240.3 243.6 L233.7 247.6 L226.6 250.3 L219 251.3 L211.4 250.6 L204.2 248 L199.1 242.4 L197.8 234.9 L197.8 227.2 L195.4 220 L190.5 214.2 L183.5 211.3 L175.9 212.2 L169 215.4 L162.7 219.8 L155.4 221.7 L150.5 216.3 L149.7 208.7 L149.9 201 L149.9 193.3 L149.9 185.7 L149.9 178 Z",
      "s1": [
        140.8,
        154.5,
        159.6,
        156.9,
        126.4,
        156.3
      ],
      "s2": [
        332.8,
        38.1,
        320.2,
        52.3,
        334.1,
        34
      ],
      "s3": [
        236.4,
        160.8,
        226,
        176.6,
        215.7,
        187.6
      ]
    },
    {
      "name": "Redrock Canyon",
      "zh": "赤岩峡谷",
      "path": "M130.3 191.4 L130.3 183.6 L130.3 175.7 L130.3 167.9 L130.3 160 L130.2 152.2 L129.9 144.3 L129.4 136.5 L129.3 128.6 L129.9 120.8 L131.6 113.2 L133.9 105.7 L137 98.5 L141.5 92.1 L147.5 87.1 L154.7 83.9 L162.1 81.3 L169.5 78.7 L176.6 75.4 L182.6 70.5 L186.6 63.7 L189.5 56.4 L192.6 49.3 L197.3 43 L203.3 38 L209.8 33.6 L216.8 30.1 L224.3 28 L232.1 28.2 L239.6 30.6 L246.6 34.2 L252.9 38.8 L258.1 44.6 L260.8 51.9 L261.7 59.7 L262.3 67.5 L263.6 75.2 L267.7 81.8 L274.2 86.2 L281.6 88.8 L289.3 88.5 L295.6 83.9 L300.9 78.1 L306.2 72.3 L312.4 67.5 L319.6 64.5 L327.1 62.1 L334.7 60.4 L342.5 59.5 L350.3 60.1 L357.3 63.4 L363 68.8 L367.5 75.2 L370.3 82.5 L370.7 90.3 L369.3 98 L366.5 105.3 L362.3 111.9 L356.5 117.2 L349.7 121 L342.4 123.8 L334.8 125.7 L327 126.7 L319.2 126.1 L311.5 124.5 L303.9 122.6 L296.3 120.6 L288.6 118.9 L280.9 118.1 L273.1 119 L265.8 121.8 L258.8 125.4 L251.7 128.6 L244 128.9 L237.9 124.2 L233.5 117.7 L229.4 111 L224.4 105 L217.4 101.6 L209.6 100.3 L201.9 101.4 L195.5 105.7 L190.8 112 L187.5 119.1 L186.5 126.8 L188.8 134.3 L192.7 141 L197.6 147.2 L203.2 152.7 L209.6 157.3 L216.6 160.7 L224 163.3 L231.6 165.2 L239.3 166.7 L247.1 167.7 L254.9 167.9 L262.7 167 L270.4 165.5 L278.1 163.8 L285.8 162.4 L293.6 161.8 L301.4 162.5 L309.1 164.1 L316.7 166.2 L324 168.9 L331.1 172.3 L337.6 176.7 L342.6 182.7 L345.7 189.9 L347.3 197.5 L347.4 205.4 L345.6 213 L341.8 219.8 L336.7 225.8 L330.9 231.1 L324.6 235.7 L317.7 239.5 L310.4 242.2 L302.7 243.9 L294.9 244.9 L287.1 245.1 L279.3 244.7 L271.6 243.3 L264.5 240 L257.8 235.9 L251.1 231.8 L243.9 228.7 L236.2 228.9 L229.2 232.4 L222.9 237.1 L216.5 241.7 L209.3 244.6 L201.5 244 L194.1 241.4 L186.7 238.8 L179 238.1 L171.8 241 L165.4 245.6 L158.9 250 L151.5 252 L144.3 249 L138.3 244 L133.4 237.8 L130.5 230.6 L130.1 222.8 L130.3 214.9 L130.1 207.1 L130.2 199.2 Z",
      "s1": [
        120.8,
        181.7,
        139.8,
        181.7,
        106.3,
        184.7
      ],
      "s2": [
        367.3,
        59.5,
        354.1,
        73.1,
        369,
        55.7
      ],
      "s3": [
        292.7,
        152.3,
        293.1,
        171.3,
        288.4,
        183.8
      ]
    }
  ];

  // Bespoke Interactive Industrial Sculptural Artwork Plate (Porcelain Light / Anodized Dark)
  function makeArtwork(item, index) {
    if (!item.artwork && safeAsset(item.cover)) {
      const photo = node('div', 'artwork-photo');
      const img = document.createElement('img');
      img.src = item.cover;
      img.alt = copy(item.alt) || copy(item.title);
      img.decoding = 'async';
      photo.append(img);
      return photo;
    }

    const plate = node('div', 'artwork-plate');
    const meta = item.artworkMeta || {};
    const preset = item.artwork || 'circuit';
    const topBar = node('div', 'artwork-top');
    
    const dots = node('div', 'artwork-dots');

    const wrap = node('div', 'artwork-svg-wrap');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'artwork-svg');
    svg.setAttribute('viewBox', '0 0 500 280');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    let sampledPoints = [];
    let probeGroup = null;
    let probeRing = null;
    let probeDot = null;
    let probeH = null;
    let probeV = null;

    function buildCircuitSVG(layoutIdx) {
      const c = CIRCUIT_LAYOUTS[layoutIdx % CIRCUIT_LAYOUTS.length];
      svg.innerHTML =
        '<circle cx="252" cy="138" r="118" stroke="var(--art-faint)" stroke-width="1" stroke-dasharray="3 6"/>' +
        '<path d="M252 12v20M252 244v20M22 138h20M462 138h20" stroke="var(--art-track-edge)" stroke-width="1"/>' +
        `<path d="${c.path}" stroke="var(--art-track-apron)" stroke-width="18" stroke-linejoin="round"/>` +
        `<path d="${c.path}" stroke="var(--art-track-edge)" stroke-width="9.5" stroke-linejoin="round"/>` +
        `<path d="${c.path}" stroke="var(--art-track-fill)" stroke-width="7.4" stroke-linejoin="round"/>` +
        `<path class="circuit-measure" d="${c.path}" stroke="var(--art-track-dash)" stroke-width="1.15" stroke-dasharray="3 5"/>` +
        `<path d="${c.path}" pathLength="1000" stroke="var(--accent)" stroke-width="4.4" stroke-linecap="round" class="circuit-runner-glow"/>` +
        `<path d="${c.path}" pathLength="1000" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" class="circuit-runner"/>` +
        `<line x1="${c.s1[0]}" y1="${c.s1[1]}" x2="${c.s1[2]}" y2="${c.s1[3]}" stroke="var(--art-tick)" stroke-width="1.5"/>` +
        `<line x1="${c.s2[0]}" y1="${c.s2[1]}" x2="${c.s2[2]}" y2="${c.s2[3]}" stroke="var(--accent)" stroke-width="1.8"/>` +
        `<line x1="${c.s3[0]}" y1="${c.s3[1]}" x2="${c.s3[2]}" y2="${c.s3[3]}" stroke="var(--art-tick)" stroke-width="1.5"/>` +
        `<text x="${c.s1[4]}" y="${c.s1[5]}" fill="var(--art-muted)" font-family="Plex, monospace" font-size="9.5" letter-spacing="1.2">S1</text>` +
        `<text x="${c.s2[4]}" y="${c.s2[5]}" fill="var(--art-ink)" font-family="Plex, monospace" font-size="9.5" letter-spacing="1.2" opacity=".76">S2</text>` +
        `<text x="${c.s3[4]}" y="${c.s3[5]}" fill="var(--art-muted)" font-family="Plex, monospace" font-size="9.5" letter-spacing="1.2">S3</text>` +
        probeMarkup();
      bindProbe();
    }

    function probeMarkup() {
      return (
        '<g class="artwork-probe">' +
        '<line class="probe-h" x1="0" y1="0" x2="0" y2="0" stroke="var(--art-faint)" stroke-width="1"/>' +
        '<line class="probe-v" x1="0" y1="0" x2="0" y2="0" stroke="var(--art-faint)" stroke-width="1"/>' +
        '<circle class="probe-ring" cx="250" cy="140" r="10" stroke="var(--accent)" stroke-width="1.2" opacity=".75"/>' +
        '<circle class="probe-dot" cx="250" cy="140" r="3.4" fill="var(--accent)"/>' +
        '</g>'
      );
    }

    function bindProbe() {
      probeGroup = svg.querySelector('.artwork-probe');
      probeRing = svg.querySelector('.probe-ring');
      probeDot = svg.querySelector('.probe-dot');
      probeH = svg.querySelector('.probe-h');
      probeV = svg.querySelector('.probe-v');
      sampledPoints = [];
    }

    function ensureSamples() {
      if (sampledPoints.length) return;
      const measure = svg.querySelector('.circuit-measure');
      if (!measure || !measure.getTotalLength) return;
      const total = measure.getTotalLength();
      const steps = 96;
      for (let i = 0; i < steps; i++) {
        const pt = measure.getPointAtLength((i / steps) * total);
        sampledPoints.push({ x: pt.x, y: pt.y });
      }
    }

    // Front elevation of the campus entrance, sharing the animated tracer and probe.
    function buildCampusSVG() {
      const outline = 'M43 235V132H92V116H123V125H161L194 113V74L236 43V27Q250 13 264 27V43L306 74V113L339 125H377V116H408V132H457V235H43Z';
      const repeat = (xs, draw) => xs.map(draw).join('');
      const wing = `
        <path d="M43 235V132H92V116H123V125H160V235ZM92 132V235M123 125V235M43 137H160M43 161H160M43 186H160M43 211H160"/>
        ${repeat([53,73,102,133], x => repeat([143,168,193,217],
          y => `<rect x="${x}" y="${y}" width="11" height="13" fill="var(--art-faint)"/>`))}`;
      svg.innerHTML = `
        <circle cx="250" cy="140" r="123" stroke="var(--art-faint)" stroke-dasharray="3 6"/>
        <path d="M250 2V272M25 125H475M25 75H475M25 235H475" stroke="var(--art-track-edge)" stroke-dasharray="3 6"/>
        <g stroke="var(--art-muted)" stroke-width="1.1" stroke-linejoin="round" fill="var(--art-track-fill)">
          ${wing}<g transform="translate(500 0) scale(-1 1)">${wing}</g>
          <path d="M194 113V74L236 43V27Q250 13 264 27V43L306 74V113Z"/>
          <path d="M236 27H264M236 43H264M241 27V43M250 27V43M259 27V43M194 74H306M194 78H306M194 103H306M241 43L224 74M259 43L276 74" fill="none"/>
          ${repeat([201,216,231,246,261,276,291], x =>
            `<path d="M${x} 98v-11a4.5 4.5 0 0 1 9 0v11Z" fill="var(--art-faint)"/>`)}
          <path d="M156 128L250 94L344 128V134H156ZM163 134H337V235H163Z"/>
          <path d="M165 128L250 99L335 128Z" fill="var(--art-faint)"/>
          <circle cx="250" cy="115" r="7" stroke="var(--accent)" stroke-width="1.7"/>
          <path d="M163 157H337M163 181H337M156 205H344V210H156Z"/>
          ${repeat([171,189,230,270,311,329], x =>
            `<path d="M${x-6} 134h12v5h-3v61h3v5h-12v-5h3v-61h-3Z"/>`)}
          ${repeat([202,250,298], x =>
            `<path d="M${x-12} 235v-8a12 12 0 0 1 24 0v8Z" fill="var(--art-faint)"/>`)}
          <path d="M150 235H350V239H150ZM144 239H356V243H144ZM138 243H362V247H138Z"/>
        </g>
        <path class="circuit-measure" d="${outline}" stroke="var(--art-tick)" stroke-width="1.4" stroke-linejoin="round"/>
        <path class="circuit-runner-glow" d="${outline}" pathLength="1000" stroke="var(--accent)" stroke-width="5" stroke-linejoin="round"/>
        <path class="circuit-runner" d="${outline}" pathLength="1000" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round"/>
        ${probeMarkup()}`;
      bindProbe();
    }

    if (preset === 'campus') {
      buildCampusSVG();
      const frames = [
        [translate('Entrance elevation', '主楼立面'), null],
        [copy(item.alt), item.cover],
        [translate('Main entrance', '主楼正门'), 'dipont-huayao-model/hall.webp'],
        [translate('Dormitory pond', '宿舍湖桥'), 'dipont-huayao-model/pond.webp'],
      ];
      const pictures = frames.map(([title, src], i) => {
        const button = node('button', 'artwork-dot-btn');
        button.type = 'button';
        button.title = title;
        button.setAttribute('aria-label', title);
        button.setAttribute('aria-pressed', String(i === 0));
        button.addEventListener('click', () => {
          dots.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', String(i === k)));
          svg.classList.toggle('switching', !!i);
          pictures.forEach((img, k) => { if (img) img.classList.toggle('visible', k === i); });
        });
        dots.append(button);
        if (!src) return null;
        const picture = node('img', 'campus-print');
        picture.alt = title;
        picture.loading = 'lazy';
        picture.src = src;
        picture.draggable = false;
        wrap.append(picture);
        return picture;
      });
    } else if (preset === 'orbital') {
      svg.innerHTML =
        '<circle cx="250" cy="140" r="102" stroke="var(--art-faint)" stroke-width="1" stroke-dasharray="3 5"/>' +
        '<ellipse cx="250" cy="140" rx="168" ry="62" transform="rotate(-16 250 140)" stroke="var(--art-track-edge)" stroke-width="1.25"/>' +
        '<ellipse cx="250" cy="140" rx="168" ry="62" transform="rotate(-16 250 140)" pathLength="1000" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" class="circuit-runner"/>' +
        '<circle cx="250" cy="140" r="16" stroke="var(--art-track-edge)" stroke-width="1.2"/>' +
        '<circle cx="250" cy="140" r="4" fill="var(--accent)"/>';
    } else if (preset === 'grid') {
      svg.innerHTML =
        '<rect x="70" y="34" width="360" height="212" rx="14" stroke="var(--art-track-edge)" stroke-width="1"/>' +
        '<path d="M190 34v212M310 34v212M70 104h360M70 176h360" stroke="var(--art-faint)" stroke-width="1"/>' +
        '<rect x="190" y="104" width="120" height="72" stroke="var(--accent)" stroke-width="2"/>' +
        '<circle cx="250" cy="140" r="5" fill="var(--accent)"/>';
    } else {
      let currentCircuit = 0;
      buildCircuitSVG(0);
      CIRCUIT_LAYOUTS.forEach((_, ci) => {
        const dotBtn = node('button', 'artwork-dot-btn');
        dotBtn.type = 'button';
        dotBtn.setAttribute('aria-pressed', ci === 0 ? 'true' : 'false');
        const trackTitle = translate(CIRCUIT_LAYOUTS[ci].name, CIRCUIT_LAYOUTS[ci].zh); dotBtn.setAttribute('aria-label', trackTitle); dotBtn.title = trackTitle;
        dotBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (currentCircuit === ci) return;
          currentCircuit = ci;
          dots.querySelectorAll('.artwork-dot-btn').forEach((b, bi) => {
            b.setAttribute('aria-pressed', bi === ci ? 'true' : 'false');
          });
          svg.classList.add('switching');
          setTimeout(() => {
            buildCircuitSVG(ci);
            svg.classList.remove('switching');
          }, 130);
        });
        dots.append(dotBtn);
      });
    }

    if (dots.childElementCount) topBar.append(dots);
    wrap.append(svg);

    const bottomBar = node('div', 'artwork-bottom');
    const mark = node('span', 'artwork-mark');
    mark.append(node('span', 'artwork-rule'), node('span', '', copy(meta.mark) || copy(item.title)));
    bottomBar.append(mark);
    if (copy(meta.stat)) bottomBar.append(node('span', '', copy(meta.stat)));

    plate.append(topBar, wrap, bottomBar);

    // Tactile 3D hardware tilt + specular sheen + magnetic circuit probe
    if (!reduced.matches) {
      let pRaf = 0;
      const cur = { rx: 0, ry: 0, px: 250, py: 140 };
      const tgt = { rx: 0, ry: 0, px: 250, py: 140 };
      let hasProbe = false;

      function tickPlate() {
        pRaf = 0;
        let moving = false;
        for (const k of ['rx', 'ry', 'px', 'py']) {
          const d = tgt[k] - cur[k];
          if (Math.abs(d) > 0.02) {
            cur[k] += d * (k.startsWith('p') ? 0.24 : 0.16);
            moving = true;
          } else {
            cur[k] = tgt[k];
          }
        }
        plate.style.transform = `rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
        if (hasProbe && probeGroup && probeDot && probeRing && probeH && probeV) {
          const x = cur.px.toFixed(1);
          const y = cur.py.toFixed(1);
          probeDot.setAttribute('cx', x);
          probeDot.setAttribute('cy', y);
          probeRing.setAttribute('cx', x);
          probeRing.setAttribute('cy', y);
          probeH.setAttribute('x1', String(Math.max(16, cur.px - 26)));
          probeH.setAttribute('x2', String(Math.min(484, cur.px + 26)));
          probeH.setAttribute('y1', y);
          probeH.setAttribute('y2', y);
          probeV.setAttribute('x1', x);
          probeV.setAttribute('x2', x);
          probeV.setAttribute('y1', String(Math.max(12, cur.py - 26)));
          probeV.setAttribute('y2', String(Math.min(268, cur.py + 26)));
        }
        if (moving) pRaf = requestAnimationFrame(tickPlate);
      }

      const wakePlate = () => {
        if (!pRaf) pRaf = requestAnimationFrame(tickPlate);
      };

      plate.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = plate.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        tgt.ry = nx * 9;
        tgt.rx = -ny * 7.5;
        plate.style.setProperty('--sheen-x', ((nx + 0.5) * 100).toFixed(1) + '%');
        plate.style.setProperty('--sheen-y', ((ny + 0.5) * 100).toFixed(1) + '%');
        plate.style.setProperty('--sheen-o', '1');

        if (preset === 'circuit' || preset === 'campus') {
          ensureSamples();
          if (sampledPoints.length) {
            const sRect = svg.getBoundingClientRect();
            const sx = ((e.clientX - sRect.left) / sRect.width) * 500;
            const sy = ((e.clientY - sRect.top) / sRect.height) * 280;
            let best = sampledPoints[0];
            let bestD = Infinity;
            for (const pt of sampledPoints) {
              const d = (pt.x - sx) * (pt.x - sx) + (pt.y - sy) * (pt.y - sy);
              if (d < bestD) {
                bestD = d;
                best = pt;
              }
            }
            if (!hasProbe) {
              cur.px = best.x;
              cur.py = best.y;
              hasProbe = true;
            }
            tgt.px = best.x;
            tgt.py = best.y;
            plate.classList.add('probing');
          }
        }
        wakePlate();
      });

      plate.addEventListener('pointerleave', () => {
        tgt.rx = 0;
        tgt.ry = 0;
        plate.style.setProperty('--sheen-o', '0');
        plate.classList.remove('probing');
        wakePlate();
      });
    }

    return plate;
  }

  // Full-viewport Play Bay enclosure (lazy-loaded & cleanly destroyed on exit)
  const playBay = $('#play-bay');
  const bayViewport = $('#bay-viewport');
  const bayLoader = $('#bay-loader');
  let activeIframe = null;
  let lastBayFocus = null;
  function mountBayFrame(src, title) {
    if (activeIframe) {
      activeIframe.remove();
      activeIframe = null;
    }
    bayLoader.classList.remove('loaded');
    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.title = title;
    iframe.allow = 'fullscreen; gamepad; autoplay';
    iframe.allowFullscreen = true;
    iframe.addEventListener(
      'load',
      () => {
        bayLoader.classList.add('loaded');
        try {
          iframe.contentWindow?.focus();
        } catch {}
      },
      { once: true }
    );
    activeIframe = iframe;
    bayViewport.append(iframe);
  }
  function openPlayBay(item, index) {
    const embed = playableEmbed(item);
    if (!embed) return;
    lastBayFocus = document.activeElement;
    const title = copy(item.title);
    $('#bay-code').textContent = exhibitCode(item, index);
    $('#bay-title').textContent = title;
    $('#bay-external').href = embed.src;
    playBay.dataset.src = embed.src;
    playBay.dataset.title = title;
    playBay.hidden = false;
    document.body.style.overflow = 'hidden';
    mountBayFrame(embed.src, title);
    $('#bay-close').focus();
  }
  function closePlayBay() {
    if (playBay.hidden) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (activeIframe) {
      activeIframe.src = 'about:blank';
      activeIframe.remove();
      activeIframe = null;
    }
    playBay.hidden = true;
    document.body.style.overflow = '';
    if (lastBayFocus && lastBayFocus.focus) lastBayFocus.focus();
  }
  $('#bay-close').addEventListener('click', closePlayBay);
  $('#bay-reload').addEventListener('click', () => {
    if (playBay.dataset.src) mountBayFrame(playBay.dataset.src, playBay.dataset.title || '');
  });
  $('#bay-fullscreen').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (bayViewport.requestFullscreen) bayViewport.requestFullscreen().catch(() => {});
  });

  // Update Projects Foyer
  function renderFoyer(items) {
    const list = [...items.values()];
    const hasProjects = list.length > 0;
    $('.archive-intro').hidden = !hasProjects;
    $('.empty').hidden = hasProjects;
    const mainCode = $('#folder-main-code');
    if (mainCode) mainCode.textContent = hasProjects ? exhibitCode(list[0], 0) : 'EX-01';
  }

  // Standby Plinth for future projects (clean matte surface, zero overlapping dots)
  function makeStandbyPlinth(slotNumber, orderIdx) {
    const code = 'EX-' + pad2(slotNumber);
    const plinth = node('article', 'plinth plinth-slot');
    plinth.style.setProperty('--i', String(orderIdx));
    const bar = node('div', 'plinth-bar');
    const left = node('div', 'plinth-id');
    left.append(node('span', 'ex-code', code), node('span', '', translate('Open bay', '预留展位')));
    const right = node('span', 'status-pill');
    right.append(node('i', 'led led-standby'), node('span', '', translate('Standby', '待入藏')));
    bar.append(left, right);

    const canvas = node('div', 'slot-canvas');
    const reticle = node('div', 'slot-reticle');
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ring.setAttribute('viewBox', '0 0 180 180');
    ring.setAttribute('class', 'slot-ring');
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML =
      '<circle cx="90" cy="90" r="76" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 5"/>' +
      '<circle cx="90" cy="90" r="48" fill="none" stroke="currentColor" stroke-width="1" opacity=".6"/>' +
      '<path d="M90 6v22M90 152v22M6 90h22M152 90h22" stroke="currentColor" stroke-width="1.2"/>';
    reticle.append(ring, node('span', 'slot-numeral', pad2(slotNumber)));

    const copyBox = node('div', 'slot-copy');
    copyBox.append(
      node('h3', '', translate('Next Exhibit', '下一件展品')),
      node(
        'p',
        '',
        translate(
          'Reserved slot for upcoming interactive works.',
          '为后续交互原型与独立作品预留的展位。'
        )
      )
    );
    canvas.append(reticle, copyBox);
    plinth.append(bar, canvas);
    return plinth;
  }

  // Exhibit Plinth for the horizontal Pavilion Rail
  function makeExhibitPlinth(item, index, orderIdx) {
    const code = exhibitCode(item, index);
    const status = statusInfo(item);
    const embed = playableEmbed(item);
    const plinth = node('article', 'plinth plinth-work');
    plinth.dataset.slug = item.slug;
    plinth.style.setProperty('--i', String(orderIdx));

    // Clean top bar: EX-01 + year + status pill
    const bar = node('div', 'plinth-bar');
    const left = node('div', 'plinth-id');
    left.append(node('span', 'ex-code', code));
    if (item.year) left.append(node('span', '', String(item.year)));
    const right = node('span', 'status-pill');
    right.append(node('i', 'led ' + status.ledClass), node('span', '', status.label));
    bar.append(left, right);

    const body = node('div', 'plinth-body');
    const vitrine = node('div', 'plinth-vitrine');
    vitrine.append(makeArtwork(item, index));

    const placard = node('div', 'plinth-placard');
    const head = node('div', 'placard-head');
    head.append(node('h2', '', copy(item.title)));
    const sub = copy(item.subtitle);
    if (sub) head.append(node('div', 'placard-sub', sub));
    if (copy(item.summary)) head.append(node('p', 'placard-summary', copy(item.summary)));
    placard.append(head);

    if (Array.isArray(item.specs) && item.specs.length) {
      const specs = node('dl', 'spec-mini');
      for (const spec of item.specs.slice(0, 4)) {
        if (!spec) continue;
        const cell = node('div', 'spec-cell');
        cell.append(node('dt', '', copy(spec.label)), node('dd', '', copy(spec.value)));
        specs.append(cell);
      }
      placard.append(specs);
    }

    const actions = node('div', 'plinth-actions');
    if (embed) {
      const playBtn = node('button', 'primary');
      playBtn.type = 'button';
      playBtn.append(icon('play'), node('span', '', copy(item.embed.launchLabel) || translate('Launch play bay', '进入试玩舱')));
      playBtn.addEventListener('click', () => openPlayBay(item, index));
      actions.append(playBtn);

      const fullLink = node('a', 'secondary-pill');
      const repository = item.repository && safeEmbedSrc(item.repository);
      fullLink.href = repository || embed.src;
      fullLink.target = '_blank';
      fullLink.rel = 'noopener noreferrer';
      fullLink.append(
        node('span', '', repository ? translate('GitHub repository', 'GitHub 仓库') : translate('Open fullscreen', '独立全屏打开')),
        icon('arrow-up-right')
      );
      actions.append(fullLink);
    } else if (item.demo) {
      try {
        if (new URL(item.demo).protocol === 'https:') {
          const ext = node('a', 'primary');
          ext.href = item.demo;
          ext.target = '_blank';
          ext.rel = 'noopener noreferrer';
          ext.append(node('span', '', translate('Open project', '打开项目')), icon('arrow-up-right'));
          actions.append(ext);
        }
      } catch {}
    }
    placard.append(actions);

    body.append(vitrine, placard);
    plinth.append(bar, body);
    return plinth;
  }

  // Pavilion Rail spatial navigation
  const rail = $('#pavilion-rail');
  function syncRailMetrics() {
    const cards = [...rail.children];
    if (!cards.length) return;
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const atStart = rail.scrollLeft <= 2;
    const atEnd = maxScroll <= 2 || rail.scrollLeft >= maxScroll - 2;
    rail.classList.toggle('at-start', atStart);
    rail.classList.toggle('at-end', atEnd);
    let closest = 0;
    if (atStart) {
      closest = 0;
    } else if (atEnd) {
      closest = cards.length - 1;
    } else {
      const center = rail.scrollLeft + rail.clientWidth / 2;
      let bestDist = Infinity;
      cards.forEach((el, idx) => {
        const mid = el.offsetLeft + el.offsetWidth / 2;
        const dist = Math.abs(mid - center);
        if (dist < bestDist) {
          bestDist = dist;
          closest = idx;
        }
      });
    }
    state.activePlinth = closest;
    cards.forEach((el, idx) => el.classList.toggle('active', idx === closest));
  }
  function scrollToPlinth(index) {
    const cards = [...rail.children];
    const target = cards[Math.max(0, Math.min(cards.length - 1, index))];
    if (!target) return;
    const left = target.offsetLeft - (rail.clientWidth - target.offsetWidth) / 2;
    rail.scrollLeft = Math.max(0, left);
  }
  rail.addEventListener('scroll', syncRailMetrics, { passive: true });
  new ResizeObserver(syncRailMetrics).observe(rail);

  // Mouse drag & wheel horizontal glide on Pavilion Rail
  let railDrag = null;
  rail.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    if (e.target.closest('a, button, input, .artwork-plate')) return;
    railDrag = { x: e.clientX, left: rail.scrollLeft };
    rail.classList.add('dragging');
  });
  window.addEventListener('pointermove', (e) => {
    if (!railDrag) return;
    rail.scrollLeft = railDrag.left - (e.clientX - railDrag.x);
  });
  window.addEventListener('pointerup', () => {
    if (!railDrag) return;
    railDrag = null;
    rail.classList.remove('dragging');
  });
  rail.addEventListener(
    'wheel',
    (e) => {
      if (state.page !== 'gallery') return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && rail.scrollWidth > rail.clientWidth + 4) {
        const atStart = rail.scrollLeft <= 1 && e.deltaY < 0;
        const atEnd = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2 && e.deltaY > 0;
        if (!atStart && !atEnd) {
          e.preventDefault();
          rail.scrollLeft += e.deltaY;
        }
      }
    },
    { passive: false }
  );

  // Cache gallery DOM by language + filter so kinetic entry is instantaneous.
  let galleryStamp = '';
  function ensureGallery(items, force = false) {
    const stamp = `${root.lang}|${state.filter}`;
    if (!force && galleryStamp === stamp && rail.childElementCount) return;
    galleryStamp = stamp;

    const all = [...items.values()];
    const catMap = new Map();
    all.forEach((item) => {
      const key = categoryKey(item);
      if (key && !catMap.has(key)) catMap.set(key, copy(item.category));
    });
    if (state.filter !== 'all' && !catMap.has(state.filter)) state.filter = 'all';

    const filtersEl = $('#pavilion-filters');
    filtersEl.replaceChildren();
    if (catMap.size > 1) {
      filtersEl.hidden = false;
      const mkChip = (key, labelText) => {
        const b = node('button', 'filter-chip', labelText);
        b.type = 'button';
        b.setAttribute('aria-pressed', state.filter === key ? 'true' : 'false');
        b.addEventListener('click', () => {
          state.filter = key;
          ensureGallery(items, true);
          requestAnimationFrame(syncRailMetrics);
        });
        return b;
      };
      filtersEl.append(mkChip('all', translate('All', '全部')));
      for (const [k, labelText] of catMap) filtersEl.append(mkChip(k, labelText));
    } else {
      filtersEl.hidden = true;
    }

    const visible =
      state.filter === 'all' ? all : all.filter((item) => categoryKey(item) === state.filter);
    const minTotalSlots = Math.max(3, Number(content.exhibition?.minSlots) || 3);
    const standbyCount = state.filter === 'all' ? Math.max(1, minTotalSlots - visible.length) : 0;

    rail.replaceChildren();
    let idx = 0;
    visible.forEach((item) => {
      const globalIndex = all.indexOf(item);
      const stopIdx = idx++;
      rail.append(makeExhibitPlinth(item, globalIndex, stopIdx));
    });
    for (let s = 0; s < standbyCount; s++) {
      const slotNum = all.length + s + 1;
      const stopIdx = idx++;
      rail.append(makeStandbyPlinth(slotNum, stopIdx));
    }
  }

  // Keyboard arrow stepping in Pavilion (never hijack Play Bay keys)
  window.addEventListener('keydown', (e) => {
    if (!playBay.hidden || state.page !== 'gallery') return;
    if (document.activeElement?.matches('input, textarea, select')) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToPlinth(state.activePlinth + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToPlinth(state.activePlinth - 1);
    }
  });

  let lastRouteKey = '';
  function showPage(navigate, kineticGallery = false) {
    closePlayBay();
    const route = location.hash.slice(1);
    const routeKey = `${route}|${root.lang}`;
    if (navigate && routeKey === lastRouteKey) return;
    lastRouteKey = routeKey;

    const items = projects();
    const isGalleryRoute = route === 'projects/gallery' || route === 'projects/index' || route.startsWith('projects/');
    const section = route === 'about' ? 'about' : /^projects(?:\/|$)/.test(route) ? 'projects' : 'home';

    const prevPage = state.page;
    state.page = isGalleryRoute ? 'gallery' : section;
    root.dataset.page = state.page;

    if (state.page === 'projects') {
      resetFolderImmediate();
      renderFoyer(items);
      ensureGallery(items);
    }
    if (state.page === 'gallery') ensureGallery(items);
    if (state.page === 'about') {
      $('.bio').textContent = copy(content.bio);
      $('.bio').hidden = !copy(content.bio);
    }
    const galleryEl = $('#gallery');
    clearTimeout(galleryEl._kineticTimer);
    galleryEl.classList.remove('kinetic-in');
    $$('.page').forEach((page) => {
      page.classList.remove('vt-settled', 'handoff-out');
      page.hidden = page.id !== state.page;
    });
    if (state.page === 'gallery' && kineticGallery && !reduced.matches) {
      void galleryEl.offsetWidth;
      galleryEl.classList.add('kinetic-in');
      galleryEl._kineticTimer = setTimeout(() => galleryEl.classList.remove('kinetic-in'), 620);
    }
    $$('.navigation a').forEach((link) => {
      if (link.hash === '#' + section) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const title =
      section === 'home'
        ? translate('Portfolio', '作品集')
        : state.page === 'gallery'
          ? translate('Exhibition', '作品展馆')
          : $('.navigation [aria-current]').textContent;
    document.title = 'Ryan Zhang — ' + title;
    if (navigate) {
      $('#main').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (studio && state.page === 'home') {
      if (prevPage !== 'home') studio.entrance();
      else studio.wake();
    }
    if (state.page === 'gallery') requestAnimationFrame(syncRailMetrics);
  }
  $('.skip').addEventListener('click', (e) => {
    e.preventDefault();
    $('#main').focus();
  });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  language();
  applyTheme();
  root.classList.add('ready');
  showPage(false);
  const rgb = applyAccent();
  window.addEventListener('hashchange', () => showPage(true));
  window.addEventListener('popstate', () => showPage(true));
  try {
    const draw = window.buildStudio($('#model'));
    if (draw) studio = interactiveCube(draw, rgb);
  } catch (error) {
    console.warn('Using the static illustration.', error);
  }
})();
