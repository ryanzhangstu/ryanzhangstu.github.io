# Ryan Zhang · 个人作品集

[打开网站](https://ryanzhangstu.github.io/) · [项目](https://ryanzhangstu.github.io/#projects) · [作品展馆](https://ryanzhangstu.github.io/#projects/gallery) · [关于我](https://ryanzhangstu.github.io/#about) · [English](README.md)

这是 Ryan Zhang 的中英文个人作品集，延续瑞士工业极简美学，并内置可横向漫游的交互式作品展馆。首页的立方体由 27 个独立模块组成，拖动可观察各个侧面，轻点可转动顶层，选择「拆解」可查看模块组合结构。

[![作品集首页，左侧为 Ryan Zhang 的姓名，右侧为橙色、黑色和象牙白色的模块立方体](docs/preview.png)](https://ryanzhangstu.github.io/)

## 浏览网站

| 页面 | 可以尝试的交互 |
| --- | --- |
| 首页 | 在页脚切换强调色，界面与立方体会同步变色；右上角圆形按钮切换明暗模式。从其他页面返回首页时，立方体会触发入场动效。 |
| 项目 | 鼠标移入背景点阵区域可触发带速度阻尼响应的 3D 实体档案夹，点击档案夹或主按钮即可平滑转场进入**作品展馆**（`#projects/gallery`）。 |
| 作品展馆 | 支持鼠标拖拽、滚轮或键盘 `←` / `→` 沿水平展轨浏览；悬浮任意 `EX` 展卡触发微浮抬升、铭牌背光与精简扫光指示；左侧 **EX-01 · APEX GT** 封面支持 3D 倾斜、磁吸探针与 4 条真实赛道切换，并可一键启动全屏**试玩舱**或**独立全屏打开**。 |
| 关于我 | 翻转名片，扫描背面二维码打开 [Ryan 的 GitHub 主页](https://github.com/ryanzhangstu)。 |

通过顶部 **EN** / **中** 切换语言。语言、明暗模式与强调色会在每位访客的本地设备上独立保存（`localStorage` + Cookie 双写备份）。挂载在 `https://ryanzhangstu.github.io/` 同域名（或本地 `exhibits/`）下的交互作品与主站同源，因此在试玩舱和独立全屏页中共享并持久保存本地数据（如 APEX GT 的最佳圈速、幽灵车轨迹与驾驶设置）。

使用键盘时，按 `Tab` 聚焦立方体，方向键旋转视角，回车键或空格键转动顶层，`Home` 键复位。网站遵循系统的减少动态效果设置，不支持 WebGL 2 时会回退为静态封面。

## 展出作品 · EX-01

- **APEX GT · 巅峰竞速** — 直接挂载自独立仓库 [ryanzhangstu/apex-gt](https://github.com/ryanzhangstu/apex-gt) 的线上版 [https://ryanzhangstu.github.io/apex-gt/](https://ryanzhangstu.github.io/apex-gt/)（与主站同源）。基于 Three.js / WebGL 2 构建，120 Hz 固定物理步长、动态天气，支持键鼠 / 触屏 / 手柄操控、常规比赛 / 幽灵挑战 / 多人竞速 / 巅峰圈速榜，内置 4 条真实赛道（落日海湾、阿尔卑斯、樱岚山道、赤岩峡谷），其精确几何拓扑直接绘制于展卡交互封面之上。
- **自动同步热插拔** — 后续在 `ryanzhangstu/apex-gt` 发布的任何更新（包括在 `server-url.js` 中接入公网联机地址）都会自动同步到作品展馆试玩舱与独立全屏入口，无需修改主站代码。

## 本地预览

可直接双击 [index.html](index.html) 打开，更推荐在仓库根目录启动本地 HTTP 服务，再访问 [localhost:8000](http://localhost:8000/)（确保试玩舱与同源本地存储完整生效）：

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

页面采用原生 HTML、CSS 与 JavaScript，字体与静态资源均已内置，无需安装依赖或构建步骤。

## 更新简介和项目

日常维护只需编辑 [js/content.js](js/content.js)：填写 `bio` 更新「关于我」简介，通过 `exhibition.minSlots` 控制预留展位数量，在 `projects` 数组中按展示顺序添加作品对象即可（仅 `slug` 与 `title` 必填）。

<details>
<summary>展开项目模板和字段说明</summary>

将下面的对象复制到 `projects` 数组中并按需填写，多件作品之间用英文逗号分隔：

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
  artwork: 'orbital', // 'circuit' | 'orbital' | 'grid'；若改用图片则省略并填 cover / alt
  artworkMeta: { mark: 'NEXT' },
  cover: '', // 可选：省略 artwork 时填入 assets/ 下的相对图片路径
  alt: '',
  embed: {
    mode: 'ready', // 未完工时可写 'coming-soon'
    src: 'exhibits/<slug>/index.html', // 支持 exhibits/ 相对路径或完整 https:// 链接
    controls: { en: '', zh: '' },
  },
  specs: [
    { label: { en: 'Engine', zh: '渲染引擎' }, value: 'WebGL 2' },
    { label: { en: 'Input', zh: '操控支持' }, value: { en: 'Keys · Pointer', zh: '键鼠交互' } },
  ],
  demo: '', // 可选：无 embed 时填写外部 https:// 演示地址
}
```

- **唯一标识（`slug`）** — 以小写英文字母或数字开头，仅使用小写字母、数字和连字符。
- **独立 HTML 热插拔接口（`embed`）** — 将单页/独立网页放入 `exhibits/<slug>/index.html`（或填入完整的 `https://` 地址），设置 `embed.mode: 'ready'` 即可自动启用懒加载**试玩舱**（点击才挂载 iframe，关闭即彻底销毁释放显存）与**独立全屏打开**入口。
- **极简封面（`artwork` / `cover`）** — 可直接选用内置的自适应主题几何封面（`'circuit'`、`'orbital'`、`'grid'`），或省略 `artwork` 并在 `cover` 中填入 `assets/` 下的静态图片路径与 `alt` 描述。
- **预留展位与分类筛选** — `window.portfolio.exhibition.minSlots`（默认 `3`）会自动用待入藏展位补齐展轨；当项目包含 2 个以上分类时，展馆顶部会自动出现分类筛选胶囊。
- **双语内容** — 所有文案字段均支持直接写字符串，或写成 `{ en, zh }` 对象；仅提供其中一种语言时，中英文界面将自动共用。

</details>

## 代码与发布

| 路径 | 用途 |
| --- | --- |
| [index.html](index.html) | 页面结构、双语界面文案、内联 SVG 图标与主题初始化 |
| [style.css](style.css) | 单屏展馆布局、明暗配色、交互微动效与响应式/打印样式 |
| [js/app.js](js/app.js) | 路由导航、3D 档案夹弹簧物理、展轨交互、实时赛道封面、试玩舱与本地存储 |
| [js/studio.js](js/studio.js) | 首页 27 模块三维立方体、表面纹理、光照与 WebGL 2 渲染 |
| [js/content.js](js/content.js) | 个人简介、展馆配置与作品数据 |
| `exhibits/` *（可选）* | 本地托管的独立交互 HTML 作品目录（也可直接填写同源或 HTTPS 外链） |

GitHub Pages 从 `main` 分支根目录自动发布。本地核对无误后推送到 `main`，可在 [Actions](https://github.com/ryanzhangstu/ryanzhangstu.github.io/actions) 查看构建状态，完成后访问[正式网站](https://ryanzhangstu.github.io/)核对。

网站内置 [Geist](assets/geist-LICENSE.txt) 与 [IBM Plex Mono](assets/plex-LICENSE.txt) 两款字体，均按 SIL Open Font License 1.1 分发。
