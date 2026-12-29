// Edit this file to add projects and the optional introduction.
// Use plain text or { en: '…', zh: '…' } for any translatable field.
// Every record automatically populates the 3D Folder foyer, Exhibition Pavilion,
// and (when `embed` is configured) the full-viewport Play Bay + Fullscreen launch.
//
// To dock a new standalone HTML project:
//   1. Place your HTML build under `exhibits/<slug>/index.html` (or use an `https://` URL).
//   2. Append a new object to `projects` below — zero UI code changes required.
//   3. Choose a built-in geometric cover (`artwork: 'circuit' | 'orbital' | 'grid'`)
//      or supply a clean minimal cover image under `assets/exhibits/<slug>/`.

window.portfolio = {
  bio: '',
  exhibition: {
    // Minimum number of pedestals in the exhibition rail.
    // Standby modules automatically reserve space for future works.
    minSlots: 3,
  },
  projects: [
    {
      slug: 'apex-gt',
      code: 'EX-01',
      status: 'live',
      statusLabel: {
        en: 'Solo Edition',
        zh: '单机版',
      },
      category: {
        en: '3D Racing',
        zh: '3D 竞速',
      },
      title: {
        en: 'APEX GT',
        zh: 'APEX GT',
      },
      year: '2026',
      // Built-in minimalist Swiss/industrial cover artwork ('circuit' | 'orbital' | 'grid')
      artwork: 'circuit',
      artworkMeta: {
        mark: 'APEX GT',
      },
      // Hot-swappable exhibit slot: replace `exhibits/apex-gt/index.html` or swap `src`
      // to an HTTPS URL once the online multiplayer build is finalized.
      embed: {
        mode: 'ready',
        src: 'exhibits/apex-gt/index.html',
        controls: {
          en: 'WASD / Arrows Drive · Space Drift · C Camera · O Settings · Esc Pause',
          zh: 'WASD / 方向键驾驶 · 空格甩尾 · C 切视角 · O 驾驶设置 · Esc 暂停',
        },
      },
      specs: [
        {
          label: { en: 'Engine', zh: '渲染引擎' },
          value: { en: 'Three.js · WebGL 2', zh: 'Three.js · WebGL 2' },
        },
        {
          label: { en: 'Physics', zh: '物理步长' },
          value: { en: '120 Hz Fixed Step', zh: '120 Hz 固定更新' },
        },
        {
          label: { en: 'Circuits', zh: '赛道与天气' },
          value: { en: '4 Tracks · Dynamic', zh: '4 条赛道 · 动态天气' },
        },
        {
          label: { en: 'Input', zh: '操控支持' },
          value: { en: 'Keys · Touch · Gamepad', zh: '键鼠 · 触屏 · 手柄' },
        },
      ],
    },

    /*
     * ── Template for EX-02, EX-03, … ─────────────────────────────────────────
     * Copy this block to add any new standalone HTML experiment or project:
     *
     * {
     *   slug: 'next-project',
     *   code: 'EX-02',
     *   status: 'live', // 'live' | 'prototype' | 'wip'
     *   category: { en: 'Interactive', zh: '交互实验' },
     *   title: { en: 'Project Title', zh: '项目标题' },
     *   subtitle: { en: 'Short subtitle', zh: '副标题' },
     *   year: '2026',
     *   summary: { en: 'Concise overview.', zh: '一句话简介。' },
     *   artwork: 'orbital', // 'circuit' | 'orbital' | 'grid', or omit and use `cover: 'assets/...'`
     *   embed: {
     *     mode: 'ready', // or 'coming-soon'
     *     src: 'exhibits/next-project/index.html', // or 'https://...'
     *     controls: { en: 'Mouse & Keyboard', zh: '键鼠交互' },
     *   },
     *   specs: [
     *     { label: { en: 'Engine', zh: '引擎' }, value: 'WebGL 2' },
     *     { label: { en: 'Input', zh: '交互' }, value: 'Pointer' },
     *   ],
     * },
     */
  ],
};
