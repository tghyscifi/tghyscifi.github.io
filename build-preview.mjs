import { readFile, writeFile } from "node:fs/promises";

const local = path => new URL(path, import.meta.url);
const readText = path => readFile(local(path), "utf8");
const scripts = ["config.js", "links.js", "home.js"];
const [source, css, ...code] = await Promise.all(["index.html", "home.css", ...scripts].map(readText));
// Disabled example entries must not require the referenced local icons to exist.
code[0] = code[0].replace(/^\s*\/\/.*$/gm, "");
let html = source
  .replace('<link rel="stylesheet" href="home.css">', () => "<style>\n" + css + "\n</style>");
for (const file of scripts) {
  html = html.replace('<script src="' + file + '"></script>', "<!-- " + file + " -->");
}

const localAssets = /(?<=["'(])(?:\.\/)?(?:[\w\p{L} .-]+\/)*[\w\p{L} .-]+\.(?:jpg|jpeg|png|webp|svg|ico|gif|avif|woff2)(?=["')])/giu;
const assets = new Set([html, ...code].join("\n").match(localAssets));
const contents = new Map();
for (const path of assets) {
  const ext = path.split(".").at(-1).toLowerCase();
  const mime = { jpg: "image/jpeg", svg: "image/svg+xml", ico: "image/x-icon", woff2: "font/woff2" }[ext] || "image/" + ext;
  const data = await readFile(local(path), "base64");
  contents.set(path, "data:" + mime + ";base64," + data);
}
const embedAssets = text => text.replace(localAssets, path => contents.get(path));
html = embedAssets(html);
if (/<(?:link|img|script)\b[^>]*(?:href|src)="(?!data:)|url\((?!data:)/i.test(html)) {
  throw new Error("存在未打包的资源，请检查文件引用。");
}
scripts.forEach((file, i) => {
  const script = embedAssets(code[i]).replace(/<\/script/gi, "<\\/script");
  html = html.replace("<!-- " + file + " -->", () => "<script>\n" + script + "\n</script>");
});
await writeFile(local("单页预览.html"), html);
console.log("单页预览已生成，共 " + assets.size + " 项资源，" + Buffer.byteLength(html) + " 字节。");
