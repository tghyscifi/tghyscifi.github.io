# tghyscifi.github.io

[瞳观幻域](https://tghyscifi.github.io/)的个人主页。站点入口、社交账号、头像和默认背景在 [config.js](config.js) 中配置。本地直接打开 `index.html` 即可预览。

## 更新

[GitHub Actions](https://github.com/tghyscifi/tghyscifi.github.io/actions/workflows/pages.yml) 每天北京时间 08:17 从 GitHub 公开主页同步贡献日历和月度动态，并发布到 Pages。向 `main` 推送或手动运行工作流也会发布。更新在运行器内完成，不向仓库写入每日提交。

本地使用 Node.js 24 即可，无需安装依赖。

```sh
node update-activity.mjs --check
node update-activity.mjs
node build-preview.mjs
```

第一项检查公开数据，第二项更新本地快照，第三项导出可单独打开的 HTML。

## 素材

标题使用 [Adobe 思源宋体 CN Medium](https://github.com/adobe-fonts/source-han-serif) 的四字子集，字体子集名为 TGHY Title，遵循 [SIL OFL 1.1](fonts/LICENSE.txt)。

社交入口默认只显示图标，悬停或键盘聚焦时显示平台名。邮箱按钮显示地址，点击即可复制。邮箱来自[溯月馆](https://tghyscifi.github.io/blog/)，平台图标来自 [Simple Icons](https://simpleicons.org/)。网站图标和简介来自各站点。

星空照片来自 Unsplash，按 [Unsplash License](https://unsplash.com/license) 使用。

- 雪峰星夜 · [Renato Muolo](https://unsplash.com/photos/evJh_sTH0b8)
- 黑白山谷 · [Felix Rottmann](https://unsplash.com/photos/ftCKJEL3Qgk)
- 深蓝星野 · [Antonin Carvalho](https://unsplash.com/photos/xKfr5ApMYbg)
- 银河山脊 · [Robson Hatsukami Morgan](https://unsplash.com/photos/-wEFdRCG4IU)
