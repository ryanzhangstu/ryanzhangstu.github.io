# Ryan Zhang · Portfolio

[Visit the portfolio](https://ryanzhangstu.github.io/) · [Projects](https://ryanzhangstu.github.io/#projects) · [Exhibition](https://ryanzhangstu.github.io/#projects/gallery) · [About](https://ryanzhangstu.github.io/#about) · [中文说明](README.zh-CN.md)

A bilingual personal portfolio for Ryan Zhang, combining a tactile Swiss-industrial interface with an interactive exhibition hall for standalone web works. On the cover, 27 independently rendered modules form a cube. Drag it to inspect each face, tap it to twist the top layer, or choose **Explode** to see how the pieces fit together.

[![Portfolio homepage with Ryan Zhang’s name and an orange, black and ivory modular cube](docs/preview.png)](https://ryanzhangstu.github.io/)

## Explore

| On the site | What to try |
| --- | --- |
| Home | Pick an accent color in the footer to re-theme the cube and interface together. Use the round button in the top-right to switch light and dark modes. Returning to Home triggers a fresh cube entrance motion. |
| Projects | Move across the dot-grid field to open the spring-damped 3D archive folder, then click to enter the **Exhibition** (`#projects/gallery`). |
| Exhibition | Drag, scroll, or press `←` / `→` along the horizontal rail. Hover any `EX` plinth for tactile lift and focus cues, tilt or probe the interactive 4-circuit cover plate on **EX-01 · APEX GT**, and launch the standalone WebGL 2 racing game inside the full-viewport **Play Bay** or in a dedicated fullscreen tab. |
| About | Flip the card to reveal a QR code for [Ryan’s GitHub profile](https://github.com/ryanzhangstu). |

Use **EN** or **中** to switch languages. Language, theme, and accent color are persisted locally on each device (`localStorage` with cookie fallback). Mounted exhibits hosted under `https://ryanzhangstu.github.io/` (or `exhibits/`) share the same origin, so in-game records (such as APEX GT best lap times, ghost paths, and driving preferences) persist across both the Play Bay and direct fullscreen tabs.

To operate the cube with a keyboard, focus it with `Tab`. Arrow keys orbit the view, `Enter` or `Space` twists the top layer, and `Home` resets it. The site respects reduced-motion preferences and falls back to a static poster when WebGL 2 is unavailable.

## Featured Exhibit · EX-01

- **APEX GT** — Mounted directly from the dedicated [ryanzhangstu/apex-gt](https://github.com/ryanzhangstu/apex-gt) release at [https://ryanzhangstu.github.io/apex-gt/](https://ryanzhangstu.github.io/apex-gt/) (same GitHub Pages origin). Built with Three.js / WebGL 2, 120 Hz fixed-step physics, dynamic weather, keyboard / touch / gamepad controls, regular race & ghost challenge modes, multiplayer room / leaderboard support, and 4 circuits (`Sunset Bay`, `Alpine`, `Sakura Pass`, `Redrock Canyon`) whose exact topologies appear on the interactive cover plate.
- **Hot-Swappable Slot** — Any update published to `ryanzhangstu/apex-gt` (including multiplayer relay updates in `server-url.js`) automatically appears in the Play Bay and fullscreen launch with zero changes to this repository.

## Run locally

Open [index.html](index.html) directly, or serve the repository root over HTTP and open [localhost:8000](http://localhost:8000/) (recommended for full Play Bay and same-origin storage behavior):

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The site uses plain HTML, CSS, and JavaScript with bundled fonts and assets—no package installation or build step is required.

## Update the portfolio

Edit [js/content.js](js/content.js). Set `bio` for the About page, adjust `exhibition.minSlots` to control how many reserved standby bays appear on the rail, and append one object per work inside `projects`. Only a unique `slug` and a nonempty `title` are required.

<details>
<summary>Project template and field guide</summary>

Copy this object into the `projects` array and fill in the applicable fields. Separate multiple objects with commas.

```js
{
  slug: 'next-project',
  code: 'EX-02',
  status: 'live', // 'live' | 'prototype' | 'wip'
  statusLabel: { en: '', zh: '' },
  category: { en: 'Interactive', zh: '交互实验' },
  title: { en: 'Project Title', zh: '项目标题' },
  subtitle: { en: '', zh: '' },
  year: '2026',
  summary: { en: '', zh: '' },
  artwork: 'orbital', // 'circuit' | 'orbital' | 'grid', or omit and set `cover` + `alt`
  artworkMeta: { mark: 'NEXT' },
  cover: '', // optional image path under assets/ when `artwork` is omitted
  alt: '',
  embed: {
    mode: 'ready', // or 'coming-soon'
    src: 'exhibits/<slug>/index.html', // local path under exhibits/ or full https:// URL
    controls: { en: '', zh: '' },
  },
  specs: [
    { label: { en: 'Engine', zh: '渲染引擎' }, value: 'WebGL 2' },
    { label: { en: 'Input', zh: '操控支持' }, value: { en: 'Keys · Pointer', zh: '键鼠交互' } },
  ],
  demo: '', // optional external https:// link when `embed` is omitted
}
```

- **Slug** — Start `slug` with a lowercase ASCII letter or digit, using lowercase letters, digits, and hyphens.
- **Interactive HTML Mount (`embed`)** — Drop a self-contained HTML build into `exhibits/<slug>/index.html` (or provide an `https://` URL). Setting `embed.mode: 'ready'` automatically wires both the lazy-loaded **Play Bay** (created on launch, fully torn down on close) and the **Open fullscreen** link.
- **Cover Plate (`artwork` / `cover`)** — Use one of the built-in interactive geometric plates (`'circuit'`, `'orbital'`, `'grid'`) that adapt to light/dark themes and accent colors, or omit `artwork` and provide a static image path under `assets/` in `cover` with descriptive `alt` text.
- **Standby Bays** — `window.portfolio.exhibition.minSlots` (default `3`) keeps open standby plinths visible for upcoming works. Category filter chips appear automatically once projects span more than one category.
- **Bilingual Copy** — Every text field accepts either a plain string or `{ en, zh }`. If only one language is supplied, both views display it.

</details>

## Source and deployment

| Path | Responsibility |
| --- | --- |
| [index.html](index.html) | Page structure, bilingual labels, inline SVG icons, and theme bootstrap |
| [style.css](style.css) | Single-screen exhibition layout, themes, tactile motion, and responsive/print rules |
| [js/app.js](js/app.js) | Navigation, 3D folder spring physics, Exhibition rail, interactive circuit plate, Play Bay, and storage |
| [js/studio.js](js/studio.js) | Procedural modular cube geometry, markings, lighting, and WebGL 2 rendering |
| [js/content.js](js/content.js) | Biography, exhibition settings, and project records |
| `exhibits/` *(optional)* | Local folder for self-contained interactive HTML exhibits when not hosted externally |

GitHub Pages serves the repository root from `main`. Preview changes locally, push to `main`, then track the [Pages deployment](https://github.com/ryanzhangstu/ryanzhangstu.github.io/actions) and verify the [live site](https://ryanzhangstu.github.io/).

The bundled typefaces are [Geist](assets/geist-LICENSE.txt) and [IBM Plex Mono](assets/plex-LICENSE.txt), both distributed under the SIL Open Font License 1.1.
