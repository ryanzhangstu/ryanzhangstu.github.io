# Ryan Zhang · 个人作品集

[打开网站](https://ryanzhangstu.github.io/) · [项目](https://ryanzhangstu.github.io/#projects) · [关于我](https://ryanzhangstu.github.io/#about) · [English](README.md)

这是 Ryan Zhang 的中英文个人作品集。首页的立方体由 27 个独立模块组成。拖动可以观察不同侧面，轻点可以转动顶层，选择「拆解」能看到各个模块如何组合。

[![作品集首页，左侧为 Ryan Zhang 的姓名，右侧为橙色、黑色和象牙白色的模块立方体](docs/preview.png)](https://ryanzhangstu.github.io/)

## 浏览网站

| 页面 | 可以尝试的交互 |
| --- | --- |
| 首页 | 在页脚选择强调色，界面和立方体会一起变色。右上角的圆形按钮用于切换明暗模式。 |
| 项目 | 每件作品有独立网址，可以加入过程说明、图片、演示和源码。列表为空时，页面会显示一个文件夹。 |
| 关于我 | 翻转名片，扫描背面的二维码可以打开 [Ryan 的 GitHub 主页](https://github.com/ryanzhangstu)。 |

用顶部的 **EN** 或 **中** 切换语言。浏览器会在当前设备上记住语言、明暗模式和强调色。

使用键盘时，按 `Tab` 聚焦立方体，再用方向键旋转视角。回车键或空格键转动顶层，`Home` 键复位。网站会遵循系统的减少动态效果设置。不支持 WebGL 2 时，首页会显示静态封面。

## 本地预览

下载仓库并解压，双击 [index.html](index.html) 即可浏览。页面使用原生 HTML、CSS 和 JavaScript，字体与图形资源都在仓库里，无需安装依赖或构建。

也可以在仓库根目录运行下面的命令，再用浏览器打开 [localhost:8000](http://localhost:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## 更新简介和项目

日常更新只需要编辑 [js/content.js](js/content.js)。把个人简介写进 `bio`，就会显示在「关于我」页。每件作品对应 `projects` 数组中的一个对象，排列顺序就是展示顺序。只有 `slug` 和 `title` 必填。

<details>
<summary>展开项目模板和字段说明</summary>

将下面的对象复制到 `projects` 的方括号内，填写需要的字段。多件作品之间用英文逗号分隔。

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

- **固定链接**　每个项目使用唯一的 `slug`。用小写英文字母或数字开头，其余字符可以包含小写英文字母、数字和连字符。分享 `https://ryanzhangstu.github.io/#projects/<slug>` 后尽量保持它不变。
- **项目说明**　`title` 是项目名，`year` 是年份，`summary` 用一两句话概括作品，`role` 说明自己负责的部分。`sections` 可以依次记录问题、尝试和实际结果。正文用 `\n\n` 分段。
- **双语内容**　简介、标题、分工、摘要、小节正文和图片说明都可以写成单个字符串，或分别填写 `en` 与 `zh`。只填一种语言时，两个界面都会使用它。
- **图片**　把图片放进 [assets](assets/) 目录，将相对路径填入 `cover` 或 `image`，例如 `assets/cover.webp`。用对应的 `alt` 简述图片内容。
- **外部链接**　`demo` 和 `source` 分别填写演示页面和代码仓库的完整 HTTPS 地址。不需要的字段可以留空或删除。

</details>

## 代码与发布

| 文件 | 用途 |
| --- | --- |
| [index.html](index.html) | 页面结构、双语界面文字和图标 |
| [style.css](style.css) | 响应式布局、配色、动效和打印样式 |
| [js/app.js](js/app.js) | 导航、作品展示、语言和交互 |
| [js/studio.js](js/studio.js) | 三维模型、表面纹理、光照和 WebGL 2 渲染 |
| [js/content.js](js/content.js) | 个人简介与项目数据 |

GitHub Pages 从 `main` 分支的根目录发布网站。先在本地检查中英文页面、手机布局和项目链接，确认内容适合公开后再提交到 `main`。可以在 [Actions](https://github.com/ryanzhangstu/ryanzhangstu.github.io/actions) 查看部署结果，完成后打开[正式网站](https://ryanzhangstu.github.io/)核对。

网站使用 [Geist](assets/geist-LICENSE.txt) 和 [IBM Plex Mono](assets/plex-LICENSE.txt) 两款字体，均按 SIL Open Font License 1.1 分发。
