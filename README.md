# Ryan Zhang · Portfolio

[Visit the portfolio](https://ryanzhangstu.github.io/) · [Projects](https://ryanzhangstu.github.io/#projects) · [About](https://ryanzhangstu.github.io/#about) · [中文说明](README.zh-CN.md)

A bilingual home for Ryan Zhang’s projects. On the cover, 27 independently rendered modules form a cube. Drag it to see the controls on each face, tap it to turn the top layer, or choose **Explode** to see how the pieces fit together.

[![Portfolio homepage with Ryan Zhang’s name and an orange, black and ivory modular cube](docs/preview.png)](https://ryanzhangstu.github.io/)

## Explore

| On the site | What to try |
| --- | --- |
| Home | Select a color in the footer to change the cube and the interface together. The round button in the header switches between light and dark modes. |
| Projects | Open a project to see its write-up, images and available links. Each project has its own URL. An empty collection displays a folder. |
| About | Flip the card to reveal a QR code for [Ryan’s GitHub profile](https://github.com/ryanzhangstu). |

Use **EN** or **中** to switch languages. The browser remembers the language, theme and accent color on this device.

To use the cube with a keyboard, focus it with `Tab`. The arrow keys rotate the view, `Enter` or `Space` turns the top layer, and `Home` resets it. The site respects reduced-motion preferences and displays a still image when WebGL 2 is unavailable.

## Run locally

Open [index.html](index.html) in a browser. The site uses plain HTML, CSS and JavaScript, with local fonts and artwork. No package installation or build step is required.

For a local HTTP preview, run the following from the repository root and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Update the portfolio

Edit [js/content.js](js/content.js). Set `bio` to the introduction for the About page. Add one object per project inside the `projects` array, in display order. Only a unique `slug` and a nonempty `title` are required.

<details>
<summary>Project template and field guide</summary>

Copy this object into the array and fill in the applicable fields. Separate multiple objects with commas.

```js
{
  slug: '',
  title: { en: '', zh: '' },
  year: '',
  role: '',
  summary: { en: '', zh: '' },
  cover: '',
  alt: '',
  demo: '',
  source: '',
  sections: [
    { heading: '', text: '', image: '', alt: '' },
  ],
}
```

- **Permalink** — Start `slug` with a lowercase ASCII letter or digit. Use lowercase letters, digits and hyphens. Keep it stable once you share `https://ryanzhangstu.github.io/#projects/<slug>`.
- **Writing** — Use `summary` for a short overview, `role` for your contribution and `sections` for the problem, approach and results. Use `\n\n` between paragraphs.
- **Languages** — The bio and all descriptive text accept either a string or an object with `en` and `zh` entries. If only one translation is present, both languages use it.
- **Images** — Save files under [assets](assets/). Use relative paths such as `assets/cover.webp` for `cover` or `image`. Describe each image in the corresponding `alt` field.
- **Links** — Provide full HTTPS URLs for the live demo and source repository. Omit any fields you do not need.

</details>

## Source and deployment

| File | Responsibility |
| --- | --- |
| [index.html](index.html) | Page structure, bilingual labels and inline icons |
| [style.css](style.css) | Responsive layouts, color themes, motion and print styles |
| [js/app.js](js/app.js) | Navigation, project views, language settings and input handling |
| [js/studio.js](js/studio.js) | Procedural geometry, surface markings, lighting and WebGL 2 rendering |
| [js/content.js](js/content.js) | Biography and project records |

GitHub Pages serves the repository root from `main`. Check changes locally, push to `main`, then follow the [Pages deployment](https://github.com/ryanzhangstu/ryanzhangstu.github.io/actions) and verify the [live site](https://ryanzhangstu.github.io/).

The bundled typefaces are [Geist](assets/geist-LICENSE.txt) and [IBM Plex Mono](assets/plex-LICENSE.txt), both distributed under the SIL Open Font License 1.1.
