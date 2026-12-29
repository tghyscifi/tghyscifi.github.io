// 保存后刷新 index.html 即可。每行一个入口，调整行序就能排序，用 // 暂时隐藏一行。
window.HOME_CONFIG = {
  name: "瞳观幻域",
  avatar: "avatar.jpg",
  background: "alps", // alps 雪峰星夜，dolomites 黑白山谷，deepsky 深蓝星野，milkyway 银河山脊
  base: "https://tghyscifi.github.io/",

  // 社交按钮只显示图标。name 用作读屏标签，也可以加 icon 指定图片地址。
  socials: [
    { name: "邮箱", url: "mailto:tghyscifi@foxmail.com" },
    { name: "GitHub", url: "https://github.com/tghyscifi" },
    { name: "哔哩哔哩", url: "https://space.bilibili.com/400687907" },
    { name: "Steam", url: "https://steamcommunity.com/profiles/76561199032829132/" },
  ],

  // 关联网站。只填路径或完整网址就会自动读取站名、简介、图标。
  // 也可单独指定 name、description、icon，手填值优先。
  sites: [
    { url: "/blog/" },
    { url: "/wiki/" },
    // { url: "/gallery/", name: "相册", description: "摄影作品" },
  ],
};
