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
  };
  const isZh = () => root.lang === 'zh-CN';
  const translate = (en, zh) => (isZh() ? zh : en);
  const colors = [...$$('.palette button')];
  const languages = $$('.language button'),
    themeButton = $('.theme');
  const state = { open: false, page: 'home' };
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
    wake();
    return {
      wake,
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

  // One project record supplies both its list entry and a bookmarkable case study.
  const content = window.portfolio || {};
  function copy(value) {
    if (value && typeof value === 'object') value = translate(value.en, value.zh) || value.en || value.zh;
    return typeof value === 'string' ? value.trim() : '';
  }
  function node(tag, cls, text = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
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
  function imageFor(path, alt) {
    if (
      typeof path !== 'string' ||
      !/^assets\/[\p{L}\p{N} _./-]+\.(webp|avif|jpe?g|png|gif|svg)$/iu.test(path) ||
      path.includes('..')
    )
      return null;
    const image = node('img', 'project-image');
    image.alt = copy(alt);
    image.decoding = 'async';
    image.src = path;
    image.addEventListener('error', () => image.remove(), { once: true });
    return image;
  }
  function external(url, title) {
    try {
      if (new URL(url).protocol !== 'https:') return null;
    } catch {
      return null;
    }
    const link = node('a', 'primary', title);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  function projectIndex(items) {
    const list = $('.project-list');
    list.replaceChildren();
    const hasProjects = items.size > 0;
    $('.empty').hidden = $('.project-art').hidden = hasProjects;
    $('#projects').classList.toggle('filled', hasProjects);
    list.hidden = !hasProjects;
    for (const [slug, item] of items) {
      const row = node('a', 'project-row');
      row.href = '#projects/' + slug;
      const cover = imageFor(item.cover, '');
      if (cover) {
        cover.loading = 'lazy';
        row.append(cover);
      }
      const description = node('div', 'row-description');
      description.append(node('h2', '', copy(item.title)));
      if (copy(item.summary)) description.append(node('p', '', copy(item.summary)));
      row.append(description);
      if (item.year) row.append(node('span', 'year', String(item.year)));
      list.append(row);
    }
  }
  function projectDetail(item) {
    const page = $('.case-study');
    const back = node('a', 'back', translate('All projects', '全部项目'));
    back.href = '#projects';
    const head = node('header', 'study-head');
    head.append(node('h1', 'section-title', copy(item.title)));
    const meta = [item.year, copy(item.role)].filter(Boolean);
    if (meta.length) head.append(node('div', 'meta', meta.join('  /  ')));
    if (copy(item.summary)) head.append(node('p', 'summary', copy(item.summary)));
    const links = [
      external(item.demo, translate('Live project', '查看演示')),
      external(item.source, translate('Source code', '源代码')),
    ].filter(Boolean);
    if (links.length) {
      const group = node('div', 'study-links');
      group.append(...links);
      head.append(group);
    }
    page.replaceChildren(back, head);
    const cover = imageFor(item.cover, item.alt);
    if (cover) page.append(cover);
    if (Array.isArray(item.sections))
      for (const block of item.sections) {
        if (!block) continue;
        const section = node('section', 'study-block');
        if (copy(block.heading)) section.append(node('h2', '', copy(block.heading)));
        if (copy(block.text)) section.append(node('p', '', copy(block.text)));
        const img = imageFor(block.image, block.alt);
        if (img) {
          img.loading = 'lazy';
          section.append(img);
        }
        if (section.childElementCount) page.append(section);
      }
    page.append(back.cloneNode(true));
  }

  function showPage(navigate) {
    const route = location.hash.slice(1);
    const items = projects();
    const item = route.startsWith('projects/') ? items.get(route.slice('projects/'.length)) : null;
    const section = route === 'about' ? 'about' : /^projects(?:\/|$)/.test(route) ? 'projects' : 'home';
    const wasDetail = state.page === 'detail';
    const before = state.slug;
    state.page = item ? 'detail' : section;
    state.slug = item?.slug;
    if (item) projectDetail(item);
    if (section === 'projects' && !item) projectIndex(items);
    if (section === 'about') {
      $('.bio').textContent = copy(content.bio);
      $('.bio').hidden = !copy(content.bio);
    }
    $$('.page').forEach((page) => {
      page.hidden = page.id !== state.page;
    });
    $$('.navigation a').forEach((link) => {
      if (link.hash === '#' + section) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const title =
      section === 'home'
        ? translate('Portfolio', '作品集')
        : copy(item?.title) || $('.navigation [aria-current]').textContent;
    document.title = 'Ryan Zhang — ' + title;
    if (navigate) {
      const returning = wasDetail && state.page === 'projects';
      const previous = returning && $('.project-row[href="#projects/' + before + '"]');
      if (previous) {
        previous.focus({ preventScroll: true });
        previous.scrollIntoView({ block: 'center', behavior: 'instant' });
      } else {
        $('#main').focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
    if (studio && state.page === 'home') studio.wake();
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
  try {
    const draw = window.buildStudio($('#model'));
    if (draw) studio = interactiveCube(draw, rgb);
  } catch (error) {
    console.warn('Using the static illustration.', error);
  }
})();
