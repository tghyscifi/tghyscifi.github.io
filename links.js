"use strict";

// Copies from the two sites for the first paint and offline use. They do not add entries.
const siteCopies = {
  "https://tghyscifi.github.io/blog/": {
    name: "溯月馆", description: "探索科幻文学的边界",
    icon: "https://tghyscifi.github.io/blog/favicon/icon-dark.png",
    copy: "icons/blog-dark.jpg"
  },
  "https://tghyscifi.github.io/wiki/": {
    name: "Ratomoondp Wiki", description: "欢迎来到这部小说的设定集。",
    icon: "https://tghyscifi.github.io/wiki/static/icon.png", copy: "icons/wiki.png"
  }
};

const config = window.HOME_CONFIG;
const portrait = document.querySelector(".portrait");
document.querySelector("header h1").textContent = config.name;
document.title = config.name + " · " + new URL(config.base).hostname.split(".")[0];
portrait.alt = config.name + "的头像";
portrait.src = document.querySelector('link[rel="icon"]').href = config.avatar;

function entryURL(value, allowMail = false) {
  if (!value) return null;
  try {
    const url = new URL(value, config.base);
    if (["https:", "http:"].includes(url.protocol) || (allowMail && url.protocol === "mailto:")) return url;
  } catch { /* An invalid entry should not break the remaining links. */ }
  return null;
}

const socialTip = document.createElement("span");
socialTip.className = "social-tip";
socialTip.setAttribute("aria-hidden", "true");
socialTip.hidden = true;
const copyStatus = document.getElementById("copy-status");
let tipOwner;
let tipTimer;

function hideTip() {
  clearTimeout(tipTimer);
  socialTip.hidden = true;
  tipOwner = null;
  copyStatus.textContent = "";
}

function positionTip() {
  if (!tipOwner) return;
  const center = tipOwner.offsetLeft + tipOwner.offsetWidth / 2;
  const maxLeft = nav.clientWidth - socialTip.offsetWidth;
  socialTip.style.left = Math.max(0, Math.min(maxLeft, center - socialTip.offsetWidth / 2)) + "px";
  socialTip.style.top = tipOwner.offsetTop + tipOwner.offsetHeight - 7 + "px";
}

function showTip(control, text, copied = false) {
  hideTip();
  tipOwner = control;
  socialTip.textContent = text;
  socialTip.hidden = false;
  socialTip.classList.toggle("copied", copied);
  positionTip();
  if (copied) {
    copyStatus.textContent = text;
    tipTimer = setTimeout(hideTip, 1500);
  }
}

async function copyEmail(button, address) {
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    hideTip();
    window.prompt("无法自动复制，请手动复制邮箱地址", address);
    return;
  }
  showTip(button, "已复制", true);
}

function addSocial(item, nav) {
  const url = entryURL(item.url, true);
  if (!url) return;
  const email = url.protocol === "mailto:";
  const link = document.createElement(email ? "button" : "a");
  let label = item.name || url.hostname;
  if (email) {
    try { label = decodeURIComponent(url.pathname).trim(); } catch { return; }
    if (!label) return;
    link.type = "button";
    link.setAttribute("aria-label", "复制邮箱地址 " + label);
    link.addEventListener("click", () => copyEmail(link, label));
  } else {
    link.href = url.href;
    link.setAttribute("aria-label", label);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  link.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") showTip(link, label);
  });
  link.addEventListener("focus", () => {
    if (link.matches(":focus-visible")) showTip(link, label);
  });
  link.addEventListener("pointerleave", () => {
    if (tipOwner === link && !socialTip.classList.contains("copied")) hideTip();
  });
  link.addEventListener("blur", () => { if (tipOwner === link) hideTip(); });
  const template = email ? document.getElementById("social-email") :
    [...document.querySelectorAll("template[data-network]")].find(el =>
      url.hostname === el.dataset.network || url.hostname.endsWith("." + el.dataset.network)
    ) || document.getElementById("social-default");
  link.append(template.content.cloneNode(true));
  if (item.icon) {
    const image = new Image();
    image.alt = "";
    image.onload = () => link.firstElementChild.replaceWith(image);
    image.src = item.icon;
  }
  nav.append(link);
}

// Read only title, description and favicon declarations. Remote markup stays inert.
async function readSite(url) {
  const response = await fetch(url, {
    credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(8000)
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return {};
  const head = (await response.text()).split(/<\/head>/i, 1)[0];
  const fragment = document.createElement("template");
  fragment.innerHTML = (head.match(/<meta\b[^>]+>|<link\b[^>]+>|<title>[^<]*<\/title>/gi) || []).join("");
  const find = selector => fragment.content.querySelector(selector);
  const meta = key => find('meta[property="' + key + '"],meta[name="' + key + '"]')?.content.trim();
  const title = find("title")?.textContent.trim() || "";
  const name = meta("og:site_name") || title.split(/\s+[-|–—]\s+/)[0];
  const description = meta("og:description") || meta("description") || title;
  const suffix = description.slice(name.length);
  const short = name && description.startsWith(name) && /^\s*[-|–—]/.test(suffix)
    ? suffix.replace(/^\s*[-|–—]\s*/, "") : description;
  const data = {};
  if (name) data.name = name;
  const sentence = short.split(/(?<=[。！？])/u, 1)[0].trim();
  if (sentence) data.description = sentence;
  for (const tag of fragment.content.querySelectorAll('link[rel~="icon"][href]')) {
    const image = new URL(tag.getAttribute("href"), response.url || url);
    if (image.protocol !== "https:" && image.origin !== url.origin) continue;
    if (tag.media.includes("dark")) {
      data.icon = image.href;
      break;
    }
    if (!tag.media || tag.media === "all") data.icon = image.href;
  }
  return data;
}

function addSite(item, portals) {
  const url = entryURL(item.url);
  if (!url) return;
  const row = document.getElementById("site-entry").content.firstElementChild.cloneNode(true);
  row.href = url.href;
  const box = row.querySelector(".icon-box");
  const heading = row.querySelector("h2");
  const subtitle = row.querySelector("p");
  const local = siteCopies[url.origin + url.pathname.replace(/\/?$/, "/")] || {};
  const site = { ...local };
  let pending;
  function render() {
    heading.textContent = item.name ?? site.name ?? url.hostname;
    subtitle.textContent = item.description ?? site.description ?? url.pathname;
    subtitle.hidden = !subtitle.textContent;
    const source = item.icon || site.icon || new URL("/favicon.ico", url).href;
    if (pending?.getAttribute("src") === source) return;
    const copy = local.copy;
    box.textContent = heading.textContent.slice(0, 1).toUpperCase();
    if (copy) {
      const cached = new Image();
      cached.alt = "";
      cached.src = copy;
      box.replaceChildren(cached);
    }
    const image = new Image();
    image.alt = "";
    image.referrerPolicy = "no-referrer";
    image.onload = () => { if (image === pending) box.replaceChildren(image); };
    pending = image;
    image.src = source;
  }
  portals.append(row);
  render();
  if (item.name && item.description != null && item.icon) return;
  readSite(url).then(data => {
    Object.assign(site, data);
    render();
  }).catch(() => { /* Offline or cross-origin requests can fail. Keep the local preview. */ });
}

const nav = document.querySelector("nav");
const portals = document.querySelector(".portals");
for (const social of config.socials) addSocial(social, nav);
for (const site of config.sites) addSite(site, portals);
nav.hidden = !nav.childElementCount;
nav.append(socialTip);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && tipOwner) hideTip();
});
window.addEventListener("resize", positionTip);
portals.hidden = !portals.childElementCount;
